// PT-1 throwaway prototype: filter YouTube data before the page renders it.
(() => {
  const FILTER = true; // The test runner flips this for the control run.
  const MIN = 1200;
  const log = (window.__pt1 = {
    filter: FILTER, start: performance.now(), dropped: {}, kept: {}, sources: [], errors: [], seen: {},
  });

  // Counts only, no titles or IDs, so it is safe to share.
  log.resumen = () => `PT-1 | sesión ${window.ytcfg?.get?.("LOGGED_IN") ? "sí" : "no"} | ${location.pathname} | quitados ${Object.keys(log.dropped).length} | vistos ${Object.keys(log.seen).length} | quedan ${Object.keys(log.kept).length} | errores ${log.errors.length}`;

  const seconds = (t) => {
    const m = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(t || "");
    return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : null;
  };
  const text = (o) => o?.simpleText ?? o?.runs?.map((r) => r.text).join("") ?? o?.content;

  // Finds the first duration-looking badge inside a lockup.
  const badge = (o) => {
    if (!o || typeof o !== "object") return null;
    if (o.thumbnailBadgeViewModel) {
      const s = seconds(o.thumbnailBadgeViewModel.text);
      if (s !== null) return s;
    }
    for (const v of Object.values(o)) {
      const s = badge(v);
      if (s !== null) return s;
    }
    return null;
  };

  const classify = (item) => {
    const o = item?.richItemRenderer?.content ?? item;
    if (!o || typeof o !== "object") return null;
    if (item.richSectionRenderer?.content?.richShelfRenderer?.icon?.iconType === "YOUTUBE_SHORTS_BRAND_24" ||
        item.richSectionRenderer?.content?.richShelfRenderer?.isShorts) return { short: true };
    const shelf = (o.gridShelfViewModel ?? item.richSectionRenderer?.content?.gridShelfViewModel)?.contents; // Mobile: remove the whole shelf, title included.
    if (shelf?.length && shelf.every((i) => i.shortsLockupViewModel)) return { short: true };
    if (o.reelShelfRenderer || o.shortsLockupViewModel || o.reelItemRenderer) return { short: true };
    const v = o.videoRenderer || o.compactVideoRenderer || o.gridVideoRenderer || o.videoWithContextRenderer;
    if (v?.videoId) return { id: v.videoId, s: seconds(text(v.lengthText)) };
    const l = o.lockupViewModel;
    if (l?.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") return { id: l.contentId, s: badge(l.contentImage) };
    return null;
  };

  const collectShorts = (o) => {
    if (!o || typeof o !== "object") return;
    const id = o.reelWatchEndpoint?.videoId;
    if (id) log.dropped[id] = "short";
    Object.values(o).forEach(collectShorts);
  };

  const walk = (o, c) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) {
      for (let i = o.length - 1; i >= 0; i--) {
        const k = classify(o[i]);
        if (!k) continue;
        if (k.short) collectShorts(o[i]);
        // Unknown durations are kept here: the prototype only measures timing.
        else if (k.s === null || k.s >= MIN) { log.kept[k.id] = k.s; c.kept++; continue; }
        else log.dropped[k.id] = k.s;
        c.dropped++;
        if (FILTER) o.splice(i, 1);
      }
    }
    Object.values(o).forEach((v) => walk(v, c));
  };

  const run = (data, source) => {
    const t = performance.now();
    const c = { source, at: Math.round(t), kept: 0, dropped: 0 };
    try { walk(data, c); } catch (e) { log.errors.push(source + ": " + e); }
    c.ms = +(performance.now() - t).toFixed(1);
    log.sources.push(c);
    return data;
  };

  for (const name of ["ytInitialData", "ytInitialPlayerResponse"]) {
    let value;
    Object.defineProperty(window, name, {
      configurable: true, enumerable: true,
      get: () => value,
      set: (v) => {
        const isText = typeof v === "string";
        try { value = isText ? JSON.stringify(run(JSON.parse(v), name + ":string")) : run(v, name); }
        catch (e) { value = v; log.errors.push(name + ": " + e); }
      },
    });
  }

  const nativeFetch = window.fetch;
  window.fetch = async function (input, init) {
    const response = await nativeFetch.call(this, input, init);
    const url = String(input?.url ?? input);
    const m = /\/youtubei\/v1\/(browse|search|next|player|guide|get_watch)\b/.exec(url);
    const other = !m && /\/youtubei\/v1\/([\w\/]+)/.exec(url);
    if (other) (log.other ??= []).push(other[1]);
    if (!m || !response.ok) return response;
    try {
      const data = run(await response.clone().json(), "fetch:" + m[1]);
      const out = new Response(JSON.stringify(data), {
        status: response.status, statusText: response.statusText, headers: response.headers,
      });
      Object.defineProperty(out, "url", { value: response.url });
      return out;
    } catch (e) {
      log.errors.push(m[1] + ": " + e);
      return response;
    }
  };

  const nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (/\/youtubei\/v1\/(browse|search|next)\b/.test(url)) log.sources.push({ source: "XHR (not filtered)", url: String(url) });
    return nativeOpen.call(this, method, url, ...rest);
  };

  // Detector: records every dropped video whose link has a visible box, even briefly.
  // Mutation callbacks run before painting, so a frame cannot slip through unseen.
  const check = () => {
    for (const a of document.querySelectorAll('a[href*="/watch?v="], a[href*="/shorts/"]')) {
      const m = /(?:[?&]v=|\/shorts\/)([\w-]{11})/.exec(a.getAttribute("href"));
      if (!m || log.seen[m[1]] || !(m[1] in log.dropped)) continue;
      const r = a.getBoundingClientRect();
      if (r.width && r.height) log.seen[m[1]] = { at: Math.round(performance.now()), path: location.pathname, parent: a.closest("ytd-rich-item-renderer,ytd-video-renderer,yt-lockup-view-model,ytm-shorts-lockup-view-model,ytd-reel-shelf-renderer")?.localName };
    }
  };
  new MutationObserver(check).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["href", "hidden", "style"] });
  const frame = () => { check(); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
})();
