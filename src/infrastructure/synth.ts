/** Le piano et l’orgue d’une église, mêlés, sous leur voûte ; et le bois d’un métronome. */
import type { Accent } from "../domain/solfa/metronome";
import { envelopeOf } from "./instrument/envelope";
import { hallOf } from "./instrument/hall";
import { organOf, type Stop } from "./instrument/organ";
import { struck } from "./instrument/piano";
import { steadied } from "./instrument/steady";

export interface Tone {
  frequency: number;
  /** Secondes, sur l’horloge de `now`. */
  start: number;
  length: number;
  /** La voix qui la chante. */
  channel: string;
  /** Sa force, du début à la fin, à intervalles égaux ; pleine si rien ne le dit. */
  levels?: number[];
  /** Elle se fond dans la suivante, sans se détacher. */
  bound?: boolean;
  /** L’orgue y passe à la flûte : la musique joue seule. */
  soft?: boolean;
  /** La basse : une octave plus grave la soutient. */
  deep?: boolean;
}

export interface Tick {
  start: number;
  accent: Accent;
  level?: number;
}

export interface Synth {
  /** Où en est le calcul du son : l’horloge des notes à venir. */
  now: () => number;
  /** Ce qui s’entend en ce moment, un peu après son calcul. */
  heard: () => number;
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

interface Layer {
  force: number;
  attack: number;
  /** Une note liée s’efface sous celle qui la suit. */
  release: { bound: number; apart: number };
}

/** Le piano frappe chaque note et s’éteint ; l’orgue, dessous, la tient. */
const PIANO: Layer = { force: 2, attack: 0.003, release: { bound: 0.3, apart: 0.16 } };
const ORGAN: Layer = { force: 0.34, attack: 0.07, release: { bound: 0.22, apart: 0.14 } };
/** Quand la musique joue seule, l’orgue se retire ; le pédalier, lui, porte tout le chœur. */
const STOP_FORCES: Record<Stop, number> = { full: 1, flute: 0.85, pedal: 2 };
/** La main gauche double la basse à l’octave. */
const DOUBLED = 0.9;
const BRIGHTNESS_HERTZ = 3800;
const HALL = 0.3;
/** De la marge avant le limiteur : il retient les crêtes sans écraser les nuances. */
const HEADROOM = 0.4;
const MAKEUP = 2;
const LIMITER = { threshold: -10, knee: 6, ratio: 12 };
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
/** Secondes de son calculées d’avance : un téléphone modeste y rattrape ses retards, sans coupure. */
const RESERVE = 0.15;
/** Un appareil qui se dit plus en retard que cela se trompe. */
const LATEST = 0.5;
/** Le temps que la voûte se taise. */
const SLEEP_AFTER_MS = 5000;

function createSynth(): Synth {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
  const context = new AudioContext({ latencyHint: RESERVE });
  const pipes = organOf(context);
  const limiter = new DynamicsCompressorNode(context, LIMITER);
  const output = new GainNode(context, { gain: MAKEUP });
  const filter = new BiquadFilterNode(context, { type: "lowpass", frequency: BRIGHTNESS_HERTZ });
  filter.connect(limiter).connect(output).connect(context.destination);
  const hall = new GainNode(context, { gain: HALL });
  filter.connect(hallOf(context)).connect(hall).connect(limiter);

  /** Un instrument réveillé garde la carte son en marche : il se rendort quand plus rien ne joue. */
  let opened = 0;
  let sleeping: ReturnType<typeof setTimeout> | undefined;
  const rest = () => {
    clearTimeout(sleeping);
    if (!opened) sleeping = setTimeout(() => void context.suspend(), SLEEP_AFTER_MS);
  };
  const wake = () => {
    rest();
    return context.resume();
  };

  const open = (): Part => {
    opened++;
    rest();
    const bus = new GainNode(context, { gain: HEADROOM });
    bus.connect(filter);
    /* Hors du limiteur : chaque battement y ferait baisser les voix. */
    const metronome = new GainNode(context, { gain: 0 });
    metronome.connect(context.destination);
    const channels = new Map<string, GainNode>();
    const channelOf = (name: string) => {
      const known = channels.get(name);
      if (known) return known;
      const channel = new GainNode(context, { gain: 0 });
      channel.connect(bus);
      channels.set(name, channel);
      return channel;
    };
    return {
      play({ frequency, start, length, channel, levels = [1, 1], bound = false, soft, deep }) {
        const output = channelOf(channel);
        const end = start + length - (bound ? 0 : BREATH);
        const sounding = ({ force, attack, release }: Layer) => {
          const envelope = envelopeOf(context, {
            start,
            end,
            levels: levels.map((level) => level * force),
            attack,
            release: bound ? release.bound : release.apart,
          });
          envelope.connect(output);
          return envelope;
        };
        const strike = (hertz: number, force: number) => {
          const string = struck(context, hertz);
          if (!string) return;
          string.source.connect(sounding({ ...PIANO, force: PIANO.force * force }));
          string.source.start(start, string.offset);
          string.source.stop(end + PIANO.release.bound);
        };
        strike(frequency, 1);
        if (deep) strike(frequency / 2, DOUBLED);
        const stop = deep ? "pedal" : soft ? "flute" : "full";
        const held = sounding({ ...ORGAN, force: ORGAN.force * STOP_FORCES[stop] });
        for (const pipe of pipes(frequency, stop)) {
          pipe.connect(held);
          pipe.start(start);
          pipe.stop(Math.max(end, start + ORGAN.attack) + ORGAN.release.bound);
        }
      },
      tick({ start, accent, level = 1 }) {
        const { frequency, force } = TICKS[accent];
        const envelope = new GainNode(context, { gain: 0 });
        envelope.gain.setValueAtTime(Math.max(force * level, ALMOST_SILENT), start);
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
        opened--;
        rest();
        for (const output of [bus, metronome]) {
          output.gain.setTargetAtTime(0, context.currentTime, FADE / 3);
          setTimeout(() => output.disconnect(), FADE * 1000 * 4);
        }
      },
    };
  };
  const steady = steadied();
  const heard = () => {
    const { contextTime = 0, performanceTime = 0 } = context.getOutputTimestamp();
    const now = context.currentTime;
    const at = performance.now() / 1000;
    const played = performanceTime ? contextTime + at - performanceTime / 1000 : now;
    return steady(Math.min(now, Math.max(now - LATEST, played)), at);
  };
  return { now: () => context.currentTime, heard, wake, open };
}

let shared: Synth | undefined;

/** Le même instrument pour toute l’app : les navigateurs n’en ouvrent que quelques-uns. */
export const sharedSynth = () => (shared ??= createSynth());
