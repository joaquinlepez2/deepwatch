// FIL-04 CA2: comments start folded on every video, and the same button folds them again. On the mobile site they already open with a tap.
import { element, mount } from "./layer.ts";

export function startComments(): void {
  const page = document.documentElement;
  let video = "", host: HTMLElement | null = null;
  const button = element("button");
  const box = element("section");
  box.append(button);
  const open = (yes: boolean) => {
    page.toggleAttribute("data-deepwatch-comments", yes);
    button.textContent = yes ? "Ocultar comentarios" : "Mostrar comentarios";
    button.setAttribute("aria-expanded", String(yes));
  };
  open(false);
  button.addEventListener("click", () => open(!page.hasAttribute("data-deepwatch-comments")));

  setInterval(() => {
    const now = location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") ?? "" : "";
    if (now !== video) { video = now; open(false); }
    const comments = video ? document.querySelector("ytd-comments") : null;
    if (!comments) { host?.remove(); return; }
    if (host?.isConnected && host.nextElementSibling === comments) return;
    host ??= mount(box);
    comments.before(host);
  }, 500);
}
