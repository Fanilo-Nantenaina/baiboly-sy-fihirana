import { fromInputDate } from "../../application/calendar";
import { formatDate } from "../../domain/dates";
import { useBackup } from "../../application/useBackup";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ActionRow } from "../molecules/ActionRow";
import { Sheet } from "../molecules/Sheet";

export function BackupSettings() {
  const { busy, chosen, save, choose, confirm, cancel } = useBackup();
  const created = chosen && fromInputDate(chosen.created);
  return (
    <section className="settings-group">
      <Heading level={3}>Tahiry</Heading>
      <p className="note">
        Ny angonao rehetra sy ny fikirana, ao anaty rakitra iray azonao tehirizina na afindra
        amin’ny fitaovana hafa.
      </p>
      <ul className="list">
        <li>
          <ActionRow icon="save" label="Tehirizina ny angonao" disabled={busy} onSelect={save} />
        </li>
        <li>
          <ActionRow icon="history" label="Averina ny tahiry" disabled={busy} onSelect={choose} />
        </li>
      </ul>
      <Sheet title="Averina ny tahiry" open={chosen !== null} onClose={cancel}>
        <p>
          Hosoloin’ny tahiry{created && ` tamin’ny ${formatDate(created)}`} ny angonao ankehitriny.
        </p>
        <div className="button-row">
          <Button onClick={confirm}>Averina</Button>
          <Button variant="ghost" onClick={cancel}>
            Aoka ihany
          </Button>
        </div>
      </Sheet>
    </section>
  );
}
