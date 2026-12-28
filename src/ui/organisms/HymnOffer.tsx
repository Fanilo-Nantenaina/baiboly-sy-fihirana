import { useWords } from "../../application/language/store";
import { useState } from "react";
import type { Entry, HymnTheme } from "../../domain/types";
import { Button } from "../atoms/Button";
import { entryCard } from "../molecules/entryCard";
import { FilterStrip } from "../molecules/FilterStrip";
import { LinkCard } from "../molecules/LinkCard";
import { ThemeSheet } from "./ThemeSheet";

const SHOWN = 10;

interface HymnOfferProps {
  /** Thèmes qui conviennent à cette place, le plus juste en premier. */
  themes: HymnTheme[];
  onChoose: (hymn: Entry) => void;
}

/** Chants à proposer à une place du culte : les premiers sous la main, tous dans la feuille. */
export function HymnOffer({ themes, onChoose }: HymnOfferProps) {
  const { hymns } = useWords();
  const [chosen, setChosen] = useState<string>();
  const [whole, setWhole] = useState(false);
  const theme = themes.find(({ id }) => id === chosen) ?? themes[0];
  if (!theme) return null;
  const { id, entries } = theme;
  return (
    <div className="hymn-offer">
      <FilterStrip
        label={hymns.offer}
        options={themes.map(({ id, title }) => ({ value: id, content: title }))}
        value={id}
        onChange={setChosen}
      />
      <div key={id} className="related__rail">
        {entries.slice(0, SHOWN).map((entry) => {
          const { id, ...card } = entryCard(entry, () => onChoose(entry));
          return <LinkCard key={id} {...card} />;
        })}
      </div>
      {entries.length > SHOWN && (
        <Button variant="chip" className="button--wide" onClick={() => setWhole(true)}>
          {hymns.offerAll(entries.length)}
        </Button>
      )}
      <ThemeSheet
        themes={themes}
        value={whole ? id : null}
        onChange={setChosen}
        onChoose={onChoose}
        onClose={() => setWhole(false)}
      />
    </div>
  );
}
