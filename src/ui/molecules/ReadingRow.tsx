import type { Reading } from "../../domain/types";
import { Button } from "../atoms/Button";

interface ReadingRowProps {
  kind: string;
  reading: Reading;
  onOpen: (query: string) => void;
}

export function ReadingRow({ kind, reading, onOpen }: ReadingRowProps) {
  return (
    <div className="reading-row">
      <span className="reading-row__kind">{reading.label ?? kind}</span>
      <Button
        variant="ghost"
        className="reading-row__reference"
        onClick={() => onOpen(reading.reference)}
      >
        {reading.reference}
      </Button>
      {reading.hymns.length > 0 && (
        <div className="reading-row__hymns" aria-label="Hira">
          {reading.hymns.map((hymn) => (
            <Button key={hymn} variant="chip" onClick={() => onOpen(String(hymn))}>
              {hymn}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
