// Talks to Firefox for Android over USB (adb + Remote Debugging Protocol), without restarting it.
// It only reads the tab it opens; other tabs are never evaluated or printed.
import { execFileSync } from "node:child_process";
import { connect } from "node:net";
const PORT = 6100, APP = "org.mozilla.firefox";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const adb = (...args) => execFileSync("adb", args, { encoding: "utf8", timeout: 30000, stdio: ["ignore", "pipe", "pipe"] });

export async function withPhone(task) {
  adb("forward", `tcp:${PORT}`, `localabstract:${APP}/firefox-debugger-socket`);
  const socket = connect(PORT, "127.0.0.1");
  let buffer = Buffer.alloc(0), greeted;
  const greeting = new Promise((ok) => { greeted = ok; }), pending = new Map(), results = new Map();
  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    for (;;) {
      const colon = buffer.indexOf(":");
      if (colon < 0) return;
      const size = +buffer.subarray(0, colon);
      if (buffer.length < colon + 1 + size) return;
      const m = JSON.parse(buffer.subarray(colon + 1, colon + 1 + size));
      buffer = buffer.subarray(colon + 1 + size);
      if (m.applicationType) greeted();
      else if (m.type === "evaluationResult") results.get(m.resultID)?.(m) ?? results.set(m.resultID, m);
      else if (!m.type || m.error) pending.get(m.from)?.shift()?.(m);
    }
  });
  const failed = new Promise((_, no) => { socket.on("error", no); socket.on("close", () => no(new Error("connection closed"))); });
  failed.catch(() => {});
  const limit = (p, what, ms = 20000) => Promise.race([p, failed, sleep(ms).then(() => { throw new Error("timeout " + what); })]);
  const ask = async (to, type, extra = {}) => {
    const answer = new Promise((ok) => { if (!pending.has(to)) pending.set(to, []); pending.get(to).push(ok); });
    const body = Buffer.from(JSON.stringify({ to, type, ...extra }));
    socket.write(Buffer.concat([Buffer.from(body.length + ":"), body]));
    const r = await limit(answer, type);
    if (r.error) throw new Error(`${type}: ${r.error} ${r.message ?? ""}`);
    return r;
  };
  try {
    await limit(greeting, "greeting: is the debugging prompt open on the phone?");
    const root = await ask("root", "getRoot");
    const install = async (xpi) => {
      // Firefox reads a temporary add-on from its file while it is loaded: a new name each time, removed with the add-on.
      const remote = `/data/local/tmp/deepwatch-prueba-${Date.now()}.xpi`;
      adb("push", xpi, remote);
      return (await ask(root.addonsActor, "installTemporaryAddon", { addonPath: remote })).addon.id;
    };
    const uninstall = async (addonId) => {
      await ask(root.addonsActor, "uninstallAddon", { addonId });
      adb("shell", "rm -f /data/local/tmp/deepwatch-prueba*.xpi");
    };
    // Installing over a temporary copy leaves its popup blank until it is removed. A signed copy is kept: removing it erases its data.
    const removeTemporary = async (addonId) => {
      if ((await ask("root", "listAddons")).addons.some((a) => a.id === addonId && a.temporarilyInstalled)) { await uninstall(addonId); await sleep(1500); }
    };
    // Opens one tab, found by a random mark in its URL.
    const open = async (url) => {
      const mark = "dw" + Math.random().toString(36).slice(2, 10);
      adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-p", APP, "-d", `'${url}${url.includes("?") ? "&" : "?"}${mark}=1'`);
      let tab;
      for (let i = 0; i < 40 && !tab; i++) { await sleep(300); tab = (await ask("root", "listTabs")).tabs.find((t) => t.url?.includes(mark)); }
      if (!tab) throw new Error("the test tab did not open");
      const run = async (code) => {
        const { frame } = await ask(tab.actor, "getTarget");
        const { resultID } = await ask(frame.consoleActor, "evaluateJSAsync", { text: `(()=>{try{return JSON.stringify((()=>{${code}})())??"null"}catch(e){return "!"+e}})()` });
        const m = results.get(resultID) ?? (await limit(new Promise((ok) => results.set(resultID, ok)), "evaluation"));
        if (typeof m.result !== "string") throw new Error("unexpected result " + JSON.stringify(m.exceptionMessage ?? m.result)?.slice(0, 200));
        if (m.result[0] === "!") throw new Error(m.result.slice(1));
        return JSON.parse(m.result);
      };
      const until = async (code, ms = 20000) => {
        for (const end = Date.now() + ms; Date.now() < end; await sleep(400)) if (await run(`return !!(${code})`).catch(() => false)) return true;
        return false;
      };
      // Real touch on an element, only while Firefox is in front and the element is what lies there.
      const tap = async (selector) => {
        await run(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: "center" })`);
        await sleep(1200);
        const p = await run(`const e = document.querySelector(${JSON.stringify(selector)}), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y);
          return { x: Math.round((x + mozInnerScreenX) * devicePixelRatio), y: Math.round((y + mozInnerScreenY) * devicePixelRatio), hit: !!h && (e.contains(h) || h.contains(e)) }`);
        if (!p.hit || !adb("shell", "dumpsys window 2>/dev/null | grep mCurrentFocus").includes(APP)) throw new Error("not safe to tap " + JSON.stringify(p));
        adb("shell", "input", "tap", String(p.x), String(p.y));
        return p;
      };
      return { run, until, tap };
    };
    return await task({ install, uninstall, removeTemporary, open });
  } finally { socket.destroy(); adb("forward", "--remove", `tcp:${PORT}`); }
}
