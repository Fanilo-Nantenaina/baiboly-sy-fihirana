import { cycleName } from "../../application/language/lectionary";
import { useWords } from "../../application/language/store";
import { useChurch } from "../../application/church/store";
import type { Sequence } from "../../application/navigation/model";
import { hymnChip } from "../../domain/hymnEntry";
import { dayEntries, dayPosition, hymnEntry, hymnsOf, readingChoices } from "../../domain/sunday";
import type { Entry, Sunday } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ColourMark } from "../atoms/ColourMark";
import { Icon } from "../atoms/Icon";
import { DayPrayer } from "../molecules/DayPrayer";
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
  const { sunday: words, pages } = useWords();
  const [mainHymnal] = useChurch().profile.hymnals;
  const { celebration, theme, cycle, colour, prayer, readings, notes, groups, proposed } = sunday;
  const present = [
    ...new Set(readings.flatMap(({ absent, reference }) => (absent ? [] : reference))),
  ];
  const hymns = hymnsOf(readings);
  const subject = theme ?? (cycle && cycleName(cycle, words));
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
        subtitle={groups.length === 1 ? words.series(groups[0]) : undefined}
      />
      {colour && <ColourMark colour={colour} name={words.colours[colour]} />}
      {subject && <p className="summary summary--lead">{subject}</p>}
      <Button className="button--wide" onClick={onAttend}>
        <Icon name="church" /> {pages.service}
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
      <DayPrayer text={prayer} />
      {readings.length + notes.length === 0 && (
        <p className="summary summary--rubric">{words.unpublished}</p>
      )}
      {notes.map((note) => (
        <p key={note} className="summary summary--rubric">
          {note}
        </p>
      ))}
      {present.length > 0 && (
        <Button variant="chip" className="button--wide" onClick={() => onOpen(present.join(" ; "))}>
          {words.readTogether}
        </Button>
      )}
      {hymns.length > 0 && (
        <Button
          variant="chip"
          className="button--wide"
          onClick={() => onCollect(celebration.name, hymns)}
        >
          {words.listHymns}
        </Button>
      )}
    </article>
  );
}
