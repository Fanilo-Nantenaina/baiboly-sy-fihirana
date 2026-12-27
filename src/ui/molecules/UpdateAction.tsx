import { useUpdates } from "../../application/updates/store";
import { DOWNLOAD_SHARE, megabytes, progressOf, type Release } from "../../domain/release";
import { Button } from "../atoms/Button";
import { ProgressBar } from "../atoms/ProgressBar";

/** Un seul geste, puis une seule barre jusqu’à la réouverture de l’app. */
export function UpdateAction({ release }: { release: Release }) {
  const { activity, update, stop } = useUpdates();
  const { ready, received, size } = release;
  const installing = activity === "installing";
  if (installing || activity === "downloading") {
    const done = installing ? 1 : (DOWNLOAD_SHARE * received) / size;
    return (
      <div className="download" data-installing={installing}>
        <ProgressBar label="Fanavaozana ny app" value={Math.round(done * 100)} total={100} />
        <div className="download__row" aria-live="polite">
          <span>{installing ? "Apetraka, dia misokatra indray ny app…" : progressOf(release)}</span>
          {!installing && (
            <Button variant="ghost" onClick={stop}>
              Ajanona
            </Button>
          )}
        </div>
      </div>
    );
  }
  const rest = received > 0 && !ready;
  return (
    <Button className="button--wide" disabled={activity !== "idle"} onClick={update}>
      {rest ? `Tohizana ny fanavaozana (${progressOf(release)})` : "Havaozina"}
      {!rest && !ready && ` (${megabytes(size)} Mo)`}
    </Button>
  );
}
