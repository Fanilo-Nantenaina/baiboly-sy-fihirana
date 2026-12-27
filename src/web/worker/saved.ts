/** Favoris, historique, notes et plan de lecture, dans la base du navigateur. */

import { Failure } from "../../domain/failure";

const DATABASE = "baiboly";
const STORE = "voatahiry";
const KEY = "kept";

interface Record {
  json: string;
  /** Distingue ce qu’un autre onglet a enregistré. */
  revision: string;
}

const done = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** Un disque plein ne se dit parfois qu’à la fin de la transaction. */
const ended = (transaction: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = transaction.onerror = () => reject(transaction.error);
  });

async function connect(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return done(request);
}

export class Saved {
  private database: Promise<IDBDatabase> | null = null;
  private revision = "";
  /** Tel qu’enregistré : l’app y revient quand un changement ne s’enregistre pas. */
  json = "{}";

  /** Safari ferme parfois la base d’une page restée longtemps ouverte : un second essai la rouvre. */
  private async use<T>(action: (database: IDBDatabase) => Promise<T>): Promise<T> {
    const attempt = async () => action(await (this.database ??= connect()));
    try {
      return await attempt().catch(() => {
        this.database = null;
        return attempt();
      });
    } catch (error) {
      this.database = null;
      throw new Failure("storage", String(error));
    }
  }

  /** Ce qui est enregistré, sauf si c’est ce que l’on connaît déjà. */
  async news(): Promise<string | null> {
    const record = await this.use((database) =>
      done<Record | undefined>(database.transaction(STORE).objectStore(STORE).get(KEY)),
    );
    if (!record || record.revision === this.revision) return null;
    this.revision = record.revision;
    this.json = record.json;
    return record.json;
  }

  async write(json: string) {
    const revision = crypto.getRandomValues(new Uint32Array(2)).join("-");
    const record: Record = { json, revision };
    await this.use((database) => {
      const transaction = database.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).put(record, KEY);
      return ended(transaction);
    });
    this.revision = revision;
    this.json = json;
  }
}
