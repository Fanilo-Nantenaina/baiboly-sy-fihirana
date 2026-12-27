import { useChurch } from "../../application/church/store";
import type { Sequence } from "../../application/navigation/model";
import { hymnChip } from "../../domain/hymnEntry";
import { seriesLabel } from "../../domain/series";
import { dayEntries, dayPosition, hymnEntry, readingChoices } from "../../domain/sunday";
import type { Entry, Sunday } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { ReadingCard } from "../molecules/ReadingCard";
import { TitleBadge } from "../molecules/TitleBadge";

interface SundayCardProps {
  sunday: Sunday;
  onOpen: (query: string, sequence?: Sequence) => void;
  onCollect: (name: string, hymns: number[]) => void;
  /** Suit le culte de ce jour pas à pas. */
  onAttend: () => void;
}

/** Un chant proche des deux textes au choix n’est proposé qu’une fois. */
const distinct = (entries: Entry[]) => [
  ...new Map(entries.map((entry) => [entry.query, entry])).values(),
];

export function SundayCard({ sunday, onOpen, onCollect, onAttend }: SundayCardProps) {
  const [mainHymnal] = useChurch().profile.hymnals;
  const { celebration, theme, readings, notes, groups, proposed } = sunday;
  const present = [
    ...new Set(readings.flatMap(({ absent, reference }) => (absent ? [] : reference))),
  ];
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
      {theme && <p className="summary summary--lead">{theme}</p>}
      <Button className="button--wide" onClick={onAttend}>
        <Icon name="church" /> Hanaraka ny fotoam-pivavahana
      </Button>
      {readingChoices(readings).map((choices) => {
        const rank = readings.indexOf(choices[0]);
        const suggested = choices.flatMap((_, choice) => proposed[rank + choice] ?? []);
        const [{ kind, reference }] = choices;
        return (
          <ReadingCard
            key={`${kind} ${reference}`}
            choices={choices}
            onOpen={(choice) => openDay(rank + choice)}
            onOpenHymn={(choice, hymn) => openDay(rank + choice, hymn)}
            onOpenRange={openRange}
            proposed={[...new Set(suggested.map((entry) => hymnChip(entry, mainHymnal)))]}
            onOpenProposed={(position) => openAt(distinct(suggested), position)}
          />
        );
      })}
      {notes.map((note) => (
        <p key={note} className="summary summary--rubric">
          {note}
        </p>
      ))}
      {present.length > 0 && (
        <Button variant="chip" className="button--wide" onClick={() => onOpen(present.join(" ; "))}>
          Vakiana miaraka ireo andinin-teny
        </Button>
      )}
      {hymns.length > 0 && (
        <Button
          variant="chip"
          className="button--wide"
          onClick={() => onCollect(celebration.name, hymns)}
        >
          Atao lisitra ireo hira
        </Button>
      )}
    </article>
  );
}
