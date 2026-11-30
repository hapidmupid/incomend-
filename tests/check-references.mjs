import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = normalize(join(dirname(fileURLToPath(import.meta.url)), ".."));
const failures = [];

function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const fullPath = join(directory, name);
    return statSync(fullPath).isDirectory() ? walk(fullPath) : [fullPath];
  });
}

function checkReference(sourceFile, reference, baseDirectory = dirname(sourceFile)) {
  if (!reference || /^(?:https?:|mailto:|tel:|data:|javascript:|#)/i.test(reference)) return;
  const cleanReference = reference.split(/[?#]/)[0];
  const target = resolve(baseDirectory, cleanReference);
  if (!existsSync(target)) failures.push(`${relative(root, sourceFile)} -> ${reference}`);
}

for (const file of walk(root)) {
  const extension = extname(file);
  if (![".html", ".js", ".mjs", ".css"].includes(extension)) continue;
  const source = readFileSync(file, "utf8");

  if (extension === ".html") {
    for (const match of source.matchAll(/(?:href|src)=["']([^"']+)["']/gi)) checkReference(file, match[1]);
  }

  if ([".js", ".mjs"].includes(extension)) {
    for (const match of source.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g)) checkReference(file, match[1]);
    for (const match of source.matchAll(/urlFor\(["']([^"']+)["']\)/g)) checkReference(file, match[1], root);
  }

  if (extension === ".css") {
    for (const match of source.matchAll(/@import\s+(?:url\()?['"]([^'"]+)['"]/g)) checkReference(file, match[1]);
  }
}

if (failures.length) {
  console.error(`Referensi lokal yang tidak ditemukan:\n${failures.map((failure) => `- ${failure}`).join("\n")}`);
  process.exit(1);
}
console.log("Semua referensi HTML, CSS, dan JavaScript lokal valid.");
