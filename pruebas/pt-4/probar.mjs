// Usage: node probar.mjs             build lists in two fresh profiles and check they stay fixed
//        node probar.mjs restaurar   show the last saved list in a fresh profile (run it 6 hours later)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { withFirefox } from "../firefox.mjs";
const ext = join(import.meta.dirname, "extension");
// Raw YouTube data stays out of the repository.
const cache = join(homedir(), ".cache", "deepwatch-pt4"), file = join(cache, "lista.json");
mkdirSync(cache, { recursive: true });

const SHOWN = `[...document.querySelectorAll("ytd-rich-item-renderer")].filter(e => e.getBoundingClientRect().height).map(e => e.querySelector('a[href*="/watch?v="]')?.getAttribute("href").match(/v=([\\w-]{11})/)?.[1])`;
const state = (b) => b.run(`const s = JSON.parse(localStorage.getItem("pt4-home")); return { ...__pt4, shown: ${SHOWN}, saved: s?.items.map(i => i.richItemRenderer.content.lockupViewModel?.contentId ?? i.richItemRenderer.content.videoRenderer?.videoId), at: s?.at, bytes: localStorage.getItem("pt4-home")?.length, spinner: document.querySelectorAll("ytd-continuation-item-renderer").length }`);
const rendered = (b, n = 25) => b.until(`${SHOWN}.length >= ${n}`);
const same = (a, b) => a.length > 0 && a.join() === b.join();
// oEmbed answers 200 only for videos that exist; missing thumbnails come back 120 px wide.
const health = (b) => b.run(`const items = JSON.parse(localStorage.getItem("pt4-home")).items;
  const r = await Promise.all(items.map(async (i) => { const l = i.richItemRenderer.content.lockupViewModel; const id = l?.contentId ?? i.richItemRenderer.content.videoRenderer.videoId;
    const link = (await fetch("/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id))).ok;
    const src = l?.contentImage?.thumbnailViewModel?.image?.sources?.at(-1)?.url; const image = src ? await new Promise(ok => { const m = new Image(); m.onload = () => ok(m.naturalWidth > 120); m.onerror = () => ok(false); m.src = src; }) : null;
    return { link, image }; }));
  return { links: r.filter(x => x.link).length, images: r.filter(x => x.image).length, total: r.length }`);

async function build(name, port, seeds) {
  const out = [];
  try {
    await withFirefox(port, ext, async (b) => {
      const add = (step, s, extra = "") => out.push(`${step} | ${s.mode} | requests ${s.requests} | batches ${s.batches.map((x) => `${x.added}/${x.videos}`).join(" ")} | shown ${s.shown.length} unique ${new Set(s.shown).size} | page asked ${s.homeFetches} | ready ${s.done ?? "-"} ms | ${s.bytes} bytes | spinner ${s.spinner} | no duration: ${[...new Set(s.unknown)].join(", ") || "-"} | errors ${s.errors.join("; ") || "-"} ${extra}`);
      let list;
      for (const [i, seed] of seeds.entries()) {
        await b.go("https://www.youtube.com/watch?v=" + seed); // Signed-out home is empty without history.
        await b.until('document.querySelector("video")?.currentTime > 2');
        await b.run('localStorage.removeItem("pt4-home")');
        await b.go("https://www.youtube.com/");
        await rendered(b);
        list = await state(b);
        add(`attempt ${i + 1}`, list, `| shown = saved ${same(list.shown, list.saved)}`);
      }
      await b.shot(join(tmpdir(), `pt4-${name}.png`));
      await b.go("https://www.youtube.com/"); await rendered(b);
      let s = await state(b);
      add("reload", s, `| same list ${same(s.shown, list.shown)}`);
      await b.run(`document.querySelector("ytd-rich-item-renderer a[href*='/watch?v=']").click()`);
      await b.until('location.pathname === "/watch"');
      await b.run('window.__mark = 1; __pt4.mode = null; document.querySelector("a#logo").click()');
      await b.until('location.pathname === "/"'); await rendered(b);
      s = await state(b);
      add("back to home", s, `| same document ${await b.run("return !!window.__mark")} | same list ${same(s.shown, list.shown)}`);
      const h = await health(b);
      out.push(`links ok ${h.links}/${h.total}, thumbnails ok ${h.images}/${h.total}`);
      if (name === "a") writeFileSync(file, await b.run('return localStorage.getItem("pt4-home")'));
      await b.run('const s = JSON.parse(localStorage.getItem("pt4-home")); s.at -= 6 * 3600e3 + 1000; localStorage.setItem("pt4-home", JSON.stringify(s))');
      await b.go("https://www.youtube.com/"); await rendered(b);
      s = await state(b);
      add("expired", s, `| same list ${same(s.shown, list.shown)} (expected false)`);
    });
  } catch (e) { out.push("FAILED " + e); }
  return `== ${name}\n${out.join("\n")}`;
}

async function restore() {
  const saved = JSON.parse(readFileSync(file, "utf8"));
  const hours = ((Date.now() - saved.at) / 3600e3).toFixed(2);
  return withFirefox(9343, ext, async (b) => {
    await b.go("https://www.youtube.com/robots.txt");
    // The age is reset only so the prototype does not discard the list being checked.
    await b.run(`localStorage.setItem("pt4-home", ${JSON.stringify(JSON.stringify({ ...saved, at: Date.now() }))})`);
    await b.go("https://www.youtube.com/"); await rendered(b, saved.items.length);
    const s = await state(b), h = await health(b);
    await b.shot(join(tmpdir(), "pt4-restaurar.png"));
    return `list age ${hours} h | shown ${s.shown.length} | same order ${same(s.shown, s.saved)} | page asked ${s.homeFetches} | links ok ${h.links}/${h.total} | thumbnails ok ${h.images}/${h.total} | errors ${s.errors.join("; ") || "-"}`;
  });
}

if (process.argv[2] === "restaurar") console.log(await restore());
else console.log((await Promise.all([build("a", 9341, ["aqz-KE-bpKQ", "I67dU1cjl1w"]), build("b", 9342, ["jNQXAC9IVRw", "dQw4w9WgXcQ"])])).join("\n"));
