import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { stripCssComments, stripHtmlComments, stripJsComments } from "../scripts/strip-comments.mjs";
import { buildTarget } from "../scripts/build.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function assertValidModule(code) {
  const tmp = path.join(os.tmpdir(), `serena-syntax-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  try {
    fs.writeFileSync(tmp, code, "utf8");
    const res = spawnSync(process.execPath, ["--check", tmp], { encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

test("stripJsComments elimina comentarios y respeta URLs, regex y templates", () => {
  const input = [
    "// cabecera",
    "const url = \"https://example.com/path\"; /* en línea */",
    "const re = /https?:\\/\\/[a-z]+/gi; // regex",
    "const ratio = 10 / 2;",
    "const tpl = `// no es comentario ${ /* interno */ ratio } fin`;"
  ].join("\n");
  const out = stripJsComments(input);
  assert.ok(out.includes("\"https://example.com/path\""));
  assert.ok(out.includes("/https?:\\/\\/[a-z]+/gi"));
  assert.ok(out.includes("10 / 2"));
  assert.ok(out.includes("// no es comentario"));
  assert.ok(!out.includes("cabecera"));
  assert.ok(!out.includes("en línea"));
  assert.ok(!out.includes("interno"));
  assertValidModule(out);
});

test("stripCssComments elimina /* */ sin tocar strings", () => {
  const out = stripCssComments(".a { /* fondo */ background: url('https://x.test/a/*b'); }");
  assert.equal(out.includes("fondo"), false);
  assert.ok(out.includes("url('https://x.test/a/*b')"));
});

test("stripHtmlComments limpia comentarios HTML y de scripts/style inline", () => {
  const html = "<!-- fuera --><style>/* css */ body{color:red}</style><!-- otro --><script>// js\nconst a = '<!-- texto -->';</script><script type=\"application/json\">{\"x\":1}</script>";
  const out = stripHtmlComments(html);
  assert.ok(!out.includes("fuera"));
  assert.ok(!out.includes("otro"));
  assert.ok(!out.includes("/* css */"));
  assert.ok(!out.includes("// js"));
  assert.ok(out.includes("<!-- texto -->"));
  assert.ok(out.includes('{"x":1}'));
});

test("buildTarget elimina comentarios de carpeta y zip en un proyecto temporal", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "serena-comments-"));
  try {
    fs.mkdirSync(path.join(tmpRoot, "src"), { recursive: true });
    fs.cpSync(path.join(rootDir, "manifests"), path.join(tmpRoot, "manifests"), { recursive: true });
    fs.cpSync(path.join(rootDir, "package.json"), path.join(tmpRoot, "package.json"));
    fs.writeFileSync(path.join(tmpRoot, "src/a.js"), "// secreto\nexport const url = 'https://a.b/c';\n", "utf8");
    fs.writeFileSync(path.join(tmpRoot, "src/a.css"), "/* css-comment */\n.a { color: red; }\n", "utf8");
    fs.writeFileSync(path.join(tmpRoot, "src/page.html"), "<!-- html-comment --><p>Hola</p>\n", "utf8");

    const res = buildTarget("firefox", tmpRoot);
    assert.equal(fs.readFileSync(path.join(res.targetDir, "a.js"), "utf8").includes("secreto"), false);
    assert.equal(fs.readFileSync(path.join(res.targetDir, "a.css"), "utf8").includes("css-comment"), false);
    assert.equal(fs.readFileSync(path.join(res.targetDir, "page.html"), "utf8").includes("html-comment"), false);

    const zip = fs.readFileSync(res.zipPath);
    let offset = 0;
    let entries = 0;
    while (offset + 30 <= zip.length && zip.readUInt32LE(offset) === 0x04034b50) {
      const method = zip.readUInt16LE(offset + 8);
      const compSize = zip.readUInt32LE(offset + 18);
      const nameLen = zip.readUInt32LE(offset + 26);
      const extraLen = zip.readUInt16LE(offset + 28);
      const dataStart = offset + 30 + nameLen + extraLen;
      const raw = zip.subarray(dataStart, dataStart + compSize);
      const text = (method === 8 ? zlib.inflateRawSync(raw) : raw).toString("utf8");
      entries += 1;
      assert.equal(text.includes("secreto"), false);
      assert.equal(text.includes("css-comment"), false);
      assert.equal(text.includes("html-comment"), false);
      offset = dataStart + compSize;
    }
    assert.equal(entries, 4);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("buildTarget sobre el src real genera ficheros sin comentarios y JS válido", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "serena-comments-real-"));
  try {
    fs.cpSync(path.join(rootDir, "src"), path.join(tmpRoot, "src"), { recursive: true });
    fs.cpSync(path.join(rootDir, "manifests"), path.join(tmpRoot, "manifests"), { recursive: true });
    fs.cpSync(path.join(rootDir, "package.json"), path.join(tmpRoot, "package.json"));

    const res = buildTarget("chrome", tmpRoot);
    const jsDir = path.join(res.targetDir, "js");
    for (const file of fs.readdirSync(jsDir)) {
      const content = fs.readFileSync(path.join(jsDir, file), "utf8");
      assert.equal(stripJsComments(content), content);
      assertValidModule(content);
    }
    const css = fs.readFileSync(path.join(res.targetDir, "css/newtab.css"), "utf8");
    assert.equal(stripCssComments(css), css);
    const html = fs.readFileSync(path.join(res.targetDir, "newtab.html"), "utf8");
    assert.equal(/<!--[\s\S]*?-->/.test(html), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
