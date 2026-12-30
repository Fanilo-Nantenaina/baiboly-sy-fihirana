/** La résonance d’une église : des échos de plus en plus serrés, qui perdent leurs aigus en s’éteignant. */

const SECONDS = 1.9;
/** Le son met ce temps à revenir du premier mur. */
const FIRST_WALL = 0.018;
/** Décibels perdus en une seconde. */
const LOST = 34;
const DULLING = 0.86;
const NOISE = { multiplier: 16_807, modulus: 2_147_483_647 };

export function hallOf(context: BaseAudioContext): ConvolverNode {
  const rate = context.sampleRate;
  const buffer = new AudioBuffer({
    numberOfChannels: 2,
    length: Math.ceil(SECONDS * rate),
    sampleRate: rate,
  });
  const first = Math.round(FIRST_WALL * rate);
  let seed = 1;
  for (const side of [0, 1]) {
    const echoes = buffer.getChannelData(side);
    let dulled = 0;
    for (let at = first; at < echoes.length; at++) {
      seed = (seed * NOISE.multiplier) % NOISE.modulus;
      const kept = DULLING * Math.min(1, (at - first) / rate + 0.45);
      dulled = dulled * kept + ((2 * seed) / NOISE.modulus - 1) * (1 - kept);
      echoes[at] = dulled * 10 ** ((-LOST * (at - first)) / rate / 20);
    }
  }
  return new ConvolverNode(context, { buffer });
}
