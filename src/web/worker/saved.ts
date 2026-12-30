/** Favoris, historique, notes et plan de lecture, dans la base du navigateur. */

import { Failure } from "../../domain/failure";

const DATABASE = "baiboly";
const STORE = "voatahiry";
const KEY = "kept";

/** Mis là quand le moteur ne sait pas le lire. */
const UNREADABLE = "tsy-voavaky";

const PERSONAL =
  /^(shelf|plan|annotations)$|^(set|clear|save|delete|create|start|mark|stop)_|^record$/;

/** Une commande qui lit ou change ce que le lecteur garde. */
export const isPersonal = (command: string) => PERSONAL.test(command);

export interface Record {
  json: string;
  /** Distingue ce qu’un autre onglet a enregistré. */
  revision: string;
}

const NOTHING: Record = { json: "{}", revision: "" };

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
  const database = await done(request);
  /* Une version suivante de la base n’attend pas la fermeture de cet onglet. */
  database.onversionchange = () => database.close();
  return database;
}

export class Saved {
  private database: Promise<IDBDatabase> | null = null;
  /** Tel qu’enregistré : l’app y revient quand un changement ne s’enregistre pas. */
  private last = NOTHING;

  get json() {
    return this.last.json;
  }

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
  async news(): Promise<Record | null> {
    const record = await this.use((database) =>
      done<Record | undefined>(database.transaction(STORE).objectStore(STORE).get(KEY)),
    );
    return record && record.revision !== this.last.revision ? record : null;
  }

  /** Le moteur l’a lu : la prochaine écriture en part. */
  adopt(record: Record) {
    this.last = record;
  }

  /** Un moteur neuf ne connaît encore rien. */
  forget() {
    this.last = NOTHING;
  }

  /** Faux, sans rien écrire, si un autre onglet a enregistré depuis la dernière lecture. */
  async write(json: string): Promise<boolean> {
    const revision = crypto.getRandomValues(new Uint32Array(2)).join("-");
    const known = [this.last.revision, revision];
    const isWritten = await this.use(async (database) => {
      const transaction = database.transaction(STORE, "readwrite");
      const end = ended(transaction);
      const store = transaction.objectStore(STORE);
      const { revision: found } = (await done<Record | undefined>(store.get(KEY))) ?? NOTHING;
      if (known.includes(found)) store.put({ json, revision } satisfies Record, KEY);
      await end;
      return known.includes(found);
    });
    if (isWritten) this.last = { json, revision };
    return isWritten;
  }

  /** Garde à l’écart ce qui ne se lit plus : le lecteur repart de rien au lieu d’être bloqué. */
  async setAside(record: Record) {
    await this.use((database) => {
      const transaction = database.transaction(STORE, "readwrite");
      const store = transaction.objectStore(STORE);
      store.put(record, UNREADABLE);
      store.delete(KEY);
      return ended(transaction);
    });
    this.forget();
  }
}
