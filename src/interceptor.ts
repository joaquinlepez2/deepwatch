// Runs in the page context, before YouTube's scripts, and filters its data before it is drawn.
import { removeDistractions } from "./distractions.ts";
import { filterItems, hasMinimum } from "./filters.ts";
import { startHomeFeed } from "./home-feed.ts";
import { type MoreState, PRESS_EVENT, STATE_EVENT } from "./load-more.ts";
import type { Mode } from "./mode.ts";
import { FAILURE_EVENT, SHORTS_REDIRECT, isShorts } from "./notices.ts";
import { type Batch, gatherBatches, hasLoadMore, isEmpty, scrollTokens, toBatch } from "./paging.ts";
import { type Length, limitRelated, readLengths } from "./related.ts";
import { emptyHome, isBlockedInStudy, removeShelves } from "./study.ts";
import { type Section, isRecognized, sectionOf } from "./recognize.ts";

const API = /\/youtubei\/v1\/(browse|search|next|get_watch|guide)(?:\?|$)/;
type Body = { browseId?: string; continuation?: string };

// YouTube may send the request body compressed.
const readBody = async (request: Request): Promise<Body> => {
  const bytes = new Uint8Array(await request.arrayBuffer());
  const stream = new Blob([bytes]).stream();
  return JSON.parse(await new Response(bytes[0] === 0x1f && bytes[1] === 0x8b ? stream.pipeThrough(new DecompressionStream("gzip")) : stream).text());
};

