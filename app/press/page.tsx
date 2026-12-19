import type { Metadata } from "next";
import Link from "next/link";
import { Doc } from "../bambai/Doc";
import { FOUNDER, GAME, SCREENSHOTS, STUDIO } from "../studio";

const title = "Bambai press kit · Insyd Studios";
const description =
  "Press kit for Bambai, the open-world Mumbai game built solo by 20-year-old Ishan Gupta of Insyd Studios: bio, story, fact sheet, quotes, gameplay clips, screenshots, photo and logo.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/press" },
  openGraph: { url: "/press", title, description, images: ["/bambai/img/og.jpg"] },
};

const INSTAGRAM = "https://www.instagram.com/insydstudios";

const NUMBERS = [
  { value: "4.3M+", label: "views in 30 days on Instagram" },
  { value: "1,400+", label: "waitlist sign-ups" },
  { value: "1", label: "developer" },
  { value: "5", label: "weeks to the first playable" },
];

const SHEET = [
  ["Game", "Bambai, an open-world action game set in Mumbai"],
  ["Studio", `${STUDIO.name} (founder: ${FOUNDER.name})`],
  ["Engine", GAME.engine],
  ["Team", "Solo developer"],
  ["Funding", "Self-funded, no outside investment"],
  ["Started", "October 2026"],
  ["Built in", "About 5 weeks to the first playable South Mumbai"],
  ["Views", "4.3M+ in 30 days on Instagram"],
  ["Waitlist", "1,400+ sign-ups"],
  ["Platforms", "PC first. PlayStation and Xbox planned"],
  ["Trailer", "January 2027"],
  ["Founder", "Ishan Gupta, 20, Delhi. BCA, Jaypee Institute of Information Technology (2026)"],
  ["Press contact", STUDIO.email],
];

const QUOTES = [
  "People kept commenting that it's AI. Honestly, that's the best compliment I could get. Every street in it, I built.",
  "Mumbai deserves its own open world. I didn't want to wait for a big studio to make it, so I started.",
];

const CLIPS = [
  { src: "/bambai/video/gameplay.mp4", name: "Full gameplay reel", spec: "2:30 · 1080p 60fps · 49 MB" },
  { src: "/bambai/video/chawl-reel.mp4", name: "Chawl interior", spec: "0:35 · 900p · 10 MB" },
  { src: "/bambai/video/city.mp4", name: "Helicopter over South Mumbai", spec: "0:10 · 720p · 3 MB" },
  { src: "/bambai/video/taj.mp4", name: "Helicopter past the Taj", spec: "0:10 · 720p · 3 MB" },
  { src: "/bambai/video/gateway.mp4", name: "On foot near the Gateway", spec: "0:10 · 720p · 3 MB" },
  { src: "/bambai/video/street.mp4", name: "Street run", spec: "0:09 · 720p · 2 MB" },
];

const SHOTS = [
  ...SCREENSHOTS,
  { src: "/bambai/img/gateway.jpg", alt: "The Gateway of India" },
  { src: "/bambai/img/city.jpg", alt: "South Mumbai from the air" },
];

const LOGOS = [
  { src: "/press/insyd-logo-512.png", name: "Logo, square PNG", light: true },
  { src: "/images/insyd-blacklogo.png", name: "Wordmark, black PNG", light: true },
  { src: "/images/insyd-logo.png", name: "Wordmark, white PNG", light: false },
];

