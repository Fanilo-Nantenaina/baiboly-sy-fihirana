import { VOICES, type Voice } from "./score";

/** Le volume réglé pour chaque voix : 1 le laisse entier, 0 la fait taire. */
export type Volumes = Record<Voice, number>;

export const FULL_VOLUMES: Volumes = { D: 1, S: 1, A: 1, T: 1, B: 1 };

const TOGETHER = 0.13;
const IN_FRONT = 0.24;
const BEHIND = 0.035;

const METRONOME = 0.35;

/** La force de tout ce qui sonne. */
export type Mix = Volumes & { metronome: number };

/** Une voix en avant ou toutes ensemble, et le métronome s’il bat. */
export function mixOf(volumes: Volumes, front: Voice | "all", metronome: boolean): Mix {
  const force = (voice: Voice) =>
    front === "all" ? TOGETHER : voice === front ? IN_FRONT : BEHIND;
  const voices = VOICES.map((voice) => [voice, force(voice) * volumes[voice]]);
  return { ...(Object.fromEntries(voices) as Volumes), metronome: metronome ? METRONOME : 0 };
}
