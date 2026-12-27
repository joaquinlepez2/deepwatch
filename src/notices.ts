// FIL-01 CA4 and FIL-05: short notices, and the Shorts redirection.
import { element, mount } from "./layer.ts";

export const FAILURE_EVENT = "deepwatch:section";
export const SHORTS_REDIRECT = "/?deepwatch=shorts";
export const isShorts = (path: string): boolean => /^\/shorts(\/|$)/.test(path);

export const notify = (text: string): void => {
  const box = element("aside", text), close = element("button", "Entendido");
  box.className = "corner";
  box.setAttribute("role", "status");
  box.append(close);
  const host = mount(box);
  close.addEventListener("click", () => host.remove());
};

/** Returns false if the page is being left. */
export function startNotices(): boolean {
  if (isShorts(location.pathname)) { location.replace(SHORTS_REDIRECT); return false; }
  if (location.pathname + location.search === SHORTS_REDIRECT) {
    history.replaceState(history.state, "", "/");
    notify("DeepWatch no abre Shorts.");
  }
  const failed = new Set<string>();
  // Comes from the page, so only known values are accepted.
  document.addEventListener(FAILURE_EVENT, (e) => {
    const [, section, state] = /^(inicio|relacionados):(ok|failed)$/.exec(String((e as CustomEvent).detail)) ?? [];
    if (!section) return;
    if (state === "ok") failed.delete(section);
    else if (!failed.has(section)) {
      failed.add(section);
      const text = section === "inicio" ? "El inicio de YouTube cambió y no se puede filtrar, así que se ocultó." : "Los videos relacionados cambiaron y no se pueden filtrar, así que se ocultaron.";
      notify(`${text} DeepWatch ${browser.runtime.getManifest().version}`);
    }
    document.documentElement.dataset.deepwatchFailed = [...failed].join(" ");
  });
  return true;
}
