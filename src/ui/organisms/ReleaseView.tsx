import { useUpdates } from "../../application/updates/store";
import { megabytes, noteLines, progressOf, type Release } from "../../domain/release";
import { APP_VERSION } from "../../infrastructure/updates";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { ProgressBar } from "../atoms/ProgressBar";
import { TitleBadge } from "../molecules/TitleBadge";

function ReleaseActions({ release }: { release: Release }) {
  const { activity, download, stop, install } = useUpdates();
  const { ready, received, size } = release;
  if (ready) {
    return (
      <Button className="button--wide" onClick={install}>
        Apetraho
      </Button>
    );
  }
  if (activity === "downloading") {
    return (
      <div className="download">
        <ProgressBar label="Fakana ny kinova vaovao" value={received} total={size} />
        <div className="download__row">
          <span>{progressOf(release)}</span>
          <Button variant="ghost" onClick={stop}>
            Ajanony
          </Button>
        </div>
      </div>
    );
  }
  return (
    <Button className="button--wide" disabled={activity !== "idle"} onClick={download}>
      {received > 0
        ? `Tohizo ny fakana (${progressOf(release)})`
        : `Alaivo (${megabytes(size)} Mo)`}
    </Button>
  );
}

export function ReleaseView({ release }: { release: Release }) {
  const news = noteLines(release.notes);
  return (
    <>
      <TitleBadge
        name="Kinova vaovao"
        mark={release.version}
        subtitle={`Ny anao izao : ${APP_VERSION}`}
      />
      {news.length > 0 && (
        <ContentCard label="Inona no vaovao">
          <ul className="news">
            {news.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </ContentCard>
      )}
      <ReleaseActions release={release} />
      <p className="note">
        Voatahiry avokoa ny ankafiziko, ny lisitra, ny marika ary ny fikirana. Raha manontany ny
        finday, dia avelao hametraka fampiharana ny Baiboly sy Fihirana.
      </p>
    </>
  );
}
