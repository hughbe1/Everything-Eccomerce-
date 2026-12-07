"use client";
// Reads the clock on the client only: the server snapshot is null, so the static HTML never holds a stale date
// and hydration matches. The client snapshot is a plain string, so it is stable between renders.
import { useSyncExternalStore } from "react";
import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/money";
import { estimateDelivery, formatArrival, formatHour } from "./delivery";
import styles from "./product.module.css";

const noSubscribe = () => () => {};

function snapshot(): string {
  const { dispatchToday, arrival } = estimateDelivery(new Date(), brand.shipping.dispatchCutoffHour, brand.shipping.transitWorkingDays);
  return `${dispatchToday ? "1" : "0"}|${formatArrival(arrival, brand.locale)}`;
}

export function DeliveryEstimate({ pricePence }: { pricePence: number }) {
  const estimate = useSyncExternalStore(noSubscribe, snapshot, () => null);
  const { method, freeOverPence, flatPence, dispatchCutoffHour } = brand.shipping;
  const free = pricePence >= freeOverPence;

  let when: React.ReactNode = `Dispatched from the UK in ${brand.shipping.dispatchDays}.`;
  if (estimate) {
    const [today, arrival] = estimate.split("|");
    when = (
      <>
        Order {today === "1" ? `before ${formatHour(dispatchCutoffHour)} today` : "now"} for estimated delivery by{" "}
        <b>{arrival}</b>.
      </>
    );
  }

  return (
    <div className={styles.deliver}>
      <svg viewBox="0 0 18 18" aria-hidden="true">
        <path d="M1 5h10v8H1zM11 8h3l3 3v2h-6" />
        <circle cx="4.5" cy="14" r="1.5" />
        <circle cx="13.5" cy="14" r="1.5" />
      </svg>
      <span>
        {when}{" "}
        {free
          ? `Free ${method}.`
          : `${method}: ${formatPrice(flatPence)}, free on orders over ${formatPrice(freeOverPence)}.`}
      </span>
    </div>
  );
}
