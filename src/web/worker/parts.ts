/** Les textes : gardés sur l’appareil, téléchargés un à un, ceux qu’une page attend d’abord. */

import { Failure } from "../../domain/failure";
import { Arrival, complete, Gone } from "../shared/download";
import type { Arrivals } from "../shared/protocol";
import { TEXTS_CACHE } from "../shared/site";

export type PartList = Record<string, { file: string; size: number }>;

interface Economy {
  connection?: { saveData?: boolean };
}

const thrifty = () => (navigator as Economy).connection?.saveData === true;

export interface Watch {
  onArrivals: (arrivals: Arrivals) => void;
  /** Un texte de plus sur l’appareil. */
  onStored: () => void;
  onOutdated: () => void;
}

export class Parts {
  private readonly site: string;
  private readonly list: PartList;
  private readonly watch: Watch;
  private readonly cache = typeof caches === "undefined" ? null : caches.open(TEXTS_CACHE);
  private readonly kept: Promise<Set<string>>;
  /** Commencés, puis laissés de côté. */
  private readonly started = new Map<string, Arrival>();
  private readonly urgent = new Map<string, Promise<Uint8Array>>();
  private order: string[] = [];
  private background: AbortController | null = null;
  private stalled = false;
  /** Faux : seulement ce que le lecteur ouvre. */
  private eager: boolean;

  constructor(site: string, list: PartList, isThrifty = thrifty(), watch: Watch) {
    this.eager = !isThrifty;
    this.site = site;
    this.list = list;
    this.watch = watch;
    this.kept = this.review();
  }

  private url(name: string) {
    return `${this.site}soratra/${this.list[name].file}`;
  }

  /** Les textes déjà sur l’appareil ; ceux d’une autre version ne comptent pas. */
  private async review(): Promise<Set<string>> {
    const cache = await this.cache?.catch(() => null);
    if (!cache) return new Set();
    const names = new Map(Object.keys(this.list).map((name) => [this.url(name), name]));
    const kept = new Set<string>();
    for (const { url } of await cache.keys().catch(() => [])) {
      const name = names.get(url);
      if (name) kept.add(name);
    }
    return kept;
  }

  /** Un texte déjà sur l’appareil. */
  async stored(name: string): Promise<Uint8Array | null> {
    if (!(await this.kept).has(name)) return null;
    try {
      const response = await (await this.cache)?.match(this.url(name));
      return response ? new Uint8Array(await response.arrayBuffer()) : null;
    } catch {
      return null;
    }
  }

  /** Le moteur ne sait pas le lire : il sera téléchargé de nouveau. */
  async forget(name: string) {
    (await this.kept).delete(name);
    await (await this.cache)?.delete(this.url(name)).catch(console.warn);
  }

  /** Un texte qu’une page attend : il passe devant tous les autres. */
  bring(name: string): Promise<Uint8Array> {
    const known = this.urgent.get(name);
    if (known) return known;
    this.background?.abort();
    const brought = this.stored(name)
      .then((bytes) => bytes ?? this.download(name))
      .then((bytes) => bytes ?? Promise.reject(new Error(name)))
      .catch((error: unknown) => Promise.reject(new Failure("network", `${name} : ${error}`)));
    const forget = () => {
      this.urgent.delete(name);
      this.tell();
      void this.continue();
    };
    this.urgent.set(name, brought);
    brought.then(forget, forget);
    this.tell();
    return brought;
  }

  /** Garde sur l’appareil tous ces textes, dans cet ordre, pour se passer du réseau. */
  gather(order: string[]) {
    this.order = order;
    this.tell();
    void this.continue();
  }

  /** Tout garder d’avance, ou seulement ce que le lecteur ouvre. */
  spare(isThrifty: boolean) {
    this.eager = !isThrifty;
    if (isThrifty) this.background?.abort();
    this.tell();
    void this.continue();
  }

  private async download(name: string, signal?: AbortSignal): Promise<Uint8Array | null> {
    const file = { url: this.url(name), size: this.list[name].size };
    const arrival = this.started.get(name) ?? new Arrival(file);
    this.started.set(name, arrival);
    const onStall = (stalled: boolean) => {
      if (this.stalled === stalled) return;
      this.stalled = stalled;
      this.tell();
    };
    try {
      if (!(await complete(arrival, { signal, onStall, onProgress: () => this.tell() })))
        return null;
    } catch (error) {
      if (error instanceof Gone) {
        this.order = [];
        this.watch.onOutdated();
      }
      throw error;
    }
    onStall(false);
    this.started.delete(name);
    /* Sans place où le ranger, ce qui n’est pas demandé serait téléchargé pour rien à chaque ouverture. */
    if (await this.store(file.url, arrival.bytes)) (await this.kept).add(name);
    else this.eager = false;
    this.watch.onStored();
    this.tell();
    return arrival.bytes;
  }

  private async store(url: string, bytes: Uint8Array<ArrayBuffer>): Promise<boolean> {
    try {
      const cache = await this.cache;
      await cache?.put(url, new Response(bytes));
      return cache !== null;
    } catch (error) {
      console.warn(error);
      return false;
    }
  }

  private async continue() {
    const kept = await this.kept;
    if (this.background || this.urgent.size || !this.eager) return;
    const next = this.order.find((name) => !kept.has(name));
    if (!next) return;
    this.background = new AbortController();
    const done = await this.download(next, this.background.signal).catch(() => null);
    this.background = null;
    if (done || this.urgent.size === 0) setTimeout(() => void this.continue(), done ? 0 : 5000);
  }

  private tell() {
    void this.kept.then((kept) => {
      let arrived = 0;
      let total = 0;
      for (const name of new Set([...this.order, ...this.urgent.keys()])) {
        const { size } = this.list[name];
        total += size;
        arrived += kept.has(name) ? size : (this.started.get(name)?.received ?? 0);
      }
      this.watch.onArrivals({
        arrived,
        total,
        waiting: this.urgent.size > 0,
        stalled: this.stalled,
        thrifty: !this.eager,
      });
    });
  }
}
