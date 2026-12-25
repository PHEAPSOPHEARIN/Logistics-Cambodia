import { describe, expect, it } from "vitest";
import { type FieldSpec, toFormValues, toRequestBody } from "./form";

const fields: FieldSpec[] = [
  { name: "name", required: true },
  { name: "address" },
  { name: "lat", type: "number", nullable: true },
  { name: "pricing.base", type: "number" },
  { name: "hub", type: "checkbox" },
];

describe("form mapping", () => {
  it("reads nested and missing values", () => {
    expect(toFormValues(fields, { name: "A", pricing: { base: 0 }, hub: true })).toEqual({
      name: "A",
      address: "",
      lat: "",
      "pricing.base": "0",
      hub: true,
    });
  });
  it("omits, nulls and nests on create", () => {
    const values = { name: "", address: "", lat: "", "pricing.base": "2.5", hub: false };
    expect(toRequestBody(fields, values, false)).toEqual({ name: "", lat: null, pricing: { base: 2.5 }, hub: false });
  });
  it("sends emptied text on edit so it can be cleared", () => {
    const values = { name: "A", address: "", lat: "1", "pricing.base": "", hub: true };
    expect(toRequestBody(fields, values, true)).toEqual({ name: "A", address: "", lat: 1, hub: true });
  });
});
