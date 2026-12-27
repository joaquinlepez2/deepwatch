import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { filterItems } from "../src/filters.ts";
import { type Batch, gatherBatches, hasLoadMore, isEmpty, scrollTokens, toBatch } from "../src/paging.ts";
const fixture = (name: string) => JSON.parse(readFileSync(join(import.meta.dirname, `fixtures/${name}.json`), "utf8"));

test("FIL-03 CA1 and CA5: where more is offered", () => {
  for (const path of ["/results?search_query=x", "/@channel/videos", "/feed/subscriptions", "/feed/history", "/playlist?list=PLx"]) assert.equal(hasLoadMore(path), true, path);
  for (const path of ["/", "/?x=1", "/watch?v=x", "/shorts/x"]) assert.equal(hasLoadMore(path), false, path);
});

test("in real pages only the end of the list waits, not the panels", () => {
  for (const name of ["desktop-search", "desktop-search-continuation", "desktop-channel-videos", "mobile-search", "mobile-channel-videos"]) assert.equal(scrollTokens(fixture(name)).length, 1, name);
  assert.equal(scrollTokens(fixture("desktop-channel-home")).length, 0);
});

test("a batch without removed videos, such as posts, is not empty", () => {
  const batch = (tooShort: number, kept: number) => toBatch({}, [], { shorts: 0, tooShort, unknownDuration: 0, kept });
  assert.deepEqual([batch(0, 0), batch(5, 0), batch(5, 1)].map(isEmpty), [false, true, false]);
});

const more = (n: number) => ({ continuationItemRenderer: { token: n } });
const batch = (n: number, kept: number, { removed = 10, last = false } = {}): Batch => ({
  data: { onResponseReceivedCommands: [{ appendContinuationItemsAction: { continuationItems: [`items ${n}`, ...(last ? [] : [more(n + 1)])] } }],
    frameworkUpdates: { entityBatchUpdate: { mutations: [n] } } },
  tokens: last ? [] : [String(n + 1)], kept, removed,
});
const run = async (first: Batch, answer: (n: number) => Batch | null) => {
  const asked: number[] = [];
  const all = await gatherBatches(first, async (t) => { asked.push(Number(t)); return answer(Number(t)); });
  return { asked, all, items: all.data.onResponseReceivedCommands[0].appendContinuationItemsAction.continuationItems };
};

test("FIL-03 CA2: a click gathers about 5 videos in one list, in order", async () => {
  assert.deepEqual((await run(batch(1, 5), () => batch(9, 9))).asked, []);
  const { asked, all, items } = await run(batch(1, 1), (n) => batch(n, 2));
  assert.deepEqual(asked, [2, 3]);
  assert.equal(all.kept, 5);
  assert.deepEqual(items, ["items 1", "items 2", "items 3", more(4)]);
  assert.deepEqual(all.data.frameworkUpdates.entityBatchUpdate.mutations, [1, 2, 3]);
});

test("FIL-03 CA3 and CA4: limits of a click", async () => {
  const empty = await run(batch(1, 0), (n) => batch(n, 0));
  assert.deepEqual(empty.asked, [2, 3, 4]);
  assert.equal(isEmpty(empty.all), true);
  assert.deepEqual(empty.items.at(-1), more(5));
  const end = await run(batch(1, 1), (n) => batch(n, 0, { last: true }));
  assert.deepEqual([end.asked, end.items], [[2], ["items 1", "items 2"]]);
  assert.deepEqual((await run(batch(1, 1), () => null)).items, ["items 1", more(2)]);
  const failed = await gatherBatches(batch(1, 1), () => Promise.reject(new Error("network")));
  assert.equal(failed.kept, 1);
  // A batch with nothing to remove does not end the search.
  assert.deepEqual((await run(batch(1, 0), (n) => batch(n, 1, { removed: 0 }))).asked, [2, 3, 4]);
  // Nothing was removed: a short list is just short, as in the history or in study mode.
  assert.deepEqual((await run(batch(1, 1, { removed: 0 }), () => batch(9, 9))).asked, []);
});

test("two real batches are joined", async () => {
  const load = (name: string) => { const data = fixture(name); return toBatch(data, ["x"], filterItems(data, { minimum: true })); };
  const first = load("desktop-search-continuation"), second = load("desktop-search-continuation");
  assert.ok(first.kept < 5);
  const all = await gatherBatches(first, async () => second);
  assert.equal(all.kept, first.kept + second.kept);
  assert.equal(filterItems(all.data, { minimum: true }).kept, all.kept);
});
