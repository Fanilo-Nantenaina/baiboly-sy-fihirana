import { useState } from "react";
import { verseLocation } from "../../application/navigation/verse";
import { useNavigation } from "../../application/navigation/store";
import { useAsync } from "../../application/useAsync";
import { useToday } from "../../application/useNow";
import type { Quote } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { FavoriteButton } from "../molecules/FavoriteButton";
import { ShareVerseSheet } from "./ShareVerseSheet";

/** Verset du jour, à lire d’un regard, à ouvrir dans son chapitre ou à envoyer. */
export function DailyVerse() {
  const { go } = useNavigation();
  const day = useToday();
  const verse = useAsync(() => api.dailyVerse(day), [day]).data;
  const [shared, setShared] = useState<Quote | null>(null);
  if (!verse) return null;
  const { entry, lines } = verse;
  return (
    <section className="daily-verse" aria-label="Andinin-teny androany">
      <button type="button" className="daily-verse__text" onClick={() => go(verseLocation(entry))}>
        <span className="daily-verse__caption">Andinin-teny androany</span>
        {lines.map((line, index) => (
          <span key={index} className="daily-verse__line" data-poem={lines.length > 1}>
            {line}
          </span>
        ))}
      </button>
      <div className="daily-verse__foot">
        <strong className="unbroken">{entry.label}</strong>
        <FavoriteButton entry={entry} />
        <Button variant="ghost" aria-label="Zarao" onClick={() => setShared(verse)}>
          <Icon name="share" />
        </Button>
      </div>
      <ShareVerseSheet quote={shared} onClose={() => setShared(null)} />
    </section>
  );
}
