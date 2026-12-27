import { parseSync } from "vite";
import { expect, it } from "vitest";

const SOURCES = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});
const MISPLACED =
  / [:;!?»](?![:;!?])|«(?!\u00a0)|(?<!\u00a0)»|\p{L}[;!?](?=\s|$)|\p{L}:(?=\s)|\p{L}'\p{L}|\.\.\.|["“”]/u;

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

function isShown(text: string): boolean {
  return /\p{L}{2}/u.test(text) && !/^[(@.#]|[{}<>]|serif$/.test(text);
}

it("writes every text of the screens with French punctuation", () => {
  const misplaced = Object.entries(SOURCES).flatMap(([file, source]) =>
    texts(parseSync(file, source).program as unknown as Node)
      .filter((text) => isShown(text) && MISPLACED.test(text))
      .map((text) => `${file} : ${text.trim()}`),
  );
  expect(Object.keys(SOURCES).length).toBeGreaterThan(50);
  expect(misplaced).toEqual([]);
});
