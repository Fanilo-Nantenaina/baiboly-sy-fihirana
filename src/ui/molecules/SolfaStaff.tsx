import { useEffect, useLayoutEffect, useRef } from "react";
import { bring } from "../../application/scrolling";
import type { Voice } from "../../domain/solfa/score";
import type { StaffGroup } from "../../domain/solfa/underlay";
import { SolfaBar } from "./SolfaBar";

interface SolfaStaffProps {
  group: StaffGroup;
  /** Rang de la première mesure du groupe dans l’air. */
  offset: number;
  /** Début de chaque mesure de l’air, en temps écrits. */
  starts: number[];
  beat: number;
  voice: Voice | "all";
  /** Strophes qui se chantent ; aucune quand la musique joue seule, absentes à l’arrêt. */
  turn?: number[];
  nameOf: (bar: number) => string;
  keyOf: (key: string) => string;
  onPlay: (start: number, verse?: number) => void;
}

const ROUNDING = 3;

const barsIn = (staff: HTMLElement) => [...staff.children] as HTMLElement[];

/** Une mesure trop longue pour l’écran s’écrit un peu plus petit. */
function fit(staff: HTMLElement) {
  const room = staff.clientWidth - parseFloat(getComputedStyle(staff).paddingInlineStart);
  for (const bar of barsIn(staff)) bar.style.removeProperty("font-size");
  const long = barsIn(staff).filter((bar) => bar.offsetWidth > room);
  const sizes = long.map((bar) => `${(room / bar.offsetWidth) * 0.99}em`);
  long.forEach((bar, index) => (bar.style.fontSize = sizes[index]));
}

/** Les mesures, ligne par ligne, comme l’écran les a rangées. */
function linesIn(staff: HTMLElement) {
  const lines: HTMLElement[][] = [];
  let last = -Infinity;
  for (const bar of barsIn(staff)) {
    const bottom = bar.offsetTop + bar.offsetHeight;
    if (Math.abs(bottom - last) > ROUNDING) lines.push([]);
    lines[lines.length - 1].push(bar);
    last = bottom;
  }
  return lines;
}

const hasWords = (bar: HTMLElement) =>
  [...bar.querySelectorAll(".solfa-bar__word")].some((word) => word.textContent?.trim());

/** La première mesure d’une ligne porte le nom des voix ; sans paroles, la ligne n’en garde pas la place. */
function markLines(staff: HTMLElement) {
  for (const line of linesIn(staff)) {
    const quiet = !line.some(hasWords);
    line.forEach((bar, rank) => {
      bar.toggleAttribute("data-first", rank === 0);
      bar.toggleAttribute("data-quiet", quiet);
    });
  }
}

/** Les mesures passent à la ligne d’elles-mêmes, comme des mots. */
export function SolfaStaff(props: SolfaStaffProps) {
  const { group, offset, starts, beat, voice, turn, nameOf, keyOf, onPlay } = props;
  const staff = useRef<HTMLDivElement>(null);
  const own = group.bars.map((bar, index) => {
    const start = starts[offset + index];
    const rank = beat - start;
    return { bar, start, beat: rank >= 0 && rank < bar.beats.length ? rank : -1 };
  });
  const current = own.findIndex((it) => it.beat >= 0);

  useLayoutEffect(() => {
    const element = staff.current;
    if (!element) return;
    const place = () => {
      fit(element);
      markLines(element);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    return () => observer.disconnect();
  }, [group]);

  const line = useRef(-1);
  useEffect(() => {
    const bar = staff.current && barsIn(staff.current)[current];
    if (!bar) {
      line.current = -1;
      return;
    }
    if (bar.offsetTop === line.current) return;
    line.current = bar.offsetTop;
    bring(bar, "center");
  }, [current]);

  return (
    <div className="solfa-staff" data-voice={voice} ref={staff}>
      {own.map(({ bar, start, beat: rank }, index) => (
        <SolfaBar
          key={index}
          bar={bar}
          rows={group.rows}
          label={nameOf(offset + index + 1)}
          beat={rank}
          start={start}
          turn={turn}
          keyOf={keyOf}
          onPlay={onPlay}
        />
      ))}
    </div>
  );
}
