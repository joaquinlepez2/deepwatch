export type Mode = "ocio" | "estudio";
/** INS-01 CA2: anything other than exactly "estudio" means "ocio". Without a file, storage.managed throws. */
export const readMode = async (): Promise<Mode> => {
  try { return (await browser.storage.managed.get("modo")).modo === "estudio" ? "estudio" : "ocio"; } catch { return "ocio"; }
};
