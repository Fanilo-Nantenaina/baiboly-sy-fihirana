/** Un son d’harmonium : quelques harmoniques douces, deux anches à peine désaccordées ; et le bois d’un métronome. */
import type { Accent } from "../domain/solfa/metronome";

export interface Tone {
  frequency: number;
  /** Secondes, sur l’horloge de `now`. */
  start: number;
  length: number;
  /** La voix qui la chante. */
  channel: string;
}

export interface Tick {
  start: number;
  accent: Accent;
}

export interface Synth {
  now: () => number;
  /** À appeler depuis un geste : le navigateur refuse sinon de jouer. */
  wake: () => Promise<void>;
  open: () => Part;
}

/** Une lecture : la faire taire laisse sonner les autres. */
export interface Part {
  play: (tone: Tone) => void;
  tick: (tick: Tick) => void;
  /** Change la force des voix et du métronome, même pendant qu’elles sonnent. */
  mix: (levels: { metronome: number } & Record<string, number>) => void;
  silence: () => void;
}

const HARMONICS = [0, 1, 0.55, 0.32, 0.2, 0.1, 0.07, 0.03];
const DETUNE_CENTS = [-3, 3];
const BRIGHTNESS_HERTZ = 2600;
const ATTACK = 0.035;
const RELEASE = 0.09;
/** Deux notes répétées s’entendent séparées. */
const BREATH = 0.04;
const FADE = 0.05;
const GLIDE = 0.02;
const TICKS: Record<Accent, { frequency: number; force: number }> = {
  strong: { frequency: 1760, force: 1 },
  middle: { frequency: 1320, force: 0.7 },
  weak: { frequency: 1320, force: 0.4 },
};
const TICK_LENGTH = 0.06;
const ALMOST_SILENT = 0.001;

function createSynth(): Synth {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
  const context = new AudioContext();
  const wave = context.createPeriodicWave(
    new Float32Array(HARMONICS.length),
    new Float32Array(HARMONICS),
  );
  const limiter = context.createDynamicsCompressor();
  const filter = new BiquadFilterNode(context, { type: "lowpass", frequency: BRIGHTNESS_HERTZ });
  filter.connect(limiter).connect(context.destination);

  const open = (): Part => {
    const bus = new GainNode(context, { gain: 1 });
    bus.connect(filter);
    /* Hors du limiteur : chaque battement y ferait baisser les voix. */
    const metronome = new GainNode(context, { gain: 0 });
    metronome.connect(context.destination);
    const channels = new Map<string, GainNode>();
    const channelOf = (name: string) => {
      const known = channels.get(name);
      if (known) return known;
      const opened = new GainNode(context, { gain: 0 });
      opened.connect(bus);
      channels.set(name, opened);
      return opened;
    };
    return {
      play({ frequency, start, length, channel }) {
        const end = Math.max(start + length - BREATH, start + ATTACK);
        const envelope = new GainNode(context, { gain: 0 });
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(1, start + ATTACK);
        envelope.gain.setValueAtTime(1, end);
        envelope.gain.linearRampToValueAtTime(0, end + RELEASE);
        envelope.connect(channelOf(channel));
        for (const detune of DETUNE_CENTS) {
          const reed = new OscillatorNode(context, { frequency, detune });
          reed.setPeriodicWave(wave);
          reed.connect(envelope);
          reed.start(start);
          reed.stop(end + RELEASE);
        }
      },
      tick({ start, accent }) {
        const { frequency, force } = TICKS[accent];
        const envelope = new GainNode(context, { gain: 0 });
        envelope.gain.setValueAtTime(force, start);
        envelope.gain.exponentialRampToValueAtTime(ALMOST_SILENT, start + TICK_LENGTH);
        envelope.connect(metronome);
        const wood = new OscillatorNode(context, { frequency });
        wood.connect(envelope);
        wood.start(start);
        wood.stop(start + TICK_LENGTH);
      },
      mix({ metronome: beat, ...voices }) {
        metronome.gain.setTargetAtTime(beat, context.currentTime, GLIDE);
        for (const [name, level] of Object.entries(voices))
          channelOf(name).gain.setTargetAtTime(level, context.currentTime, GLIDE);
      },
      silence() {
        for (const output of [bus, metronome]) {
          output.gain.setTargetAtTime(0, context.currentTime, FADE / 3);
          setTimeout(() => output.disconnect(), FADE * 1000 * 4);
        }
      },
    };
  };
  return { now: () => context.currentTime, wake: () => context.resume(), open };
}

let shared: Synth | undefined;

/** Le même instrument pour toute l’app : les navigateurs n’en ouvrent que quelques-uns. */
export const sharedSynth = () => (shared ??= createSynth());
