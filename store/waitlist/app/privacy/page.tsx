import type { Metadata } from "next";
import Link from "next/link";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: "Waitlist privacy",
  description: `How ${config.legalEntity} uses your email address on the ${config.brandName} waitlist.`,
  alternates: { canonical: "/privacy" },
};

// Placeholder summary until the full notice (content/policies/privacy.md, draft) is published on the storefront.
// Once it is, set NEXT_PUBLIC_PRIVACY_URL to that page and this route is no longer linked.
export default function Privacy() {
  return (
    <main className="page">
      <div className="wrap prose">
        <p className="eyebrow"><Link href="/">← {config.brandName}</Link></p>
        <h1>Waitlist privacy</h1>
        <p className="fine">Summary for the waitlist. Our full privacy notice will be published before the shop opens.</p>

        <h2>Who we are</h2>
        <p>
          {config.brandName} is a trading name of {config.legalEntity}, which runs several wellness brands.{" "}
          {config.legalEntity} is the controller of your data.
        </p>

        <h2>What we collect and why</h2>
        <ul>
          <li>Your email address, to send you the emails you asked for: the launch of {config.brandName}, new products and offers.</li>
          <li>The consent wording you agreed to and when, so we can show we have your permission.</li>
          <li>Which part of the page you signed up from and any campaign label in the link you followed (for example “instagram”), so we know which channels work. These are labels, not personal details.</li>
        </ul>
        <p>Our legal basis is your consent. We don’t use tracking pixels on this page and we don’t sell your data.</p>

        <h2>Who handles it</h2>
        <p>
          Your email is stored in our database (Supabase) and, if we use it to send emails, in our email service
          (Klaviyo, based in the US, with UK transfer safeguards in place). They process it for us under contract.
        </p>

        <h2>How long we keep it</h2>
        <p>Until you unsubscribe or ask us to delete it. If you never buy and never open our emails, we delete it after 2 years.</p>

        <h2>Your rights</h2>
        <p>
          Unsubscribe any time from the link in any email. You can also ask to see, correct or delete your data, and you
          can complain to the Information Commissioner’s Office (ico.org.uk).
        </p>
      </div>
    </main>
  );
}
