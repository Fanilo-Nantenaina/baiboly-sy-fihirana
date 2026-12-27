import { useEffect, useState } from "react";
import { useAnnotations } from "../../application/annotations/store";
import { useAttempt } from "../../application/useAttempt";
import { noteTarget, sharedColor } from "../../domain/annotations";
import type { MarkColor, VerseId } from "../../domain/types";
import { Button } from "../atoms/Button";
import { TextArea } from "../atoms/TextArea";
import { MarkPicker } from "../molecules/MarkPicker";
import { Sheet } from "../molecules/Sheet";

interface AnnotationSheetProps {
  verses: VerseId[];
  open: boolean;
  onClose: () => void;
}

/** Toute fermeture garde la note écrite. */
export function AnnotationSheet({ verses, open, onClose }: AnnotationSheetProps) {
  const { on, setColor, setNote } = useAnnotations();
  const attempt = useAttempt();
  const [draft, setDraft] = useState("");
  const target = noteTarget(verses);
  const saved = (target && on(target)?.note) ?? "";
  useEffect(() => {
    if (open) setDraft(saved);
  }, [open]);

  const finish = (color?: MarkColor | null) => {
    const save = async () => {
      if (color !== undefined) await setColor(verses, color);
      if (target && draft.trim() !== saved) await setNote(target, draft);
    };
    onClose();
    void attempt(save(), "Tsy voatahiry ny marika.");
  };

  return (
    <Sheet title="Marika sy naoty" open={open} onClose={() => finish()}>
      <MarkPicker value={sharedColor(verses.map(on))} onPick={finish} />
      <label className="note-field">
        <span>Naoty ho an’ny andininy {target?.n}</span>
        <TextArea
          rows={4}
          value={draft}
          placeholder="Soratana eto ny hevitrao"
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      <Button className="note-field__save" onClick={() => finish()}>
        Tehirizina
      </Button>
    </Sheet>
  );
}
