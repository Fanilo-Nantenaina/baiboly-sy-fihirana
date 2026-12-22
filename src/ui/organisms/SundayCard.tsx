import { formatDate } from "../../application/calendar";
import type { Sequence } from "../../application/navigation/model";
import { seriesLabel } from "../../domain/series";
import type { Reading, SundayReadings } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ReadingCard } from "../molecules/ReadingCard";
import { TitleBadge } from "../molecules/TitleBadge";

interface SundayCardProps {
  sunday: SundayReadings;
  onOpen: (query: string, sequence?: Sequence) => void;
  onCollect: (name: string, hymns: number[]) => void;
}

interface NamedReading {
  kind: string;
  reading: Reading;
}

function readingsOf({ old_testament, epistle, gospels }: SundayReadings): NamedReading[] {
  return [
    ...(old_testament
      ? [{ kind: "Testamenta Taloha", reading: { reference: old_testament, hymns: [] } }]
      : []),
    ...(epistle ? [{ kind: "Epistily", reading: epistle }] : []),
    ...gospels.map((reading) => ({ kind: "Filazantsara", reading })),
  ];
}

export function SundayCard({ sunday, onOpen, onCollect }: SundayCardProps) {
  const { celebration, notes, groups } = sunday;
  const readings = readingsOf(sunday);
  const hymns = [...new Set(readings.flatMap(({ reading }) => reading.hymns))];
  const openAmong = (numbers: number[], hymn: number) =>
    onOpen(String(hymn), {
      entries: numbers.map((n) => ({ query: String(n), label: `Hira ${n}` })),
      position: numbers.indexOf(hymn),
    });
  const openRange = (first: number, last: number) =>
    openAmong(
      Array.from({ length: last - first + 1 }, (_, index) => first + index),
      first,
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
      {readings.map(({ kind, reading }) => (
        <ReadingCard
          key={`${kind} ${reading.reference}`}
          kind={kind}
          reading={reading}
          onOpen={onOpen}
          onOpenHymn={(hymn) => openAmong(hymns, hymn)}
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
