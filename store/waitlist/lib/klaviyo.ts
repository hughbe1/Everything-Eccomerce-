import "server-only";

/**
 * Optional: adds the email to a Klaviyo list with marketing consent, only when KLAVIYO_API_KEY and
 * KLAVIYO_LIST_ID are set. Uses the "bulk subscribe profiles" job (API revision below; re-verify on
 * developers.klaviyo.com before go-live, noted 2026-12-06). Failure never blocks the sign-up.
 */
const REVISION = "2024-10-15";

export async function syncToKlaviyo(email: string, consentedAt: string): Promise<boolean> {
  const key = process.env.KLAVIYO_API_KEY;
  const listId = process.env.KLAVIYO_LIST_ID;
  if (!key || !listId) return false;

  const res = await fetch("https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs", {
    method: "POST",
    headers: {
      Authorization: `Klaviyo-API-Key ${key}`,
      revision: REVISION,
      "Content-Type": "application/vnd.api+json",
      Accept: "application/vnd.api+json",
    },
    body: JSON.stringify({
      data: {
        type: "profile-subscription-bulk-create-job",
        attributes: {
          custom_source: "Waitlist page",
          profiles: {
            data: [
              {
                type: "profile",
                attributes: {
                  email,
                  subscriptions: { email: { marketing: { consent: "SUBSCRIBED", consented_at: consentedAt } } },
                },
              },
            ],
          },
        },
        relationships: { list: { data: { type: "list", id: listId } } },
      },
    }),
    cache: "no-store",
  });
  if (!res.ok) console.warn("[waitlist] Klaviyo sync failed", res.status);
  return res.ok;
}
