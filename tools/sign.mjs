// Signs dist/ on AMO as unlisted. The credentials come from the environment or from .env, which Git ignores.
// Usage: npm run sign   AMO accepts each version only once, so raise it in package.json before signing again.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const root = join(import.meta.dirname, "..");
const stop = (message) => { console.error(message); process.exit(1); };

const missing = ["WEB_EXT_API_KEY", "WEB_EXT_API_SECRET"].filter((name) => !process.env[name]);
if (missing.length) stop(`Falta ${missing.join(" y ")}. Las claves se crean en https://addons.mozilla.org/developers/addon/api/key/`);
// AMO reviews the source next to the package, so both must come from the same commit.
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
if (git("status", "--porcelain").trim()) stop("Hay cambios sin commit: el código fuente que recibe AMO no coincidiría con el paquete.");

const folder = mkdtempSync(join(tmpdir(), "deepwatch-source-"));
try {
  const source = join(folder, "source.zip");
  git("archive", "--format=zip", `--output=${source}`, "HEAD");
  const { status } = spawnSync(join(root, "node_modules/.bin/web-ext"), ["sign", "--no-input", "--no-config-discovery", "--channel=unlisted",
    `--source-dir=${join(root, "dist")}`, `--artifacts-dir=${join(root, "web-ext-artifacts")}`,
    `--amo-metadata=${join(root, "tools/amo.json")}`, `--upload-source-code=${source}`], { cwd: root, stdio: "inherit" });
  process.exitCode = status ?? 1;
} finally { rmSync(folder, { recursive: true, force: true }); }
