// PT-2 throwaway prototype. Anything other than exactly "estudio" means "ocio".
globalThis.leerModo = async () => {
  const start = performance.now();
  let valor, error = null;
  try { valor = (await browser.storage.managed.get("modo")).modo; } catch (e) { error = String(e.message ?? e); }
  return { modo: valor === "estudio" ? "estudio" : "ocio", valor: valor ?? null, error, ms: +(performance.now() - start).toFixed(1) };
};
