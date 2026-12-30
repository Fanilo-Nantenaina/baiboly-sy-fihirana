import { useWords } from "../../application/language/store";
import { useInstallation } from "../../application/useInstallation";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

/** Propose de poser l’app web sur l’écran d’accueil. */
export function InstallNotice() {
  const { install: words, actions } = useWords();
  const { way, install, decline } = useInstallation();
  return (
    way && (
      <section className="install-notice">
        <strong>{words.title}</strong>
        {way === "share-menu" ? (
          <>
            <p>
              {words.steps[0]} <Icon name="share" /> {words.steps[1]} {words.promise}
            </p>
            <p>{words.moving}</p>
          </>
        ) : (
          <p>{words.promise}</p>
        )}
        <div className="button-row">
          {way === "prompt" && <Button onClick={install}>{words.accept}</Button>}
          <Button variant="ghost" onClick={decline}>
            {way === "prompt" ? actions.cancel : words.understood}
          </Button>
        </div>
      </section>
    )
  );
}
