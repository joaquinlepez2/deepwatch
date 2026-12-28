import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { removeDistractions } from "../src/distractions.ts";
import { filterItems } from "../src/filters.ts";
import { gridOf } from "../src/home.ts";
import { limitRelated } from "../src/related.ts";
import { emptyHome, isBlockedInStudy, removeShelves } from "../src/study.ts";
const fixture = (name: string) => JSON.parse(readFileSync(join(import.meta.dirname, `fixtures/${name}.json`), "utf8"));

test("EST-01 CA1: the real home feed is left empty", () => {
  const data = fixture("desktop-home");
  emptyHome(data);
  assert.deepEqual(gridOf(data), { ...gridOf(data), contents: [] });
  assert.equal(gridOf(data).header, undefined);
  emptyHome({});
});

test("EST-01 CA2 and CA3: a real search keeps every video and loses Shorts", () => {
  const data = fixture("desktop-search");
  removeShelves(data);
  const count = filterItems(data, { minimum: false });
  assert.deepEqual([count.kept, count.shorts], [18, 0]);
  assert.match(JSON.stringify(data), /continuationItemRenderer/);
});

test("EST-01 CA4: blocks that do not answer the search go", () => {
  const video = { videoRenderer: { videoId: "a" } }, channel = { channelRenderer: {} };
  const data = [{ itemSectionRenderer: { contents: [video, { shelfRenderer: {} }, { horizontalCardListRenderer: {} }, channel] } }];
  removeShelves(data);
  assert.deepEqual(data, [{ itemSectionRenderer: { contents: [video, channel] } }]);
});

test("EST-02: no related videos and nothing plays next, except inside a playlist", () => {
  const data = fixture("desktop-watch"), list = fixture("desktop-watch");
  limitRelated(data, new Map(), 0);
  const watch = data.contents.twoColumnWatchNextResults;
  assert.deepEqual(watch.secondaryResults.secondaryResults.results, []);
  assert.equal(watch.autoplay, undefined);
  list.contents.twoColumnWatchNextResults.playlist = {};
  limitRelated(list, new Map(), 0);
  assert.ok(list.contents.twoColumnWatchNextResults.autoplay);
});

test("EST-03: blocked pages, and the menu only in study mode", () => {
  for (const path of ["/feed/subscriptions", "/feed/trending", "/feed/explore"]) assert.equal(isBlockedInStudy(path), true, path);
  for (const path of ["/feed/history", "/feed/you", "/playlist", "/@channel", "/"]) assert.equal(isBlockedInStudy(path), false, path);
  const menu = () => [{ guideEntryRenderer: { navigationEndpoint: { commandMetadata: { webCommandMetadata: { url: "/feed/subscriptions" } } } } }];
  const leisure = menu(), study = menu();
  removeDistractions(leisure, "ocio");
  removeDistractions(study, "estudio");
  assert.deepEqual([leisure.length, study.length], [1, 0]);
});
