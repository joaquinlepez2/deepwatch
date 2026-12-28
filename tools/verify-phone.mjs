// Loads the package in Firefox for Android over USB, checks it on m.youtube.com and removes it.
// With --keep it stays loaded until Firefox closes, to try it by hand.
import { withPhone } from "../pruebas/telefono.mjs";
import { join } from "node:path";
import { readFileSync } from "node:fs";
const root = join(import.meta.dirname, "..");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

await withPhone(async ({ install, uninstall, removeTemporary, open }) => {
  await removeTemporary("deepwatch@deepwatch.invalid");
  const id = await install(join(root, "web-ext-artifacts", `deepwatch-${version}.zip`));
  try {
    const tab = await open("https://m.youtube.com/");
    const active = await tab.until(`document.documentElement.dataset.deepwatch === ${JSON.stringify(version)}`);
    const page = await tab.until('document.querySelector("ytm-app")');
    console.log(`${active && page ? "ok  " : "FAIL"} phone | extension active ${active} | page rendered ${page}`);
    if (!active || !page) process.exitCode = 1;
  } finally { if (!process.argv.includes("--keep")) await uninstall(id); }
});
