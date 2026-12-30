import { useWords } from "../../application/language/store";
import { fromInputDate } from "../../application/calendar";
import { useBackup } from "../../application/useBackup";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ActionRow } from "../molecules/ActionRow";
import { Sheet } from "../molecules/Sheet";

export function BackupSettings() {
  const { backup: words, dates, actions } = useWords();
  const { busy, chosen, save, choose, confirm, cancel } = useBackup();
  const created = chosen && fromInputDate(chosen.created);
  return (
    <section className="settings-group">
      <Heading level={3}>{words.title}</Heading>
      <p className="note">{words.note}</p>
      <ul className="list">
        <li>
          <ActionRow icon="save" label={words.save} disabled={busy} onSelect={save} />
        </li>
        <li>
          <ActionRow icon="history" label={words.restore} disabled={busy} onSelect={choose} />
        </li>
      </ul>
      <Sheet title={words.restore} open={chosen !== null} onClose={cancel}>
        <p>{words.warning(created ? dates.date(created) : undefined)}</p>
        <Button variant="chip" className="button--wide" disabled={busy} onClick={save}>
          {words.saveFirst}
        </Button>
        <div className="button-row">
          <Button onClick={confirm}>{actions.restore}</Button>
          <Button variant="ghost" onClick={cancel}>
            {actions.cancel}
          </Button>
        </div>
      </Sheet>
    </section>
  );
}
