// Development only: keeps a copy of the data YouTube loads, without changing it.
(() => {
  const captured = (window.__capture = {});
  let value;
  Object.defineProperty(window, "ytInitialData", {
    configurable: true, enumerable: true, get: () => value,
    set: (v) => { value = v; captured.initial ??= typeof v === "string" ? v : JSON.stringify(v); },
  });
  const nativeFetch = window.fetch;
  window.fetch = async function (input, init) {
    const response = await nativeFetch.call(this, input, init);
    const name = /\/youtubei\/v1\/(browse|search|next|guide|get_watch)\b/.exec(String(input?.url ?? input))?.[1];
    if (name && response.ok) response.clone().text().then((t) => { captured[name] ??= t; }, () => {});
    return response;
  };
})();
