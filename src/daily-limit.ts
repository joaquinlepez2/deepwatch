// Measures activity in this tab and covers the page when the daily limit is reached.
import type { ActivityReport } from "./background.ts";
import { DAILY_LIMIT_MINUTES } from "./config.ts";
import { type Usage, USAGE_KEY, formatDuration, isBlocked, nextReset, readUsage, remaining, usedToday } from "./usage.ts";

const REPORT_MS = 15_000;
const STYLE = `
  dialog { box-sizing: border-box; width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; border: 0; padding: 24px;
    background: #14171c; color: #e8eaed; font: 18px/1.5 system-ui, sans-serif; text-align: center; outline: none; }
  dialog[open] { display: grid; place-content: center; }
  h1 { font-size: 28px; margin: 0 0 12px; } p { margin: 4px 0; }
  aside { position: fixed; z-index: 2147483647; right: 16px; bottom: 72px; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 14px 16px;
    border-radius: 10px; background: #14171c; color: #e8eaed; font: 15px/1.4 system-ui, sans-serif; box-shadow: 0 2px 16px #0008; }
  button { margin-left: 12px; padding: 6px 12px; border: 1px solid #8a919c; border-radius: 6px; background: none; color: inherit; font: inherit; }`;

const element = (tag: string, text = "") => Object.assign(document.createElement(tag), { textContent: text });
const mount = (content: HTMLElement): HTMLElement => {
  const host = element("deepwatch-layer");
  host.attachShadow({ mode: "closed" }).append(element("style", STYLE), content);
  document.documentElement.append(host);
  return host;
};

export function startDailyLimit(): void {
  let usage: Usage = readUsage(undefined);
  let screen: { host: HTMLElement; dialog: HTMLDialogElement } | null = null;
  let warning: HTMLElement | null = null;
  let timer = 0;

  const videos = () => [...document.querySelectorAll<HTMLMediaElement>("video, audio")];
  const visible = () => document.visibilityState === "visible";
  const active = () => !screen && (visible() || videos().some((v) => !v.paused && !v.ended));
  const pauseAll = () => videos().forEach((v) => v.pause());

  // performance.now() stops while the computer sleeps and ignores clock changes.
  let last = performance.now(), wasActive = false;
  const report = () => {
    const now = performance.now(), elapsed = now - last, count = wasActive;
    last = now;
    wasActive = active();
    if (!count || elapsed <= 0) return;
    const message: ActivityReport = { type: "activity", elapsed, visible: visible() };
    browser.runtime.sendMessage(message).then((r?: { warn: boolean }) => { if (r?.warn) warn(); }, () => {});
  };

  const warn = () => {
    warning?.remove();
    const box = element("aside", `Quedan ${Math.ceil(remaining(usage, Date.now()) / 60_000)} minutos de YouTube por hoy.`);
    const close = element("button", "Entendido");
    close.addEventListener("click", () => { warning?.remove(); warning = null; });
    box.setAttribute("role", "status");
    box.append(close);
    warning = mount(box);
  };

  const block = (now: number) => {
    pauseAll();
    if (screen?.host.isConnected) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    warning?.remove();
    const dialog = document.createElement("dialog");
    const time = new Date(nextReset(now)).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
    dialog.append(
      element("h1", "Terminó tu tiempo de YouTube por hoy"),
      element("p", `Usaste ${formatDuration(usedToday(usage, now))} de ${formatDuration(DAILY_LIMIT_MINUTES * 60_000)}.`),
      element("p", `Se desbloquea a las ${time}.`),
    );
    dialog.addEventListener("cancel", (e) => e.preventDefault());
    // Firefox closes a dialog on a second Escape even if the first one was prevented.
    dialog.addEventListener("close", () => { if (screen?.dialog === dialog && dialog.isConnected) dialog.showModal(); });
    screen = { host: mount(dialog), dialog };
    dialog.showModal();
  };

  const update = () => {
    clearTimeout(timer);
    const now = Date.now(), blocked = isBlocked(usage, now);
    if (blocked) block(now);
    else if (screen) {
      pauseAll();
      const { host } = screen;
      screen = null;
      host.remove();
    }
    report();
    const next = blocked ? nextReset(now) - now : remaining(usage, now);
    timer = window.setTimeout(update, Math.min(REPORT_MS, Math.max(500, next)));
  };

  // Capture phase: media events do not bubble.
  for (const type of ["play", "playing", "pause", "ended"]) {
    document.addEventListener(type, (e) => {
      if (screen && (type === "play" || type === "playing")) (e.target as HTMLMediaElement).pause();
      report();
    }, true);
  }
  document.addEventListener("visibilitychange", report);
  window.addEventListener("pagehide", report);
  window.addEventListener("pageshow", (e) => { if (e.persisted) { last = performance.now(); update(); } });
  for (const type of ["keydown", "keyup", "keypress"]) {
    window.addEventListener(type, (e) => { if (screen) e.stopImmediatePropagation(); }, true);
  }

  browser.storage.local.onChanged.addListener((changes) => {
    if (!changes[USAGE_KEY]) return;
    usage = readUsage(changes[USAGE_KEY].newValue);
    if (isBlocked(usage, Date.now()) !== !!screen) update();
  });
  browser.storage.local.get(USAGE_KEY).then((stored) => { usage = readUsage(stored[USAGE_KEY]); update(); });
  report();
}
