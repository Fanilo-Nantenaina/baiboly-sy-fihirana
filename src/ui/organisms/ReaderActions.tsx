import { useState } from "react";
import { TEXT_LIMITS } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { useSharing } from "../../application/useSharing";
import type { Answer, Entry, VerseId } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { ActionRow } from "../molecules/ActionRow";
import { RangeField } from "../molecules/RangeField";
import { SettingRow } from "../molecules/SettingRow";
import { Sheet } from "../molecules/Sheet";
import { CollectionPicker } from "./CollectionPicker";

interface ReaderActionsProps {
  entry: Entry;
  answer: Answer;
  onProject: () => void;
}

function fullText(answer: Answer): Promise<string> {
  if (answer.type === "hymn") return api.quoteHymn(answer.value.hymnal, answer.value.number);
  if (answer.type === "prayer") return api.quotePrayer(answer.value.church, answer.value.id);
  const passages = answer.type === "passages" ? answer.value : [];
  const verses: VerseId[] = passages.flatMap(({ book, verses }) =>
    verses.map(({ chapter, n }) => ({ book, chapter, n })),
  );
  return api.quoteVerses(verses).then(({ text }) => text);
}

export function ReaderActions({ entry, answer, onProject }: ReaderActionsProps) {
  const [sheet, setSheet] = useState<"closed" | "text" | "actions" | "collections">("closed");
  const { settings, update } = useSettings();
  const { copy, share } = useSharing();
  const close = () => setSheet("closed");
  const shareable = () => fullText(answer).then((text) => ({ title: entry.label, text }));
  const titles = {
    closed: entry.label,
    text: "Soratra",
    actions: entry.label,
    collections: "Ampiana amin’ny lisitra",
  };
  const run = (action: () => void) => () => {
    close();
    action();
  };
  return (
    <>
      <Button variant="ghost" aria-label="Haben’ny soratra" onClick={() => setSheet("text")}>
        <Icon name="textSize" />
      </Button>
      <Button variant="ghost" aria-label="Safidy hafa" onClick={() => setSheet("actions")}>
        <Icon name="more" />
      </Button>
      <Sheet title={titles[sheet]} open={sheet !== "closed"} onClose={close}>
        {sheet === "text" && (
          <>
            <SettingRow title="Habe" stacked>
              <RangeField
                label="Haben’ny soratra"
                value={settings.text.scale}
                {...TEXT_LIMITS.scale}
                format={(value) => `${Math.round(value * 100)} %`}
                onChange={(scale) => update({ text: { scale } })}
              />
            </SettingRow>
            <SettingRow title="Elanelana" stacked>
              <RangeField
                label="Elanelan’ny andalana"
                value={settings.text.lineHeight}
                {...TEXT_LIMITS.lineHeight}
                format={(value) => value.toFixed(2)}
                onChange={(lineHeight) => update({ text: { lineHeight } })}
              />
            </SettingRow>
          </>
        )}
        {sheet === "collections" && <CollectionPicker entry={entry} onDone={close} />}
        {sheet === "actions" && (
          <>
            <ActionRow
              icon="list"
              label="Ampiana amin’ny lisitra"
              onSelect={() => setSheet("collections")}
            />
            <ActionRow icon="copy" label="Adikaina" onSelect={run(() => copy(shareable()))} />
            <ActionRow icon="share" label="Zaraina" onSelect={run(() => share(shareable()))} />
            <ActionRow
              icon="screen"
              label="Aseho amin’ny efijery lehibe"
              onSelect={run(onProject)}
            />
          </>
        )}
      </Sheet>
    </>
  );
}
