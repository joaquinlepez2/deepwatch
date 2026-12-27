// Checks the interceptor and the daily limit in real Firefox against a local page: no visits to YouTube.
// It uses a copy of dist/ that also matches localhost, with a 12-second limit and a warning 6 seconds before.
import { sleep, withFirefox } from "../pruebas/firefox.mjs";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
const copy = mkdtempSync(join(tmpdir(), "deepwatch-ext-")), filtering = mkdtempSync(join(tmpdir(), "deepwatch-ext-"));
cpSync(join(import.meta.dirname, "../dist"), copy, { recursive: true });
const manifest = JSON.parse(readFileSync(join(copy, "manifest.json"), "utf8"));
manifest.host_permissions.push("http://127.0.0.1/*");
for (const s of manifest.content_scripts) s.matches.push("http://127.0.0.1/*");
writeFileSync(join(copy, "manifest.json"), JSON.stringify(manifest));
cpSync(copy, filtering, { recursive: true }); // This copy keeps the real daily limit.
let patched = 0;
for (const f of readdirSync(copy).filter((f) => f.endsWith(".js"))) {
  const js = readFileSync(join(copy, f), "utf8");
  writeFileSync(join(copy, f), js
    .replace(/DAILY_LIMIT_MINUTES = 120\b/, () => (patched++, "DAILY_LIMIT_MINUTES = 0.2"))
    .replace(/LIMIT_WARNING_MINUTES = 10\b/, "LIMIT_WARNING_MINUTES = 0.1")
    .replace(/REPORT_MS = 15e3\b|REPORT_MS = 15_?000\b/, "REPORT_MS = 1000"));
}
if (!patched) throw new Error("the limit was not patched");

