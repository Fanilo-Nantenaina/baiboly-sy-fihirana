import { failureOf } from "../../domain/failure";
import type { Notice, Opening } from "../shared/protocol";
import { Engine, type Answer } from "./engine";
import { Parts, type PartList } from "./parts";
import { isPersonal, Saved } from "./saved";

/** Écrits par la construction du site. */
declare const TEXTS: PartList;
declare const ENGINE: string;

type Arguments = Record<string, unknown>;
type Say = (notice: Notice) => void;

const REST_MS = 150;
const rest = () => new Promise((resolve) => setTimeout(resolve, REST_MS));

const received = async (address: string) => (await fetch(address)).arrayBuffer();

/** Répond aux questions de la page avec le moteur, les textes et ce que le lecteur garde. */
export class Desk {
  private engine!: Engine;
  private readonly module: WebAssembly.Module;
  private readonly base: Uint8Array;
  private readonly parts: Parts;
  private readonly say: Say;
  private readonly saved = new Saved();
  private readonly loaded = new Set<string>();
  private church: Arguments | null = null;
  private order: string[] = [];
  private turn: Promise<unknown> = Promise.resolve();
  private busy = 0;
  private preparing = false;
  private lost = false;

  private constructor(module: WebAssembly.Module, base: ArrayBuffer, parts: Parts, say: Say) {
    this.module = module;
    this.base = new Uint8Array(base);
    this.parts = parts;
    this.say = say;
  }

  static async open({ site, engine, base, thrifty }: Opening, say: Say): Promise<Desk> {
    let desk: Desk | null = null;
    const parts = new Parts(site, TEXTS, thrifty, {
      onArrivals: (arrivals) => say({ arrivals }),
      onStored: () => void desk?.prepare(),
      onOutdated: () => say({ outdated: true }),
    });
    const [module, catalog] = await Promise.all([
      (engine ? Promise.resolve(engine) : received(site + ENGINE)).then(WebAssembly.compile),
      base ?? received(`${site}soratra/${TEXTS.base.file}`),
    ]);
    desk = new Desk(module, catalog, parts, say);
    await desk.start();
    return desk;
  }

  /** Un moteur neuf repart de ce qui est enregistré, dans la même Église. */
  private async start() {
    this.engine = await Engine.start(this.module, this.base);
    this.loaded.clear();
    this.saved.forget();
    await this.refresh().catch(console.warn);
    if (this.church) await this.insist("choose_profile", this.church);
  }

  private load(name: string, bytes: Uint8Array) {
    if (this.loaded.has(name)) return;
    try {
      this.engine.load(name, bytes);
    } catch (error) {
      void this.parts.forget(name);
      throw error;
    }
    this.loaded.add(name);
  }

  /** Une lecture en échec arrête tout : écrire par-dessus effacerait ce qui est enregistré. */
  private async refresh() {
    const news = await this.saved.news();
    if (!news) return;
    try {
      this.engine.restore(news.json);
      this.saved.adopt(news);
    } catch (error) {
      if (failureOf(error).code !== "content") {
        this.say({ outdated: true });
        throw error;
      }
      await this.saved.setAside(news);
      this.lost = true;
    }
  }

  /** L’app ne montre jamais ce qui n’est pas enregistré. Faux si un autre onglet est passé devant. */
  private async save(): Promise<boolean> {
    try {
      if (await this.saved.write(this.engine.written())) return true;
      await this.refresh();
      return false;
    } catch (error) {
      this.engine.restore(this.saved.json);
      throw error;
    }
  }

  /** Ce qui est gardé ne change que par un geste à la fois. */
  private inTurn<T>(work: () => Promise<T>): Promise<T> {
    const result = this.turn.then(work);
    this.turn = result.catch(() => {});
    return result;
  }

  /** Part du dernier état enregistré, et recommence si un autre onglet l’a changé entre-temps. */
  private async attempt(command: string, args: Arguments, without: string[]): Promise<Answer> {
    for (;;) {
      await this.refresh();
      const answer = this.engine.ask(command, args, without);
      const isChange = "value" in answer && answer.changed;
      if (!isChange || (await this.save())) return answer;
    }
  }

  /** Repose la question à mesure que les textes qu’elle demande arrivent. */
  private async insist(command: string, args: Arguments): Promise<unknown> {
    const without = new Set<string>();
    for (;;) {
      const answer = isPersonal(command)
        ? await this.inTurn(() => this.attempt(command, args, [...without]))
        : this.engine.ask(command, args, [...without]);
      if ("error" in answer) throw failureOf(answer.error);
      if ("value" in answer) return answer.value;
      const bring = async (name: string) => this.load(name, await this.parts.bring(name));
      await Promise.all(answer.needed.map(bring));
      for (const name of answer.useful) {
        const bytes = await this.parts.stored(name);
        if (bytes) this.load(name, bytes);
        else without.add(name);
      }
    }
  }

  async answer(command: string, args: Arguments): Promise<unknown> {
    if (command === "belongings_lost") return this.lost;
    this.busy++;
    try {
      const value = await this.insist(command, args);
      if (command === "choose_profile") {
        this.church = args;
        await this.gather();
      }
      return value;
    } catch (error) {
      if (error instanceof WebAssembly.RuntimeError) await this.inTurn(() => this.start());
      throw error;
    } finally {
      this.busy--;
    }
  }

  private async gather() {
    this.order = (await this.insist("parts_in_order_of_use", {})) as string[];
    this.parts.gather(this.order);
    void this.prepare();
  }

  /** Entre deux questions, ouvre les textes déjà là : la première recherche n’attendra pas. */
  private async prepare() {
    if (this.preparing) return;
    this.preparing = true;
    try {
      for (const name of this.order) {
        if (this.loaded.has(name)) continue;
        do await rest();
        while (this.busy);
        const bytes = await this.parts.stored(name);
        if (bytes) this.load(name, bytes);
      }
    } catch (error) {
      console.warn(error);
    } finally {
      this.preparing = false;
    }
  }

  /** Lit, ou remplace, tout ce que le lecteur garde. */
  kept(replacement: string | null): Promise<string> {
    return this.inTurn(async () => {
      if (replacement === null) await this.refresh();
      else
        do this.engine.restore(replacement);
        while (!(await this.save()));
      return this.engine.written();
    });
  }

  spare(thrifty: boolean) {
    this.parts.spare(thrifty);
  }
}
