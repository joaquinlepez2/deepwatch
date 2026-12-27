import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
const manifest = JSON.parse(readFileSync(join(import.meta.dirname, "../src/manifest.json"), "utf8"));
const sites = ["*://www.youtube.com/*", "*://m.youtube.com/*"];

test("permissions are only storage, scripting and the two sites", () => {
  assert.deepEqual(manifest.permissions, ["storage", "scripting"]);
  assert.deepEqual(manifest.host_permissions, sites);
  assert.equal(manifest.optional_permissions, undefined);
  for (const script of manifest.content_scripts) assert.deepEqual(script.matches, sites);
});

test("INS-02 CA3 and CA4: no data collection and a fixed identifier", () => {
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, { required: ["none"] });
  assert.equal(manifest.browser_specific_settings.gecko.id, "deepwatch@deepwatch.invalid");
});
