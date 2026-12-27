// Runs in the page context, before YouTube's scripts, and filters its data before it is drawn.
import { filterItems, hasMinimum } from "./filters.ts";
import type { Mode } from "./mode.ts";

const API = /\/youtubei\/v1\/(browse|search|next|get_watch)(?:\?|$)/;

// YouTube may send the request body compressed.
const readBody = async (request: Request): Promise<{ browseId?: string }> => {
  const bytes = new Uint8Array(await request.arrayBuffer());
  const stream = new Blob([bytes]).stream();
  return JSON.parse(await new Response(bytes[0] === 0x1f && bytes[1] === 0x8b ? stream.pipeThrough(new DecompressionStream("gzip")) : stream).text());
};

export function startInterceptor(mode: Mode): void {
  const filter = (data: unknown, browseId?: string) => filterItems(data, { minimum: hasMinimum(mode, location.pathname + location.search, browseId) });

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

  const nativeFetch = window.fetch;
  window.fetch = async function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
    if (!API.test(input instanceof Request ? input.url : String(input))) return nativeFetch.call(this as Window, input, init);
    const request = new Request(input, init);
    const body = readBody(request.clone()).catch(() => ({}) as { browseId?: string });
    const response = await nativeFetch.call(this as Window, request);
    if (!response.ok) return response;
    try {
      const data = await response.clone().json();
      filter(data, (await body).browseId);
      const filtered = new Response(JSON.stringify(data), { status: response.status, statusText: response.statusText, headers: response.headers });
      Object.defineProperty(filtered, "url", { value: response.url });
      return filtered;
    } catch (e) {
      console.warn("DeepWatch: response not filtered", e);
      return response;
    }
  };
}
