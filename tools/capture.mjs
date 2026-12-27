// Saves raw YouTube data, signed out, in ~/.cache/deepwatch-raw. Never commit those files:
// run `npm run anonymize` to turn them into fixtures.
// One spaced visit per page. Google asks for a captcha after too many automated visits.
import { MOBILE, sleep, withFirefox } from "../pruebas/firefox.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const raw = join(homedir(), ".cache", "deepwatch-raw");
mkdirSync(raw, { recursive: true });
const PAUSE = 12000;
const SCROLL = "scrollTo(0, document.documentElement.scrollHeight)";
const SEARCH = "/results?search_query=receta+pan+casero", LIVE = "/results?search_query=noticias&sp=EgJAAQ%253D%253D";

// [path, { captured name: fixture name }, scroll]. A video goes first: signed-out home is empty without history.
const desktop = [
  ["/watch?v=aqz-KE-bpKQ", { initial: "watch", guide: "guide" }],
  [SEARCH, { initial: "search", search: "search-continuation" }, true],
  [LIVE, { initial: "search-live" }],
  ["/@BlenderOfficial/videos", { initial: "channel-videos" }],
  ["/@BlenderOfficial", { initial: "channel-home" }],
  ["/", { initial: "home", browse: "home-continuation" }, true],
];
const mobile = [
  ["/watch?v=aqz-KE-bpKQ", { initial: "watch", guide: "guide" }],
  [SEARCH, { initial: "search", search: "search-continuation" }, true],
  ["/@BlenderOfficial/videos", { initial: "channel-videos" }],
  ["/", { initial: "home", browse: "home-continuation" }, true],
];

async function capture(site, host, port, prefs, pages) {
  await withFirefox(port, join(import.meta.dirname, "capture-extension"), async (b) => {
    for (const [path, names, scroll] of pages) {
      await b.go(`https://${host}${path}`);
      if ((await b.run("return location.host")) !== host) throw new Error(`redirected to ${await b.run("return location.host")}: stop and wait`);
      await b.until("window.__capture?.initial");
      await sleep(4000);
      if (scroll) { await b.run(SCROLL); await sleep(4000); }
      for (const [key, name] of Object.entries(names)) {
        const text = await b.run(`return window.__capture?.${key} ?? null`);
        if (text) writeFileSync(join(raw, `${site}-${name}.json`), text);
        console.log(`${text ? "ok     " : "MISSING"} ${site}-${name} ${text?.length ?? ""}`);
      }
      await sleep(PAUSE);
    }
  }, {}, prefs);
}
await capture("desktop", "www.youtube.com", 9361, "", desktop);
await capture("mobile", "m.youtube.com", 9362, MOBILE, mobile);
