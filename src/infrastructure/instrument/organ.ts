/** La nappe tenue d’un orgue d’église : ce qui porte le chant quand les cordes s’éteignent. */

/** Des jeux de fond, leur octave et leur doublette. */
const FULL = [0, 1, 0.5, 0.16, 0.2, 0.05, 0.08, 0.02, 0.05];
/** Un tuyau bouché : presque rien que la note, et un peu de sa quinte. */
const FLUTE = [0, 1, 0.3, 0.12, 0.16, 0.04, 0.05];
/** Au pédalier : la note, et son octave grave en dessous. */
const PEDAL = [0, 0.8, 1.5, 0.12, 0.35, 0.03, 0.08];
const PIPES_CENTS = [-5, 4];

export type Stop = "full" | "flute" | "pedal";

const HARMONICS: Record<Stop, number[]> = { full: FULL, flute: FLUTE, pedal: PEDAL };

export function organOf(context: BaseAudioContext) {
  const waves = Object.fromEntries(
    Object.entries(HARMONICS).map(([stop, own]) => [
      stop,
      context.createPeriodicWave(new Float32Array(own.length), new Float32Array(own)),
    ]),
  ) as Record<Stop, PeriodicWave>;
  /** Les tuyaux d’une note, à peine désaccordés entre eux. */
  return (frequency: number, stop: Stop): OscillatorNode[] =>
    PIPES_CENTS.map((detune) => {
      const pipe = new OscillatorNode(context, {
        frequency: stop === "pedal" ? frequency / 2 : frequency,
        detune,
      });
      pipe.setPeriodicWave(waves[stop]);
      return pipe;
    });
}
