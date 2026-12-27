import { failureOf, plain } from "../../domain/failure";
import type { Notice, Opening, Request } from "../shared/protocol";
import { Engine } from "./engine";
import { Parts, type PartList } from "./parts";
import { Saved } from "./saved";

/** Écrits par la construction du site. */
declare const TEXTS: PartList;
declare const ENGINE: string;

const PERSONAL =
  /^(shelf|plan|annotations)$|^(set|clear|save|delete|create|start|mark|stop)_|^record$/;
const REST_MS = 150;

const scope = self as unknown as DedicatedWorkerGlobalScope;
const rest = () => new Promise((resolve) => setTimeout(resolve, REST_MS));
const say = (notice: Notice, transfer: Transferable[] = []) => scope.postMessage(notice, transfer);

class Desk {
  private readonly engine: Engine;
  private readonly parts: Parts;
  private readonly saved: Saved;
  private readonly loaded = new Set<string>();
  private order: string[] = [];
  private busy = 0;
  private preparing = false;

  private constructor(engine: Engine, parts: Parts, saved: Saved) {
    this.engine = engine;
    this.parts = parts;
    this.saved = saved;
  }

  static async open({ site, engine, base }: Opening): Promise<Desk> {
    const parts = new Parts(site, TEXTS, {
      onArrivals: (arrivals) => say({ arrivals }),
      onStored: () => void desk.then((it) => it.prepare()),
      onOutdated: () => say({ outdated: true }),
    });
    const saved = new Saved();
    const [started, catalog, kept] = await Promise.all([
      Engine.start(engine ?? (await fetch(site + ENGINE))),
      base ?? fetch(`${site}soratra/${TEXTS.base.file}`).then((it) => it.arrayBuffer()),
      saved.news().catch(() => null),
    ]);
    started.open(new Uint8Array(catalog), kept ?? "{}");
    return new Desk(started, parts, saved);
  }

  private load(name: string, bytes: Uint8Array) {
    if (this.loaded.has(name)) return;
    this.engine.load(name, bytes);
    this.loaded.add(name);
  }

  /** Une lecture en échec arrête tout : écrire par-dessus effacerait ce qui est enregistré. */
  private async refresh() {
    const news = await this.saved.news();
    if (news) this.engine.restore(news);
  }

  /** L’app ne montre jamais ce qui n’est pas enregistré. */
  private async save() {
    try {
      await this.saved.write(this.engine.written());
    } catch (error) {
      this.engine.restore(this.saved.json);
      throw error;
    }
  }

  async answer(command: string, args: Record<string, unknown>): Promise<unknown> {
    this.busy++;
    try {
      if (PERSONAL.test(command)) await this.refresh();
      const value = await this.insist(command, args);
      if (command === "choose_profile") await this.gather();
      return value;
    } finally {
      this.busy--;
    }
  }

  /** Repose la question à mesure que les textes qu’elle demande arrivent. */
  private async insist(command: string, args: Record<string, unknown>): Promise<unknown> {
    const without = new Set<string>();
    for (;;) {
      const answer = this.engine.ask(command, args, [...without]);
      if ("error" in answer) throw failureOf(answer.error);
      if ("value" in answer) {
        if (answer.changed) await this.save();
        return answer.value;
      }
      const bring = async (name: string) => this.load(name, await this.parts.bring(name));
      await Promise.all(answer.needed.map(bring));
      for (const name of answer.useful) {
        const bytes = await this.parts.stored(name);
        if (bytes) this.load(name, bytes);
        else without.add(name);
      }
    }
  }

  private async gather() {
    this.order = (await this.insist("parts_in_order_of_use", {})) as string[];
    this.parts.gather(this.order);
    void this.prepare();
  }

  /** Entre deux questions, ouvre les textes déjà là : la première recherche n’attendra pas. */
  async prepare() {
    if (this.preparing) return;
    this.preparing = true;
    for (const name of this.order) {
      if (this.loaded.has(name)) continue;
      do await rest();
      while (this.busy);
      const bytes = await this.parts.stored(name);
      if (bytes) this.load(name, bytes);
    }
    this.preparing = false;
  }

  async kept(replacement: string | null): Promise<string> {
    if (replacement !== null) {
      this.engine.restore(replacement);
      await this.save();
    }
    return this.engine.written();
  }

  everything() {
    this.parts.gatherEverything();
  }
}

let desk: Promise<Desk>;

async function reply(id: number, value: Promise<unknown>) {
  try {
    say({ id, value: await value });
  } catch (error) {
    say({ id, error: plain(error) });
  }
}

scope.addEventListener("message", ({ data }: MessageEvent<Request>) => {
  if ("open" in data) desk = Desk.open(data.open);
  else if ("everything" in data) void desk.then((it) => it.everything());
  else if ("command" in data)
    void reply(
      data.id,
      desk.then((it) => it.answer(data.command, data.args)),
    );
  else
    void reply(
      data.id,
      desk.then((it) => it.kept(data.kept)),
    );
});
