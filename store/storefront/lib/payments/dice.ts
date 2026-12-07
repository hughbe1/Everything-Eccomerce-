// Dice roll for the thank-you page.
//
// The real roll belongs to the payments agent (A2): `GET /store/dice/:order_id` on the Medusa backend returns
//   { order_id, roll, won, created_at, refund_amount, status }
// A2's branch hasn't merged yet, so by default this returns a clearly labelled PREVIEW derived from the order id
// (stable, so a refresh can't "re-roll"; nothing is refunded). Set DICE_API=true once A2's route is live and the
// storefront reads the real roll instead. The roll is never made in the browser.
import "server-only";
import { createHash } from "node:crypto";
import { medusa, MedusaError } from "@/lib/medusa";

export type DiceRollStatus = "no_win" | "refund_pending" | "refunded";

/** Shape of GET /store/dice/:order_id. Amounts in pence here (converted from Medusa's pounds). */
export type DiceRoll = {
  order_id: string;
  roll: 1 | 2 | 3 | 4 | 5 | 6;
  won: boolean;
  created_at: string;
  refund_amount: number | null;
  status: DiceRollStatus;
};

export type DiceRollResult = { preview: boolean; roll: DiceRoll } | { preview: false; roll: null; pending: true };

export async function getDiceRoll(orderId: string, opts: { itemTotalPence: number }): Promise<DiceRollResult> {
  if (process.env.DICE_API === "true") {
    try {
      const res = await medusa<{ dice?: DiceRoll } & Partial<DiceRoll>>(`/store/dice/${encodeURIComponent(orderId)}`);
      const d = (res.dice ?? res) as DiceRoll;
      return {
        preview: false,
        roll: { ...d, refund_amount: d.refund_amount === null ? null : Math.round(Number(d.refund_amount) * 100) },
      };
    } catch (e) {
      // 404 = not rolled yet (payment still settling): show "your roll is on its way" instead of a number.
      if (e instanceof MedusaError && e.status === 404) return { preview: false, roll: null, pending: true };
      throw e;
    }
  }

  const digest = createHash("sha256").update(orderId).digest();
  const roll = ((digest[0] % 6) + 1) as DiceRoll["roll"];
  const won = roll === 6;
  return {
    preview: true,
    roll: {
      order_id: orderId,
      roll,
      won,
      created_at: new Date(0).toISOString(),
      // A 6 refunds the item total only; paid delivery is never refunded.
      refund_amount: won ? opts.itemTotalPence : null,
      status: won ? "refund_pending" : "no_win",
    },
  };
}
