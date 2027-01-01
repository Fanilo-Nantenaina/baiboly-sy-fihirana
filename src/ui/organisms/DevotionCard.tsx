import { today, toInputDate } from "../../application/calendar";
import { useDevotion } from "../../application/church/useDevotion";
import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { CONTENT_LANGUAGE } from "../../domain/language";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

/** La méditation du jour : ce qu’elle fait lire et chanter s’ouvre ici, le reste se lit sur son site. */
export function DevotionCard() {
  const { home: words, dates } = useWords();
  const { open } = useNavigation();
  const devotion = useDevotion();
  if (!devotion) return null;
  const { date, title, page, links } = devotion;
  const isToday = toInputDate(date) === toInputDate(today());
  return (
    <section className="devotion" aria-label={words.blocks.devotion}>
      <span className="devotion__caption">
        {isToday ? words.devotionToday : words.blocks.devotion}
      </span>
      <strong lang={CONTENT_LANGUAGE}>{title}</strong>
      <span className="devotion__date">{dates.day(date)}</span>
      {links.length > 0 && (
        <div className="devotion__links">
          {links.map(({ query, label }, position) => (
            <Button
              key={position}
              variant="chip"
              onClick={() => open(query, { entries: links, position })}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
      <a className="devotion__page" href={page} target="_blank" rel="noopener noreferrer">
        {words.devotionPage}
        <Icon name="outside" />
      </a>
    </section>
  );
}
