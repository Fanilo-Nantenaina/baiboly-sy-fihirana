/** Lecture d’un temps de solfa : « d.,r », « <l,.s,> », « -.m ». */
import { heightOf } from "./pitch";

export type Token =
  | { kind: "note"; name: string; octave: number; tied: boolean; joined: boolean }
  | { kind: "hold"; tied: boolean }
  | { kind: "split"; text: "." | ","; tied: boolean }
  /** L’ancien nom de la note, au passage d’une tonalité à l’autre : il se lit, il ne se chante pas. */
  | { kind: "aside"; text: string; tied: boolean };

/** Une note, une tenue ou un silence, et la part du temps qu’elle prend. */
export interface Share {
  sound: { name: string; octave: number } | "hold" | "rest";
  length: number;
  /** La liaison la joint à la note d’avant : elle ne porte pas de syllabe. */
  joined?: boolean;
}

/** « t,m, » : le « t » est grave lui aussi, sans quoi la voix tomberait de deux octaves. */
const LOW_NEXT = /^,([drmfslt][ieau]?),(?![drmfslt])/;
const WIDEST_DROP = 8;
const NAME = /^[drmfslt][ieau]?/;
const HIGH = /^'+/;
const ASIDE = /^\(([^)]*)\)/;
const ASIDES = /\([^)]*\)/g;

/** Sans point, plusieurs notes se partagent le temps également : la virgule n’y dit que l’octave. */
const isEven = (text: string) =>
  !text.includes(".") && (text.match(/[drmfslt-]/g) ?? []).length > 1;

export function tokensOf(pulse: string): Token[] {
  const tokens: Token[] = [];
  const even = isEven(pulse.replace(ASIDES, ""));
  let tied = false;
  let opened = false;
  let rest = pulse;
  const take = (length: number) => {
    const taken = rest.slice(0, length);
    rest = rest.slice(length);
    return taken;
  };
  const dropsTo = (name: string) => {
    const next = LOW_NEXT.exec(rest)?.[1];
    return next ? heightOf(name, 0) - heightOf(next, -1) : 0;
  };
  /** Une virgule collée à une note suivante sépare ; ailleurs, elle marque l’octave grave. */
  const lowers = (name: string) =>
    /^,(?=[.,>]|$)/.test(rest) || (even && rest.startsWith(",")) || dropsTo(name) > WIDEST_DROP;
  while (rest) {
    const aside = ASIDE.exec(rest);
    if (aside) {
      take(aside[0].length);
      tokens.push({ kind: "aside", text: aside[1], tied });
      continue;
    }
    const name = NAME.exec(rest)?.[0];
    if (name) {
      take(name.length);
      let octave = take(HIGH.exec(rest)?.[0].length ?? 0).length;
      if (rest.startsWith("2")) octave = -take(1).length * 2;
      else if (lowers(name)) octave = -take(1).length;
      tokens.push({ kind: "note", name, octave, tied, joined: tied && !opened });
      opened = false;
      continue;
    }
    const sign = take(1);
    if (sign === "<" || sign === ">") opened = tied = sign === "<";
    else if (sign === "-") {
      tokens.push({ kind: "hold", tied });
      opened = false;
    } else if (sign === "." || sign === ",") tokens.push({ kind: "split", text: sign, tied });
  }
  return tokens;
}

function cut(tokens: Token[], sign: "." | ","): Token[][] {
  const parts: Token[][] = [[]];
  for (const token of tokens)
    if (token.kind === "split" && token.text === sign) parts.push([]);
    else parts[parts.length - 1].push(token);
  return parts;
}

function sharesOf(sounds: Token[], length: number, empty: Share["sound"]): Share[] {
  if (sounds.length === 0) return [{ sound: empty, length }];
  return sounds.map((token) => ({
    sound: token.kind === "note" ? { name: token.name, octave: token.octave } : "hold",
    length: length / sounds.length,
    ...(token.kind === "note" && token.joined && { joined: true }),
  }));
}

/** Les points coupent le temps, les virgules chaque moitié ; un quart vide prolonge la note. */
export function readPulse(pulse: string): Share[] {
  const sung = tokensOf(pulse).filter(({ kind }) => kind !== "aside");
  const halves = cut(sung, ".");
  return halves.flatMap((half, index) => {
    const quarters = cut(half, ",");
    const length = 1 / halves.length / quarters.length;
    return quarters.flatMap((quarter, rank) => {
      const isHeld = quarters.length > 1 && (rank > 0 || halves[index - 1]?.length > 0);
      return sharesOf(quarter, length, isHeld ? "hold" : "rest");
    });
  });
}

/** La part du temps passée quand la voix y attaque une autre syllabe : la levée du vers suivant. */
export function pickupWithin(pulse: string): number | undefined {
  let passed = 0;
  for (const { sound, length, joined } of readPulse(pulse)) {
    if (passed > 0 && typeof sound === "object" && !joined) return passed;
    passed += length;
  }
  return undefined;
}
