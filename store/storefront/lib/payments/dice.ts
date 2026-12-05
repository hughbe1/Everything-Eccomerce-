// PREVIEW ONLY. Stands in for the payments agent's future endpoint:
//   GET /store/dice/:order_id  ->  { order_id, roll, won, created_at, refund_amount, status }
// The real roll is made once per paid order on the backend with crypto random numbers and stored
// on the order; this storefront only ever displays it. Until that API exists this mock derives a
// stable number from the order id (so a refresh can't "re-roll") and nothing is refunded.
// To switch over: replace the body of getDiceRoll with a fetch to the backend (with the buyer's
// order token or email, as the endpoint requires) and set `preview: false`.
import { createHash } from "node:crypto";

export type DiceRollStatus = "no_win" | "refund_pending" | "refunded";

/** Shape of the future GET /store/dice/:order_id response. Amounts in pence. */
export type DiceRoll = {
  order_id: string;
  roll: 1 | 2 | 3 | 4 | 5 | 6;
  won: boolean;
  created_at: string;
  refund_amount: number | null;
  status: DiceRollStatus;
};

export type DiceRollResult = { preview: boolean; roll: DiceRoll };

export async function getDiceRoll(orderId: string, opts: { itemTotalPence: number }): Promise<DiceRollResult> {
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
