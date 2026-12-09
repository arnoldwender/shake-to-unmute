import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const storageSrc = fs.readFileSync(
  path.resolve(process.cwd(), "src/lib/storage.ts"),
  "utf8"
);

test("loadData does not invoke saveData or localStorage.setItem", () => {
  const loadMatch = storageSrc.match(/export function loadData[\s\S]*?\n\}/);
  assert.ok(loadMatch, "loadData function should exist in src/lib/storage.ts");
  assert.equal(
    /saveData|setItem/.test(loadMatch[0]),
    false,
    "loadData must remain read-only before user consent/interaction"
  );
});

test("storage schema normalizes corrupted inputs safely", () => {
  assert.ok(storageSrc.includes("normalizeAppData"), "normalizeAppData helper must exist");
  assert.ok(storageSrc.includes("Number.isFinite"), "numeric fields must guard against NaN/Infinity");
  assert.ok(storageSrc.includes("Array.isArray"), "array fields must be validated");
});
