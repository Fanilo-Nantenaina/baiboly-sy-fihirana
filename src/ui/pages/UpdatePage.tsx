import { useNavigation } from "../../application/navigation/store";
import { useUpdates } from "../../application/updates/store";
import { APP_VERSION } from "../../infrastructure/updates";
import { Button } from "../atoms/Button";
import { TitleBadge } from "../molecules/TitleBadge";
import { ReleaseView } from "../organisms/ReleaseView";
import { Screen } from "../templates/Screen";

export function UpdatePage() {
  const { up } = useNavigation();
  const { release, activity, check } = useUpdates();
  const checking = activity === "checking";
  return (
    <Screen title="Fanavaozana" onBack={up} scrollKey="update">
      {release ? (
        <ReleaseView release={release} />
      ) : (
        <>
          <TitleBadge name="Kinova ampiasaina" mark={APP_VERSION} />
          <Button className="button--wide" disabled={checking} onClick={check}>
            {checking ? "Mijery…" : "Hijery raha misy vaovao"}
          </Button>
          <p className="note">
            Jeren’ny app ho azy isaky ny misokatra izy, raha misy aterineto. Tsy misy alaina raha
            tsy ekenao.
          </p>
        </>
      )}
    </Screen>
  );
}
