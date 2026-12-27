/** Écrit dans la page elle-même : montre où en est le téléchargement, puis lance l’app. */

import { Arrival, complete } from "../shared/download";
import { unlzma } from "../shared/lzma";
import { unpack, type Files } from "../shared/pack";
import type { Notice, Request } from "../shared/protocol";
import { SHELL_CACHE, type Site } from "../shared/site";
import { follow, say, showProgress } from "./progress";
import { keepSite, renew } from "./keeping";
import { countVisit } from "./visit";

declare const SITE: Site;

addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  Object.assign(globalThis, { installPrompt: event });
});

const root = new URL(".", location.href).href;

/** Une visite précédente a tout reçu, mais son service n’a pas encore pris la page en main. */
async function stored(): Promise<Files | null> {
  const cache = await caches.open(SHELL_CACHE);
  const files: Files = new Map();
  for (const path of [SITE.style, SITE.script, SITE.worker, SITE.engine, SITE.base]) {
    const response = await cache.match(root + path);
    if (!response) return null;
    const type = response.headers.get("Content-Type") ?? "";
    files.set(path, { type, bytes: new Uint8Array(await response.arrayBuffer()) });
  }
  return files;
}

const PARTIAL = `${root}ampahany/${SITE.pack.url}`;
const PARTIAL_STEP = 48_000;

/** Fermer la page en route ne fait pas tout recommencer. */
async function resume(arrival: Arrival): Promise<() => void> {
  const cache = await caches.open(SHELL_CACHE);
  const before = await cache.match(PARTIAL);
  if (before) arrival.append(new Uint8Array(await before.arrayBuffer()));
  let kept = arrival.received;
  return () => {
    if (arrival.received < kept + PARTIAL_STEP) return;
    kept = arrival.received;
    void cache.put(PARTIAL, new Response(arrival.bytes.slice(0, kept))).catch(() => {});
  };
}

async function receive(): Promise<Files> {
  const arrival = new Arrival({ url: root + SITE.pack.url, size: SITE.pack.size });
  const keep = await resume(arrival).catch(() => () => {});
  let stalled = false;
  const show = () => showProgress(arrival.received / arrival.file.size, stalled);
  show();
  await complete(arrival, {
    onProgress: () => {
      show();
      keep();
    },
    onStall: (now) => {
      stalled = now;
      show();
    },
  });
  return unpack(unlzma(arrival.bytes));
}

/** Rangés sous leur adresse, ils serviront dès la prochaine ouverture. */
async function store(files: Files) {
  const cache = await caches.open(SHELL_CACHE);
  for (const [path, { type, bytes }] of files)
    await cache.put(root + path, new Response(bytes, { headers: { "Content-Type": type } }));
}

const add = <K extends "link" | "script" | "style">(tag: K, content: object) =>
  document.head.appendChild(Object.assign(document.createElement(tag), content));

/** Le service de la page a déjà tout : les adresses habituelles suffisent. */
async function openKept() {
  start(root + SITE.worker, {});
  await new Promise((onload, onerror) =>
    add("link", { rel: "stylesheet", href: root + SITE.style, onload, onerror }),
  );
  add("script", { type: "module", src: root + SITE.script });
}

const FONT_FACES = /@font-face\s*\{[^}]*\}/g;
const SLOW_MS = 4000;

/** Quand la connexion traîne, les premiers textes passent avant les polices. */
function addStyle(css: string, slow: boolean) {
  if (!slow) return void add("style", { textContent: css });
  add("style", { textContent: css.replace(FONT_FACES, "") });
  void firstTexts.then(() => add("style", { textContent: css.match(FONT_FACES)?.join("") ?? "" }));
}

async function openReceived() {
  if (!("WebAssembly" in globalThis)) throw new Error("WebAssembly manque");
  const files = (await stored().catch(() => null)) ?? (await receive());
  const address = (path: string) => {
    const { type, bytes } = files.get(path)!;
    return URL.createObjectURL(new Blob([bytes], { type }));
  };
  const engine = files.get(SITE.engine)!.bytes.slice().buffer;
  const base = files.get(SITE.base)!.bytes.slice().buffer;
  start(address(SITE.worker), { engine, base });
  const css = new TextDecoder().decode(files.get(SITE.style)!.bytes);
  addStyle(css.replaceAll("url(./", `url(${root}assets/`), performance.now() > SLOW_MS);
  add("script", { type: "module", src: address(SITE.script) });
  await store(files).catch(console.warn);
}

const CALM_MS = 1500;
let calm: ReturnType<typeof setTimeout> | undefined;
let arrived: () => void;
/** Plus aucune page n’attend de texte depuis un moment. */
const firstTexts = new Promise<void>((resolve) => (arrived = resolve));

function start(address: string, received: { engine?: ArrayBuffer; base?: ArrayBuffer }) {
  const worker = new Worker(address);
  const { engine, base } = received;
  worker.postMessage(
    { open: { site: root, ...received } } satisfies Request,
    [engine, base].filter((it) => it !== undefined),
  );
  worker.addEventListener("message", ({ data }: MessageEvent<Notice>) => {
    if ("arrivals" in data) {
      follow(data.arrivals);
      if (!data.arrivals.waiting) calm ??= setTimeout(arrived, CALM_MS);
      else {
        clearTimeout(calm);
        calm = undefined;
      }
    }
    if ("outdated" in data) void renew(root);
  });
  Object.assign(globalThis, { engineWorker: worker });
}

const kept = Boolean(navigator.serviceWorker?.controller);

(kept ? openKept().catch(openReceived) : openReceived()).then(
  async () => {
    await firstTexts;
    countVisit().catch(console.warn);
    await keepSite(root);
  },
  (error: unknown) => {
    console.error(error);
    say("Tsy mandeha amin’ity navigateur ity ny app. Ilaina ny kinova vaovao kokoa.");
  },
);
