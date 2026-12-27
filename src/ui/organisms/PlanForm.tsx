import { useState } from "react";
import { today } from "../../application/calendar";
import { formatDate } from "../../domain/dates";
import {
  CHAPTER_LIMITS,
  PACES,
  SCOPES,
  paceOf,
  scopeOf,
  type PaceKind,
  type ScopeKind,
} from "../../application/plan/model";
import { useAsync } from "../../application/useAsync";
import type { PlanSpec } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { ConfirmButton } from "../molecules/ConfirmButton";
import { RangeField } from "../molecules/RangeField";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

interface PlanFormProps {
  /** Un plan est déjà en cours : le remplacer demande une confirmation. */
  replacing: boolean;
  onStart: (spec: PlanSpec) => void;
}

const START = "Atomboka";

export function PlanForm({ replacing, onStart }: PlanFormProps) {
  const [scope, setScope] = useState<ScopeKind>("bible");
  const [book, setBook] = useState("MAT");
  const [pace, setPace] = useState<PaceKind>("year");
  const [chapters, setChapters] = useState(3);
  const books = useAsync(api.books, []);
  const spec = { scope: scopeOf(scope, book), pace: paceOf(pace, chapters) };
  const preview = useAsync(() => api.previewPlan(spec, today()), [scope, book, pace, chapters]);
  const { steps = 0, verses_per_step = 0, finishes } = preview.data ?? {};
  return (
    <section className="plan-form">
      <SettingRow title="Inona no hovakina ?" stacked>
        <SegmentedControl
          label="Inona no hovakina ?"
          segments={SCOPES}
          value={scope}
          onChange={(next) => {
            setScope(next);
            if (next === "book") setPace("chapters");
          }}
        />
        {scope === "book" && (
          <select
            className="text-input plan-form__book"
            aria-label="Boky"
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
      <SettingRow title="Hafiriana ?" stacked>
        <SegmentedControl label="Hafiriana ?" segments={PACES} value={pace} onChange={setPace} />
        {pace === "chapters" && (
          <RangeField
            label="Toko isan’andro"
            value={chapters}
            {...CHAPTER_LIMITS}
            format={(value) => `${value} toko`}
            onChange={setChapters}
          />
        )}
      </SettingRow>
      {preview.error && <Message tone="error">{preview.error}</Message>}
      <p className="plan-form__preview" role="status">
        <strong>{steps} andro</strong>, {verses_per_step} andininy eo ho eo isan’andro.
        {finishes && ` Vita amin’ny ${formatDate(finishes)}, raha vakina isan’andro.`}
      </p>
      {replacing ? (
        <ConfirmButton
          variant="primary"
          label={START}
          question="Tsindriana indray hanoloana ny drafitra ankehitriny"
          onConfirm={() => onStart(spec)}
        />
      ) : (
        <Button disabled={steps === 0} onClick={() => onStart(spec)}>
          {START}
        </Button>
      )}
    </section>
  );
}
