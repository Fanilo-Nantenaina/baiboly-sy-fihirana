import { Fragment, useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useWords } from "../../application/language/store";
import { usePlayback } from "../../application/solfa/usePlayback";
import { useAwake } from "../../application/useAwake";
import { useKept } from "../../application/useKept";
import { FULL_VOLUMES, mixOf } from "../../domain/solfa/mix";
import { barStarts, trailOf } from "../../domain/solfa/performance";
import { toneName, toneOf } from "../../domain/solfa/pitch";
import { isSolo, openingOf, voicesOf, type Tune } from "../../domain/solfa/score";
import { staffOf, turnsOf, versesOf } from "../../domain/solfa/underlay";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SolfaPlayer, type SolfaChoices } from "../molecules/SolfaPlayer";
import { SolfaStaff } from "../molecules/SolfaStaff";

interface SolfaViewProps {
  tunes: Tune[];
  /** Les strophes chantées l’une après l’autre ; absentes, celles que l’air porte. */
  verses?: number[];
  /** Ce qui se lit sous la partition d’un air. */
  under?: (tune: Tune) => ReactNode;
}

/** La musique joue seule : une reprise, une transition. */
const NOBODY: number[] = [];

/** La partition d’un chant : un air à la fois, sa voix en avant, et de quoi l’entendre. */
export function SolfaView({ tunes, verses: asked, under }: SolfaViewProps) {
  const { solfa: words, hymns } = useWords();
  const [rank, setRank] = useState(() => openingOf(tunes));
  const [shift, setShift] = useState(0);
  const [pace, setPace] = useState(1);
  const [voice, setVoice] = useKept<SolfaChoices["voice"]>("solfaVoice", "all");
  const [kept, setVolumes] = useKept("solfaVolumes", FULL_VOLUMES);
  const [metronome, setMetronome] = useKept("solfaMetronome", false);
  const [ornaments, setOrnaments] = useKept("solfaOrnaments", true);
  const volumes = useMemo(() => ({ ...FULL_VOLUMES, ...kept }), [kept]);
  const tune = tunes[rank];
  const choices = { shift, pace, voice, volumes, metronome, ornaments };
  const solo = isSolo(tune);
  const front = solo || voice === "all" || !voicesOf(tune).includes(voice) ? "all" : voice;
  const mix = useMemo(
    () => mixOf(solo ? FULL_VOLUMES : volumes, front, metronome),
    [solo, volumes, front, metronome],
  );
  const verses = asked?.length ? asked : versesOf(tune);
  const turns = useMemo(() => turnsOf(tune, verses), [tune, verses.join()]);
  const trails = turns.map(([n], index) => trailOf(tune, n, index === turns.length - 1));
  const playback = usePlayback(tune, {
    shift,
    pace,
    mix,
    trails,
    turns,
    /* Une voix mise en avant s’apprend telle qu’elle est écrite. */
    ornaments: ornaments && front === "all",
  });
  const starts = useMemo(() => barStarts(tune), [tune]);
  const groups = useMemo(() => staffOf(tune, verses), [tune, verses.join()]);
  const singing = playback.sings ? turns.at(playback.turn) : NOBODY;
  const turn = playback.playing ? singing : undefined;
  const keyOf = useCallback(
    (key: string) => words.key(toneName(toneOf(key) + shift)),
    [words, shift],
  );
  useAwake(playback.playing);

  const choose = (next: Partial<SolfaChoices>) => {
    if (next.shift !== undefined) setShift(next.shift);
    if (next.pace !== undefined) setPace(next.pace);
    if (next.voice !== undefined) setVoice(next.voice);
    if (next.volumes !== undefined) setVolumes(next.volumes);
    if (next.metronome !== undefined) setMetronome(next.metronome);
    if (next.ornaments !== undefined) setOrnaments(next.ornaments);
  };
  const play = (start: number, chosen?: number) => {
    const asked = turns.findIndex((it) => chosen !== undefined && it.includes(chosen));
    playback.playFrom(start, asked < 0 ? playback.turn : asked);
  };
  const latest = useRef(play);
  latest.current = play;
  const playFrom = useCallback<typeof play>((...from) => latest.current(...from), []);

  const offsets = groups.map((_, index) =>
    groups.slice(0, index).reduce((sum, group) => sum + group.bars.length, 0),
  );
  return (
    <section className="solfa" data-solo={solo}>
      {tunes.length > 1 && (
        <SegmentedControl
          label={words.tunes}
          segments={tunes.map((_, index) => ({ value: index, label: words.tune(index + 1) }))}
          value={rank}
          onChange={(next) => {
            setRank(next);
            setShift(0);
          }}
        />
      )}
      <SolfaPlayer
        tune={tune}
        solo={solo}
        playback={playback}
        choices={choices}
        onChange={choose}
      />
      {tune.mood && <p className="solfa__mood">{tune.mood}</p>}
      {groups.map((group, index) => (
        <Fragment key={`${rank}-${index}`}>
          {group.heading && <p className="solfa__mood">{group.heading}</p>}
          {group.cue && <p className="solfa__cue">{group.cue}</p>}
          {group.opensRefrain && <span className="solfa__refrain">{hymns.refrain}</span>}
          <SolfaStaff
            group={group}
            offset={offsets[index]}
            starts={starts}
            beat={playback.beat}
            voice={front}
            turn={turn}
            nameOf={words.bar}
            keyOf={keyOf}
            onPlay={playFrom}
          />
        </Fragment>
      ))}
      {under?.(tune)}
      {!!tune.credits?.length && <p className="solfa__credits">{tune.credits.join(" · ")}</p>}
    </section>
  );
}
