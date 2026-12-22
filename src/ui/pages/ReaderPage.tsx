import { useEffect, useRef, useState, type ReactNode } from "react";
import { stepInSequence, type Location } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { readingOf } from "../../application/plan/model";
import { useShelf } from "../../application/shelf/store";
import { useAsync } from "../../application/useAsync";
import { useNeighbors } from "../../application/useNeighbors";
import { useSelection } from "../../application/useSelection";
import { useSwipe } from "../../application/useSwipe";
import { api } from "../../infrastructure/api";
import { FavoriteButton } from "../molecules/FavoriteButton";
import { Pager } from "../molecules/Pager";
import { AnswerView } from "../organisms/AnswerView";
import { NeighborStrip } from "../organisms/NeighborStrip";
import { PlanFinish } from "../organisms/PlanFinish";
import { Projection } from "../organisms/Projection";
import { ReaderActions } from "../organisms/ReaderActions";
import { RelatedEntries } from "../organisms/RelatedEntries";
import { SelectionBar } from "../organisms/SelectionBar";
import { Screen } from "../templates/Screen";

const RECORD_AFTER_MS = 3000;

interface ReaderPageProps {
  location: Location & { query: string };
  headline?: ReactNode;
}

export function ReaderPage({ location, headline }: ReaderPageProps) {
  const { open, replace, up } = useNavigation();
  const { record } = useShelf();
  const reply = useAsync(() => api.ask(location.query), [location.query]);
  const [projecting, setProjecting] = useState(false);
  const direction = useRef<"none" | "previous" | "next">("none");

  const { sequence } = location;
  const { answer, entry } = reply.data ?? {};
  const previous = sequence?.entries[sequence.position - 1] ?? reply.data?.previous ?? null;
  const next = sequence?.entries[sequence.position + 1] ?? reply.data?.next ?? null;
  const atStart = sequence && sequence.position === 0;
  const atEnd = sequence && sequence.position === sequence.entries.length - 1;
  const around = { previous: atStart ? null : previous, next: atEnd ? null : next };
  const selection = useSelection(entry?.query);
  const neighborhood = useNeighbors(location, answer);

  useEffect(() => {
    if (!entry) return;
    const timer = setTimeout(() => record(entry), RECORD_AFTER_MS);
    return () => clearTimeout(timer);
  }, [entry?.query]);

  const step = (by: -1 | 1) => {
    const target = by < 0 ? around.previous : around.next;
    if (!target) return;
    direction.current = by < 0 ? "previous" : "next";
    replace(stepInSequence(location, by) ?? { ...location, query: target.query });
  };
  const swipe = useSwipe({
    onPrevious: around.previous ? () => step(-1) : undefined,
    onNext: around.next ? () => step(1) : undefined,
  });

  return (
    <Screen
      title={entry?.label ?? location.query}
      headline={headline}
      onBack={up}
      scrollKey={entry?.query ?? location.query}
      error={reply.error}
      actions={
        answer &&
        entry && (
          <ReaderActions entry={entry} answer={answer} onProject={() => setProjecting(true)} />
        )
      }
      footer={
        <div className="reader-footer">
          {entry && selection.verses.length === 0 && <FavoriteButton entry={entry} floating />}
          <SelectionBar selection={selection} />
          {neighborhood && (
            <NeighborStrip
              neighborhood={neighborhood}
              onSelect={(target, by) => {
                direction.current = by < 0 ? "previous" : "next";
                replace(target);
              }}
            />
          )}
        </div>
      }
    >
      {answer && (
        <div className="reader" {...(entry ? swipe : {})}>
          <div key={entry?.query} className="reader__page" data-from={direction.current}>
            <AnswerView answer={answer} selection={selection} onOpen={open} />
            {entry && (answer.type === "hymn" || answer.type === "passages") && (
              <RelatedEntries type={answer.type} query={entry.query} onOpen={open} />
            )}
          </div>
          {location.plan && entry && (
            <PlanFinish
              query={entry.query}
              onNext={(step) => {
                direction.current = "next";
                replace(readingOf(step));
              }}
            />
          )}
          {answer.type === "passages" && <Pager {...around} onMove={step} />}
        </div>
      )}
      {answer && projecting && (
        <Projection answer={answer} onMove={step} onClose={() => setProjecting(false)} />
      )}
    </Screen>
  );
}
