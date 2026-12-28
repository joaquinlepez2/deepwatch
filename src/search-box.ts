// EST-01: in study mode the home page is only a search box.
import { element, mount } from "./layer.ts";
import { readMode } from "./mode.ts";

export async function startSearchBox(): Promise<void> {
  if ((await readMode()) !== "estudio") return;
  let host: HTMLElement | null = null;
  const form = element("form"), input = element("input"), button = element("button", "Buscar");
  input.type = "search";
  input.placeholder = "¿Qué quieres buscar?";
  input.setAttribute("aria-label", "Buscar en YouTube");
  form.append(input, button);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (query) location.assign("/results?search_query=" + encodeURIComponent(query));
  });
  // Otherwise YouTube takes letters as shortcuts, because it cannot see that they go to a text field.
  for (const type of ["keydown", "keyup", "keypress"]) {
    window.addEventListener(type, (e) => { if (host && e.target === host) e.stopImmediatePropagation(); }, true);
  }
  const update = () => {
    if (location.pathname !== "/") { host?.remove(); host = null; return; }
    if (host?.isConnected) return;
    input.value = "";
    host = mount(form);
    input.focus();
  };
  update();
  setInterval(update, 300);
  // YouTube may move the focus while it starts.
  window.addEventListener("load", () => { if (host && document.activeElement === document.body) input.focus(); });
}
