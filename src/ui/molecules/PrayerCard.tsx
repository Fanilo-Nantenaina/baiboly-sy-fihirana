import { spoken } from "../../domain/prayers";
import type { Prayer } from "../../domain/types";
import { Rosette } from "../art/Rosette";

const LINES = 3;

interface PrayerCardProps {
  prayer: Prayer;
  onSelect: () => void;
}

/** La prière la plus dite, ouverte sur ses premiers mots. */
export function PrayerCard({ prayer, onSelect }: PrayerCardProps) {
  const opening = spoken(prayer)[0]?.lines.slice(0, LINES) ?? [];
  return (
    <button type="button" className="prayer-card" onClick={onSelect}>
      <Rosette />
      <span className="flourish">{prayer.title}</span>
      {opening.map((line) => (
        <span key={line} className="prayer-card__line">
          {line}
        </span>
      ))}
    </button>
  );
}
