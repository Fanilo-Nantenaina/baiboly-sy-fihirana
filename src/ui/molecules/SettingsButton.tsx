import { useNavigation } from "../../application/navigation/store";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

export function SettingsButton() {
  const { show } = useNavigation();
  return (
    <Button variant="ghost" aria-label="Fikirana" onClick={() => show("settings")}>
      <Icon name="settings" />
    </Button>
  );
}
