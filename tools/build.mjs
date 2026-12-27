// Bundles src/ into dist/. The version comes from package.json.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
const root = join(import.meta.dirname, ".."), dist = join(root, "dist");
const read = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
await build({
  entryPoints: ["background", "interceptor-ocio", "interceptor-estudio", "interface", "popup"].map((n) => join(root, "src", n + ".ts")),
  outdir: dist, bundle: true, format: "iife", target: "firefox140", logLevel: "warning",
});
for (const file of ["popup.html", "interface.css"]) copyFileSync(join(root, "src", file), join(dist, file));
writeFileSync(join(dist, "manifest.json"), JSON.stringify({ ...read("src/manifest.json"), version: read("package.json").version }, null, 2));
