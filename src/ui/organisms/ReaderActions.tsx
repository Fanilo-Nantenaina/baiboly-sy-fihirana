import { useWords } from "../../application/language/store";
import { useState } from "react";
import { fullText } from "../../application/content/texts";
import { TEXT_LIMITS } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { useSharing } from "../../application/useSharing";
import type { Answer, Entry } from "../../domain/types";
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

export function ReaderActions({ entry, answer, onProject }: ReaderActionsProps) {
  const { reader, actions, units } = useWords();
  const [sheet, setSheet] = useState<"closed" | "text" | "actions" | "collections">("closed");
  const { settings, update } = useSettings();
  const { copy, share } = useSharing();
  const close = () => setSheet("closed");
  const shareable = () => fullText(answer).then((text) => ({ title: entry.label, text }));
  const titles = {
    closed: entry.label,
    text: reader.text,
    actions: entry.label,
    collections: reader.addToList,
  };
  const run = (action: () => void) => () => {
    close();
    action();
  };
  return (
    <>
      <Button variant="ghost" aria-label={reader.textSize} onClick={() => setSheet("text")}>
        <Icon name="textSize" />
      </Button>
      <Button variant="ghost" aria-label={reader.more} onClick={() => setSheet("actions")}>
        <Icon name="more" />
      </Button>
      <Sheet title={titles[sheet]} open={sheet !== "closed"} onClose={close}>
        {sheet === "text" && (
          <>
            <SettingRow title={reader.size} stacked>
              <RangeField
                label={reader.textSize}
                value={settings.text.scale}
                {...TEXT_LIMITS.scale}
                format={units.percent}
                onChange={(scale) => update({ text: { scale } })}
              />
            </SettingRow>
            <SettingRow title={reader.spacing} stacked>
              <RangeField
                label={reader.lineSpacing}
                value={settings.text.lineHeight}
                {...TEXT_LIMITS.lineHeight}
                format={units.ratio}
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
              label={reader.addToList}
              onSelect={() => setSheet("collections")}
            />
            <ActionRow icon="copy" label={actions.copy} onSelect={run(() => copy(shareable()))} />
            <ActionRow
              icon="share"
              label={actions.share}
              onSelect={run(() => share(shareable()))}
            />
            <ActionRow icon="screen" label={reader.project} onSelect={run(onProject)} />
          </>
        )}
      </Sheet>
    </>
  );
}
