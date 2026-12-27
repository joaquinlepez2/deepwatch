// Usage: node telefono.mjs [attempts]   Phone unlocked, USB debugging on in Android and in Firefox.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sleep, withPhone } from "../telefono.mjs";
const ATTEMPTS = +(process.argv[2] ?? 4);
const dir = mkdtempSync(join(tmpdir(), "pt4-tel-"));
execFileSync("zip", ["-q", "-r", join(dir, "pt4.xpi"), "."], { cwd: join(import.meta.dirname, "extension") });
const full = 'window.__pt4 && / videos 25 /.test(__pt4.resumen())';
await withPhone(async ({ install, uninstall, open }) => {
  const id = await install(join(dir, "pt4.xpi"));
  let tab;
  const report = async (step, ok) => console.log(`${ok ? "ok  " : "FAIL"} ${step} | ${await tab.run('return __pt4.resumen() + " | page asked " + __pt4.homeFetches + " | ready " + (__pt4.done ?? "-") + " ms | no duration: " + ([...new Set(__pt4.unknown)].join(", ") || "-") + " | bytes " + (localStorage.getItem("pt4-home")?.length ?? 0) + " | visible " + !document.hidden')}`);
  const reload = async (before = "") => { await tab.run(`window.__old = 1; ${before}; location.href = "/"`); await tab.until("window.__pt4 && !window.__old"); };
  try {
    await sleep(2000);
    tab = await open("https://m.youtube.com/");
    for (let i = 1; i <= ATTEMPTS; i++) {
      if (i > 1) await reload("__pt4.limpiar()");
      await report(`attempt ${i}`, await tab.until(full, 15000));
    }
    await reload();
    await report("reload, same list expected", await tab.until(full, 10000));
    await tab.run("window.__mark = 1");
    await tab.tap('ytm-rich-item-renderer a[href*="/watch?v="]');
    console.log("     opened a video:", await tab.until('location.pathname === "/watch"', 10000));
    await sleep(1500);
    await tab.run('document.querySelector("video")?.pause(); __pt4.mode = null; (document.querySelector("ytm-home-logo button, ytm-home-logo a, #home-icon, ytm-pivot-bar-item-renderer") ?? { click() {} }).click()');
    await tab.until('location.pathname === "/"', 8000);
    await report("back to home, same list expected", await tab.until(full, 10000));
    console.log("     same document:", await tab.run("return !!window.__mark"));
    await tab.run(`const items = JSON.parse(localStorage.getItem("pt4-home")).items.map((i) => i.richItemRenderer.content);
      window.__ids = items.map((c) => c.videoWithContextRenderer?.videoId ?? c.lockupViewModel?.contentId);
      Promise.all(items.map((c) => new Promise((ok) => { const m = new Image(); m.onload = () => ok(m.naturalWidth > 120); m.onerror = () => ok(false);
        m.src = c.videoWithContextRenderer?.thumbnail?.thumbnails?.at(-1)?.url ?? c.lockupViewModel?.contentImage?.thumbnailViewModel?.image?.sources?.at(-1)?.url; })))
        .then((r) => { window.__images = r.filter(Boolean).length; })`);
    await tab.until("window.__images !== undefined", 15000);
    // The mobile site redirects oEmbed to another origin, so links are checked from the computer.
    const ids = await tab.run("return window.__ids");
    const links = await Promise.all(ids.map((v) => fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + v)).then((r) => r.status, () => 0)));
    console.log(`     links ok ${links.filter((c) => c === 200).length}/${ids.length} (${[...new Set(links)].join(", ")}), thumbnails ok ${await tab.run("return window.__images ?? 0")}/${ids.length}`);
  } catch (e) { console.log("FAILED", String(e)); }
  finally {
    if (tab) console.log("    ", await tab.run("return __pt4.limpiar()").catch((e) => "list NOT removed: " + e));
    await uninstall(id); console.log("     extension removed");
  }
}).finally(() => rmSync(dir, { recursive: true, force: true }));
process.exit(0);
