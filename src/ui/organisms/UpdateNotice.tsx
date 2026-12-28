import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { useUpdates } from "../../application/updates/store";
import { Icon } from "../atoms/Icon";
import { UpdateAction } from "../molecules/UpdateAction";

/** Annonce sur l’accueil, d’où la mise à jour se fait sans quitter la page. */
export function UpdateNotice() {
  const { start, updates } = useWords();
  const { go } = useNavigation();
  const { release } = useUpdates();
  return (
    release && (
      <section className="update-notice">
        <button
          type="button"
          className="update-notice__news"
          onClick={() => go({ tab: "menu", page: "update" })}
        >
          <Icon name="update" inked />
          <span>
            <strong>{start.update(release.version)}</strong>
            <span>{updates.seeNews}</span>
          </span>
          <Icon name="forward" />
        </button>
        <UpdateAction release={release} />
      </section>
    )
  );
}
