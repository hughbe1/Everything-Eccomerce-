"use client";
// Cookie banner shown until the shopper chooses. Reject is as easy as accept (one click, same weight), nothing
// is pre-ticked, and no analytics or advertising tag loads before a choice (PECR, ICO guidance).
import Link from "next/link";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { setAdConsentAction } from "@/lib/actions/cart";
import { getConsent, onReopenConsent, saveConsent, subscribeConsent } from "@/lib/consent";

const noConsent = () => null;

export function ConsentBanner() {
  const consent = useSyncExternalStore(subscribeConsent, getConsent, noConsent);
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);
  const titleId = useId();

  useEffect(
    () =>
      onReopenConsent(() => {
        const c = getConsent();
        setAnalytics(c.analytics);
        setAdvertising(c.advertising);
        setChoosing(true);
        setOpen(true);
      }),
    [],
  );

  if (!consent || (consent.decided && !open)) return null;

  function decide(choice: { analytics: boolean; advertising: boolean }) {
    saveConsent(choice);
    setOpen(false);
    setChoosing(false);
    void setAdConsentAction(choice.advertising);
  }

  return (
    <section className="consent" role="region" aria-labelledby={titleId}>
      <div className="consent-inner">
        <h2 id={titleId}>Cookies</h2>
        <p>
          We use essential cookies to run the shop (your bag and checkout). With your permission we&rsquo;d also use
          analytics cookies to improve the site, and the Meta and TikTok pixels to measure our ads.{" "}
          <Link href="/policies/cookies">Cookie policy</Link>
        </p>
        {choosing && (
          <fieldset className="consent-choices">
            <legend className="sr-only">Choose cookies</legend>
            <label>
              <input type="checkbox" checked disabled /> Essential (always on)
            </label>
            <label>
              <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} /> Analytics
            </label>
            <label>
              <input type="checkbox" checked={advertising} onChange={(e) => setAdvertising(e.target.checked)} /> Advertising
              (Meta Pixel, TikTok Pixel)
            </label>
          </fieldset>
        )}
        <div className="consent-actions">
          {choosing ? (
            <button type="button" className="btn" onClick={() => decide({ analytics, advertising })}>
              Save choices
            </button>
          ) : (
            <>
              <button type="button" className="btn" onClick={() => decide({ analytics: true, advertising: true })}>
                Accept all
              </button>
              <button type="button" className="btn" onClick={() => decide({ analytics: false, advertising: false })}>
                Reject non-essential
              </button>
              <button type="button" className="btn ghost" onClick={() => setChoosing(true)}>
                Choose
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function CookieSettingsLink() {
  return (
    <button
      type="button"
      className="linklike"
      onClick={() => import("@/lib/consent").then((m) => m.reopenConsent())}
    >
      Cookie settings
    </button>
  );
}
