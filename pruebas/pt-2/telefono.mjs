// Usage: node telefono.mjs   Without a mode file, the phone must fall back to "ocio".
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sleep, withPhone } from "../telefono.mjs";
const dir = mkdtempSync(join(tmpdir(), "pt2-tel-"));
execFileSync("zip", ["-q", "-r", join(dir, "pt2.xpi"), "."], { cwd: join(import.meta.dirname, "extension") });
await withPhone(async ({ install, uninstall, open }) => {
  const id = await install(join(dir, "pt2.xpi"));
  try {
    await sleep(2000);
    const tab = await open("https://m.youtube.com/robots.txt");
    const ok = await tab.until("document.documentElement.dataset.pt2");
    const r = ok ? JSON.parse(await tab.run("return document.documentElement.dataset.pt2")) : null;
    console.log(r?.directo.modo === "ocio" && r?.fondo.modo === "ocio" ? "ok  " : "FAIL", JSON.stringify(r));
  } finally { await uninstall(id); console.log("     extension removed"); }
}).finally(() => rmSync(dir, { recursive: true, force: true }));
process.exit(0);
