import { describe, expect, it } from "vitest";

const SOURCES = import.meta.glob<string>(["./**/*.{ts,tsx}", "!./**/*.test.ts", "!./testing/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const STYLES = import.meta.glob<string>("./**/*.css", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Chaque couche, et celles qu’elle a le droit de connaître. */
const LAYERS: Record<string, string[]> = {
  domain: ["domain"],
  infrastructure: ["infrastructure", "domain", "web/shared"],
  application: ["application", "infrastructure", "domain"],
  ui: ["ui", "application", "domain"],
  "web/shared": ["web/shared", "domain"],
  "web/boot": ["web/boot", "web/shared", "domain"],
  "web/worker": ["web/worker", "web/shared", "domain"],
  "web/presentation": ["web/presentation", "web/shared", "ui", "domain"],
  App: ["ui", "application", "domain"],
  main: ["App", "styles"],
};

/** Du plus petit au plus grand : une pièce n’en contient que de plus petites, ou de sa taille. */
const PIECES = ["art", "atoms", "molecules", "organisms", "templates", "pages"];

const LONGEST = 400;

/** Ce qui vient d’ailleurs que de ces dossiers, et les seuls endroits qui s’en servent. */
const OUTSIDE: [RegExp, RegExp][] = [
  [/^#platform\//, /^(infrastructure|application)\//],
  [/^@tauri-apps\//, /^infrastructure\/platform\/tauri\//],
  [/^react(-dom)?(\/|$)/, /^(application|ui|web\/presentation)\/|^(App|main)\./],
  [/^@fontsource/, /^main\.tsx$/],
];

function resolve(file: string, target: string): string {
  const path = file.split("/").slice(0, -1);
  for (const step of target.split("/")) {
    if (step === "..") path.pop();
    else if (step !== ".") path.push(step);
  }
  return path.join("/");
}

const layerOf = (path: string) =>
  [...Object.keys(LAYERS), "styles"].find(
    (layer) => path === layer || path.startsWith(`${layer}/`) || path.startsWith(`${layer}.`),
  );

const pieceOf = (path: string) => PIECES.indexOf(path.split("/")[1]);

const files = Object.entries(SOURCES).map(([path, source]) => {
  const named = [...source.matchAll(/(?<!")\b(?:from|import)\s*\(?"([^"]+)"/g)].map(
    ([, target]) => target,
  );
  return {
    path: path.slice(2),
    source,
    imports: named.filter((to) => to.startsWith(".")).map((to) => resolve(path.slice(2), to)),
    packages: named.filter((to) => !to.startsWith(".")),
  };
});

const crossings = (isAllowed: (from: string, to: string) => boolean) =>
  files.flatMap(({ path, imports }) =>
    imports.filter((to) => !isAllowed(path, to)).map((to) => `${path} → ${to}`),
  );

describe("architecture", () => {
  it("keeps every import inside its layer", () => {
    expect(files.length).toBeGreaterThan(150);
    const isAllowed = (from: string, to: string) => {
      const [layer, known] = [layerOf(from), layerOf(to)];
      return !layer || !known || to.startsWith("../") || LAYERS[layer]?.includes(known);
    };
    expect(crossings(isAllowed)).toEqual([]);
  });

  it("reaches packages only where they belong", () => {
    const strays = files.flatMap(({ path, packages }) =>
      packages
        .filter((name) => !OUTSIDE.some(([known, place]) => known.test(name) && place.test(path)))
        .map((name) => `${path} → ${name}`),
    );
    expect(strays).toEqual([]);
  });

  it("builds pages from smaller pieces only", () => {
    const isAllowed = (from: string, to: string) =>
      layerOf(from) !== "ui" || layerOf(to) !== "ui" || pieceOf(to) <= pieceOf(from);
    expect(crossings(isAllowed)).toEqual([]);
  });

  it("keeps files short", () => {
    const sheets = Object.entries(STYLES).map(([path, source]) => ({ path, source }));
    expect(sheets.length).toBeGreaterThan(20);
    const long = [...files, ...sheets].filter(
      ({ source }) => source.trimEnd().split("\n").length > LONGEST,
    );
    expect(long.map(({ path }) => path)).toEqual([]);
  });
});
