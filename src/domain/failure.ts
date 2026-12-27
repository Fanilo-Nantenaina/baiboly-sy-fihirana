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

  constructor(code: FailureCode, detail: string) {
    super(detail);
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
  return new Failure("unexpected", String(error));
}

/** Ce qui passe d’un travailleur à la page. */
export function plain(error: unknown): PlainFailure {
  const { code, message } = failureOf(error);
  return { code, detail: message };
}
