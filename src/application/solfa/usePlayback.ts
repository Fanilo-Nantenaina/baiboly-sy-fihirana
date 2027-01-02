import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { countIn, placesOf, type Accent } from "../../domain/solfa/metronome";
import type { Mix } from "../../domain/solfa/mix";
import { pacesOf } from "../../domain/solfa/pace";
import { courseOf } from "../../domain/solfa/course";
import { momentOf, stepAt, type SungNote } from "../../domain/solfa/performance";
import { frequencyOf, toneOf } from "../../domain/solfa/pitch";
import type { Trail, Tune } from "../../domain/solfa/score";
import { preparePiano } from "../../infrastructure/instrument/piano";
import { sharedSynth, type Part, type Synth } from "../../infrastructure/synth";
import { report } from "../journal";
import { movedTo, rankAt, ROUNDING, type Pass } from "./place";
import { takeTurn } from "./turn";

export interface PlaybackOptions {
  /** Demi-tons ajoutés à la tonalité écrite. */
  shift: number;
  /** Part de l’allure indiquée : 1 la garde. */
  pace: number;
  /** Force de chaque voix et du métronome ; quand il bat, il compte une mesure avant de partir. */
  mix: Mix;
  /** Le chemin de chaque tour de strophes dans la partition, dans l’ordre où ils se chantent. */
  trails: (Trail | undefined)[];
  /** Les strophes que chante chaque tour. */
  turns: number[][];
  /** Des notes de passage animent les longues tenues. */
  ornaments: boolean;
}

export interface Playback {
  playing: boolean;
  /** Rang du tour de strophes en cours. */
  turn: number;
  /** Le chœur chante-t-il ? Une reprise, une transition se jouent sans paroles. */
  sings: boolean;
  /** Temps de la partition qui se chante ; -1 à l’arrêt. */
  beat: number;
  toggle: () => void;
  /** Joue à partir de ce temps d’un tour, puis les suivants. */
  playFrom: (beat: number, turn: number) => void;
}

/** De quoi placer les premières notes après le son déjà calculé. */
const START_DELAY = 0.25;
/** Les notes se préparent d’avance : un onglet en arrière-plan ne se réveille qu’une fois par seconde. */
const AHEAD = 1.6;
const PREPARE_EVERY_MS = 250;
/** Au-delà, l’orgue part seul, et le piano le rejoint. */
const PIANO_WAIT_MS = 1500;

const patience = () => new Promise((resolve) => setTimeout(resolve, PIANO_WAIT_MS));

function passesOf(tune: Tune, { trails, turns, ornaments }: PlaybackOptions): Pass[] {
  let start = 0;
  return courseOf(tune, trails, turns, ornaments).map((leg) => {
    const pass = { ...leg, start };
    start += leg.length + leg.breath;
    return pass;
  });
}

/** Un battement, en temps depuis le début de la lecture. */
interface Tick {
  start: number;
  accent: Accent;
  level?: number;
}

/** Le métronome bat aussi pendant le souffle entre deux passages. */
function ticksOf(tune: Tune, passes: Pass[]): Tick[] {
  const places = placesOf(tune);
  return passes.flatMap(({ steps, start, length, breath }, rank): Tick[] => [
    ...steps.map(({ at, beat, level }) => ({
      start: start + at,
      accent: places[beat].accent,
      level,
    })),
    ...(breath && rank < passes.length - 1
      ? [{ start: start + length, accent: "weak" as const }]
      : []),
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
  const { shift, pace, mix, trails, turns, ornaments } = options;
  const course = JSON.stringify([trails, turns]);
  const passes = useMemo(() => passesOf(tune, options), [tune, course, ornaments]);
  const synth = useRef<Synth>(undefined);
  const part = useRef<Part>(undefined);
  /** En temps depuis le début de la lecture. */
  const position = useRef(0);
  const frame = useRef(0);
  const [from, setFrom] = useState<{ beat: number } | null>(null);
  /** Le départ demandé, le temps que le piano arrive. */
  const awaited = useRef<object>(undefined);
  /** Le départ déjà compté : changer le tempo en route ne recompte pas. */
  const counted = useRef<typeof from>(null);
  const [turn, setTurn] = useState(0);
  const [sings, setSings] = useState(true);
  const [beat, setBeat] = useState(-1);
  const playing = from !== null;
  const secondsPerBeat = 60 / (pacesOf(tune)[0] * pace);

  const rewind = useCallback(() => {
    awaited.current = undefined;
    cancelAnimationFrame(frame.current);
    setFrom(null);
    setTurn(0);
    setBeat(-1);
    position.current = 0;
  }, []);

  useEffect(rewind, [tune, course, rewind]);

  /* Les ornements ne changent pas le chemin : la lecture garde sa place. */
  const known = useRef(passes);
  useEffect(() => {
    position.current = movedTo(known.current, passes, position.current);
    known.current = passes;
  }, [passes]);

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
      .flatMap(({ notes, start, sung }) =>
        /* À la fin d’un vers, l’octave du grand jeu doublerait les voix qui tiennent. */
        notes.map((note) => ({
          ...note,
          start: note.start + start,
          soft: !sung || Boolean(note.settled && note.added),
        })),
      )
      .filter((note) => note.start + note.length > first + ROUNDING)
      .sort((one, other) => one.start - other.start);
    const play = (note: SungNote & { soft: boolean }) => {
      const start = Math.max(note.start, first);
      opened.play({
        frequency: frequencyOf(tone, note.height),
        start: timeOf(start),
        length: (note.start + note.length - start) * secondsPerBeat,
        channel: note.voice,
        levels: note.levels,
        bound: note.bound,
        soft: note.soft,
        deep: note.voice === "B",
      });
    };
    const prepare = () => {
      const until = (player.now() + AHEAD - origin) / secondsPerBeat;
      while (waiting.length && waiting[0].start < until) play(waiting.shift()!);
      while (ticks.length && ticks[0].start < until) {
        const tick = ticks.shift()!;
        opened.tick({ ...tick, start: timeOf(tick.start) });
      }
    };
    const follow = () => {
      position.current = Math.max((player.heard() - origin) / secondsPerBeat, first);
      if (position.current >= end) return rewind();
      const rank = rankAt(passes, position.current);
      const own = position.current - passes[rank].start;
      setTurn(passes[rank].turn);
      setSings(passes[rank].sung);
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
  const start = async (at: number) => {
    takeTurn(rewind);
    synth.current = sharedSynth();
    synth.current.wake().catch(report);
    const asked = (awaited.current = {});
    await Promise.race([preparePiano().catch(report), patience()]);
    if (awaited.current !== asked) return;
    const pass = passes[rankAt(passes, at)];
    setTurn(pass.turn);
    setSings(pass.sung);
    setFrom({ beat: at });
  };
  return {
    playing,
    turn,
    sings,
    beat,
    toggle: () => (playing ? stop() : void start(beatAt(passes, position.current))),
    playFrom: (own, asked) => {
      const turns = passes.filter((it) => it.sung && it.turn === asked);
      const pass = turns.find(({ steps }) => steps.some((step) => step.beat === own)) ?? turns[0];
      void start(pass.start + momentOf(pass, own));
    },
  };
}
