import { formatDate } from "../../application/calendar";
import type { Sequence } from "../../application/navigation/model";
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
  const { celebration, series, notes } = sunday;
  const readings = readingsOf(sunday);
  const hymns = [...new Set(readings.flatMap(({ reading }) => reading.hymns))];
  const entries = hymns.map((hymn) => ({ query: String(hymn), label: `Hira ${hymn}` }));
  const openHymn = (hymn: number) =>
    onOpen(String(hymn), { entries, position: hymns.indexOf(hymn) });
  return (
    <article className="sunday">
      <TitleBadge
        name={celebration.name}
        subtitle={`${formatDate(celebration.date)} · Andiany ${"I".repeat(series)}`}
      />
      {readings.map(({ kind, reading }) => (
        <ReadingCard
          key={`${kind} ${reading.reference}`}
          kind={kind}
          reading={reading}
          onOpen={onOpen}
          onOpenHymn={openHymn}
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
