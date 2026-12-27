// Runs in the page context, before YouTube's scripts, and filters its data before it is drawn.
import { removeDistractions } from "./distractions.ts";
import { filterItems, hasMinimum } from "./filters.ts";
import { type MoreState, PRESS_EVENT, STATE_EVENT } from "./load-more.ts";
import type { Mode } from "./mode.ts";
import { FAILURE_EVENT, SHORTS_REDIRECT, isShorts } from "./notices.ts";
import { type Batch, hasLoadMore, isEmptyBatch, scrollTokens, skipEmptyBatches } from "./paging.ts";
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
  let held: symbol | null = null, lastWasEmpty = false;
  const announce = (state: MoreState) => document.dispatchEvent(new CustomEvent(STATE_EVENT, { detail: state }));

  const filter = (data: unknown, browseId?: string): Batch => {
    const path = location.pathname + location.search;
    const tokens = scrollTokens(data, path.startsWith("/watch"));
    if (hasLoadMore(path) || path.startsWith("/watch")) tokens.forEach((t) => waiting.add(t));
    removeDistractions(data);
    return { data, tokens, empty: isEmptyBatch(filterItems(data, { minimum: hasMinimum(mode, path, browseId) })) };
  };

  const report = (section: Section, ok: boolean) => document.dispatchEvent(new CustomEvent(FAILURE_EVENT, { detail: `${section}:${ok ? "ok" : "failed"}` }));
  /** FIL-05 CA1: hides the section if its structure is unknown or the filter breaks. */
  const guarded = (section: Section | null, expected: boolean, data: unknown, browseId?: string): Batch => {
    try {
      const known = section && isRecognized(section, data, expected, (part) => filterItems(structuredClone(part), { minimum: true }));
      const batch = filter(data, browseId);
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
      native.call(this, state, title, url);
    };
  }

  /** Resolves when the user asks for more. Rejects if they leave the page first. */
  const press = (signal: AbortSignal) => new Promise<void>((resolve, reject) => {
    const id = (held = Symbol()), url = location.href;
    const finish = (then: () => void, state: MoreState) => {
      clearInterval(timer);
      document.removeEventListener(PRESS_EVENT, onPress);
      signal.removeEventListener("abort", leave);
      if (held === id) { held = null; announce(state); }
      then();
    };
    const onPress = () => { if (held === id) finish(resolve, "loading"); };
    const leave = () => { lastWasEmpty = false; finish(() => reject(new DOMException("The page changed", "AbortError")), "none"); };
    const timer = setInterval(() => { if (location.href !== url) leave(); }, 500);
    document.addEventListener(PRESS_EVENT, onPress);
    signal.addEventListener("abort", leave);
    announce(lastWasEmpty ? "empty" : "ready");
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
        if (typeof v === "string") { const data = JSON.parse(v); guarded(section, true, data); value = JSON.stringify(data); } else guarded(section, true, v);
      } catch (e) { console.warn("DeepWatch: initial data not filtered", e); }
    },
  });

  window.fetch = async function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
    if (!API.test(input instanceof Request ? input.url : String(input))) return nativeFetch.call(this as Window, input, init);
    const request = new Request(input, init);
    const body = await readBody(request.clone()).catch((): Body => ({}));
    const more = !!body.continuation && waiting.has(body.continuation);
    if (more) await press(request.signal);
    const spare = more ? request.clone() : null;
    try {
      const response = await nativeFetch.call(this as Window, request);
      if (!response.ok) return response;
      try {
        // During a navigation the address may still be the previous one: the request says what it is for.
        const section = body.continuation ? null : body.browseId === "FEwhat_to_watch" ? "inicio" : /\/(next|get_watch)\b/.test(request.url) ? "relacionados" : null;
        let batch = guarded(section, section === "inicio", await response.clone().json(), body.browseId);
        if (spare) {
          const headers = new Headers(spare.headers);
          headers.delete("content-encoding");
          batch = await skipEmptyBatches(batch, async (continuation) => {
            const r = await nativeFetch(spare.url, { method: "POST", headers, credentials: "include", signal: request.signal, body: JSON.stringify({ ...body, continuation }) });
            return r.ok ? filter(await r.json()) : null;
          }).catch(() => batch); // A failed extra request keeps what the first one brought.
          lastWasEmpty = batch.empty;
        }
        return rebuild(response, batch.data);
      } catch (e) {
        console.warn("DeepWatch: response not filtered", e);
        return response;
      }
    } finally {
      if (more && !held) announce("none");
    }
  };
}
