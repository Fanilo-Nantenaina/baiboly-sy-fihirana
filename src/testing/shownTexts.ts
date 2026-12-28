import { parseSync } from "vite";

const SOURCES = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.ts", "!./*"], {
  query: "?raw",
  import: "default",
  eager: true,
});

type Node = { type: string; [key: string]: unknown };

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && "type" in value;
}

function textOf(node: Node): string | undefined {
  if (node.type === "JSXText" || (node.type === "Literal" && typeof node.value === "string")) {
    return node.value as string;
  }
  return node.type === "TemplateElement" ? (node.value as { cooked: string }).cooked : undefined;
}

function texts(node: Node): string[] {
  if (node.type === "ImportDeclaration") return [];
  const own = textOf(node);
  const children = Object.values(node).flat().filter(isNode).flatMap(texts);
  return own === undefined ? children : [own, ...children];
}

const isShown = (text: string) => /\p{L}{2}/u.test(text) && !/^[(@.#]|[{}<>]|serif$/.test(text);

/** Textes des fichiers `among` qui répondent à `fault`, chacun avec son fichier. */
export function faultyTexts(fault: RegExp, among = /./): string[] {
  const sources = Object.entries(SOURCES).filter(([file]) => among.test(file));
  return sources.flatMap(([file, source]) =>
    texts(parseSync(file, source).program as unknown as Node)
      .filter((text) => isShown(text) && fault.test(text))
      .map((text) => `${file} : ${text.trim()}`),
  );
}

export const fileCount = Object.keys(SOURCES).length;
