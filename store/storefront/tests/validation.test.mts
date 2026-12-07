import { test } from "node:test";
import assert from "node:assert/strict";
import { countryForPostcode, postcodeError } from "../lib/payments/validation.ts";

test("Jersey, Guernsey and Isle of Man postcodes are accepted (D-026)", () => {
  for (const pc of ["JE2 3AB", "GY1 1AA", "IM1 1AA", "je23ab"]) assert.equal(postcodeError(pc), undefined, pc);
  assert.equal(countryForPostcode("JE2 3AB").code, "je");
  assert.equal(countryForPostcode("GY1 1AA").code, "gg");
  assert.equal(countryForPostcode("IM1 1AA").code, "im");
});

test("GB and Northern Ireland postcodes map to gb", () => {
  assert.equal(countryForPostcode("SW1A 1AA").code, "gb");
  assert.equal(countryForPostcode("BT1 1AA").code, "gb");
});

test("non-UK shapes are refused", () => {
  assert.ok(postcodeError("12345"));
  assert.ok(postcodeError(""));
});
