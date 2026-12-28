import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { HAS_ARRIVALS, HAS_REMINDERS } from "../../application/platform";
import { defaultSettings } from "../../application/settings/defaults";
import { useSettings } from "../../application/settings/store";
import { Button } from "../atoms/Button";
import { AppearanceSettings } from "../organisms/AppearanceSettings";
import { BackupSettings } from "../organisms/BackupSettings";
import { ChurchSettings } from "../organisms/ChurchSettings";
import { HomeSettings } from "../organisms/HomeSettings";
import { LanguageSettings } from "../organisms/LanguageSettings";
import { OfflineSettings } from "../organisms/OfflineSettings";
import { ReadingSettings } from "../organisms/ReadingSettings";
import { ReminderSettings } from "../organisms/ReminderSettings";
import { TextSettings } from "../organisms/TextSettings";
import { Screen } from "../templates/Screen";

export function SettingsPage() {
  const { pages, reset } = useWords();
  const { up } = useNavigation();
  const { settings, update } = useSettings();
  const { profile, series } = settings;
  return (
    <Screen title={pages.settings} onBack={up}>
      <LanguageSettings />
      <ChurchSettings />
      <AppearanceSettings />
      <TextSettings />
      <ReadingSettings />
      <HomeSettings />
      {HAS_REMINDERS && <ReminderSettings />}
      {HAS_ARRIVALS && <OfflineSettings />}
      <Button variant="ghost" onClick={() => update({ ...defaultSettings(), profile, series })}>
        {reset}
      </Button>
      <BackupSettings />
    </Screen>
  );
}
