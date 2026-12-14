// Bambai waitlist.
// With WAITLIST_SHEET_URL and WAITLIST_SHEET_SECRET set, each signup is one row in a Google Sheet, written through the
// sheet's own web app (tools/waitlist-sheet.gs). The sheet answers with the pass number, so no Blob listing is needed.
// If the sheet cannot be reached, the signup is still kept as one private file in the Vercel Blob store
// (waitlist/<email>.json) so nobody is lost; those can be moved over later with the migrate call below.
// Without the sheet settings everything goes to the Blob store as before.
// GET /api/waitlist?key=<WAITLIST_ADMIN_KEY> downloads the Blob signups as a CSV.
// GET /api/waitlist?key=<WAITLIST_ADMIN_KEY>&migrate=sheet copies every Blob signup into the sheet (safe to repeat).
// In local development without a Blob token, signups go to .waitlist.json instead.
import { promises as fs } from "node:fs";
import path from "node:path";
import { get, head, list, put } from "@vercel/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const PREFIX = "waitlist/";
const EMAIL = /^[^\s@/\\]{1,64}@[^\s@/\\]{1,255}\.[^\s@/\\]{2,}$/;
const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

type Entry = { email: string; at: string };
type Result = { added: boolean; position?: number };
type Row = { email: string; joined: string; country: string; city: string; phone?: string };

const sheetUrl = () => process.env.WAITLIST_SHEET_URL;
const hasSheet = () => !!sheetUrl() && !!process.env.WAITLIST_SHEET_SECRET;

/** One call to the sheet's web app. It answers JSON after a redirect, which fetch follows on its own. */
async function sheetCall(payload: Record<string, unknown>, ms: number): Promise<Record<string, unknown>> {
  const res = await fetch(sheetUrl()!, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret: process.env.WAITLIST_SHEET_SECRET, ...payload }),
    signal: AbortSignal.timeout(ms),
    cache: "no-store",
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok || data.ok !== true) throw new Error(`sheet answered ${res.status} ${String(data.error ?? "")}`);
  return data;
}

async function viaSheet(row: Row): Promise<Result> {
  const data = await sheetCall({ rows: [row] }, 9000);
  return { added: data.added !== 0, position: typeof data.position === "number" ? data.position : undefined };
}

/** Backup when the sheet is down: one write, no listing, so it costs a single Blob operation. */
async function blobBackup(row: Row): Promise<Result> {
  await put(`${PREFIX}${row.email}.json`, JSON.stringify(row), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return { added: true };
}

async function allFromBlob(): Promise<Entry[]> {
  const out: Entry[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
    for (const b of page.blobs)
      out.push({ email: b.pathname.slice(PREFIX.length).replace(/\.json$/, ""), at: new Date(b.uploadedAt).toISOString() });
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

async function viaBlob(email: string, meta: Record<string, string>): Promise<Result> {
  const pathname = `${PREFIX}${email}.json`;
  let added = true;
  try {
    await head(pathname);
    added = false;
  } catch {}
  if (added) {
    await put(pathname, JSON.stringify({ email, joined: new Date().toISOString(), ...meta }), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
  }
  const all = await allFromBlob();
  const i = all.findIndex((e) => e.email === email);
  return { added, position: i >= 0 ? i + 1 : all.length };
}

const FILE = path.join(process.cwd(), ".waitlist.json");
async function allFromFile(): Promise<Entry[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return [];
  }
}
async function viaFile(email: string): Promise<Result> {
  const list = await allFromFile();
  const i = list.findIndex((e) => e.email === email);
  if (i >= 0) return { added: false, position: i + 1 };
  list.push({ email, at: new Date().toISOString() });
  await fs.writeFile(FILE, JSON.stringify(list, null, 2));
  return { added: true, position: list.length };
}

export async function POST(req: Request) {
  let body: { email?: unknown; company?: unknown; phone?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Send an email address." }, { status: 400 });
  }
  // honeypot: people never see this field, bots fill it
  if (typeof body.company === "string" && body.company.length > 0) return Response.json({ ok: true, added: true });

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) {
    return Response.json({ error: "That email doesn't look right. Check it and try again." }, { status: 400 });
  }

  // optional second step: the number is kept only when it looks like one
  let phone = "";
  if (typeof body.phone === "string" && body.phone.trim()) {
    const digits = body.phone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return Response.json({ error: "That number doesn't look right. Check it, or leave it empty." }, { status: 400 });
    }
    phone = (body.phone.trim().startsWith("+") ? "+" : "") + digits;
  }

  try {
    const country = req.headers.get("x-vercel-ip-country") ?? "";
    const city = decodeURIComponent(req.headers.get("x-vercel-ip-city") ?? "");
    if (hasSheet()) {
      const row: Row = { email, joined: new Date().toISOString(), country, city, ...(phone ? { phone } : {}) };
      try {
        return Response.json({ ok: true, ...(await viaSheet(row)) });
      } catch (e) {
        console.error("waitlist: sheet failed, keeping the signup in Blob:", e);
        if (hasBlob()) return Response.json({ ok: true, ...(await blobBackup(row)) });
        throw e;
      }
    }
    if (hasBlob()) {
      return Response.json({ ok: true, ...(await viaBlob(email, { country, city })) });
    }
    if (process.env.NODE_ENV !== "production") return Response.json({ ok: true, ...(await viaFile(email)) });
    console.error("waitlist: no Blob store connected (BLOB_READ_WRITE_TOKEN missing)");
  } catch (e) {
    console.error("waitlist:", e);
  }
  return Response.json({ error: "We couldn't save that just now. Try again in a minute." }, { status: 503 });
}

/** Copies every Blob signup into the sheet, oldest first. The sheet skips emails it already has, so it can be re-run. */
async function migrateToSheet() {
  if (!hasSheet() || !hasBlob()) return Response.json({ error: "Sheet or Blob settings missing." }, { status: 400 });
  const all = await allFromBlob();
  const rows: Row[] = new Array(all.length);
  let next = 0;
  const worker = async () => {
    for (let i = next++; i < all.length; i = next++) {
      const e = all[i];
      let meta: Partial<Row> = {};
      try {
        const b = await get(`${PREFIX}${e.email}.json`, { access: "private" });
        if (b && b.statusCode === 200) meta = JSON.parse(await new Response(b.stream).text());
      } catch {}
      rows[i] = { email: e.email, joined: meta.joined ?? e.at, country: meta.country ?? "", city: meta.city ?? "" };
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  let added = 0;
  let total = 0;
  for (let i = 0; i < rows.length; i += 250) {
    const data = await sheetCall({ rows: rows.slice(i, i + 250) }, 60000);
    added += Number(data.added ?? 0);
    total = Number(data.total ?? total);
  }
  return Response.json({ ok: true, inBlob: rows.length, addedToSheet: added, rowsInSheet: total });
}

/** CSV export of every signup, for the owner: /api/waitlist?key=<WAITLIST_ADMIN_KEY> */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  const admin = process.env.WAITLIST_ADMIN_KEY;
  const devOpen = !admin && process.env.NODE_ENV !== "production";
  if (!devOpen && (!admin || key !== admin)) return new Response("Not found", { status: 404 });
  if (new URL(req.url).searchParams.get("migrate") === "sheet") return migrateToSheet();
  const all = hasBlob() ? await allFromBlob() : await allFromFile();
  const csv = ["email,joined", ...all.map((e) => `${e.email},${e.at}`)].join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bambai-waitlist-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
