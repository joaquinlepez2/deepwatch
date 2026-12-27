// Loads dist/ in a throwaway Firefox profile. It visits YouTube once per site: do not run it in a loop.
import { MOBILE, withFirefox } from "../pruebas/firefox.mjs";
import { join } from "node:path";
import { readFileSync } from "node:fs";
const root = join(import.meta.dirname, "..");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

for (const [host, port, prefs] of [["www.youtube.com", 9351, ""], ["m.youtube.com", 9352, MOBILE]]) {
  await withFirefox(port, join(root, "dist"), async (b) => {
    await b.go(`https://${host}/`);
    const active = await b.until(`document.documentElement.dataset.deepwatch === ${JSON.stringify(version)}`);
    const page = await b.until('document.querySelector("ytd-app, ytm-app")');
    const at = await b.run("return location.host");
    const ok = active && page && at === host;
    console.log(`${ok ? "ok  " : "FAIL"} ${host} | landed on ${at} | extension active ${active} | page rendered ${page}`);
    if (!ok) process.exitCode = 1;
  }, {}, prefs);
}
