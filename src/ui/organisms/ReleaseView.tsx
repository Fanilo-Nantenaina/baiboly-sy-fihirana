import { useLanguage, useWords } from "../../application/language/store";
import { noteLines, type Release } from "../../domain/release";
import { APP_VERSION } from "../../application/platform";
import { ContentCard } from "../atoms/ContentCard";
import { NoteList } from "../molecules/NoteList";
import { TitleBadge } from "../molecules/TitleBadge";
import { UpdateAction } from "../molecules/UpdateAction";

export function ReleaseView({ release }: { release: Release }) {
  const { updates } = useWords();
  const news = noteLines(release.notes, useLanguage());
  return (
    <>
      <TitleBadge
        name={updates.newVersion}
        mark={release.version}
        subtitle={updates.yours(APP_VERSION)}
      />
      <UpdateAction release={release} />
      <p className="note">{updates.reopens}</p>
      {news.length > 0 && (
        <ContentCard label={updates.news}>
          <NoteList notes={news} />
        </ContentCard>
      )}
    </>
  );
}
