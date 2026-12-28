import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test, type TestContext } from "node:test";
const tools = join(import.meta.dirname, "../tools"), id = "deepwatch@deepwatch.invalid";
const ours = readFileSync(join(tools, "politica.json"), "utf8");
const POLICY = "etc/firefox/policies/policies.json", PACKAGE = "usr/local/share/deepwatch/deepwatch.xpi";

const setup = (t: TestContext) => {
  const root = mkdtempSync(join(tmpdir(), "deepwatch-root-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (path: string, text: string) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
  const pack = (name: string, signed: boolean, addon = id) => {
    write(`${name}/manifest.json`, JSON.stringify({ version: "1.2.3", browser_specific_settings: { gecko: { id: addon } } }));
    if (signed) write(`${name}/META-INF/mozilla.rsa`, "x");
    assert.equal(spawnSync("zip", ["-qr", `../${name}.xpi`, "."], { cwd: join(root, name) }).status, 0);
    return join(root, `${name}.xpi`);
  };
  const run = (...args: string[]) => {
    const r = spawnSync(join(tools, "proteccion.sh"), args, { env: { ...process.env, DESTDIR: root }, encoding: "utf8" });
    return { ok: r.status === 0, text: r.stdout + r.stderr };
  };
  return { run, write, pack, has: (path: string) => existsSync(join(root, path)), read: (path: string) => readFileSync(join(root, path), "utf8") };
};

test("INS-03 CA1 and CA2: the policy only forces this extension, from the installed file", () => {
  const manifest = JSON.parse(readFileSync(join(import.meta.dirname, "../src/manifest.json"), "utf8"));
  assert.equal(manifest.browser_specific_settings.gecko.id, id);
  assert.deepEqual(JSON.parse(ours), { policies: { ExtensionSettings: { [id]: { installation_mode: "force_installed", install_url: `file:///${PACKAGE}`, private_browsing: true } } } });
});

test("INS-03: installs, updates and removes", (t) => {
  const { run, pack, has, read } = setup(t), xpi = pack("signed", true);
  assert.ok(run("instalar", xpi).ok);
  assert.equal(read(POLICY), ours);
  assert.match(run("ver").text, /Protección instalada\.\nPaquete: versión 1\.2\.3/);
  assert.ok(run("instalar", xpi).ok, "installing again updates the package");
  assert.ok(run("quitar").ok);
  assert.deepEqual([has(POLICY), has(PACKAGE)], [false, false]);
});

test("INS-03: rejects unsigned packages and other extensions", (t) => {
  const { run, pack, has } = setup(t);
  assert.match(run("instalar", pack("unsigned", false)).text, /no está firmado/);
  assert.match(run("instalar", pack("other", true, "other@example.invalid")).text, /no es un paquete de DeepWatch/);
  assert.equal(has(POLICY), false);
});

test("INS-03 CA3: an existing policy is neither overwritten, hidden nor removed", (t) => {
  for (const path of [POLICY, "usr/lib64/firefox/distribution/policies.json"]) {
    const { run, write, pack, has, read } = setup(t);
    write(path, "{}");
    const result = run("instalar", pack("signed", true));
    assert.equal(result.ok, false);
    assert.match(result.text, /force_installed/);
    assert.deepEqual([read(path), has(PACKAGE)], ["{}", false]);
    if (path === POLICY) assert.equal(run("quitar").ok, false);
    assert.equal(read(path), "{}");
  }
});
