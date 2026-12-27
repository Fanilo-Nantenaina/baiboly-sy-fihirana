/** Favoris, historique, notes et plan de lecture, dans la base du navigateur. */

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

function connect(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return done(request);
}

export class Saved {
  private readonly database = connect();
  private revision = "";

  private async store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    return (await this.database).transaction(STORE, mode).objectStore(STORE);
  }

  /** Ce qui est enregistré, sauf si c’est ce que l’on connaît déjà. */
  async news(): Promise<string | null> {
    const record = await done<Record | undefined>((await this.store("readonly")).get(KEY));
    if (!record || record.revision === this.revision) return null;
    this.revision = record.revision;
    return record.json;
  }

  async write(json: string) {
    this.revision = crypto.getRandomValues(new Uint32Array(2)).join("-");
    const record: Record = { json, revision: this.revision };
    await done((await this.store("readwrite")).put(record, KEY));
  }
}
