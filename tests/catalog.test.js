import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
const catalog = JSON.parse(readFileSync(new URL("../DONORS.json", import.meta.url), "utf8"));
test("all survey donors have unique repositories and immutable pins", () => {
  expect(catalog.schemaVersion).toBe(1);
  expect(catalog.donors.length).toBe(28);
  expect(new Set(catalog.donors.map(d => d.repository)).size).toBe(catalog.donors.length);
  for (const d of catalog.donors) expect(d.commit).toMatch(/^[a-f0-9]{40}$/);
});
test("survey cannot claim code admission", () => {
  for (const d of catalog.donors) {
    expect(["not-admitted", "reference-only"]).toContain(d.admission);
    if (d.licenseEvidence) {
      expect(d.licenseEvidence.blob).toMatch(/^[a-f0-9]{40}$/);
      expect(d.licenseEvidence.status).toBe("root-text-inspected");
    }
  }
  expect(catalog.donors.find(d => d.repository === "OpenRA/OpenRA").admission).toBe("reference-only");
});
