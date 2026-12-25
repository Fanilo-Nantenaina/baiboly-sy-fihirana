import { useChurch } from "../../application/church/store";
import type { Sequence } from "../../application/navigation/model";
import { hymnChip } from "../../domain/hymnEntry";
import { seriesLabel } from "../../domain/series";
import { dayEntries, dayPosition, hymnEntry } from "../../domain/sunday";
import type { Entry, Sunday } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ReadingCard } from "../molecules/ReadingCard";
import { TitleBadge } from "../molecules/TitleBadge";

interface SundayCardProps {
  sunday: Sunday;
  onOpen: (query: string, sequence?: Sequence) => void;
  onCollect: (name: string, hymns: number[]) => void;
  /** Suit le culte de ce jour pas à pas. */
  onAttend: () => void;
}

export function SundayCard({ sunday, onOpen, onCollect, onAttend }: SundayCardProps) {
  const [mainHymnal] = useChurch().profile.hymnals;
  const { celebration, theme, readings, notes, groups, proposed } = sunday;
  const present = readings.filter(({ absent }) => !absent);
  const hymns = [...new Set(readings.flatMap(({ hymns }) => hymns))];
  const openAt = (entries: Entry[], position: number) =>
    onOpen(entries[position].query, { entries, position, title: celebration.name });
  const openDay = (reading: number, hymn?: number) =>
    openAt(dayEntries(readings), dayPosition(readings, reading, hymn));
  const openRange = (first: number, last: number) =>
    openAt(
      Array.from({ length: last - first + 1 }, (_, index) => hymnEntry(first + index)),
      0,
    );
  return (
    <article className="sunday">
      <TitleBadge
        name={celebration.name}
        subtitle={groups.length === 1 ? seriesLabel(groups[0]) : undefined}
      />
      {theme && <p className="summary summary--centered">{theme}</p>}
      <Button className="button--wide" onClick={onAttend}>
        Araho ny fotoam-pivavahana
      </Button>
      {readings.map((reading, index) => (
        <ReadingCard
          key={`${reading.kind} ${reading.reference}`}
          reading={reading}
          onOpen={() => openDay(index)}
          onOpenHymn={(hymn) => openDay(index, hymn)}
          onOpenRange={openRange}
          proposed={proposed[index]?.map((entry) => hymnChip(entry, mainHymnal))}
          onOpenProposed={(position) => openAt(proposed[index], position)}
        />
      ))}
      {notes.map((note) => (
        <p key={note} className="summary summary--rubric">
          {note}
        </p>
      ))}
      {present.length > 0 && (
        <Button
          variant="chip"
          className="button--wide"
          onClick={() => onOpen(present.map(({ reference }) => reference).join(" ; "))}
        >
          Vakio miaraka ireo andinin-teny
        </Button>
      )}
      {hymns.length > 0 && (
        <Button
          variant="chip"
          className="button--wide"
          onClick={() => onCollect(celebration.name, hymns)}
        >
          Ataovy lisitra ireo hira
        </Button>
      )}
    </article>
  );
}
