import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { km } from "./i18n/km";
import { translate } from "./i18n/translate";

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(dir, entry.name)) : /\.tsx?$/.test(entry.name) ? [join(dir, entry.name)] : [],
  );

describe("translate", () => {
  it("uses Khmer, fills placeholders and falls back to the English text", () => {
    expect(translate("km", "Zone {zone}", { zone: 2 })).toBe("តំបន់ 2");
    expect(translate("en", "Zone {zone}", { zone: 2 })).toBe("Zone 2");
    expect(translate("km", "Phnom Penh")).toBe("Phnom Penh");
  });

  it("has Khmer for every literal passed to t()", () => {
    const missing = sources("src").flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)]
        .map((match) => JSON.parse(`"${match[1]}"`) as string)
        .filter((text) => !Object.hasOwn(km, text)),
    );
    expect(missing).toEqual([]);
  });
});
