// FIL-04 CA2: comments start folded on every video. On the mobile site they already open with a tap.
import { element, mount } from "./layer.ts";

export function startComments(): void {
  const page = document.documentElement;
  let video = "", host: HTMLElement | null = null;
  const button = element("button", "Mostrar comentarios");
  const box = element("section");
  box.append(button);
  button.addEventListener("click", () => { page.toggleAttribute("data-deepwatch-comments", true); host?.remove(); });

  setInterval(() => {
    const now = location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") ?? "" : "";
    if (now !== video) { video = now; page.removeAttribute("data-deepwatch-comments"); }
    const comments = video ? document.querySelector("ytd-comments") : null;
    if (!comments || page.hasAttribute("data-deepwatch-comments")) { host?.remove(); return; }
    if (host?.isConnected && host.nextElementSibling === comments) return;
    host ??= mount(box);
    comments.before(host);
  }, 500);
}
