import { useNavigation } from "../../application/navigation/store";
import { DEFAULT_SETTINGS } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { Message } from "../atoms/Message";
import { AboutSection } from "../organisms/AboutSection";
import { AppearanceSettings } from "../organisms/AppearanceSettings";
import { BackupSettings } from "../organisms/BackupSettings";
import { ReadingSettings } from "../organisms/ReadingSettings";
import { TextSettings } from "../organisms/TextSettings";
import { Screen } from "../templates/Screen";

export function SettingsPage() {
  const { up } = useNavigation();
  const { settings, update } = useSettings();
  const { series } = settings;
  return (
    <Screen title="Fikirana" onBack={up}>
      <AppearanceSettings />
      <TextSettings />
      <ReadingSettings />
      <section className="settings-group">
        <Heading level={3}>Perikopa</Heading>
        <Message>
          {series
            ? `Andiany ${series.series} tamin’ny taona litorjika ${series.liturgical_year}.`
            : "Tsy mbola voafidy ny andiany."}
        </Message>
        <Button variant="ghost" onClick={() => update({ series: null })}>
          Ovay ny andiany
        </Button>
      </section>
      <Button
        variant="ghost"
        onClick={() => update({ ...DEFAULT_SETTINGS, series: settings.series })}
      >
        Averina amin’ny fikirana voalohany
      </Button>
      <BackupSettings />
      <AboutSection />
    </Screen>
  );
}
