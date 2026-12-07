import { formatPrice } from "@/lib/money";
import type { DiceRollResult } from "@/lib/payments/dice";
import styles from "./checkout.module.css";

// Pip positions on a 3 × 3 grid (0..8, row by row).
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function DiceReveal({ result }: { result: DiceRollResult }) {
  if (!result.roll) {
    return (
      <section className={styles.dice} aria-labelledby="dice-title">
        <p className="eyebrow">Your dice roll</p>
        <h2 id="dice-title">Your roll is on its way.</h2>
        <p className={styles.sub}>We roll once your payment has fully cleared. The result will be in your confirmation email.</p>
      </section>
    );
  }
  const { roll, preview } = result;
  return (
    <section className={styles.dice} aria-labelledby="dice-title">
      {preview && (
        <p className={styles.previewBadge}>
          Preview only: this roll is a placeholder. It is not your real result and nothing will be refunded from it.
        </p>
      )}
      <div className={styles.diceRow}>
        <div className={styles.die} role="img" aria-label={`Dice showing ${roll.roll}`}>
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className={PIPS[roll.roll].includes(i) ? styles.pip : undefined} />
          ))}
        </div>
        <div>
          <p className="eyebrow">Your dice roll</p>
          <h2 id="dice-title">{roll.won ? "You rolled a 6. Your items are on us." : `You rolled a ${roll.roll}.`}</h2>
          <p className={styles.sub}>
            {roll.won
              ? `We'll refund ${formatPrice(roll.refund_amount ?? 0)} (the price of your items, not paid delivery) to your original payment method within 3 working days.`
              : "Not a 6 this time. Every order gets one roll, made by our server after payment."}
          </p>
        </div>
      </div>
      {preview && (
        <p className={styles.sub}>
          Real rolls are made once per paid order by our server and shown here when the dice service goes live.
        </p>
      )}
    </section>
  );
}
