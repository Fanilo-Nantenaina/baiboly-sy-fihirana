import { useWords } from "../../application/language/store";
import { useShelf } from "../../application/shelf/store";
import type { Entry } from "../../domain/types";
import { Icon } from "../atoms/Icon";

interface FavoriteButtonProps {
  entry: Entry;
  /** Seul dans la barre de lecture : l’entrée ouverte va sans dire. */
  floating?: boolean;
}

export function FavoriteButton({ entry, floating = false }: FavoriteButtonProps) {
  const { pages, favorites } = useWords();
  const { isFavorite, toggleFavorite } = useShelf();
  const favorite = isFavorite(entry);
  return (
    <button
      type="button"
      className={floating ? "favorite favorite--floating" : "favorite"}
      aria-label={floating ? pages.favorites : favorites.entry(entry.label)}
      aria-pressed={favorite}
      onClick={() => toggleFavorite(entry)}
    >
      <Icon name={favorite ? "heartFilled" : "heart"} />
    </button>
  );
}
