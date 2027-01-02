import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTarget, createZipBuffer, mergeManifest } from "../scripts/build.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("las variantes de manifiesto combinan la base sin perder claves ni añadir campos ajenos", () => {
  const base = JSON.parse(fs.readFileSync(path.join(rootDir, "manifests/base.json"), "utf8"));
  const ff = mergeManifest(base, JSON.parse(fs.readFileSync(path.join(rootDir, "manifests/firefox.json"), "utf8")));
  const ch = mergeManifest(base, JSON.parse(fs.readFileSync(path.join(rootDir, "manifests/chrome.json"), "utf8")));

  assert.equal(ff.manifest_version, 3);
  assert.equal(ch.manifest_version, 3);
  assert.equal(ff.browser_specific_settings.gecko.id, "momenton@jmcastillo.local");
  assert.equal(ch.browser_specific_settings, undefined);
  assert.deepEqual(ch.chrome_url_overrides, { newtab: "newtab.html" });
});

test("buildTarget genera carpeta y zip válido con estructura raíz correcta", () => {
  const tmpRoot = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "serena-build-"));
  try {
    fs.cpSync(path.join(rootDir, "src"), path.join(tmpRoot, "src"), { recursive: true });
    fs.cpSync(path.join(rootDir, "manifests"), path.join(tmpRoot, "manifests"), { recursive: true });
    fs.cpSync(path.join(rootDir, "package.json"), path.join(tmpRoot, "package.json"));

    const res = buildTarget("firefox", tmpRoot);
    assert.ok(fs.existsSync(path.join(res.targetDir, "newtab.html")));
    assert.ok(fs.existsSync(path.join(res.targetDir, "manifest.json")));
    assert.ok(!fs.existsSync(path.join(res.targetDir, "tests")));
    assert.ok(res.zipPath.endsWith(`serena-firefox-${res.manifest.version}.zip`));

    const zip = fs.readFileSync(res.zipPath);
    assert.equal(zip.readUInt32LE(0), 0x04034b50);
    assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("createZipBuffer escribe entradas para todos los ficheros", () => {
  const buf = createZipBuffer([
    { path: "a.txt", content: Buffer.from("hola") },
    { path: "sub/b.txt", content: Buffer.from("mundo") }
  ]);
  assert.equal(buf.readUInt16LE(buf.length - 22 + 8), 2);
  assert.equal(buf.readUInt16LE(buf.length - 22 + 10), 2);
});
