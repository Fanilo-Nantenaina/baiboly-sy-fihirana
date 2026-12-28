import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { countIn, placesOf, type Accent } from "../../domain/solfa/metronome";
import type { Mix } from "../../domain/solfa/mix";
import { pacesOf } from "../../domain/solfa/pace";
import {
  momentOf,
  perform,
  stepAt,
  type Performance,
  type SungNote,
} from "../../domain/solfa/performance";
import { frequencyOf, toneOf } from "../../domain/solfa/pitch";
import type { Trail, Tune } from "../../domain/solfa/score";
import { sharedSynth, type Part, type Synth } from "../../infrastructure/synth";
import { report } from "../journal";
import { takeTurn } from "./turn";

export interface PlaybackOptions {
  /** Demi-tons ajoutés à la tonalité écrite. */
  shift: number;
  /** Part de l’allure indiquée : 1 la garde. */
  pace: number;
  /** Force de chaque voix et du métronome ; quand il bat, il compte une mesure avant de partir. */
  mix: Mix;
  /** Le chemin de chaque strophe dans la partition, dans l’ordre où elles se chantent. */
  trails: (Trail | undefined)[];
}

export interface Playback {
  playing: boolean;
  /** Rang de la strophe en cours. */
  pass: number;
  /** Temps de la partition qui se chante ; -1 à l’arrêt. */
  beat: number;
  toggle: () => void;
  /** Joue à partir de ce temps d’une strophe, puis les suivantes. */
  playFrom: (beat: number, pass: number) => void;
}

const START_DELAY = 0.12;
/** Les notes se préparent d’avance : un onglet en arrière-plan ne se réveille qu’une fois par seconde. */
const AHEAD = 1.6;
const PREPARE_EVERY_MS = 250;
/** Le temps de reprendre son souffle entre deux strophes. */
const BREATH_BEATS = 1;
const ROUNDING = 1e-6;

/** Une strophe chantée, et le moment où elle commence. */
interface Pass extends Performance {
  start: number;
}

function passesOf(tune: Tune, trails: PlaybackOptions["trails"]): Pass[] {
  let start = 0;
  return trails.map((trail) => {
    const pass = { ...perform(tune, trail), start };
    start += pass.length + BREATH_BEATS;
    return pass;
  });
}

function rankAt(passes: Pass[], position: number): number {
  const later = passes.findIndex(({ start }) => start > position + ROUNDING);
  return (later < 0 ? passes.length : later) - 1;
}

/** Un battement, en temps depuis le début de la première strophe. */
interface Tick {
  start: number;
  accent: Accent;
}

/** Le métronome bat aussi pendant le souffle entre deux strophes. */
function ticksOf(tune: Tune, passes: Pass[]): Tick[] {
  const places = placesOf(tune);
  return passes.flatMap(({ steps, start, length }, rank): Tick[] => [
    ...steps.map(({ at, beat }) => ({ start: start + at, accent: places[beat].accent })),
    ...(rank < passes.length - 1 ? [{ start: start + length, accent: "weak" as const }] : []),
  ]);
}

/** Ce qui se compte avant de partir de cette place. */
function countBefore(tune: Tune, passes: Pass[], position: number): Tick[] {
  const pass = passes[rankAt(passes, position)];
  const { beat, length } = stepAt(pass, position - pass.start);
  const counted = countIn(placesOf(tune)[beat]);
  return counted.map((accent, rank) => ({
    start: position - (counted.length - rank) * length,
    accent,
  }));
}

/** Le début du temps en cours : une reprise après une pause ne coupe pas une note. */
function beatAt(passes: Pass[], position: number): number {
  const pass = passes[rankAt(passes, position)];
  return pass.start + stepAt(pass, position - pass.start).at;
}

export function usePlayback(tune: Tune, options: PlaybackOptions): Playback {
  const { shift, pace, mix, trails } = options;
  const passes = useMemo(() => passesOf(tune, trails), [tune, JSON.stringify(trails)]);
  const synth = useRef<Synth>(undefined);
  const part = useRef<Part>(undefined);
  /** En temps depuis le début de la première strophe. */
  const position = useRef(0);
  const frame = useRef(0);
  const [from, setFrom] = useState<{ beat: number } | null>(null);
  /** Le départ déjà compté : changer le tempo en route ne recompte pas. */
  const counted = useRef<typeof from>(null);
  const [pass, setPass] = useState(0);
  const [beat, setBeat] = useState(-1);
  const playing = from !== null;
  const secondsPerBeat = 60 / (pacesOf(tune)[0] * pace);

  const rewind = useCallback(() => {
    cancelAnimationFrame(frame.current);
    setFrom(null);
    setPass(0);
    setBeat(-1);
    position.current = 0;
  }, []);

  useEffect(rewind, [tune, passes, rewind]);

  useEffect(() => {
    position.current = from?.beat ?? position.current;
  }, [from]);

  useEffect(() => {
    const player = synth.current;
    if (!player || !from) return;
    const opened = player.open();
    part.current = opened;
    const first = position.current;
    const count = mix.metronome && counted.current !== from ? countBefore(tune, passes, first) : [];
    counted.current = from;
    const origin = player.now() + START_DELAY - (count[0]?.start ?? first) * secondsPerBeat;
    const tone = toneOf(tune.key) + shift;
    const last = passes[passes.length - 1];
    const end = last.start + last.length;
    const timeOf = (beats: number) => origin + beats * secondsPerBeat;
    const ticks = [
      ...count,
      ...ticksOf(tune, passes).filter(({ start }) => start > first - ROUNDING),
    ];
    const waiting = passes
      .flatMap(({ notes, start }) => notes.map((note) => ({ ...note, start: note.start + start })))
      .filter((note) => note.start + note.length > first + ROUNDING)
      .sort((one, other) => one.start - other.start);
    const play = (note: SungNote) => {
      const start = Math.max(note.start, first);
      opened.play({
        frequency: frequencyOf(tone, note.height),
        start: timeOf(start),
        length: (note.start + note.length - start) * secondsPerBeat,
        channel: note.voice,
      });
    };
    const prepare = () => {
      const until = (player.now() + AHEAD - origin) / secondsPerBeat;
      while (waiting.length && waiting[0].start < until) play(waiting.shift()!);
      while (ticks.length && ticks[0].start < until) {
        const { start, accent } = ticks.shift()!;
        opened.tick({ start: timeOf(start), accent });
      }
    };
    const follow = () => {
      position.current = Math.max((player.now() - origin) / secondsPerBeat, first);
      if (position.current >= end) return rewind();
      const rank = rankAt(passes, position.current);
      const own = position.current - passes[rank].start;
      setPass(rank);
      setBeat(own < passes[rank].length ? stepAt(passes[rank], own).beat : -1);
      frame.current = requestAnimationFrame(follow);
    };
    prepare();
    follow();
    const timer = setInterval(prepare, PREPARE_EVERY_MS);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frame.current);
      opened.silence();
    };
  }, [from, passes, secondsPerBeat, shift, tune.key, rewind]);

  useEffect(() => part.current?.mix(mix), [mix, from, secondsPerBeat, shift]);

  const stop = useCallback(() => setFrom(null), []);
  const start = (at: number) => {
    takeTurn(rewind);
    synth.current = sharedSynth();
    synth.current.wake().catch(report);
    setFrom({ beat: at });
  };
  return {
    playing,
    pass,
    beat,
    toggle: () => (playing ? stop() : start(beatAt(passes, position.current))),
    playFrom: (own, rank) => start(passes[rank].start + momentOf(passes[rank], own)),
  };
}
