/**
 * Sert `dist-web` comme GitHub Pages, sur une connexion aussi mauvaise que voulu :
 * `node scripts/web/serve.mjs --rate 8 --latency 600 --drop 40 --port 4173`
 * (kilo-octets par seconde pour toute la connexion, millisecondes, coupure tous les n kilo-octets).
 */
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";

const { values } = parseArgs({
  options: {
    drop: { type: "string", default: "0" },
    latency: { type: "string", default: "0" },
    port: { type: "string", default: "4173" },
    rate: { type: "string", default: "0" },
  },
});
const drop = Number(values.drop) * 1024;
const latency = Number(values.latency);
const port = Number(values.port);
const rate = Number(values.rate) * 1024;

const PATH = "/baiboly-sy-fihirana/";
const site = fileURLToPath(new URL("../../dist-web/", import.meta.url));
const TYPES = {
  ".bin": "application/octet-stream",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};
const COMPRESSED = new Set([".css", ".html", ".js", ".json", ".wasm", ".webmanifest"]);
const SLICE_MS = 100;

const rest = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let sent = 0;
let untilDrop = drop;
/** Une seule file : toutes les réponses se partagent le débit. */
let line = Promise.resolve();

async function deliver(response, body) {
  await rest(latency);
  const slice = rate ? Math.max(1, Math.round((rate * SLICE_MS) / 1000)) : body.length || 1;
  for (let at = 0; at < body.length; at += slice) {
    const chunk = body.subarray(at, at + slice);
    line = line.then(() => (rate ? rest(SLICE_MS) : undefined));
    await line;
    if (response.destroyed) return;
    response.write(chunk);
    sent += chunk.length;
    untilDrop -= chunk.length;
    if (drop && untilDrop <= 0) {
      untilDrop = drop;
      response.destroy();
      return;
    }
  }
  response.end();
}

createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://local");
  if (pathname === "/bilan") return response.end(String(sent));
  const path = normalize(pathname.replace(PATH, "").replace(/(^|\/)$/, "$1index.html"));
  const file = join(site, path);
  if (!pathname.startsWith(PATH) || !file.startsWith(site) || !existsSync(file)) {
    response.writeHead(404);
    return response.end();
  }
  const extension = extname(file);
  const headers = {
    "Accept-Ranges": "bytes",
    "Cache-Control": "max-age=600",
    "Content-Type": TYPES[extension] ?? "application/octet-stream",
  };
  let status = 200;
  let body = readFileSync(file);
  const range = /^bytes=(\d+)-$/.exec(request.headers.range ?? "");
  if (COMPRESSED.has(extension)) {
    body = gzipSync(body);
    headers["Content-Encoding"] = "gzip";
  } else if (range && Number(range[1]) >= body.length) {
    response.writeHead(416);
    return response.end();
  } else if (range) {
    status = 206;
    headers["Content-Range"] = `bytes ${range[1]}-${body.length - 1}/${body.length}`;
    body = body.subarray(Number(range[1]));
  }
  headers["Content-Length"] = body.length;
  console.log(status, path, body.length, range ? range[0] : "");
  response.writeHead(status, headers);
  void deliver(response, body);
}).listen(port, () => console.log(`http://localhost:${port}${PATH}`));
