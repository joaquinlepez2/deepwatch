// Drives a throwaway headless Firefox profile over WebDriver BiDi. Needs Firefox and Node 22+.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Makes desktop Firefox receive the mobile site.
export const MOBILE = 'user_pref("general.useragent.override","Mozilla/5.0 (Android 13; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0");';

export async function withFirefox(port, extension, task, env = {}, prefs = "", visible = false) {
  const profile = mkdtempSync(join(tmpdir(), "deepwatch-"));
  writeFileSync(join(profile, "user.js"), 'user_pref("media.volume_scale","0.0");user_pref("media.autoplay.default",0);user_pref("intl.accept_languages","es-AR,es");' + prefs);
  const ff = spawn("firefox", [...(visible ? [] : ["--headless"]), "--no-remote", "--profile", profile, "--remote-debugging-port", String(port), "--width", "1400", "--height", "1000", "about:blank"], { stdio: "ignore", env: { ...process.env, ...env } });
  let ws;
  try {
    for (let i = 0; ; i++) {
      try {
        ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
        await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error("no connection")); });
        break;
      } catch (e) { if (i > 60) throw e; await sleep(250); }
    }
    let id = 0; const wait = new Map();
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data), w = wait.get(m.id);
      if (!w) return;
      wait.delete(m.id);
      m.type === "error" ? w.no(new Error(m.error + ": " + m.message)) : w.ok(m.result);
    };
    const send = (method, params = {}) => new Promise((ok, no) => {
      const n = ++id; wait.set(n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params }));
      setTimeout(() => wait.delete(n) && no(new Error("timeout " + method)), 30000).unref();
    });
    await send("session.new", { capabilities: {} });
    await send("webExtension.install", { extensionData: { type: "path", path: extension } });
    const context = (await send("browsingContext.getTree")).contexts[0].context;
    const run = async (code) => {
      const r = await send("script.evaluate", { expression: `(async()=>JSON.stringify(await (async()=>{${code}})()))()`, target: { context }, awaitPromise: true, userActivation: true });
      if (r.type === "exception") throw new Error(r.exceptionDetails.text);
      return r.result.value === undefined ? undefined : JSON.parse(r.result.value);
    };
    const go = (url) => send("browsingContext.navigate", { context, url, wait: "interactive" });
    const until = async (code, ms = 15000) => {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await run(`return !!(${code})`).catch(() => false)) return true;
      return false;
    };
    const shot = async (file) => writeFileSync(file, Buffer.from((await send("browsingContext.captureScreenshot", { context })).data, "base64"));
    const click = (x, y) => send("input.performActions", { context, actions: [{ type: "pointer", id: "mouse", actions: [
      { type: "pointerMove", x, y }, { type: "pointerDown", button: 0 }, { type: "pointerUp", button: 0 }] }] });
    const type = (text) => send("input.performActions", { context, actions: [{ type: "key", id: "keyboard", actions: [...text].flatMap((value) => [{ type: "keyDown", value }, { type: "keyUp", value }]) }] });
    return await task({ run, go, until, shot, click, type });
  } finally {
    ws?.close(); ff.kill();
    await Promise.race([new Promise((r) => ff.once("exit", r)), sleep(5000)]);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}
