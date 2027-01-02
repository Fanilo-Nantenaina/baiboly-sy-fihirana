import { useWords } from "../../application/language/store";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReply } from "../../application/content/texts";
import { report } from "../../application/journal";
import {
  stepInSequence,
  type Location,
  type Sequence,
  type Tab,
} from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { readingOf } from "../../application/plan/model";
import { useShelf } from "../../application/shelf/store";
import { useNeighbors } from "../../application/useNeighbors";
import { useSelection } from "../../application/useSelection";
import { useSwipe } from "../../application/useSwipe";
import type { Scope } from "../../domain/types";
import { FavoriteButton } from "../molecules/FavoriteButton";
import { Pager } from "../molecules/Pager";
import { AnswerView } from "../organisms/AnswerView";
import { NeighborStrip } from "../organisms/NeighborStrip";
import { PeekSheet } from "../organisms/PeekSheet";
import { PlanFinish } from "../organisms/PlanFinish";
import { Projection } from "../organisms/Projection";
import { ReaderActions } from "../organisms/ReaderActions";
import { RelatedEntries } from "../organisms/RelatedEntries";
import { SelectionBar } from "../organisms/SelectionBar";
import { Screen } from "../templates/Screen";

const RECORD_AFTER_MS = 3000;

const SCOPES: Partial<Record<Tab, Scope>> = { bible: "bible", hymns: "hymns" };

interface ReaderPageProps {
  location: Location & { query: string };
  headline?: ReactNode;
}

export function ReaderPage({ location, headline }: ReaderPageProps) {
  const { reader: words } = useWords();
  const { go, open, replace, up } = useNavigation();
  const { record } = useShelf();
  const reply = useReply(location.query, SCOPES[location.tab]);
  const [peeked, setPeeked] = useState<string | null>(null);
  const [projecting, setProjecting] = useState(false);
  const direction = useRef<"none" | "previous" | "next">("none");

  const { sequence } = location;
  const page = `${location.query} ${location.visit ?? ""}`;
  const { answer, entry } = reply.data ?? {};
  const isText = answer && ["hymn", "passages", "prayer"].includes(answer.type);
  const severalPassages = answer?.type === "passages" && answer.value.length > 1;
  const previous = sequence?.entries[sequence.position - 1] ?? reply.data?.previous ?? null;
  const next = sequence?.entries[sequence.position + 1] ?? reply.data?.next ?? null;
  const atStart = sequence && sequence.position === 0;
  const atEnd = sequence && sequence.position === sequence.entries.length - 1;
  const around = { previous: atStart ? null : previous, next: atEnd ? null : next };
  const selection = useSelection(entry?.query);
  const neighborhood = useNeighbors(location, answer);

  useEffect(() => {
    if (!entry) return;
    const timer = setTimeout(() => record(entry).catch(report), RECORD_AFTER_MS);
    return () => clearTimeout(timer);
  }, [entry?.query]);

  /** Ouvre dans l’onglet courant ce qui relève de son contenu. */
  const openHere = (query: string, sequence?: Sequence) =>
    go({ ...location, focus: undefined, query, sequence });
  const step = (by: -1 | 1) => {
    const target = by < 0 ? around.previous : around.next;
    if (!target) return;
    direction.current = by < 0 ? "previous" : "next";
    replace(
      stepInSequence(location, by) ?? {
        ...location,
        chapter: undefined,
        focus: undefined,
        query: target.query,
      },
    );
  };
  const swipe = useSwipe({
    onPrevious: around.previous ? () => step(-1) : undefined,
    onNext: around.next ? () => step(1) : undefined,
  });

  return (
    <Screen
      title={severalPassages ? words.readings : (entry?.label ?? location.query)}
      headline={headline}
      repeated={!headline && isText}
      onBack={up}
      reading
      scrollKey={page}
      error={reply.error}
      actions={
        answer &&
        entry && (
          <ReaderActions entry={entry} answer={answer} onProject={() => setProjecting(true)} />
        )
      }
      footer={
        <div className="reader-footer">
          <SelectionBar selection={selection} />
          <div className="reader-footer__row">
            {neighborhood && (
              <NeighborStrip
                neighborhood={neighborhood}
                arrows={sequence !== undefined}
                onSelect={(target, by) => {
                  direction.current = by < 0 ? "previous" : "next";
                  replace(target);
                }}
              />
            )}
            {entry && <FavoriteButton entry={entry} floating />}
          </div>
        </div>
      }
    >
      {answer && (
        <div className="reader" {...(entry ? swipe : {})}>
          <div key={entry?.query} className="reader__page" data-from={direction.current}>
            <AnswerView
              query={location.query}
              page={page}
              answer={answer}
              selection={selection}
              focus={location.focus}
              onOpen={openHere}
              onPeek={setPeeked}
              onWhole={(query, focus) => go({ ...location, sequence: undefined, query, focus })}
            />
            {entry && (answer.type === "hymn" || answer.type === "passages") && (
              <RelatedEntries query={entry.query} onOpen={open} />
            )}
          </div>
          {location.page === "plan" && entry && (
            <PlanFinish
              query={entry.query}
              onNext={(step) => {
                direction.current = "next";
                replace(readingOf(step));
              }}
            />
          )}
          {(sequence || answer.type === "passages" || answer.type === "prayer") && (
            <Pager
              book={!sequence && answer.type === "passages" ? answer.value[0].book_name : undefined}
              {...around}
              onMove={step}
            />
          )}
        </div>
      )}
      <PeekSheet query={peeked} onOpen={openHere} onClose={() => setPeeked(null)} />
      {answer && projecting && (
        <Projection answer={answer} onMove={step} onClose={() => setProjecting(false)} />
      )}
    </Screen>
  );
}
