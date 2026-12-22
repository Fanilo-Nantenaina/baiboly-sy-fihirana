import { formatDate } from "../../application/calendar";
import type { Sequence } from "../../application/navigation/model";
import type { Reading, SundayReadings } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ReadingRow } from "../molecules/ReadingRow";

interface SundayCardProps {
  sunday: SundayReadings;
  onOpen: (query: string, sequence?: Sequence) => void;
  onCollect: (name: string, hymns: number[]) => void;
}

function readingsOf(sunday: SundayReadings): Reading[] {
  return [sunday.epistle, ...sunday.gospels].filter((r): r is Reading => r !== null);
}

export function SundayCard({ sunday, onOpen, onCollect }: SundayCardProps) {
  const { celebration, old_testament } = sunday;
  const readings = readingsOf(sunday);
  const references = [old_testament, ...readings.map((r) => r.reference)].filter(Boolean);
  const hymns = [...new Set(readings.flatMap((r) => r.hymns))];
  const entries = hymns.map((hymn) => ({ query: String(hymn), label: `Hira ${hymn}` }));
  const openHymn = (hymn: number) =>
    onOpen(String(hymn), { entries, position: hymns.indexOf(hymn) });
  return (
    <article className="sunday">
      <Heading level={2} subtitle={`${formatDate(celebration.date)} · Andiany ${sunday.series}`}>
        {celebration.name}
      </Heading>
      {old_testament && (
        <ReadingRow
          kind="Testamenta Taloha"
          reading={{ reference: old_testament, hymns: [] }}
          onOpen={onOpen}
          onOpenHymn={openHymn}
        />
      )}
      {sunday.epistle && (
        <ReadingRow
          kind="Epistily"
          reading={sunday.epistle}
          onOpen={onOpen}
          onOpenHymn={openHymn}
        />
      )}
      {sunday.gospels.map((gospel) => (
        <ReadingRow
          key={gospel.reference}
          kind="Filazantsara"
          reading={gospel}
          onOpen={onOpen}
          onOpenHymn={openHymn}
        />
      ))}
      {sunday.notes.map((note) => (
        <p key={note} className="note">
          {note}
        </p>
      ))}
      {references.length > 0 && (
        <Button onClick={() => onOpen(references.join(" ; "))}>
          Vakio miaraka ireo andinin-teny
        </Button>
      )}
      {hymns.length > 0 && (
        <Button variant="chip" onClick={() => onCollect(celebration.name, hymns)}>
          Ataovy lisitra ireo hira
        </Button>
      )}
    </article>
  );
}
