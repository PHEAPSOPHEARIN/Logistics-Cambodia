export type FieldValue = string | boolean | string[];

export interface FieldSpec {
  /** Dots nest: "customPricing.base_rate" */
  name: string;
  type?: "text" | "number" | "password" | "textarea" | "select" | "checkbox" | "multiselect";
  /** An empty value is sent as null, which clears it. */
  nullable?: boolean;
  required?: boolean;
}

const read = (source: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown> | null | undefined)?.[key], source);

export function toFormValues(fields: FieldSpec[], source: object): Record<string, FieldValue> {
  return Object.fromEntries(
    fields.map(({ name, type }) => {
      const value = read(source, name);
      if (type === "checkbox") return [name, Boolean(value)];
      if (type === "multiselect") return [name, Array.isArray(value) ? value.map(String) : []];
      return [name, value === null || value === undefined ? "" : String(value)];
    }),
  );
}

export function toRequestBody(fields: FieldSpec[], values: Record<string, FieldValue>, editing: boolean) {
  const body: Record<string, unknown> = {};
  for (const { name, type = "text", nullable, required } of fields) {
    let value: unknown = values[name];
    if (value === "") {
      if (nullable) value = null;
      // Sent on edit so a text field can be cleared; otherwise left out unless required.
      else if (!required && !(editing && (type === "text" || type === "textarea"))) continue;
    } else if (type === "number") value = Number(value);

    const keys = name.split(".");
    let target = body;
    for (const key of keys.slice(0, -1)) target = (target[key] ??= {}) as Record<string, unknown>;
    target[keys.at(-1)!] = value;
  }
  return body;
}
