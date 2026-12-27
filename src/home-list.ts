// Extension side of the fixed home list: gives it to the page, sends it to be stored and says when it renews.
import { HOME_KEY, type SavedHome, freshHome, renewsAt } from "./home.ts";
import { GET_EVENT, LIST_EVENT, SAVE_EVENT } from "./home-feed.ts";
import { element, mount } from "./layer.ts";

export function startHomeList(): void {
  let saved: SavedHome | null = null, host: HTMLElement | null = null;
  const give = () => document.dispatchEvent(new CustomEvent(LIST_EVENT, { detail: JSON.stringify(saved?.items ?? null) }));
  const read = async () => {
    saved = freshHome((await browser.storage.local.get(HOME_KEY))[HOME_KEY], Date.now());
    give();
  };
  document.addEventListener(GET_EVENT, read);
  document.addEventListener(SAVE_EVENT, async (e) => {
    try { await browser.runtime.sendMessage({ type: "home", items: JSON.parse(String((e as CustomEvent).detail)) }); } catch (error) { console.warn("DeepWatch: home list not saved", error); }
    await read();
  });
  if (location.pathname === "/") void read();

  // OCI-01 CA5.
  const text = element("p"), box = element("section");
  box.append(text);
  setInterval(() => {
    const cards = location.pathname === "/" && saved ? [...document.querySelectorAll<HTMLElement>("ytd-rich-item-renderer, ytm-rich-item-renderer")] : [];
    const list = cards.find((c) => c.getClientRects().length)?.parentElement;
    if (!list || !saved) { host?.remove(); return; }
    const at = renewsAt(saved), count = saved.items.length;
    const time = new Date(at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
    text.textContent = Date.now() < at ? `Eso es todo: ${count} videos. La lista se renueva a las ${time}.` : "La lista ya se puede renovar. Recarga la página.";
    if (host?.isConnected && host.previousElementSibling === list) return;
    host ??= mount(box);
    list.after(host);
  }, 1000);
}
