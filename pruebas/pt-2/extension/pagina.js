// Exposes both readings on the page so the test runner can check them.
(async () => {
  const directo = await leerModo();
  const fondo = await browser.runtime.sendMessage("modo").catch((e) => ({ error: String(e) }));
  document.documentElement.dataset.pt2 = JSON.stringify({ directo, fondo });
})();