export default function Press() {
  return (
    <Doc>
      <section className="bwrap doc-hero">
        <p className="doc-eyebrow">Insyd Studios · Press kit</p>
        <h1 className="bh2">
          Bambai<span className="taxi">.</span>
        </h1>
        <p className="blede">
          An open-world game set in Mumbai, built by one 20-year-old. Everything you need to write about it is on this
          page, free to use with credit to {STUDIO.name}.
        </p>
      </section>

      <section className="bwrap doc-facts" aria-label="Bambai in numbers">
        {NUMBERS.map((f) => (
          <div key={f.label}>
            <strong>{f.value}</strong>
            <span>{f.label}</span>
          </div>
        ))}
      </section>

      <section className="bwrap doc-founder" aria-labelledby="bio-h">
        <img src={FOUNDER.photo} alt="Ishan Gupta, founder of Insyd Studios" width={622} height={697} />
        <div>
          <h2 id="bio-h" className="doc-h">
            Bio
          </h2>
          <p>Ishan Gupta is a 20-year-old developer from Delhi and the founder of Insyd Studios.</p>
          <p>
            A BCA graduate with no formal game-dev training, he spent college shipping software for startups, and still
            works as a full-stack engineer.
          </p>
          <p>He is building Bambai, a photorealistic open-world game set in Mumbai, alone in Unreal Engine 5.</p>
          <p>
            <Link href="/about">More about Ishan</Link>
          </p>
        </div>
      </section>

      <section className="bwrap doc-two" aria-labelledby="sheet-h">
        <div>
          <h2 id="sheet-h" className="doc-h">
            Fact sheet
          </h2>
          <dl className="doc-sheet">
            {SHEET.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{k === "Press contact" ? <a href={`mailto:${v}`}>{v}</a> : v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="doc-h">The story</h2>
          <p>
            Two years ago, Ishan was a BCA student with no real plan. He landed his first internship in first year, then
            another, then freelance projects, and eventually a full-stack engineering role at a VC-backed startup, where
            he built their apps himself.
          </p>
          <p>
            But he had always wanted to make video games. In October 2026, he opened Unreal Engine and started
            rebuilding South Mumbai from scratch: Marine Drive, the chawls, the auto-rickshaws, the street life. He
            builds the city himself, street by street, from the real map. In about five weeks he had a playable
            version.
          </p>
          <p>
            When he posted the gameplay on{" "}
            <a href={GAME.reel} target="_blank" rel="noreferrer">
              Instagram
            </a>
            , it looked so real that viewers argued it was AI-generated footage. It isn&apos;t. The clips crossed 4.3
            million views in 30 days.
          </p>
          <p>
            Bambai is self-funded. There&apos;s no team and no outside investment. The first trailer is planned for
            January 2027.
          </p>
        </div>
      </section>

      <section className="bwrap doc-block" aria-labelledby="quotes-h">
        <h2 id="quotes-h" className="doc-h">
          Quotes
        </h2>
        <div className="doc-quotes">
          {QUOTES.map((q) => (
            <figure key={q}>
              <blockquote>{q}</blockquote>
              <figcaption>{FOUNDER.name}, founder of {STUDIO.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="bwrap doc-block" aria-labelledby="video-h">
        <h2 id="video-h" className="doc-h">
          Gameplay clips
        </h2>
        <p className="doc-note">Captured in game, work in progress. MP4, free to embed or cut with credit.</p>
        <video className="doc-video" src="/bambai/video/gameplay.mp4" poster="/bambai/img/gameplay-poster.jpg" controls playsInline preload="none" />
        <ul className="doc-dl">
          {CLIPS.map((c) => (
            <li key={c.src}>
              <a href={c.src} download>
                <strong>{c.name}</strong>
                <span>{c.spec}</span>
                <em>Download</em>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="bwrap doc-block" aria-labelledby="shots-h">
        <h2 id="shots-h" className="doc-h">
          Screenshots
        </h2>
        <p className="doc-note">Captured in game, work in progress. Click any image for the full size.</p>
        <div className="doc-shots">
          {SHOTS.map((s) => (
            <a key={s.src} href={s.src} target="_blank" rel="noreferrer">
              <img src={s.src} alt={s.alt} width={1600} height={898} loading="lazy" />
            </a>
          ))}
        </div>
      </section>

      <section className="bwrap doc-block" aria-labelledby="logo-h">
        <h2 id="logo-h" className="doc-h">
          Photo and logo
        </h2>
        <div className="doc-assets">
          <a href={FOUNDER.photo} download>
            <img src={FOUNDER.photo} alt="Ishan Gupta, founder of Insyd Studios" width={622} height={697} />
            <span>Ishan Gupta, founder</span>
          </a>
          {LOGOS.map((l) => (
            <a key={l.src} href={l.src} download>
              <img className={l.light ? "doc-logo" : "doc-logo doc-logo-dark"} src={l.src} alt={`Insyd Studios: ${l.name}`} />
              <span>{l.name}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="bwrap doc-block">
        <h2 className="doc-h">Contact</h2>
        <p className="blede">
          {FOUNDER.name} · <a href={`mailto:${STUDIO.email}`}>{STUDIO.email}</a>
          <br />
          Instagram:{" "}
          <a href="https://www.instagram.com/buildwishan" target="_blank" rel="noreferrer">
            @buildwishan
          </a>{" "}
          ·{" "}
          <a href={INSTAGRAM} target="_blank" rel="noreferrer">
            @insydstudios
          </a>
        </p>
        <p className="doc-note doc-note-below">For interviews, early builds or more footage, write to the address above.</p>
      </section>
    </Doc>
  );
}
