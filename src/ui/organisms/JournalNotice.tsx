import { useWords } from "../../application/language/store";
import { useJournal } from "../../application/useJournal";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";

/** Les pannes gardées sur l’appareil : le lecteur les lit avant de les envoyer, s’il le veut. */
export function JournalNotice() {
  const { journal: words, actions } = useWords();
  const { count, text, copy, share, clear } = useJournal();
  if (count === 0) return null;
  return (
    <section className="settings-group">
      <Heading level={3}>{words.title}</Heading>
      <p className="note">{words.note}</p>
      <details>
        <summary>{words.show(count)}</summary>
        <pre className="journal">{text}</pre>
      </details>
      <div className="button-row">
        <Button variant="chip" onClick={share}>
          {actions.share}
        </Button>
        <Button variant="chip" onClick={copy}>
          {actions.copy}
        </Button>
        <Button variant="ghost" onClick={clear}>
          {actions.erase}
        </Button>
      </div>
    </section>
  );
}
