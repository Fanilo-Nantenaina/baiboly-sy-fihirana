import { CONTENT_LANGUAGE } from "../../domain/language";
import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useDailyVerse } from "../../application/content/suggestions";
import { verseLocation } from "../../application/navigation/verse";
import { useNavigation } from "../../application/navigation/store";
import type { Quote } from "../../domain/types";
import { Stroke } from "../art/Stroke";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { FavoriteButton } from "../molecules/FavoriteButton";
import { ShareVerseSheet } from "./ShareVerseSheet";

/** Verset du jour, à lire d’un regard, à ouvrir dans son chapitre ou à envoyer. */
export function DailyVerse() {
  const { home, actions } = useWords();
  const { go } = useNavigation();
  const verse = useDailyVerse();
  const [shared, setShared] = useState<Quote | null>(null);
  if (!verse) return null;
  const { entry, lines } = verse;
  return (
    <section className="daily-verse" aria-label={home.blocks.verse}>
      <button type="button" className="daily-verse__text" onClick={() => go(verseLocation(entry))}>
        <span className="daily-verse__caption">
          {home.blocks.verse} <Stroke shape="spark" />
        </span>
        {lines.map((line, index) => (
          <span
            key={index}
            className="daily-verse__line"
            lang={CONTENT_LANGUAGE}
            data-poem={lines.length > 1}
          >
            {line}
          </span>
        ))}
      </button>
      <div className="daily-verse__foot">
        <strong>
          <Stroke shape="wave" />
          <span className="unbroken">{entry.label}</span>
          <Stroke shape="wave" />
        </strong>
        <FavoriteButton entry={entry} />
        <Button variant="ghost" aria-label={actions.share} onClick={() => setShared(verse)}>
          <Icon name="share" />
        </Button>
      </div>
      <ShareVerseSheet quote={shared} onClose={() => setShared(null)} />
    </section>
  );
}
