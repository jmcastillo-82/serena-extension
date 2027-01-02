import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { stripCodeComments } from "./strip-comments.mjs";

export const DEFAULT_TARGETS = ["firefox", "chrome"];

const COMMENTABLE_EXTENSIONS = new Set([".js", ".mjs", ".css", ".html"]);

export function copySourceWithoutComments(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copySourceWithoutComments(srcPath, destPath);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (COMMENTABLE_EXTENSIONS.has(ext)) {
        const clean = stripCodeComments(fs.readFileSync(srcPath, "utf8"), ext);
        fs.writeFileSync(destPath, clean, "utf8");
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

export function mergeManifest(base, overlay) {
  return { ...base, ...overlay };
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { dosTime, dosDate };
}

export function createZipBuffer(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const { dosTime, dosDate } = dosDateTime(new Date());

  for (const file of files) {
    const nameBytes = Buffer.from(file.path, "utf8");
    const content = Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content);
    const compressed = zlib.deflateRawSync(content, { level: 9 });
    const useDeflate = compressed.length < content.length;
    const method = useDeflate ? 8 : 0;
    const dataToWrite = useDeflate ? compressed : content;
    const crc = crc32(content);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(dataToWrite.length, 18);
    localHeader.writeUInt32LE(content.length, 22);
    localHeader.writeUInt16LE(nameBytes.length, 26);
    localHeader.writeUInt16LE(0, 28);
    localParts.push(localHeader, nameBytes, dataToWrite);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(dataToWrite.length, 20);
    centralHeader.writeUInt32LE(content.length, 24);
    centralHeader.writeUInt16LE(nameBytes.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    centralParts.push(centralHeader, nameBytes);

    offset += localHeader.length + nameBytes.length + dataToWrite.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function collectFiles(dir, baseDir = dir) {
  const entries = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      entries.push(...collectFiles(full, baseDir));
    } else if (item.isFile()) {
      entries.push({
        path: path.relative(baseDir, full).split(path.sep).join("/"),
        content: fs.readFileSync(full)
      });
    }
  }
  return entries;
}

export function buildTarget(target, rootDir) {
  if (target === "base") throw new Error("La variante 'base' es solo la base común, no un destino de build.");
  const manifestsDir = path.join(rootDir, "manifests");
  const basePath = path.join(manifestsDir, "base.json");
  const overlayPath = path.join(manifestsDir, `${target}.json`);
  if (!fs.existsSync(overlayPath)) {
    throw new Error(`No existe la variante '${target}' (${overlayPath}).`);
  }

  const base = JSON.parse(fs.readFileSync(basePath, "utf8"));
  const overlay = JSON.parse(fs.readFileSync(overlayPath, "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));

  const manifest = { ...mergeManifest(base, overlay), version: pkg.version };
  const distDir = path.join(rootDir, "dist");
  const targetDir = path.join(distDir, target);

  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });
  copySourceWithoutComments(path.join(rootDir, "src"), targetDir);
  fs.writeFileSync(path.join(targetDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  const zipName = `serena-${target}-${manifest.version}.zip`;
  const zipPath = path.join(distDir, zipName);
  const zipBuffer = createZipBuffer(collectFiles(targetDir));
  fs.writeFileSync(zipPath, zipBuffer);

  return { manifest, targetDir, zipPath, fileCount: zipBuffer.length };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const targets = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_TARGETS;
  for (const target of targets) {
    const result = buildTarget(target, rootDir);
    console.log(`[${target}] Construido (${result.manifest.version}) -> ${path.relative(rootDir, result.zipPath)}`);
  }
}
