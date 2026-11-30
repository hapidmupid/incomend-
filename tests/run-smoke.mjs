import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = normalize(join(dirname(fileURLToPath(import.meta.url)), ".."));
const chromeCandidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].filter(Boolean);
const chrome = chromeCandidates.find(existsSync);

if (!chrome) {
  console.error("Chrome/Edge tidak ditemukan. Atur CHROME_PATH untuk menjalankan smoke test.");
  process.exit(1);
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const server = createServer((request, response) => {
  const requestPath = decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/^\/+/, "");
  const filePath = normalize(join(root, requestPath || "index.html"));
  if (!filePath.startsWith(root) || !existsSync(filePath)) {
    response.writeHead(404).end("Not found");
    return;
  }
  response.writeHead(200, { "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream" });
  response.end(readFileSync(filePath));
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const profile = join(tmpdir(), `incomend-smoke-${process.pid}-${Date.now()}`);
const target = `http://127.0.0.1:${port}/tests/browser-smoke.html`;

const result = await new Promise((resolve) => {
  const child = spawn(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--user-data-dir=${profile}`,
    "--virtual-time-budget=12000",
    "--dump-dom",
    target
  ], { stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => { stdout += chunk; });
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  child.on("error", (error) => resolve({ code: 1, stdout, stderr: `${stderr}\n${error.message}` }));
  child.on("close", (code) => resolve({ code, stdout, stderr }));
});

await new Promise((resolve) => server.close(resolve));
rmSync(profile, { recursive: true, force: true });

const passed = result.code === 0 && result.stdout.includes('data-result="pass"');
const bodyMatch = result.stdout.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
const summary = bodyMatch?.[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
console.log(summary || "Smoke test tidak menghasilkan ringkasan.");
if (!passed) {
  if (result.stderr) console.error(result.stderr.trim());
  process.exit(1);
}
