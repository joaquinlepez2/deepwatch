// Runs in the page context, before YouTube's scripts, and filters its data before it is drawn.
import { filterItems, hasMinimum } from "./filters.ts";
import { type MoreState, PRESS_EVENT, STATE_EVENT } from "./load-more.ts";
import type { Mode } from "./mode.ts";
import { type Batch, hasLoadMore, isEmptyBatch, scrollTokens, skipEmptyBatches } from "./paging.ts";

const API = /\/youtubei\/v1\/(browse|search|next|get_watch)(?:\?|$)/;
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
    const tokens = scrollTokens(data);
    if (hasLoadMore(path)) tokens.forEach((t) => waiting.add(t));
    return { data, tokens, empty: isEmptyBatch(filterItems(data, { minimum: hasMinimum(mode, path, browseId) })) };
  };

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
      try {
        // The mobile site assigns it as text.
        if (typeof v === "string") { const data = JSON.parse(v); filter(data); value = JSON.stringify(data); } else filter(v);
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
        let batch = filter(await response.clone().json(), body.browseId);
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
