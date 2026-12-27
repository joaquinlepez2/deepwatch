import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { classify, filterItems } from "../src/filters.ts";
import { addVideos, freshHome, gridOf, isValidList, renewsAt, tokenOf } from "../src/home.ts";
import { appended } from "../src/paging.ts";
import { type Length, limitRelated, readLengths } from "../src/related.ts";
const fixture = (name: string) => JSON.parse(readFileSync(join(import.meta.dirname, `fixtures/${name}.json`), "utf8"));
const filtered = (name: string) => { const data = fixture(name); filterItems(data, { minimum: true }); return data; };
const card = (id: string, time = "1:00:00") => ({ richItemRenderer: { content: { videoRenderer: { videoId: id, lengthText: { simpleText: time } } } } });

test("OCI-01 CA1 and CA6: only videos, up to 25, none repeated, from the real home feed", () => {
  const list: unknown[] = [];
  const first = gridOf(filtered("desktop-home")).contents;
  assert.ok(tokenOf(first));
  addVideos(list, first);
  const only = list.length;
  assert.ok(only > 0);
  addVideos(list, first);
  assert.equal(list.length, only);
  addVideos(list, appended(filtered("desktop-home-continuation"))!);
  assert.ok(list.length > only && list.length <= 25);
  for (const item of list) assert.equal(classify(item).kind, "video");
  assert.equal(isValidList(list), true);
  addVideos(list, Array.from({ length: 40 }, (_, i) => card("x" + i)));
  assert.equal(list.length, 25);
});

test("the list stored in PT-4 is valid, and what a page could forge is not", () => {
  assert.equal(isValidList(fixture("desktop-home-items")), true);
  const many = Array.from({ length: 26 }, (_, i) => card("x" + i));
  for (const bad of [null, [], "x", many, [card("a"), card("a")], [card("a", "0:30")], [{ richItemRenderer: {} }], [card("a"), 3]]) assert.equal(isValidList(bad), false);
});

test("OCI-02 CA1 and CA2: a list lasts 6 hours", () => {
  const saved = { at: 1e12, items: [card("a")] }, hour = 3_600_000;
  assert.equal(freshHome(saved, 1e12 + 6 * hour - 1), saved);
  assert.equal(freshHome(saved, 1e12 + 6 * hour), null);
  assert.equal(renewsAt(saved), 1e12 + 6 * hour);
  for (const bad of [undefined, {}, { at: 1e12, items: [] }, { at: 1e12 + 5, items: [card("a")] }]) assert.equal(freshHome(bad, 1e12), null);
});

for (const name of ["desktop-watch", "mobile-watch"]) {
  const parts = (data: any) => {
    const w = data.contents.twoColumnWatchNextResults ?? data.contents.singleColumnWatchNextResults;
    const lists = w.secondaryResults?.secondaryResults.results ?? w.results.results.contents.filter((c: any) => c.itemSectionRenderer?.sectionIdentifier === "related-items");
    return { w, related: lists.flatMap((s: any) => s.itemSectionRenderer?.contents ?? [s]), main: w.results.results.contents.length, overlay: data.playerOverlays.playerOverlayRenderer };
  };
  const current = (data: any) => data.currentVideoEndpoint.watchEndpoint.videoId;

  test(`OCI-03 CA1 and OCI-04 CA1, ${name}: at most 5 related videos, and the first one plays next`, () => {
    const data = filtered(name), before = parts(data);
    limitRelated(data, new Map());
    const { w, related, overlay } = parts(data);
    assert.ok(related.length > 0 && related.length <= 5);
    assert.equal(related.length, Math.min(5, before.related.filter((i: any) => classify(i).kind === "video").length));
    const first = classify(related[0]) as { id: string };
    const next = JSON.stringify([w.autoplay, overlay.autoplay]);
    assert.deepEqual([...new Set([...next.matchAll(/video\d{6}/g)].map(([id]) => id))], [first.id]);
    assert.doesNotMatch(JSON.stringify(related), /continuationItemRenderer/);
  });

  test(`OCI-03 CA3 and OCI-04 CA2, ${name}: a short video has no related ones and nothing plays next`, () => {
    const data = filtered(name), id = current(data);
    limitRelated(data, new Map<string, Length>([[id, { seconds: 1199, live: false }]]));
    const { w, related, overlay, main } = parts(data);
    assert.equal(related.length, 0);
    assert.equal(w.autoplay ?? overlay.autoplay, undefined);
    assert.ok(main > 0);
    for (const length of [{ seconds: 1200, live: false }, { seconds: 0, live: true }]) {
      const other = filtered(name);
      limitRelated(other, new Map([[id, length]]));
      assert.ok(parts(other).related.length > 0);
    }
  });

  test(`OCI-04 CA3, ${name}: inside a playlist the next element does not change`, () => {
    const data = filtered(name), { w } = parts(data);
    w.playlist = {};
    const before = JSON.stringify(w.autoplay);
    limitRelated(data, new Map());
    assert.equal(JSON.stringify(w.autoplay), before);
  });
}

test("durations come from the player data", () => {
  const found = new Map<string, Length>();
  readLengths([{ playerResponse: { videoDetails: { videoId: "a", lengthSeconds: "635" } } }, { videoDetails: { videoId: "b", lengthSeconds: "0", isLive: true } }], found);
  assert.deepEqual([...found], [["a", { seconds: 635, live: false }], ["b", { seconds: 0, live: true }]]);
});
