import { readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { FAILURE_CODES } from "../domain/failure";
import { isPersonal } from "../web/worker/saved";
import { api } from "./api";

type Commands = Map<string, string[]>;

const asked = vi.hoisted(() => new Map<string, string[]>());

vi.mock("#platform/invoke", () => ({
  invoke: (command: string, args: object = {}) => {
    asked.set(command, Object.keys(args).sort());
    return Promise.resolve();
  },
}));

const root = new URL("../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)];

/** Ce que Tauri fournit lui-même à une commande : un état, l’app. */
const PROVIDED = /AppHandle|<'_/;

function onAndroid(): Commands {
  const folder = "src-tauri/src/commands/";
  const sources = readdirSync(new URL(folder, root)).map((file) => read(folder + file));
  const declared = all(
    sources.join("\n"),
    /#\[tauri::command[^\]]*\]\s*pub (?:async )?fn (\w+)\(([\s\S]*?)\) (?:->|\{)/g,
  );
  return new Map(
    declared.map(([, name, parameters]) => {
      const args = all(parameters, /(\w+): ([^,]+)/g);
      return [name, args.flatMap(([, arg, type]) => (PROVIDED.test(type) ? [] : arg)).sort()];
    }),
  );
}

function onWeb(): Commands {
  const [, ...arms] = read("crates/fihirana-web/src/commands.rs").split(/^ {8}(?=")/m);
  return new Map(
    arms.flatMap((arm) => {
      const [names, body] = [arm.slice(0, arm.indexOf("=>")), arm.slice(arm.indexOf("=>"))];
      const args = all(body, /(?:take(?:::<.+?>)?|text)\("(\w+)"\)/g).map(([, arg]) => arg);
      return all(names, /"(\w+)"/g).map(([, name]): [string, string[]] => [name, args.sort()]);
    }),
  );
}

/** Dans un navigateur, la page y répond, ou il n’y a rien à faire. */
const BY_THE_PAGE = ["save_backup", "choose_backup", "restore_backup", "latest_devotion"];
const NOTHING_TO_DO = ["readings_freshness", "update_readings", "publish_agenda"];

describe("commands", () => {
  beforeAll(() => {
    for (const ask of Object.values(api)) void (ask as () => unknown)();
  });

  it("are the same on Android as in the interface", () => {
    const android = onAndroid();
    const updates = read("src/infrastructure/platform/tauri/updates.ts");
    const elsewhere = all(updates, /invoke<[^>]+>\("(\w+)"/g).map(([, name]) => name);
    expect(asked.size).toBeGreaterThan(40);
    expect(elsewhere.length).toBeGreaterThan(5);
    expect([...android.keys()].sort()).toEqual([...asked.keys(), ...elsewhere].sort());
    for (const [name, args] of asked) expect([name, android.get(name)]).toEqual([name, args]);
  });

  it("are all registered on Android", () => {
    const registered = all(read("src-tauri/src/lib.rs"), /commands::\w+::(\w+)/g);
    expect(registered.map(([, name]) => name).sort()).toEqual([...onAndroid().keys()].sort());
  });

  it("are the same on the web as in the interface", () => {
    const web = onWeb();
    for (const [name, args] of asked) {
      if (BY_THE_PAGE.includes(name)) continue;
      expect([name, web.get(name)]).toEqual([name, NOTHING_TO_DO.includes(name) ? [] : args]);
    }
  });

  /** Une commande oubliée travaillerait sur un état ancien, et l’enregistrerait. */
  it("re-read what the reader keeps before touching it, on the web", () => {
    const [, ...arms] = read("crates/fihirana-web/src/commands.rs").split(/^ {8}(?=")/m);
    const named = arms.map((arm) => ({ name: arm.split('"')[1], isKept: /\bkept\./.test(arm) }));
    expect(named.filter(({ isKept }) => isKept).length).toBeGreaterThan(12);
    for (const { name, isKept } of named) expect([name, isPersonal(name)]).toEqual([name, isKept]);
  });

  it("write the same backups", () => {
    const [, rust] = /FORMAT: &str = "(.+)"/.exec(read("crates/fihirana-core/src/backup.rs"))!;
    const [, page] = /FORMAT = "(.+)"/.exec(read("src/infrastructure/platform/web/backup.ts"))!;
    expect(page).toBe(rust);
  });

  it("fail with codes that both sides know", () => {
    const [, body] = read("crates/fihirana-core/src/failure.rs").split(/enum FailureCode \{|^\}/m);
    const codes = all(body, /^ {4}(\w+),/gm).map(([, name]) =>
      name.replace(/(?<!^)[A-Z]/g, "_$&").toLowerCase(),
    );
    expect([...codes, "unexpected"]).toEqual([...FAILURE_CODES]);
  });
});
