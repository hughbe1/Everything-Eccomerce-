// Run: npm test  (Node's built-in test runner with type stripping; no extra dependencies)
import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateDelivery } from "../components/product/delivery.ts";

const arrival = (iso: string) => estimateDelivery(new Date(iso), 14, 2).arrival.toISOString().slice(0, 10);

test("weekday before the 2pm cut-off dispatches today", () => {
  assert.equal(arrival("2026-12-08T10:00:00Z"), "2026-12-10"); // Tue → Thu
});

test("Saturday dispatches Monday", () => {
  assert.equal(arrival("2026-12-05T10:00:00Z"), "2026-12-09");
});

test("Christmas: skips 25 Dec, the weekend and the 28 Dec substitute bank holiday", () => {
  assert.equal(arrival("2026-12-23T10:00:00Z"), "2026-12-29"); // dispatch Wed 23 → Thu 24, Tue 29
  assert.equal(arrival("2026-12-24T15:00:00Z"), "2026-12-31"); // after cut-off: dispatch Tue 29 → Thu 31
});

test("Easter 2027: skips Good Friday and Easter Monday", () => {
  assert.equal(arrival("2027-03-25T09:00:00Z"), "2027-03-31"); // dispatch Thu 25 → Tue 30, Wed 31
});

test("cut-off uses UK time in summer (BST)", () => {
  // 13:30 UTC = 14:30 BST: after the cut-off, so dispatch is the next working day.
  assert.equal(arrival("2027-06-08T13:30:00Z"), "2027-06-11");
});
