import { DEVICE_NAME } from "../../application/deviceName";
import { useInstallation } from "../../application/useInstallation";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

/** Propose de poser l’app web sur l’écran d’accueil. */
export function InstallNotice() {
  const { way, install, decline } = useInstallation();
  return (
    way && (
      <section className="install-notice">
        <strong>Azo apetraka eo amin’ny {DEVICE_NAME}</strong>
        {way === "share-menu" ? (
          <p>
            Tsindriana ny <Icon name="share" /> Partager, avy eo « Sur l’écran d’accueil ».
            Hisokatra toy ny app rehetra izy, na tsy misy aterineto aza.
          </p>
        ) : (
          <p>Hisokatra toy ny app rehetra izy, na tsy misy aterineto aza.</p>
        )}
        <div className="button-row">
          {way === "prompt" && <Button onClick={install}>Apetraka</Button>}
          <Button variant="ghost" onClick={decline}>
            {way === "prompt" ? "Aoka ihany" : "Azoko"}
          </Button>
        </div>
      </section>
    )
  );
}
