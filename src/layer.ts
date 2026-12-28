// Elements drawn over the page, in a closed shadow root so YouTube's styles and scripts do not reach them.
const STYLE = `
  dialog { box-sizing: border-box; width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; border: 0; padding: 24px;
    background: #14171c; color: #e8eaed; font: 18px/1.5 system-ui, sans-serif; text-align: center; outline: none; }
  dialog[open] { display: grid; place-content: center; }
  h1 { font-size: 28px; margin: 0 0 12px; } p { margin: 4px 0; }
  aside { position: fixed; z-index: 2147483647; bottom: 72px; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 14px 16px;
    border-radius: 10px; background: #14171c; color: #e8eaed; font: 15px/1.4 system-ui, sans-serif; box-shadow: 0 2px 16px #0008; }
  aside.corner { right: 16px; } aside.corner button { margin-left: 12px; }
  aside.center { left: 50%; transform: translateX(-50%); width: max-content; text-align: center; } aside.center p { margin: 0 0 8px; }
  section { margin: 16px 0; font: 15px/1.4 system-ui, sans-serif; color: #8a919c; }
  form { position: fixed; z-index: 1; top: 38%; left: 50%; transform: translateX(-50%); display: flex; gap: 8px; width: min(640px, calc(100vw - 32px)); box-sizing: border-box;
    padding: 16px; border-radius: 12px; background: #14171c; color: #e8eaed; font: 18px/1.4 system-ui, sans-serif; }
  input { flex: 1; min-width: 0; padding: 10px 12px; border: 1px solid #8a919c; border-radius: 6px; background: #0b0d10; color: inherit; font: inherit; }
  button { padding: 6px 12px; border: 1px solid #8a919c; border-radius: 6px; background: none; color: inherit; font: inherit; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }`;

export const element = <K extends keyof HTMLElementTagNameMap>(tag: K, text = ""): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), { textContent: text });

export const mount = (content: HTMLElement): HTMLElement => {
  const host = document.createElement("deepwatch-layer");
  host.attachShadow({ mode: "closed" }).append(element("style", STYLE), content);
  document.documentElement.append(host);
  return host;
};
