import { useWords } from "../../application/language/store";
import { CONTENT_LANGUAGE } from "../../domain/language";
import { ContentCard } from "../atoms/ContentCard";

/** La prière que le livre donne pour ce jour, si l’Église en a une. */
export function DayPrayer({ text }: { text?: string }) {
  const { sunday } = useWords();
  if (!text) return null;
  return (
    <ContentCard label={sunday.prayer}>
      <p className="stanza__line day-prayer" lang={CONTENT_LANGUAGE}>
        {text}
      </p>
    </ContentCard>
  );
}
