import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { removeDistractions } from "../src/distractions.ts";
import { filterItems } from "../src/filters.ts";
import { isShorts } from "../src/notices.ts";
import { scrollTokens } from "../src/paging.ts";
import { isRecognized, sectionOf } from "../src/recognize.ts";
const fixture = (name: string) => JSON.parse(readFileSync(join(import.meta.dirname, `fixtures/${name}.json`), "utf8"));
const count = (part: unknown) => filterItems(structuredClone(part), { minimum: true });
const link = (url: string) => ({ commandMetadata: { webCommandMetadata: { url } } });

test("FIL-01 CA1: channels lose the Shorts tab and keep the others", () => {
  for (const name of ["desktop-channel-home", "desktop-channel-videos", "mobile-channel-videos"]) {
    const data = fixture(name), before = JSON.stringify(data);
    const tabs = () => (data.contents.twoColumnBrowseResultsRenderer ?? data.contents.singleColumnBrowseResultsRenderer).tabs.length;
    const total = tabs();
    assert.match(before, /\/shorts"/);
    removeDistractions(data);
    assert.equal(tabs(), total - 1, name);
  }
});

// Format not captured yet: written from the known names of these elements.
test("FIL-01 CA2 and FIL-04 CA1: menu entries for Shorts and trending, and notifications", () => {
  const history = { guideEntryRenderer: { navigationEndpoint: link("/feed/history") } };
  const data = [history, { guideEntryRenderer: { navigationEndpoint: link("/shorts/") } }, { guideEntryRenderer: { navigationEndpoint: link("/feed/trending") } },
    { pivotBarItemRenderer: { pivotIdentifier: "FEshorts" } }, { notificationTopbarButtonRenderer: {} }];
  removeDistractions(data);
  assert.deepEqual(data, [history]);
});

test("FIL-04 CA1: end screens and previews", () => {
  for (const name of ["desktop-watch", "mobile-watch"]) {
    const data = fixture(name);
    assert.ok(data.playerOverlays.playerOverlayRenderer.endScreen);
    removeDistractions(data);
    assert.equal(data.playerOverlays.playerOverlayRenderer.endScreen, undefined);
    assert.ok(data.playerOverlays.playerOverlayRenderer.autoplay);
  }
  const card = { videoRenderer: { videoId: "a", richThumbnail: {}, inlinePlaybackEndpoint: {} } };
  removeDistractions(card);
  assert.deepEqual(card, { videoRenderer: { videoId: "a" } });
});

test("FIL-04 CA3: on a video only the end of the comments waits", () => {
  const more = { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: "a" } } } };
  assert.deepEqual(scrollTokens([{ commentThreadRenderer: {} }, more], true), ["a"]);
  assert.deepEqual(scrollTokens([{ lockupViewModel: {} }, more], true), []);
  assert.deepEqual(scrollTokens(fixture("desktop-watch"), true), []);
});

test("FIL-05 CA1: real sections are recognised and unknown ones are not", () => {
  for (const name of ["desktop-home", "mobile-home"]) assert.equal(isRecognized("inicio", fixture(name), true, count), true, name);
  for (const name of ["desktop-watch", "mobile-watch"]) assert.equal(isRecognized("relacionados", fixture(name), true, count), true, name);
  const renamed = (name: string) => JSON.parse(JSON.stringify(fixture(name)).replace(/lockupViewModel|videoWithContextRenderer|reelShelfRenderer|shortsLockupViewModel|gridShelfViewModel|"YOUTUBE_SHORTS_BRAND_24"/g, (m) => m.startsWith('"') ? '"X"' : "new" + m));
  assert.equal(isRecognized("inicio", renamed("desktop-home"), true, count), false);
  for (const name of ["desktop-watch", "mobile-watch"]) assert.equal(isRecognized("relacionados", renamed(name), true, count), false, name);
  assert.equal(isRecognized("inicio", { contents: {} }, true, count), false);
  assert.equal(isRecognized("relacionados", { onResponseReceivedEndpoints: [] }, false, count), null);
});

test("the mobile fixture has the related section, so the check above means something", () => {
  assert.match(JSON.stringify(fixture("mobile-watch")), /"sectionIdentifier":"related-items"/);
});

test("addresses", () => {
  assert.deepEqual(["/", "/?x=1", "/watch?v=x", "/results?q=x"].map(sectionOf), ["inicio", "inicio", "relacionados", null]);
  assert.deepEqual(["/shorts/abc", "/shorts", "/shortsfilm", "/@c/shorts"].map(isShorts), [true, true, false, false]);
});
