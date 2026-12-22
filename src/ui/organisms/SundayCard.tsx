import { formatDate } from "../../application/calendar";
import type { Sequence } from "../../application/navigation/model";
import { seriesLabel } from "../../domain/series";
import { dayEntries, dayPosition, hymnEntry, readingsOf } from "../../domain/sunday";
import type { Entry, SundayReadings } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ReadingCard } from "../molecules/ReadingCard";
import { TitleBadge } from "../molecules/TitleBadge";

interface SundayCardProps {
  sunday: SundayReadings;
  onOpen: (query: string, sequence?: Sequence) => void;
  onCollect: (name: string, hymns: number[]) => void;
}

export function SundayCard({ sunday, onOpen, onCollect }: SundayCardProps) {
  const { celebration, notes, groups } = sunday;
  const readings = readingsOf(sunday);
  const hymns = [...new Set(readings.flatMap(({ reading }) => reading.hymns))];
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
        subtitle={
          groups.length === 1
            ? `${formatDate(celebration.date)} · ${seriesLabel(groups[0])}`
            : formatDate(celebration.date)
        }
      />
      {readings.map(({ kind, reading }, index) => (
        <ReadingCard
          key={`${kind} ${reading.reference}`}
          kind={kind}
          reading={reading}
          onOpen={() => openDay(index)}
          onOpenHymn={(hymn) => openDay(index, hymn)}
          onOpenRange={openRange}
        />
      ))}
      {notes.map((note) => (
        <p key={note} className="summary summary--rubric">
          {note}
        </p>
      ))}
      {readings.length > 0 && (
        <Button
          className="button--wide"
          onClick={() => onOpen(readings.map(({ reading }) => reading.reference).join(" ; "))}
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
