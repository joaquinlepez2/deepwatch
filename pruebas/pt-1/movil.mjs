// Runs the PT-1 prototype on m.youtube.com in desktop Firefox, with and without filtering.
// Usage: node movil.mjs   Signed-out home is empty on mobile, so it is checked on the phone.
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MOBILE, sleep, withFirefox } from "../firefox.mjs";
const LINK = 'ytm-media-item a[href*="/watch?v="]';

async function session(name, port, filter) {
  const ext = mkdtempSync(join(tmpdir(), "pt1-movil-")), out = [];
  try {
    cpSync(join(import.meta.dirname, "extension"), ext, { recursive: true });
    const js = join(ext, "interceptor.js");
    writeFileSync(js, readFileSync(js, "utf8").replace("const FILTER = true", `const FILTER = ${filter}`));
    await withFirefox(port, ext, async (b) => {
      const report = async (step, ok) => {
        await sleep(1500);
        out.push(`${ok ? "ok  " : "FAIL"} ${step} | ${await b.run(`return __pt1.resumen() + " | same document " + !!window.__mark + " | shorts sections " + document.querySelectorAll("grid-shelf-view-model, ytm-reel-shelf-renderer").length + " | video " + (document.querySelector("video")?.currentTime ?? 0).toFixed(1) + " | " + __pt1.sources.filter(s => s.dropped).map(s => s.source + " -" + s.dropped + "+" + s.kept).join("; ")`)}`);
        await b.shot(join(tmpdir(), `pt1-movil-${name}-${out.length}.png`));
      };
      await b.go("https://m.youtube.com/results?search_query=documental+historia");
      await report("search, initial load", await b.until(`document.querySelector('${LINK}')`));
      await b.run("window.__mark = 1; scrollTo(0, document.documentElement.scrollHeight)");
      await report("search, more results", await b.until('__pt1.sources.some(s => s.source === "fetch:search")'));
      await b.run(`scrollTo(0, 0); document.querySelector('${LINK}').click()`);
      await report("watch, in-site navigation", await b.until('location.pathname === "/watch" && document.querySelector("video")?.currentTime > 1', 20000));
      await b.go("https://m.youtube.com/watch?v=aqz-KE-bpKQ");
      await report("watch, initial load", await b.until('document.querySelector("video")?.currentTime > 1', 20000));
    }, {}, MOBILE);
  } catch (e) { out.push("FAILED " + e); }
  finally { rmSync(ext, { recursive: true, force: true }); }
  return `== ${name}\n${out.join("\n")}`;
}
console.log((await Promise.all([session("filter", 9373, true), session("control", 9374, false)])).join("\n"));
