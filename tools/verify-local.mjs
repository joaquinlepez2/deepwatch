// Checks the interceptor and the daily limit in real Firefox against a local page: no visits to YouTube.
// It uses a copy of dist/ that also matches localhost, with a 12-second limit and a warning 6 seconds before.
import { sleep, withFirefox } from "../pruebas/firefox.mjs";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
const copy = mkdtempSync(join(tmpdir(), "deepwatch-ext-"));
cpSync(join(import.meta.dirname, "../dist"), copy, { recursive: true });
const manifest = JSON.parse(readFileSync(join(copy, "manifest.json"), "utf8"));
manifest.host_permissions.push("http://127.0.0.1/*");
for (const s of manifest.content_scripts) s.matches.push("http://127.0.0.1/*");
writeFileSync(join(copy, "manifest.json"), JSON.stringify(manifest));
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
const feed = `<!doctype html><script>var ytInitialData = ${raw("desktop-search")};</script>`;
const server = createServer((q, r) => q.url.startsWith("/youtubei/") ? r.setHeader("content-type", "application/json").end(raw("desktop-search-continuation"))
  : r.setHeader("content-type", "text/html").end(q.url === "/results" ? feed : page)).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/`;
const check = (name, ok, extra = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const LAYER = 'document.querySelector("deepwatch-layer")', PAUSED = 'document.querySelector("video").paused';
// The layer is closed to the page, so the block is recognised by what lies at the centre.
const COVERED = `document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.localName === "deepwatch-layer"`;
try {
  await withFirefox(9371, copy, async (b) => {
    await b.go(url);
    check("extension active", await b.until("document.documentElement.dataset.deepwatch"));
    // The background registers the interceptor right after the installation.
    let clean = false;
    for (let i = 0; i < 10 && !clean; i++) { await b.go(url + "results"); clean = !(await b.run("return JSON.stringify(ytInitialData).includes('shortsLockupViewModel')")); }
    check("FIL-01 initial data has no Shorts", clean && (await b.run("return JSON.stringify(ytInitialData).includes('sectionListRenderer')")));
    check("FIL-01 responses have no Shorts", await b.run(`const t = await (await fetch("/youtubei/v1/search?x=1", { method: "POST", body: "{}" })).text(); return !t.includes("shortsLockupViewModel") && t.includes("continuationItemRenderer")`));
    await b.go(url);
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
} finally { server.close(); rmSync(copy, { recursive: true, force: true }); }
