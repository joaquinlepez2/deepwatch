// Saves raw YouTube data, signed out, in ~/.cache/deepwatch-raw. Never commit those files:
// run `npm run anonymize` to turn them into fixtures.
// One spaced visit per page, in a visible window: if Google asks for a captcha, a person solves it there.
// Usage: node tools/capture.mjs [desktop|mobile] [--missing]   --missing skips pages already captured
import { MOBILE, sleep, withFirefox } from "../pruebas/firefox.mjs";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const raw = join(homedir(), ".cache", "deepwatch-raw");
mkdirSync(raw, { recursive: true });
const PAUSE = 12000;
const missing = process.argv.includes("--missing"), only = process.argv.slice(2).find((a) => !a.startsWith("--"));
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

async function capture(site, host, port, prefs, all) {
  const complete = ([, names]) => Object.values(names).every((name) => existsSync(join(raw, `${site}-${name}.json`)));
  const pages = missing ? all.filter((page) => !complete(page)) : all;
  if (!pages.length) return;
  await withFirefox(port, join(import.meta.dirname, "capture-extension"), async (b) => {
    for (const [path, names, scroll] of pages) {
      // A captcha can keep the navigation from finishing: what matters is where it ends up.
      await b.go(`https://${host}${path}`).catch((e) => { if (!/timeout/.test(e.message)) throw e; });
      const there = `location.host === ${JSON.stringify(host)} && location.pathname === ${JSON.stringify(path.split("?")[0])}`;
      if (!(await b.until(there, 3000))) {
        console.log("now at", await b.run("return location.host + location.pathname").catch((e) => e.message));
        console.log(`WAITING ${site}${path}: solve the captcha in the Firefox window (10 minutes)`);
        if (!(await b.until(there, 600000))) throw new Error("captcha not solved: stop and wait");
        console.log("captcha solved");
      }
      if (path.startsWith("/watch") && !(await b.until('document.querySelector("video")?.currentTime > 5', 40000))) console.log("the video did not play: home may be empty");
      for (const [key, name] of Object.entries(names)) {
        let text = null;
        for (const end = Date.now() + 25000; !text && Date.now() < end; await sleep(1500)) {
          if (scroll && key !== "initial") await b.run(SCROLL);
          text = await b.run(`return window.__capture?.${key} ?? null`);
        }
        if (text) writeFileSync(join(raw, `${site}-${name}.json`), text);
        console.log(`${text ? "ok     " : "MISSING"} ${site}-${name} ${text?.length ?? ""}`);
      }
      await sleep(PAUSE);
    }
  }, {}, prefs, true);
}
if (only !== "mobile") await capture("desktop", "www.youtube.com", 9361, "", desktop);
if (only !== "desktop") await capture("mobile", "m.youtube.com", 9362, MOBILE, mobile);
