import { useWords } from "../../application/language/store";
import { useUpdates } from "../../application/updates/store";
import { DOWNLOAD_SHARE, type Release } from "../../domain/release";
import { Button } from "../atoms/Button";
import { ProgressBar } from "../atoms/ProgressBar";

/** Un seul geste, puis une seule barre jusqu’à la réouverture de l’app. */
export function UpdateAction({ release }: { release: Release }) {
  const { updates: words, units } = useWords();
  const { activity, update, stop } = useUpdates();
  const { ready, received, size } = release;
  const progress = units.progress(received, size);
  const installing = activity === "installing";
  if (installing || activity === "downloading") {
    const done = installing ? 1 : (DOWNLOAD_SHARE * received) / size;
    return (
      <div className="download" data-installing={installing}>
        <ProgressBar label={words.updating} value={Math.round(done * 100)} total={100} />
        <div className="download__row" aria-live="polite">
          <span>{installing ? words.installing : progress}</span>
          {!installing && (
            <Button variant="ghost" onClick={stop}>
              {words.stop}
            </Button>
          )}
        </div>
      </div>
    );
  }
  const rest = received > 0 && !ready;
  return (
    <Button className="button--wide" disabled={activity !== "idle"} onClick={update}>
      {rest ? words.resume(progress) : words.update}
      {!rest && !ready && ` (${units.roundSize(size)})`}
    </Button>
  );
}
