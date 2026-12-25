import { useNavigation } from "../../application/navigation/store";
import { DEFAULT_SETTINGS } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { HAS_REMINDERS } from "../../infrastructure/device";
import { Button } from "../atoms/Button";
import { AboutSection } from "../organisms/AboutSection";
import { AppearanceSettings } from "../organisms/AppearanceSettings";
import { BackupSettings } from "../organisms/BackupSettings";
import { ChurchSettings } from "../organisms/ChurchSettings";
import { HomeSettings } from "../organisms/HomeSettings";
import { ReadingSettings } from "../organisms/ReadingSettings";
import { ReminderSettings } from "../organisms/ReminderSettings";
import { TextSettings } from "../organisms/TextSettings";
import { Screen } from "../templates/Screen";

export function SettingsPage() {
  const { up } = useNavigation();
  const { settings, update } = useSettings();
  const { profile, series } = settings;
  return (
    <Screen title="Fikirana" onBack={up}>
      <ChurchSettings />
      <AppearanceSettings />
      <TextSettings />
      <ReadingSettings />
      <HomeSettings />
      {HAS_REMINDERS && <ReminderSettings />}
      <Button variant="ghost" onClick={() => update({ ...DEFAULT_SETTINGS, profile, series })}>
        Averina amin’ny fikirana voalohany
      </Button>
      <BackupSettings />
      <AboutSection />
    </Screen>
  );
}
