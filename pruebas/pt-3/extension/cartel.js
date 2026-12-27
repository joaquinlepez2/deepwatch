// PT-3 throwaway prototype: a visible sign that the signed package is installed and running.
const sign = document.createElement("div");
sign.textContent = `DeepWatch PT-3 activo (v${browser.runtime.getManifest().version})`;
sign.style.cssText = "position:fixed;left:12px;bottom:72px;z-index:99999;padding:10px 14px;background:#0a7d33;color:#fff;font:16px sans-serif;border-radius:8px";
document.documentElement.append(sign);
setTimeout(() => sign.remove(), 10000);
