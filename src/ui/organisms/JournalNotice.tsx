import { DEVICE_NAME } from "../../application/deviceName";
import { useJournal } from "../../application/useJournal";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";

/** Les pannes gardées sur l’appareil : le lecteur les lit avant de les envoyer, s’il le veut. */
export function JournalNotice() {
  const { count, text, copy, share, clear } = useJournal();
  if (count === 0) return null;
  return (
    <section className="settings-group">
      <Heading level={3}>Olana voarakitra</Heading>
      <p className="note">
        Ato amin’ity {DEVICE_NAME} ity ihany izy ireo, ary tsy alefa ho azy. Azonao zaraina amin’ny
        mpanao ny app mba hanamboarana azy.
      </p>
      <details>
        <summary>Hijery ny voarakitra ({count})</summary>
        <pre className="journal">{text}</pre>
      </details>
      <div className="button-row">
        <Button variant="chip" onClick={share}>
          Zaraina
        </Button>
        <Button variant="chip" onClick={copy}>
          Adikaina
        </Button>
        <Button variant="ghost" onClick={clear}>
          Fafana
        </Button>
      </div>
    </section>
  );
}
