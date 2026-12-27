const pintar = async () => {
  const { modo } = await leerModo();
  await browser.action.setBadgeText({ text: modo === "estudio" ? "EST" : "OCIO" });
};
browser.runtime.onInstalled.addListener(pintar);
browser.runtime.onStartup.addListener(pintar);
browser.runtime.onMessage.addListener(() => leerModo());
