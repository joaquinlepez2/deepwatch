// Usage: node telefono.mjs   Phone unlocked, USB debugging on in Android and in Firefox.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sleep, withPhone } from "../telefono.mjs";
const LINK = 'ytm-media-item a[href*="/watch?v="]';

const pack = (filter) => {
  const dir = mkdtempSync(join(tmpdir(), "pt1-tel-"));
  cpSync(join(import.meta.dirname, "extension"), dir, { recursive: true });
  const js = join(dir, "interceptor.js");
  writeFileSync(js, readFileSync(js, "utf8").replace("const FILTER = true", `const FILTER = ${filter}`));
  execFileSync("zip", ["-q", "-r", "pt1.xpi", "manifest.json", "interceptor.js"], { cwd: dir });
  return dir;
};
await withPhone(async ({ install, uninstall, open }) => {
  for (const filter of [true, false]) {
    console.log(filter ? "== filter" : "== control");
    const dir = pack(filter);
    let id;
    try {
      id = await install(join(dir, "pt1.xpi"));
      await sleep(2000); // Content scripts are not active yet when the install call returns.
      const tab = await open("https://m.youtube.com/");
      const report = async (step, ok) => { await sleep(1500); console.log(`${ok ? "ok  " : "FAIL"} ${step} | ${await tab.run('return __pt1.resumen() + " | shorts sections " + document.querySelectorAll("grid-shelf-view-model, ytm-reel-shelf-renderer").length + " | video " + (document.querySelector("video")?.currentTime ?? 0).toFixed(1) + " | visible " + !document.hidden + " | " + __pt1.sources.filter(s => s.dropped || s.kept).map(s => s.source + " -" + s.dropped + "+" + s.kept).join("; ")')}`); };
      await report("home, initial load", await tab.until("window.__pt1 && document.querySelector('a[href*=\"/watch?v=\"]')"));
      if (!filter) continue; // The control only proves that the detector works on the phone.
      await tab.run("scrollTo(0, document.documentElement.scrollHeight)");
      await report("home, more videos", await tab.until('__pt1.sources.some(s => s.source === "fetch:browse")'));
      await tab.run('location.href = "/results?search_query=documental+historia"');
      await report("search, initial load", await tab.until(`location.pathname === "/results" && document.querySelector('${LINK}')`));
      await tab.run("scrollTo(0, document.documentElement.scrollHeight)");
      await report("search, more results", await tab.until('__pt1.sources.some(s => s.source === "fetch:search")'));
      await tab.run("window.__mark = 1; scrollTo(0, 0)");
      await tab.tap(LINK); // A scripted click would not be allowed to start the video.
      await report("watch, in-site navigation", await tab.until('location.pathname === "/watch" && document.querySelector("video")?.currentTime > 1'));
      console.log("     same document", await tab.run("return !!window.__mark"));
      await tab.run('document.querySelector("video")?.pause()');
    } catch (e) { console.log("FAILED", String(e)); }
    finally { if (id) await uninstall(id).then(() => console.log("     extension removed"), (e) => console.log("     NOT removed:", String(e))); rmSync(dir, { recursive: true, force: true }); }
  }
});
process.exit(0);
