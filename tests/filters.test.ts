import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { classify, filterItems, parseDuration } from "../src/filters.ts";
const home = () => JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/desktop-home-items.json"), "utf8"));
const video = (time?: string) => ({ videoRenderer: { videoId: "video000001", ...(time && { lengthText: { simpleText: time } }) } });
const minimum = { minimum: true }, none = { minimum: false };

test("FIL-02 CA1: 19:59 is removed and 20:00 stays", () => {
  const data = { contents: [video("19:59"), video("20:00")] };
  assert.deepEqual(filterItems(data, minimum), { shorts: 0, tooShort: 1, unknownDuration: 0, kept: 1 });
  assert.deepEqual(data.contents, [video("20:00")]);
});

test("FIL-02 CA2: reads MM:SS and H:MM:SS", () => {
  assert.equal(parseDuration("20:00"), 1200);
  assert.equal(parseDuration("1:02:03"), 3723);
  for (const other of ["EN VIVO", "", undefined, "20", "1:2:3"]) assert.equal(parseDuration(other), null);
});

test("FIL-02 CA4 and CA6: unknown durations go only when there is a minimum", () => {
  const data = [video(), video("0:45")];
  assert.equal(filterItems(structuredClone(data), minimum).kept, 0);
  assert.equal(filterItems(data, none).kept, 2);
});

test("FIL-01 CA1 and CA3: every known Shorts format goes, a 45-second video stays", () => {
  const short = { shortsLockupViewModel: {} };
  const data = [
    short, { reelShelfRenderer: {} }, { richItemRenderer: { content: short } }, { gridShelfViewModel: { contents: [short, short] } },
    { richSectionRenderer: { content: { richShelfRenderer: { icon: { iconType: "YOUTUBE_SHORTS_BRAND_24" } } } } },
    { itemSectionRenderer: { contents: [short, video("0:45")] } }, { richSectionRenderer: { content: { gridShelfViewModel: { contents: [short] } } } },
  ];
  assert.equal(filterItems(data, none).shorts, 7);
  assert.deepEqual(data, [{ itemSectionRenderer: { contents: [video("0:45")] } }]);
});

test("real home cards are recognised and all last 20 minutes or more", () => {
  const items = home();
  assert.equal(items.length, 25);
  for (const item of items) assert.equal(classify(item).kind, "video");
  assert.equal(filterItems(items, minimum).kept, 25);
});

test("the live badge of a channel avatar does not give the video a duration or a pass", () => {
  const item = home().find((i: unknown) => JSON.stringify(i).includes("EN VIVO"));
  assert.ok(item);
  item.richItemRenderer.content.lockupViewModel.contentImage.thumbnailViewModel.overlays = [];
  assert.equal(filterItems([item], minimum).unknownDuration, 1);
});