const page = `<!doctype html><title>local</title><video loop></video><script>
  const rate = 8000, n = rate * 60, b = new DataView(new ArrayBuffer(44 + n)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt()));
  w(0, "RIFF"); b.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, "data"); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  const v = document.querySelector("video"); v.src = URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  window.keys = 0; addEventListener("keydown", () => keys++);
</script>`;
const raw = (name) => readFileSync(join(import.meta.dirname, `../tests/fixtures/${name}.json`), "utf8");
// Endless results: each token gives one batch. Only token 3 has a long video; 9 is the last one.
const video = (id, time) => ({ videoRenderer: { videoId: id, lengthText: { simpleText: time } } });
const next = (n) => ({ continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: String(n) } } } });
const asked = [];
const batch = (n) => ({ onResponseReceivedCommands: [{ appendContinuationItemsAction: { continuationItems: [{ itemSectionRenderer: { contents: [video("v" + n, n === 3 ? "1:00:00" : "0:30")] } }, ...(n < 9 ? [next(n + 1)] : [])] } }] });
const answer = (q, r) => {
  let body = "";
  q.on("data", (c) => (body += c)).on("end", () => {
    const n = Number(JSON.parse(body || "{}").continuation);
    if (n) asked.push(n);
    r.setHeader("content-type", "application/json").end(n ? JSON.stringify(batch(n)) : raw("desktop-search-continuation"));
  });
};
const results = `<!doctype html><div style="height:3000px"></div><script>
  var ytInitialData = ${JSON.stringify({ contents: [video("a", "1:00:00"), next(1)] })};
  window.more = (n) => { window.got = null; fetch("/youtubei/v1/search?x=1", { method: "POST", body: JSON.stringify({ continuation: String(n) }) }).then((r) => r.json()).then((d) => (window.got = d), (e) => (window.got = e.name)); };
</script>`;
const watch = `<!doctype html><div style="height:300px">video</div><ytd-comments style="display:block;height:200px">comments</ytd-comments>`;
const broken = `<!doctype html><ytd-browse page-subtype="home" style="display:block;height:200px">feed</ytd-browse><script>var ytInitialData = { contents: { newGrid: [{ newCard: { videoId: "a" } }] } };</script>`;
const feed = `<!doctype html><script>var ytInitialData = ${raw("desktop-search")};</script>`;
const server = createServer((q, r) => q.url.startsWith("/youtubei/") ? answer(q, r)
  : r.setHeader("content-type", "text/html").end(q.url === "/results" ? feed : q.url.startsWith("/watch") ? watch : q.url === "/?broken" ? broken : q.url === "/results?more" ? results : page)).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/`;
const check = (name, ok, extra = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const LAYER = 'document.querySelector("deepwatch-layer")', PAUSED = 'document.querySelector("video").paused';
// The layer is closed to the page, so the block is recognised by what lies at the centre.
const COVERED = `document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.localName === "deepwatch-layer"`;
const limit = () => withFirefox(9371, copy, async (b) => {
    await b.go(url);
    check("extension active", await b.until("document.documentElement.dataset.deepwatch"));
    const start = Date.now();
    await b.run('await document.querySelector("video").play()');
    check("LIM-02 CA1 warning appears", await b.until(LAYER, 10000), `at ${Date.now() - start} ms`);
    check("LIM-02 CA1 video keeps playing", !(await b.run(`return ${PAUSED}`)) && !(await b.run(`return ${COVERED}`)));
    check("LIM-03 CA1 block covers the page", await b.until(COVERED, 12000), `at ${Date.now() - start} ms`);
    check("LIM-03 CA1 video is paused", await b.run(`return ${PAUSED}`));
    await b.shot(join(tmpdir(), "deepwatch-block.png"));
    await b.run('document.querySelector("video").play().catch(() => {})');
    await sleep(500);
    check("LIM-03 CA4 play() does not resume", await b.run(`return ${PAUSED}`));
    await b.run('document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "k", bubbles: true }))');
    check("LIM-03 CA4 shortcuts do not reach the page", (await b.run("return window.keys")) === 0);
    await b.go(url);
    check("LIM-03 CA3 reload keeps the block", await b.until(COVERED, 5000));
    await b.run(`${LAYER}.remove()`);
    check("block comes back if the page removes it", await b.until(COVERED, 5000));
  });

const BUTTON = `document.elementFromPoint(innerWidth / 2, innerHeight - 90)?.localName === "deepwatch-layer"`;
const filters = () => withFirefox(9372, filtering, async (b) => {
    // The background registers the interceptor right after the installation.
    let clean = false;
    for (let i = 0; i < 10 && !clean; i++) { await b.go(url + "results"); clean = !(await b.run("return JSON.stringify(ytInitialData).includes('shortsLockupViewModel')")); }
    check("FIL-01 initial data has no Shorts", clean && (await b.run("return JSON.stringify(ytInitialData).includes('sectionListRenderer')")));
    check("FIL-01 responses have no Shorts", await b.run(`const t = await (await fetch("/youtubei/v1/search?x=1", { method: "POST", body: "{}" })).text(); return !t.includes("shortsLockupViewModel") && t.includes("continuationItemRenderer")`));
    await b.go(url + "shorts/abc");
    const HOME_NOTICE = 'location.pathname + location.search === "/" && document.querySelector("deepwatch-layer")';
    check("FIL-01 CA4 a Shorts address lands on the home page with a notice", await b.until(HOME_NOTICE, 5000));
    await b.go(url + "watch?v=a");
    await b.run('history.pushState({}, "", "/shorts/abc")');
    check("FIL-01 CA4 so does opening a Short from the site", await b.until(HOME_NOTICE, 5000));
    await b.go(url + "?broken");
    check("FIL-05 CA1 an unknown home is hidden, with a notice", await b.until('document.querySelector("deepwatch-layer")', 3000) && (await b.run('return document.querySelector("ytd-browse").getBoundingClientRect().height')) === 0);
    await b.shot(join(tmpdir(), "deepwatch-broken.png"));
    const COMMENTS = 'document.querySelector("ytd-comments").getBoundingClientRect().height > 0';
    await b.go(url + "watch?v=a");
    check("FIL-04 CA2 comments start folded", await b.until('document.querySelector("deepwatch-layer")', 3000) && !(await b.run(`return ${COMMENTS}`)));
    await b.shot(join(tmpdir(), "deepwatch-comments.png"));
    await b.click(...(await b.run('const r = document.querySelector("deepwatch-layer").getBoundingClientRect(); return [Math.round(r.x + 40), Math.round(r.y + r.height / 2)]')));
    check("FIL-04 CA2 one click opens them", await b.until(COMMENTS, 2000));
    const button = await b.run('const r = document.querySelector("deepwatch-layer").getBoundingClientRect(); return [Math.round(r.x + 40), Math.round(r.y + r.height / 2)]');
    await b.click(...button);
    check("FIL-04 CA2 a second click folds them", await b.until(`!(${COMMENTS})`, 2000));
    await b.click(...button);
    await b.until(COMMENTS, 2000);
    await b.run('history.pushState({}, "", "/watch?v=b")');
    check("FIL-04 CA2 and they fold again on the next video", await b.until(`!(${COMMENTS})`, 2000));
    await b.go(url + "results?more");
    await b.run("more(1)");
    await sleep(800);
    check("FIL-03 CA1 nothing is requested without a click", asked.length === 0 && (await b.run("return got")) === null);
    check("FIL-03 button stays hidden far from the end", !(await b.run(`return ${BUTTON}`)));
    await b.run("scrollTo(0, 99999)");
    check("FIL-03 button appears at the end", await b.until(BUTTON, 3000));
    await b.shot(join(tmpdir(), "deepwatch-more.png"));
    const press = async () => { const p = await b.run("return [innerWidth / 2, innerHeight - 90].map(Math.round)"); await b.click(...p); await b.until("got !== null", 4000); };
    await press();
    check("FIL-03 CA2 and CA3 one click joins batches until it has 5 videos or 3 extra requests", asked.join() === "1,2,3,4" && (await b.run('return JSON.stringify(got).includes("v3")')), asked.join());
    check("FIL-03 button leaves when nothing waits", await b.until(`!(${BUTTON})`, 2000));
    asked.length = 0;
    await b.run("more(5)");
    await b.until(BUTTON, 3000); await press();
    check("FIL-03 CA3 stops after 3 extra batches", asked.join() === "5,6,7,8", asked.join());
    await b.run("more(9)");
    check("FIL-03 CA3 button is still there", await b.until(BUTTON, 3000));
    await b.shot(join(tmpdir(), "deepwatch-more-empty.png"));
    await b.run('history.pushState({}, "", "/other")');
    check("FIL-03 leaving the page drops the request", await b.until('got === "AbortError"', 3000) && asked.length === 4 && !(await b.run(`return ${BUTTON}`)));
  });

try { await Promise.all([limit(), filters()]);
} finally { server.close(); for (const dir of [copy, filtering]) rmSync(dir, { recursive: true, force: true }); }
