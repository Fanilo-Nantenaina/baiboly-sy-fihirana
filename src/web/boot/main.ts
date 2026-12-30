/** Écrit dans la page elle-même : montre où en est le téléchargement, puis lance l’app. */

import { Arrival, complete, Gone } from "../shared/download";
import { unlzma } from "../shared/lzma";
import { unpack, type Files } from "../shared/pack";
import type { Notice, Request } from "../shared/protocol";
import { SHELL_CACHE, THRIFTY_KEY, type Site } from "../shared/site";
import { follow, say, showProgress } from "./progress";
import { keepSite, renew } from "./keeping";
import { countVisit } from "./visit";
import { readKept, words } from "./words";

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
  const { worker, dead } = start(root + SITE.worker, {});
  const added = (tag: "link" | "script", content: object) =>
    new Promise((onload, onerror) => add(tag, { ...content, onload, onerror }));
  try {
    await Promise.race([dead, added("link", { rel: "stylesheet", href: root + SITE.style })]);
    await added("script", { type: "module", src: root + SITE.script });
  } catch (error) {
    worker.terminate();
    throw error;
  }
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

/** Le choix du lecteur ; sans choix, le navigateur dit s’il économise les données. */
function thrifty(): boolean | undefined {
  const chosen = readKept(THRIFTY_KEY);
  return typeof chosen === "boolean" ? chosen : undefined;
}

const CALM_MS = 1500;
let calm: ReturnType<typeof setTimeout> | undefined;
let arrived: () => void;
/** Plus aucune page n’attend de texte depuis un moment. */
const firstTexts = new Promise<void>((resolve) => (arrived = resolve));

interface Started {
  worker: Worker;
  /** Rompue si le travailleur ne peut pas démarrer. */
  dead: Promise<never>;
}

function start(address: string, received: { engine?: ArrayBuffer; base?: ArrayBuffer }): Started {
  const worker = new Worker(address);
  const dead = new Promise<never>((_, reject) => {
    worker.addEventListener("error", ({ message }) => reject(new Error(message ?? address)));
  });
  dead.catch(console.error);
  const { engine, base } = received;
  worker.postMessage(
    { open: { site: root, thrifty: thrifty(), ...received } } satisfies Request,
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
  const started = { worker, dead };
  Object.assign(globalThis, { engine: started });
  return started;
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
    say("WebAssembly" in globalThis ? words.failed : words.unsupported);
    if (error instanceof Gone) void renew(root);
  },
);
