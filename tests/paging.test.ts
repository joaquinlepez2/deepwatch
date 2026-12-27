import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { type Batch, hasLoadMore, isEmptyBatch, scrollTokens, skipEmptyBatches } from "../src/paging.ts";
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
  assert.equal(isEmptyBatch({ shorts: 0, tooShort: 0, unknownDuration: 0, kept: 0 }), false);
  assert.equal(isEmptyBatch({ shorts: 0, tooShort: 5, unknownDuration: 0, kept: 0 }), true);
  assert.equal(isEmptyBatch({ shorts: 3, tooShort: 5, unknownDuration: 0, kept: 1 }), false);
});

const batch = (n: number, empty: boolean, last = false): Batch => ({ data: n, tokens: last ? [] : [String(n + 1)], empty });
test("FIL-03 CA2, CA3 and CA4: extra batches", async () => {
  const run = async (first: Batch, answer: (n: number) => Batch | null) => {
    const asked: string[] = [];
    const result = await skipEmptyBatches(first, async (t) => { asked.push(t); return answer(Number(t)); });
    return [result.data, asked.length];
  };
  assert.deepEqual(await run(batch(1, false), () => batch(9, false)), [1, 0]);
  assert.deepEqual(await run(batch(1, true), (n) => batch(n, n < 3)), [3, 2]);
  assert.deepEqual(await run(batch(1, true), (n) => batch(n, true)), [4, 3]);
  assert.deepEqual(await run(batch(1, true), (n) => batch(n, true, true)), [2, 1]);
  assert.deepEqual(await run(batch(1, true), () => null), [1, 1]);
});
