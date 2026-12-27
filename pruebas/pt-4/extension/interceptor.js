// PT-4 throwaway prototype: fill the home feed up to 25 long videos and keep it fixed for 6 hours.
(() => {
  const TARGET = 25, MIN = 1200, MAX_REQUESTS = 10, TTL = 6 * 3600e3, KEY = "pt4-home";
  const log = (window.__pt4 = { mode: null, requests: 0, batches: [], unknown: [], homeFetches: 0, errors: [] });
  // Counts only, no titles or IDs, so it is safe to share. The code changes if the list does.
  log.resumen = () => {
    const ids = [...document.querySelectorAll("ytd-rich-item-renderer, ytm-rich-item-renderer")].filter((e) => e.getBoundingClientRect().height)
      .map((e) => e.querySelector('a[href*="/watch?v="]')?.getAttribute("href").match(/v=([\w-]{11})/)?.[1]);
    const code = [...ids.join()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
    return `PT-4 | sesión ${window.ytcfg?.get?.("LOGGED_IN") ? "sí" : "no"} | ${log.mode} | videos ${ids.length} (${new Set(ids).size} únicos) | pedidos ${log.requests} | tandas ${log.batches.map((b) => b.added + "/" + b.videos).join(" ") || "-"} | lista ${code} | errores ${log.errors.join("; ") || 0}`;
  };
  log.limpiar = () => { localStorage.removeItem(KEY); return "lista borrada"; };
  const isHome = () => location.pathname === "/";

  const seconds = (t) => {
    const m = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(t || "");
    return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : null;
  };
  const badges = (o, out = []) => {
    if (o && typeof o === "object") {
      if (o.thumbnailBadgeViewModel) out.push(o.thumbnailBadgeViewModel.text ?? "?");
      Object.values(o).forEach((v) => badges(v, out));
    }
    return out;
  };
  const video = (item) => {
    const c = item?.richItemRenderer?.content;
    const l = c?.lockupViewModel, v = c?.videoRenderer;
    if (l?.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
      const b = badges(l.contentImage);
      return { id: l.contentId, s: b.map(seconds).find((s) => s !== null) ?? null, b };
    }
    const m = c?.videoWithContextRenderer; // Mobile site.
    if (m?.videoId) {
      const time = m.lengthText?.simpleText ?? m.lengthText?.runs?.map((r) => r.text).join("");
      return { id: m.videoId, s: seconds(time), b: [time ?? "?"] };
    }
    if (v?.videoId) return { id: v.videoId, s: seconds(v.lengthText?.simpleText), b: [] };
    return null;
  };
  const token = (items) => items.map((i) => i.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token).find(Boolean);

  const load = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      return saved && Date.now() - saved.at < TTL && saved.items.length ? saved : null;
    } catch { return null; }
  };
  const save = (items) => { if (items.length) localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), items })); };

  let picked = [];
  const pick = (items) => {
    const ids = new Set(picked.map((i) => video(i).id));
    let videos = 0, added = 0;
    for (const item of items) {
      const v = video(item);
      if (!v) continue;
      videos++;
      if (v.s === null) log.unknown.push(v.b.join("|"));
      if (v.s === null || v.s < MIN || ids.has(v.id) || picked.length >= TARGET) continue;
      ids.add(v.id); picked.push(item); added++;
    }
    log.batches.push({ videos, added });
  };

  const grid = (data) => (data?.contents?.twoColumnBrowseResultsRenderer ?? data?.contents?.singleColumnBrowseResultsRenderer)?.tabs?.map((t) => t.tabRenderer?.content?.richGridRenderer).find(Boolean);
  const appended = (data) => data?.onResponseReceivedActions?.map((a) => a.appendContinuationItemsAction).find((a) => a?.continuationItems);

  // Full page load. The setter cannot wait, so without a saved list it leaves only YouTube's
  // own continuation item: the page shows its spinner and asks for more, and fetch answers.
  const initial = (data) => {
    const g = grid(data);
    // Mobile assigns the data twice, as text and as an object: the mark survives the round trip.
    if (!g || g.deepwatch) return;
    g.deepwatch = true;
    const saved = load();
    delete g.header;
    if (saved) { log.mode = "saved"; g.contents = saved.items; return; }
    log.mode = "filled";
    picked = []; pick(g.contents);
    if (picked.length >= TARGET || !token(g.contents)) { g.contents = picked.length ? picked : g.contents; save(picked); }
    else g.contents = g.contents.filter((i) => i.continuationItemRenderer);
  };

  let value;
  Object.defineProperty(window, "ytInitialData", {
    configurable: true, enumerable: true, get: () => value,
    set: (v) => {
      value = v;
      if (isHome()) try {
        if (typeof v === "string") { const data = JSON.parse(v); initial(data); value = JSON.stringify(data); } else initial(v);
      } catch (e) { log.errors.push(String(e)); }
    },
  });

  const nativeFetch = window.fetch;
  // Reads the body YouTube sends, which may be gzipped, so its headers can be reused.
  const readBody = async (request) => {
    const buffer = await request.clone().arrayBuffer(), b = new Uint8Array(buffer);
    const stream = b[0] === 0x1f && b[1] === 0x8b ? new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip")) : new Blob([buffer]).stream();
    return JSON.parse(await new Response(stream).text());
  };
  const fill = async (request, body, next) => {
    const headers = new Headers(request.headers);
    headers.delete("content-encoding");
    const { browseId, ...rest } = body;
    while (picked.length < TARGET && next && log.requests < MAX_REQUESTS) {
      log.requests++;
      const r = await nativeFetch(request.url, { method: "POST", headers, credentials: "include", body: JSON.stringify({ ...rest, continuation: next }) });
      if (!r.ok) { log.errors.push("continuation " + r.status); break; }
      const items = appended(await r.json())?.continuationItems ?? [];
      pick(items);
      next = token(items);
    }
    save(picked);
    log.done = Math.round(performance.now());
  };
  window.fetch = async function (input, init) {
    const url = String(input?.url ?? input);
    if (!/\/youtubei\/v1\/browse\b/.test(url)) return nativeFetch.call(this, input, init);
    const request = new Request(input, init);
    let body = null;
    try { body = await readBody(request); } catch (e) { log.errors.push("body " + e); }
    const first = body?.browseId === "FEwhat_to_watch", more = !!body?.continuation && isHome();
    if (first || more) log.homeFetches++;
    const response = await nativeFetch.call(this, request.clone());
    if (!(first || more) || !response.ok) return response;
    try {
      const data = await response.clone().json();
      if (first) {
        const g = grid(data), saved = load();
        if (!g) return response;
        delete g.header;
        if (saved) { log.mode = "saved"; g.contents = saved.items; }
        else {
          log.mode = "filled"; log.requests = 0; log.batches = [];
          picked = []; pick(g.contents);
          await fill(request, body, token(g.contents));
          if (picked.length) g.contents = picked;
        }
      } else {
        const a = appended(data);
        if (!a) return response;
        log.requests++;
        pick(a.continuationItems);
        await fill(request, body, token(a.continuationItems));
        a.continuationItems = picked;
      }
      return new Response(JSON.stringify(data), { status: response.status, headers: response.headers });
    } catch (e) { log.errors.push(String(e)); return response; }
  };
})();
