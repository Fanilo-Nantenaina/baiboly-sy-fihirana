import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useBooks } from "../../application/content/texts";
import {
  CHAPTER_LIMITS,
  PACES,
  SCOPES,
  paceOf,
  scopeOf,
  type PaceKind,
  type ScopeKind,
} from "../../application/plan/model";
import { usePlanPreview } from "../../application/plan/store";
import type { PlanSpec } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { ConfirmButton } from "../molecules/ConfirmButton";
import { RangeField } from "../molecules/RangeField";
import { SegmentedControl, segmentsOf } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

interface PlanFormProps {
  /** Un plan est déjà en cours : le remplacer demande une confirmation. */
  replacing: boolean;
  onStart: (spec: PlanSpec) => void;
}

export function PlanForm({ replacing, onStart }: PlanFormProps) {
  const { plan: words, dates } = useWords();
  const [scope, setScope] = useState<ScopeKind>("bible");
  const [book, setBook] = useState("MAT");
  const [pace, setPace] = useState<PaceKind>("year");
  const [chapters, setChapters] = useState(3);
  const books = useBooks();
  const spec = { scope: scopeOf(scope, book), pace: paceOf(pace, chapters) };
  const preview = usePlanPreview(spec);
  const { steps = 0, verses_per_step = 0, finishes } = preview.data ?? {};
  return (
    <section className="plan-form">
      <SettingRow title={words.scope} stacked>
        <SegmentedControl
          label={words.scope}
          segments={segmentsOf(SCOPES, words.scopes)}
          value={scope}
          onChange={(next) => {
            setScope(next);
            if (next === "book") setPace("chapters");
          }}
        />
        {scope === "book" && (
          <select
            className="text-input plan-form__book"
            aria-label={words.book}
            value={book}
            onChange={(event) => setBook(event.target.value)}
          >
            {books.data?.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </SettingRow>
      <SettingRow title={words.pace} stacked>
        <SegmentedControl
          label={words.pace}
          segments={segmentsOf(PACES, words.paces)}
          value={pace}
          onChange={setPace}
        />
        {pace === "chapters" && (
          <RangeField
            label={words.chaptersPerDay}
            value={chapters}
            {...CHAPTER_LIMITS}
            format={words.chapters}
            onChange={setChapters}
          />
        )}
      </SettingRow>
      {preview.error && <Message tone="error">{preview.error}</Message>}
      <p className="plan-form__preview" role="status">
        <strong>{words.days(steps)}</strong>, {words.versesPerDay(verses_per_step)}
        {finishes && ` ${words.finishes(dates.date(finishes))}`}
      </p>
      {replacing ? (
        <ConfirmButton
          variant="primary"
          label={words.start}
          question={words.replaceSure}
          onConfirm={() => onStart(spec)}
        />
      ) : (
        <Button disabled={steps === 0} onClick={() => onStart(spec)}>
          {words.start}
        </Button>
      )}
    </section>
  );
}