export function startInterceptor(mode: Mode): void {
  const nativeFetch = window.fetch;
  const waiting = new Set<string>(); // Continuations that need "Cargar más".
  let lastWasEmpty = false;
  const study = mode === "estudio";
  document.documentElement.dataset.deepwatchMode = mode; // For the CSS, before anything is drawn.
  if (study && isBlockedInStudy(location.pathname)) location.replace("/");
  const home = mode === "ocio" ? startHomeFeed() : null;
  const lengths = new Map<string, Length>();
  const announce = (state: MoreState) => document.dispatchEvent(new CustomEvent(STATE_EVENT, { detail: state }));

  const filter = (data: unknown, browseId?: string, search = location.pathname === "/results"): Batch => {
    const path = location.pathname + location.search;
    const tokens = scrollTokens(data, path.startsWith("/watch"));
    if (hasLoadMore(path) || path.startsWith("/watch")) tokens.forEach((t) => waiting.add(t));
    removeDistractions(data, mode);
    if (study && search) removeShelves(data);
    if (study && (browseId ? browseId === "FEwhat_to_watch" : location.pathname === "/")) emptyHome(data);
    readLengths(data, lengths);
    const count = filterItems(data, { minimum: hasMinimum(mode, path, browseId) });
    limitRelated(data, lengths, study ? 0 : undefined);
    return toBatch(data, tokens, count);
  };

  const report = (section: Section, ok: boolean) => document.dispatchEvent(new CustomEvent(FAILURE_EVENT, { detail: `${section}:${ok ? "ok" : "failed"}` }));
  /** FIL-05 CA1: hides the section if its structure is unknown or the filter breaks. */
  const guarded = (found: Section | null, expected: boolean, data: unknown, browseId?: string, search?: boolean): Batch => {
    const section = study && found === "inicio" ? null : found; // In study mode the home feed is always hidden.
    try {
      const known = section && isRecognized(section, data, expected, (part) => filterItems(structuredClone(part), { minimum: true }));
      const batch = filter(data, browseId, search);
      if (section && known !== null) report(section, known!);
      return batch;
    } catch (e) {
      if (section) report(section, false);
      throw e;
    }
  };

  // FIL-01 CA4: opening a Short from inside the site.
  for (const name of ["pushState", "replaceState"] as const) {
    const native = history[name];
    history[name] = function (this: History, state: unknown, title: string, url?: string | URL | null) {
      if (url != null && isShorts(new URL(url, location.href).pathname)) { location.assign(SHORTS_REDIRECT); return; }
      if (study && url != null && isBlockedInStudy(new URL(url, location.href).pathname)) { location.assign("/"); return; }
      native.call(this, state, title, url);
    };
  }

  // One held request per address. Leaving a page keeps its request: YouTube also keeps the page, and when
  // the user comes back it shows it again without asking for more.
  const here = () => location.pathname + location.search;
  const holds = new Map<string, { state: MoreState; release: () => void }>(), loading = new Set<string>();
  let told: MoreState = "none", watching = false;
  const sync = () => {
    const state = loading.has(here()) ? "loading" : holds.get(here())?.state ?? "none";
    if (state !== told) announce((told = state));
  };
  document.addEventListener(PRESS_EVENT, () => {
    const url = here(), hold = holds.get(url);
    if (!hold) return;
    holds.delete(url);
    loading.add(url);
    sync();
    hold.release();
  });
  /** Resolves when the user asks for more on that page. Rejects only if YouTube cancels its request. */
  const press = (url: string, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
    const hold = { state: (lastWasEmpty ? "empty" : "ready") as MoreState, release: resolve };
    lastWasEmpty = false;
    holds.set(url, hold);
    signal.addEventListener("abort", () => {
      if (holds.get(url) === hold) holds.delete(url);
      sync();
      reject(new DOMException("Cancelled", "AbortError"));
    });
    if (!watching) { watching = true; setInterval(sync, 300); }
    sync();
  });

  const rebuild = (response: Response, data: unknown): Response => {
    const filtered = new Response(JSON.stringify(data), { status: response.status, statusText: response.statusText, headers: response.headers });
    Object.defineProperty(filtered, "url", { value: response.url });
    return filtered;
  };

  let value: unknown;
  Object.defineProperty(window, "ytInitialData", {
    configurable: true, enumerable: true,
    get: () => value,
    set: (v: unknown) => {
      value = v;
      const section = sectionOf(location.pathname + location.search);
      try {
        // The mobile site assigns it as text.
        const data = typeof v === "string" ? JSON.parse(v) : v;
        guarded(section, true, data);
        if (typeof v === "string") value = JSON.stringify(data);
        if (section === "inicio") home?.initial(data);
        if (typeof v === "string") value = JSON.stringify(data);
      } catch (e) { console.warn("DeepWatch: initial data not filtered", e); }
    },
  });

  // Only read, to know how long the current video is.
  let player: unknown;
  Object.defineProperty(window, "ytInitialPlayerResponse", {
    configurable: true, enumerable: true,
    get: () => player,
    set: (v: unknown) => {
      player = v;
      try { readLengths(typeof v === "string" ? JSON.parse(v) : v, lengths); } catch { /* Unknown duration. */ }
    },
  });

  window.fetch = async function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
    const address = input instanceof Request ? input.url : String(input);
    if (/\/youtubei\/v1\/player(?:\?|$)/.test(address)) {
      const response = await nativeFetch.call(this as Window, input, init);
      response.clone().json().then((data) => readLengths(data, lengths)).catch(() => {});
      return response;
    }
    if (!API.test(address)) return nativeFetch.call(this as Window, input, init);
    const request = new Request(input, init), url = here();
    const body = await readBody(request.clone()).catch((): Body => ({}));
    const more = !!body.continuation && waiting.has(body.continuation);
    if (more) await press(url, request.signal);
    const atHome = !!home && (body.browseId === "FEwhat_to_watch" ? !body.continuation : home.isMore(body.continuation));
    const spare = more || atHome ? request.clone() : null;
    try {
      const response = await nativeFetch.call(this as Window, request);
      if (!response.ok) return response;
      try {
        // During a navigation the address may still be the previous one: the request says what it is for.
        const section = body.continuation ? null : body.browseId === "FEwhat_to_watch" ? "inicio" : /\/(next|get_watch)\b/.test(request.url) ? "relacionados" : null;
        const search = /\/search\b/.test(request.url);
        let batch = guarded(section, section === "inicio", await response.clone().json(), body.browseId, search);
        if (spare) {
          const headers = new Headers(spare.headers);
          headers.delete("content-encoding");
          const { browseId: _, ...rest } = body;
          const follow = async (continuation: string) => {
            const r = await nativeFetch(spare.url, { method: "POST", headers, credentials: "include", signal: request.signal, body: JSON.stringify({ ...rest, continuation }) });
            return r.ok ? filter(await r.json(), undefined, search) : null;
          };
          // The data is already filtered, so an error here never shows the original feed.
          if (atHome) await home!.fill(batch.data, follow).catch((e) => console.warn("DeepWatch: home list incomplete", e));
          else {
            batch = await gatherBatches(batch, follow);
            lastWasEmpty = isEmpty(batch);
          }
        }
        return rebuild(response, batch.data);
      } catch (e) {
        console.warn("DeepWatch: response not filtered", e);
        return response;
      }
    } finally {
      if (more) { loading.delete(url); sync(); }
    }
  };
}
