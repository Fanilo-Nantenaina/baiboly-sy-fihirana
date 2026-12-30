/** Les mêmes noms que `FailureCode` dans `fihirana-core` ; `unexpected` pour ce que personne n’a prévu. */
export const FAILURE_CODES = [
  "storage",
  "content",
  "not_found",
  "request",
  "network",
  "backup",
  "device",
  "unexpected",
] as const;

export type FailureCode = (typeof FAILURE_CODES)[number];

/** Le détail va au journal ; l’écran montre les mots de `application/failures`. */
export class Failure extends Error {
  readonly code: FailureCode;

  constructor(code: FailureCode, detail: string, cause?: unknown) {
    super(detail, { cause });
    this.name = "Failure";
    this.code = code;
  }
}

export interface PlainFailure {
  code: FailureCode;
  detail: string;
}

const isPlain = (error: unknown): error is PlainFailure =>
  typeof error === "object" &&
  error !== null &&
  "detail" in error &&
  "code" in error &&
  FAILURE_CODES.includes(error.code as FailureCode);

export function failureOf(error: unknown): Failure {
  if (error instanceof Failure) return error;
  if (isPlain(error)) return new Failure(error.code, error.detail);
  return new Failure("unexpected", String(error), error);
}

/** Ce qui situe une demande au moteur, sans rien de ce que le lecteur écrit. */
const PLACES = ["input", "hymnal", "number", "church", "id", "year", "month"];

/** La même panne, avec la question posée au moteur. */
export function failureAsking(error: unknown, command: string, args: object = {}): Failure {
  const { code, message, cause } = failureOf(error);
  const asked = Object.entries(args).filter(([name]) => PLACES.includes(name));
  const question = [command, ...asked.map(([, value]) => JSON.stringify(value))].join(" ");
  return new Failure(code, `${question} : ${message}`, cause);
}

const FRAMES = 4;

/** Les premiers appels d’une panne que personne n’a prévue ; les autres se disent d’elles-mêmes. */
export function originOf({ cause }: Failure): string[] {
  const stack = cause instanceof Error ? (cause.stack ?? "") : "";
  const frames = stack.split("\n").filter((line) => /:\d+:\d+/.test(line));
  return frames.slice(0, FRAMES).map((line) => line.trim());
}

/** Ce qui passe d’un travailleur à la page. */
export function plain(error: unknown): PlainFailure {
  const { code, message } = failureOf(error);
  return { code, detail: message };
}
