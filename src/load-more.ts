// FIL-03: the "Cargar más" button. The interceptor holds YouTube's request until it is pressed.
import { element, mount } from "./layer.ts";

export const STATE_EVENT = "deepwatch:more-state", PRESS_EVENT = "deepwatch:more";
/** "empty": ready again, after several batches with nothing to show. */
export type MoreState = "none" | "ready" | "loading" | "empty";
const NEAR_END = 600;

export function startLoadMore(): void {
  let state: MoreState = "none", host: HTMLElement | null = null;
  const button = element("button"), notice = element("p", "No apareció nada que cumpla los filtros. Puedes seguir buscando.");
  const box = element("aside");
  box.className = "center";
  box.setAttribute("role", "status");
  box.append(notice, button);
  button.addEventListener("click", () => document.dispatchEvent(new Event(PRESS_EVENT)));

  // Mobile comments scroll inside a panel, so the position of the page says nothing there.
  const inPanel = () => location.host === "m.youtube.com" && location.pathname === "/watch";
  const folded = () => location.pathname === "/watch" && !inPanel() && !document.documentElement.hasAttribute("data-deepwatch-comments");
  const draw = () => {
    const page = document.documentElement;
    const show = state !== "none" && !folded() && (inPanel() || page.scrollHeight - (scrollY + innerHeight) < NEAR_END);
    button.textContent = state === "loading" ? "Cargando…" : "Cargar más";
    button.disabled = state === "loading";
    notice.hidden = state !== "empty";
    if (show && !host?.isConnected) host = mount(box);
    else if (!show) { host?.remove(); host = null; }
  };
  // Comes from the page, so only known values are accepted.
  document.addEventListener(STATE_EVENT, (e) => {
    const detail = (e as CustomEvent).detail;
    if (detail !== "none" && detail !== "ready" && detail !== "loading" && detail !== "empty") return;
    state = detail;
    // YouTube's spinner would suggest that something is loading.
    document.documentElement.toggleAttribute("data-deepwatch-more", state === "ready" || state === "empty");
    draw();
  });
  document.addEventListener("scroll", draw, { passive: true });
  new ResizeObserver(draw).observe(document.documentElement);
}
