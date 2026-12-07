"use client";

import { useId, useState, type FormEvent } from "react";
import { config, consentText } from "@/lib/config";
import { UTM_KEYS, type Source, type Utm } from "@/lib/validate";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; message: string };

/** Campaign labels from the page URL (e.g. ?utm_source=tiktok) so sign-ups can be counted by channel. */
function readUtm(): Utm {
  const params = new URLSearchParams(window.location.search);
  const utm: Utm = {};
  for (const key of UTM_KEYS) {
    const v = params.get(key);
    if (v) utm[key] = v;
  }
  return utm;
}

export function WaitlistForm({ source }: { source: Source }) {
  const id = useId();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [startedAt] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          consent: form.get("consent") === "yes",
          website: form.get("website"),
          source,
          utm: readUtm(),
          startedAt,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      setState(data.ok ? { kind: "done" } : { kind: "error", message: data.error ?? "Please try again." });
    } catch {
      setState({ kind: "error", message: "No connection. Please try again." });
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(config.siteUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (state.kind === "done") {
    return (
      <div className="wl" role="status">
        <div className="done">
          <h3>You’re on the list.</h3>
          <p>
            We’ll email you when {config.brandName} opens on {config.launchDate}. Unsubscribe any time from any email.
          </p>
          <p className="fine" style={{ color: "inherit", opacity: 0.8, marginTop: 10 }}>
            Know someone who’d like it?{" "}
            <button type="button" className="linkbtn" onClick={copyLink}>
              {copied ? "Link copied" : "Copy the link"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  const errorId = `${id}-msg`;
  return (
    <form className="wl" onSubmit={onSubmit} noValidate={false}>
      <div className="row">
        <label htmlFor={`${id}-email`} className="sr">
          Email address
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="Your email address"
          required
          maxLength={254}
          aria-describedby={errorId}
        />
        <button className="btn" type="submit" disabled={state.kind === "sending"}>
          {state.kind === "sending" ? "Joining…" : "Join the waitlist"}
        </button>
      </div>

      <label className="consent">
        <input type="checkbox" name="consent" value="yes" required />
        <span>
          {consentText}{" "}
          <a href={config.privacyUrl} target={config.privacyUrl.startsWith("http") ? "_blank" : undefined} rel="noopener">
            Privacy notice
          </a>
        </span>
      </label>

      {/* Honeypot: hidden from people and screen readers; bots tend to fill it. */}
      <div className="hp" aria-hidden="true">
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p id={errorId} className={`msg${state.kind === "error" ? " err" : ""}`} aria-live="polite">
        {state.kind === "error" ? state.message : ""}
      </p>
    </form>
  );
}
