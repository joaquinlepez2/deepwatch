// Runs the PT-1 prototype in throwaway headless Firefox profiles, with and without filtering.
// Usage: node probar.mjs            filter and control runs (needs Firefox and Node 22+)
//        node probar.mjs baseline   same browser without the extension
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const here = import.meta.dirname;

async function session(name, port, filter) {
  const dir = mkdtempSync(join(tmpdir(), "pt1-"));
  const ext = join(dir, "ext"), profile = join(dir, "profile");
  cpSync(join(here, "extension"), ext, { recursive: true });
  cpSync(join(here, "extension"), profile, { recursive: true, filter: (s) => !/\.(js|json)$/.test(s) });
  const js = join(ext, "interceptor.js");
  writeFileSync(js, readFileSync(js, "utf8").replace("const FILTER = true", `const FILTER = ${filter}`));
  writeFileSync(join(profile, "user.js"), 'user_pref("media.volume_scale","0.0");user_pref("media.autoplay.default",0);user_pref("intl.accept_languages","es-AR,es");');
  const ff = spawn("firefox", ["--headless", "--no-remote", "--profile", profile, "--remote-debugging-port", String(port), "--width", "1400", "--height", "1000", "about:blank"], { stdio: "ignore" });
  const out = { name, steps: [] }, t0 = Date.now();
  let ws;
  try {
    for (let i = 0; ; i++) {
      try {
        ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
        await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error("no connection")); });
        break;
      } catch (e) { if (i > 60) throw e; await sleep(250); }
    }
    let id = 0; const wait = new Map(), jsErrors = [];
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.type === "error" ? w.no(new Error(m.error + ": " + m.message)) : w.ok(m.result); }
      else if (m.method === "log.entryAdded" && m.params.level === "error") jsErrors.push(m.params.text?.slice(0, 200));
    };
    const send = (method, params = {}) => new Promise((ok, no) => {
      const n = ++id; wait.set(n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params }));
      setTimeout(() => wait.delete(n) && no(new Error("timeout " + method)), 30000).unref();
    });
    await send("session.new", { capabilities: {} });
    await send("session.subscribe", { events: ["log.entryAdded"] });
    if (filter !== null) await send("webExtension.install", { extensionData: { type: "path", path: ext } });
    const context = (await send("browsingContext.getTree")).contexts[0].context;
    const run = async (code) => {
      const r = await send("script.evaluate", { expression: `(async()=>JSON.stringify(await (async()=>{${code}})()))()`, target: { context }, awaitPromise: true, userActivation: true });
      if (r.type === "exception") throw new Error(r.exceptionDetails.text);
      return r.result.value === undefined ? undefined : JSON.parse(r.result.value);
    };
    const go = (url) => send("browsingContext.navigate", { context, url, wait: "interactive" });
    const until = async (code, ms = 12000) => {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(250)) if (await run(`return !!(${code})`).catch(() => false)) return true;
      return false;
    };
    const report = async (step, ok) => {
      await sleep(1200);
      const d = await run(`const l=window.__pt1; const v=document.querySelector("video");
        return l && {path:location.pathname+location.search, sameDocument:!!window.__mark, sources:l.sources, dropped:Object.keys(l.dropped).length, kept:Object.keys(l.kept).length, seen:l.seen, other:l.other, durations:l.kept, droppedDurations:l.dropped, net:performance.getEntriesByType("resource").map(e=>e.name).filter(n=>/youtubei/.test(n)).map(n=>n.split("?")[0].split("/v1/")[1]), headers:[...document.querySelectorAll("ytd-rich-shelf-renderer #title")].map(e=>e.textContent.trim()), errors:l.errors, links:document.querySelectorAll('a[href*="/watch?v="]').length, time:v?.currentTime, title:document.title, shorts:document.querySelectorAll('ytd-reel-shelf-renderer,ytm-shorts-lockup-view-model').length}`);
      out.steps.push({ step, ok, clock: Math.round((Date.now() - t0) / 1000), ...d });
      const shot = await send("browsingContext.captureScreenshot", { context });
      writeFileSync(join(tmpdir(), `pt1-${name}-${out.steps.length}.png`), Buffer.from(shot.data, "base64"));
    };
    const click = (selector) => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const VIDEO = 'ytd-search ytd-video-renderer a#thumbnail[href*="/watch?v="], ytd-search yt-lockup-view-model a[href*="/watch?v="]';

    if (filter === null) { // Baseline without the extension: only collects YouTube's own errors.
      for (const u of ["results?search_query=receta+pan+casero", "watch?v=jNQXAC9IVRw", "watch?v=aqz-KE-bpKQ", ""]) { await go("https://www.youtube.com/" + u); await sleep(8000); }
      out.jsErrors = [...new Set(jsErrors)];
      return out;
    }
    await go("https://www.youtube.com/results?search_query=receta+pan+casero");
    let ok = await until(`document.querySelector(${JSON.stringify(VIDEO)})`);
    await report("search, initial load", ok);
    await run("window.__mark = 1");
    await run("scrollTo(0, document.documentElement.scrollHeight)");
    ok = await until('__pt1.sources.some(s => s.source === "fetch:search")');
    await report("search, continuation", ok);
    await run("scrollTo(0,0)"); await click(VIDEO);
    ok = await until('location.pathname === "/watch" && document.querySelector("video")?.currentTime > 1', 20000);
    await report("watch, in-site navigation", ok);
    const url = await run("return location.href");
    await go(url);
    ok = await until('document.querySelector("video")?.currentTime > 1', 20000);
    await report("watch, initial load", ok);
    await run("window.__mark = 1");
    await click("a#logo");
    ok = await until('location.pathname === "/" && window.__pt1 && (!window.__mark || __pt1.sources.some(s => s.source === "fetch:browse")) && document.querySelector("ytd-rich-item-renderer")');
    await report("home, in-site navigation", ok);
    await go("https://www.youtube.com/");
    ok = await until('document.querySelector("ytd-rich-grid-renderer, ytd-browse")');
    await report("home, initial load", ok);
    out.jsErrors = [...new Set(jsErrors)];
  } catch (e) { out.failure = String(e); }
  finally {
    ws?.close(); ff.kill();
    await Promise.race([new Promise((r) => ff.once("exit", r)), sleep(5000)]);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  return out;
}

const results = process.argv[2] === "baseline"
  ? await Promise.all([session("baseline-a", 9333, null), session("baseline-b", 9334, null)])
  : await Promise.all([session("filter", 9331, true), session("control", 9332, false)]);
writeFileSync(join(tmpdir(), process.argv[2] === "baseline" ? "pt1-baseline.json" : "pt1-results.json"), JSON.stringify(results, null, 1));
for (const r of results) {
  console.log(`\n== ${r.name} ${r.failure ?? ""}`);
  for (const s of r.steps) console.log(`${s.ok ? "ok  " : "FAIL"} ${s.clock}s ${s.step} | same doc ${s.sameDocument} | dropped ${s.dropped} kept ${s.kept} | dropped but seen ${Object.keys(s.seen ?? {}).length} | shorts ${s.shorts} | links ${s.links} | video ${s.time?.toFixed(1)} | errors ${s.errors?.length}\n       ${s.sources?.map((x) => `${x.source}@${x.at} -${x.dropped}+${x.kept} ${x.ms}ms`).join("; ")}`);
  console.log("page errors:", r.jsErrors);
}
