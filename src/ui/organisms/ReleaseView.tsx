import { noteLines, type Release } from "../../domain/release";
import { APP_VERSION } from "../../infrastructure/updates";
import { ContentCard } from "../atoms/ContentCard";
import { TitleBadge } from "../molecules/TitleBadge";
import { UpdateAction } from "../molecules/UpdateAction";

export function ReleaseView({ release }: { release: Release }) {
  const news = noteLines(release.notes);
  return (
    <>
      <TitleBadge
        name="Kinova vaovao"
        mark={release.version}
        subtitle={`Ny anao izao : ${APP_VERSION}`}
      />
      <UpdateAction release={release} />
      <p className="note">
        Misokatra ho azy eo amin’ny pejy nilaozanao ny app rehefa vita. Voatahiry avokoa ny
        ankafiziko, ny lisitra, ny marika ary ny fikirana.
      </p>
      {news.length > 0 && (
        <ContentCard label="Inona no vaovao">
          <ul className="news">
            {news.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </ContentCard>
      )}
    </>
  );
}
