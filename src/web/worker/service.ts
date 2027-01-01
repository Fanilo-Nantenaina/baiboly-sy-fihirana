/** Sert l’app sans réseau, et prépare la version suivante en ne téléchargeant que ce qui change. */

import { Arrival, complete, type File } from "../shared/download";
import { unlzma } from "../shared/lzma";
import { unpack } from "../shared/pack";
import { SHELL_CACHE, TEXTS_CACHE } from "../shared/site";
import type { PartList } from "./parts";

/** Écrits par la construction du site. */
declare const PAGE: string;
/** Le dossier de la page de présentation, qui n’est pas l’app. */
declare const PRESENTATION: string;
/** Poids de chaque fichier sur le réseau. */
declare const SHELL: Record<string, number>;
declare const PACK: File & { paths: string[] };
declare const TEXTS: PartList;
/** Gardées seulement par qui s’en sert. */
declare const OPTIONAL: string[];

const scope = self as unknown as ServiceWorkerGlobalScope;
const root = scope.registration.scope;
const wanted = new Set([...Object.keys(SHELL), ...OPTIONAL].map((path) => root + path));

async function fetched(file: File): Promise<Uint8Array<ArrayBuffer>> {
  const arrival = new Arrival({ ...file, url: root + file.url });
  await complete(arrival);
  return arrival.bytes;
}

/** Noms d’avant la 0.11.0, trop courants pour une adresse que d’autres sites partagent. */
const FORMER = [
  ["app", SHELL_CACHE],
  ["soratra", TEXTS_CACHE],
];

const ours = async (cache: Cache) => (await cache.keys()).filter(({ url }) => url.startsWith(root));

/** Ce qui est déjà sur l’appareil ne se télécharge pas de nouveau. */
async function takeOver() {
  for (const [former, name] of FORMER) {
    if (!(await caches.has(former))) continue;
    const [from, to] = [await caches.open(former), await caches.open(name)];
    for (const request of await ours(from)) {
      const response = await from.match(request);
      if (response && !(await to.match(request))) await to.put(request, response);
    }
  }
}

async function forgetFormer() {
  for (const [former] of FORMER) {
    if (!(await caches.has(former))) continue;
    const cache = await caches.open(former);
    for (const request of await ours(cache)) await cache.delete(request);
    if ((await cache.keys()).length === 0) await caches.delete(former);
  }
}

async function prepareShell() {
  const cache = await caches.open(SHELL_CACHE);
  const known = new Set((await cache.keys()).map(({ url }) => url));
  const isMissing = (path: string) => !known.has(root + path);
  const packed = PACK.paths.filter(isMissing);
  if (packed.reduce((weight, path) => weight + SHELL[path], 0) > PACK.size) {
    for (const [path, { type, bytes }] of unpack(unlzma(await fetched(PACK)))) {
      await cache.put(root + path, new Response(bytes, { headers: { "Content-Type": type } }));
      known.add(root + path);
    }
  }
  for (const path of Object.keys(SHELL).filter(isMissing)) await cache.add(root + path);
}

/** Les textes déjà gardés passent à leur nouvelle version avant l’app qui les attend. */
async function renewTexts() {
  const cache = await caches.open(TEXTS_CACHE);
  const known = new Set((await cache.keys()).map(({ url }) => url));
  const names = new Set([...known].map((url) => url.split("/").at(-1)!.split(".")[0]));
  for (const [name, { file, size }] of Object.entries(TEXTS)) {
    const path = `soratra/${file}`;
    if (!names.has(name) || known.has(root + path)) continue;
    await cache.put(root + path, new Response(await fetched({ url: path, size })));
  }
}

async function forgetAllBut(paths: Set<string>, name: string) {
  const cache = await caches.open(name);
  for (const { url } of await cache.keys()) if (!paths.has(url)) await cache.delete(url);
}

async function forgetOldVersion() {
  const texts = Object.values(TEXTS).map(({ file }) => `${root}soratra/${file}`);
  await forgetAllBut(wanted, SHELL_CACHE);
  await forgetAllBut(new Set(texts), TEXTS_CACHE);
}

async function kept(request: Request, url: string): Promise<Response> {
  const cache = await caches.open(SHELL_CACHE);
  const known = await cache.match(url);
  if (known) return known;
  const response = await fetch(request);
  if (response.ok && wanted.has(url)) await cache.put(url, response.clone()).catch(() => {});
  return response;
}

scope.addEventListener("install", (event) => {
  event.waitUntil(
    takeOver()
      .then(prepareShell)
      .then(renewTexts)
      .then(() => scope.skipWaiting()),
  );
});

scope.addEventListener("activate", (event) => {
  event.waitUntil(
    forgetOldVersion()
      .then(forgetFormer)
      .then(() => scope.clients.claim()),
  );
});

scope.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.url.startsWith(root + PRESENTATION)) return;
  if (request.mode === "navigate") event.respondWith(kept(request, root + PAGE));
  else if (wanted.has(request.url)) event.respondWith(kept(request, request.url));
});
