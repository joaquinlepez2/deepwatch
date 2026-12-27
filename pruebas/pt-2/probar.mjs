// Usage: node probar.mjs   Simulates Linux users with temporary HOME folders; the real one is not touched.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withFirefox } from "../firefox.mjs";
const ext = join(import.meta.dirname, "extension"), ID = "pt2@deepwatch.invalid";
const manifest = (modo) => JSON.stringify({ name: ID, description: "DeepWatch PT-2", type: "storage", data: { modo } });
const OLD = ".mozilla/managed-storage", XDG = ".config/mozilla/managed-storage";
const cases = [
  ["file with estudio", OLD, manifest("estudio"), "estudio"],
  ["no file", null, null, "ocio"],
  ["file with ocio", OLD, manifest("ocio"), "ocio"],
  ["invalid value", OLD, manifest("Estudio!"), "ocio"],
  ["wrong type", OLD, manifest(1), "ocio"],
  ["broken JSON", OLD, '{"name": ', "ocio"],
  ["XDG folder with estudio", XDG, manifest("estudio"), null], // Informative: is this folder read?
];
async function check([name, folder, content, expected], port) {
  const home = mkdtempSync(join(tmpdir(), "deepwatch-home-"));
  const put = (text) => { mkdirSync(join(home, folder), { recursive: true }); writeFileSync(join(home, folder, ID + ".json"), text); };
  try {
    if (folder) put(content);
    const env = { HOME: home, XDG_CONFIG_HOME: join(home, ".config"), XDG_CACHE_HOME: join(home, ".cache"), XDG_DATA_HOME: join(home, ".local/share") };
    return await withFirefox(port, ext, async (b) => {
      const read = async () => {
        await b.go("https://www.youtube.com/robots.txt");
        if (!(await b.until("document.documentElement.dataset.pt2", 8000))) return null;
        return JSON.parse(await b.run("return document.documentElement.dataset.pt2"));
      };
      const r = await read();
      if (!r) return `FAIL ${name}: no reading`;
      const ok = expected === null ? "info" : r.directo.modo === expected && r.fondo.modo === expected ? "ok  " : "FAIL";
      let line = `${ok} ${name} -> page ${JSON.stringify(r.directo)} background ${JSON.stringify(r.fondo)}`;
      if (name === "file with estudio") { put(manifest("ocio")); line += `\n     changed to ocio while running -> ${(await read())?.directo.modo}`; }
      return line;
    }, env);
  } catch (e) { return `FAIL ${name}: ${e}`; }
  finally { rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
}
// Two browsers at a time, so a small machine is not overloaded.
const queue = cases.map((c, i) => [c, 9361 + i]);
await Promise.all([0, 1].map(async () => { while (queue.length) { const [c, port] = queue.shift(); console.log(await check(c, port)); } }));
