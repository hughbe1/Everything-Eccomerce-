"use client";
// One option (Colour, Pillow size) as a native radio group: fieldset + legend give the group its name,
// and arrow keys move between values for free. Inputs are visually hidden; the labels are styled.
import { useId } from "react";
import type { ProductOption } from "@/lib/catalog";
import styles from "./product.module.css";

// Swatch fills for colour values. Product data, not brand tokens; unknown colours fall back to a plain chip.
const SWATCHES: Record<string, string> = {
  Champagne: "#D8C7AE",
  Midnight: "#1E2A44",
  Mist: "#C9CDD1",
  Oat: "#D9CDB8",
};

export function OptionPicker({
  option,
  value,
  onChange,
}: {
  option: ProductOption;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const helpId = `${id}-help`;
  const isColour = option.values.every((v) => v in SWATCHES);

  return (
    <fieldset className={styles.opt} aria-describedby={option.help ? helpId : undefined}>
      <legend className={styles.optLabel}>
        <span>{option.title}</span>
        <span className={styles.optValue}>{value}</span>
      </legend>
      <div className={isColour ? styles.swatches : styles.seg}>
        {option.values.map((v) => (
          <label key={v} className={styles.choice}>
            <input
              className={styles.radio}
              type="radio"
              name={id}
              value={v}
              checked={v === value}
              onChange={() => onChange(v)}
            />
            {isColour ? (
              <span className={styles.sw} style={{ background: SWATCHES[v] }}>
                <span className={styles.srOnly}>{v}</span>
              </span>
            ) : (
              <span className={styles.segBtn}>{v}</span>
            )}
          </label>
        ))}
      </div>
      {option.help && (
        <p id={helpId} className={styles.help}>
          {option.help}
        </p>
      )}
    </fieldset>
  );
}
