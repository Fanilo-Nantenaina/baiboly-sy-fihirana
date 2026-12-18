import { formatDate } from "../../application/calendar";
import type { Reading, SundayReadings } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ReadingRow } from "../molecules/ReadingRow";

interface SundayCardProps {
  sunday: SundayReadings;
  onOpen: (query: string) => void;
}

function allReferences(sunday: SundayReadings): string {
  const readings: (Reading | null)[] = [sunday.epistle, ...sunday.gospels];
  const references = readings.filter((r): r is Reading => r !== null).map((r) => r.reference);
  return [sunday.old_testament, ...references].filter(Boolean).join(" ; ");
}

export function SundayCard({ sunday, onOpen }: SundayCardProps) {
  const { celebration } = sunday;
  return (
    <article className="sunday">
      <Heading level={2} subtitle={`${formatDate(celebration.date)} · Andiany ${sunday.series}`}>
        {celebration.name}
      </Heading>
      {sunday.old_testament && (
        <ReadingRow
          kind="Testamenta Taloha"
          reading={{ reference: sunday.old_testament, hymns: [] }}
          onOpen={onOpen}
        />
      )}
      {sunday.epistle && <ReadingRow kind="Epistily" reading={sunday.epistle} onOpen={onOpen} />}
      {sunday.gospels.map((gospel) => (
        <ReadingRow key={gospel.reference} kind="Filazantsara" reading={gospel} onOpen={onOpen} />
      ))}
      {sunday.notes.map((note) => (
        <p key={note} className="note">
          {note}
        </p>
      ))}
      <Button onClick={() => onOpen(allReferences(sunday))}>Vakio miaraka ireo andinin-teny</Button>
    </article>
  );
}
