"use client";
import { useId, useState, type FormEvent } from "react";

type Pass = { position?: number; again: boolean };
type State =
  | { s: "idle" }
  | { s: "sending" }
  | { s: "phone"; pass: Pass; busy?: boolean; msg?: string }
  | { s: "done"; position?: number; again: boolean }
  | { s: "error"; msg: string };

const pad = (n: number) => String(n).padStart(6, "0");
const FAIL = "We couldn't save that just now. Try again in a minute.";

async function send(body: Record<string, string>) {
  const res = await fetch("/api/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || FAIL);
  return data as { position?: number; added?: boolean };
}

/**
 * Email capture for the Bambai waitlist. The email is saved first, then the form slides to an optional phone
 * number, and it ends as a BEST-style bus ticket.
 */
export function Waitlist({ size = "md", id }: { size?: "md" | "lg"; id?: string }) {
  const [state, setState] = useState<State>({ s: "idle" });
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const fid = useId();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.s === "sending") return;
    const company = (new FormData(e.currentTarget).get("company") as string) ?? "";
    setState({ s: "sending" });
    try {
      const data = await send({ email, company });
      setState({ s: "phone", pass: { position: data.position, again: data.added === false } });
    } catch (err) {
      setState({ s: "error", msg: err instanceof Error ? err.message : "Something went wrong. Try again." });
    }
  }

  async function submitPhone(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.s !== "phone" || state.busy) return;
    const pass = state.pass;
    const number = phone.trim();
    // the number is optional: an empty box goes straight to the pass
    if (!number) return setState({ s: "done", ...pass });
    const digits = number.replace(/\D/g, "").length;
    if (digits < 7 || digits > 15) return setState({ s: "phone", pass, msg: "That number doesn't look right. Check it, or leave it empty." });
    setState({ s: "phone", pass, busy: true });
    try {
      const data = await send({ email, phone: number });
      setState({ s: "done", position: pass.position ?? data.position, again: pass.again });
    } catch (err) {
      setState({ s: "phone", pass, msg: err instanceof Error ? err.message : FAIL });
    }
  }

  if (state.s === "phone")
    return (
      <form id={id} className={`wl wl-${size} wl-step2`} onSubmit={submitPhone} noValidate>
        <label htmlFor={`${fid}-ph`} className="sr-only">
          Phone number, optional
        </label>
        <div className={`wl-field${state.msg ? " wl-bad" : ""}`}>
          <input
            id={`${fid}-ph`}
            className="wl-in"
            type="tel"
            name="phone"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Phone number (optional)"
            maxLength={24}
            autoFocus
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (state.msg) setState({ s: "phone", pass: state.pass });
            }}
            aria-invalid={!!state.msg}
            aria-describedby={`${fid}-msg`}
          />
          <button type="submit" className="wl-btn" disabled={state.busy}>
            <span>{state.busy ? "Saving" : phone.trim() ? "Submit" : "Skip"}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <p id={`${fid}-msg`} className="wl-msg" aria-live="polite">
          {state.msg ?? "Your email is saved. Add a phone number if you like, or skip."}
        </p>
      </form>
    );

  if (state.s === "done")
    return (
      <div className={`ticket ticket-${size}`} role="status" aria-live="polite">
        <div className="ticket-main">
          <div className="ticket-top">
            <span className="ticket-brand">BAMBAI</span>
            <span className="ticket-class">Waitlist pass</span>
          </div>
          <dl className="ticket-grid">
            <div>
              <dt>From</dt>
              <dd>Wherever you are</dd>
            </div>
            <div>
              <dt>To</dt>
              <dd>South Mumbai</dd>
            </div>
            <div>
              <dt>Valid</dt>
              <dd>Launch day</dd>
            </div>
            <div>
              <dt>Pass no.</dt>
              <dd className="ticket-no">{state.position ? pad(state.position) : "Issued"}</dd>
            </div>
          </dl>
          <p className="ticket-note">
            {state.again
              ? "You were already on the list. We'll write the day Bambai is playable."
              : "You're on the list. We'll write the day Bambai is playable, and not before."}
          </p>
        </div>
        <div className="ticket-stub" aria-hidden>
          <span>{state.position ? pad(state.position) : "BAMBAI"}</span>
        </div>
      </div>
    );

  return (
    <form id={id} className={`wl wl-${size}`} onSubmit={submit} noValidate>
      <label htmlFor={fid} className="sr-only">
        Email address
      </label>
      <div className={`wl-field${state.s === "error" ? " wl-bad" : ""}`}>
        <input
          id={fid}
          className="wl-in"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@email.com"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state.s === "error") setState({ s: "idle" });
          }}
          aria-invalid={state.s === "error"}
          aria-describedby={`${fid}-msg`}
        />
        <input className="wl-hp" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden />
        <button type="submit" className="wl-btn" disabled={state.s === "sending"}>
          <span>{state.s === "sending" ? "Joining" : "Join the waitlist"}</span>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <p id={`${fid}-msg`} className="wl-msg" aria-live="polite">
        {state.s === "error" ? state.msg : "One email when it's playable. No spam, ever."}
      </p>
    </form>
  );
}
