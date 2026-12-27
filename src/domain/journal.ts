import type { FailureCode } from "./failure";

export interface Trace {
  /** Date et heure de la dernière fois, au format ISO. */
  at: string;
  version: string;
  code: FailureCode;
  detail: string;
  times: number;
}

export type NewTrace = Omit<Trace, "times">;

const LIMIT = 40;
const LONGEST = 600;

/**
 * La plus récente d’abord ; une panne qui se répète ne prend qu’une ligne. Être hors ligne n’en est pas une :
 * l’app s’y attend.
 */
export function added(traces: Trace[], trace: NewTrace): Trace[] {
  if (trace.code === "network") return traces;
  const detail = trace.detail.slice(0, LONGEST);
  const same = (known: Trace) =>
    known.code === trace.code && known.detail === detail && known.version === trace.version;
  const times = (traces.find(same)?.times ?? 0) + 1;
  const others = traces.filter((known) => !same(known));
  return [{ ...trace, detail, times }, ...others].slice(0, LIMIT);
}

export const written = (traces: Trace[]): string =>
  traces
    .map(
      ({ at, version, code, detail, times }) => `${at} · ${version} · ${code} ×${times}\n${detail}`,
    )
    .join("\n\n");
