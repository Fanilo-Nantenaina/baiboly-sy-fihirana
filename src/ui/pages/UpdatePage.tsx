import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { useUpdates } from "../../application/updates/store";
import { APP_VERSION } from "../../application/platform";
import { Button } from "../atoms/Button";
import { TitleBadge } from "../molecules/TitleBadge";
import { ReleaseView } from "../organisms/ReleaseView";
import { Screen } from "../templates/Screen";

export function UpdatePage() {
  const { pages, updates } = useWords();
  const { up } = useNavigation();
  const { release, activity, check } = useUpdates();
  const checking = activity === "checking";
  return (
    <Screen title={pages.update} onBack={up} scrollKey="update">
      {release ? (
        <ReleaseView release={release} />
      ) : (
        <>
          <TitleBadge name={updates.current} mark={APP_VERSION} />
          <Button className="button--wide" disabled={checking} onClick={check}>
            {checking ? updates.checking : updates.check}
          </Button>
          <p className="note">{updates.checksItself}</p>
        </>
      )}
    </Screen>
  );
}
