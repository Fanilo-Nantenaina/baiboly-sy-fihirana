import type { Settings, Theme } from "../../application/settings";
import { useNavigation } from "../../application/navigation";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { OptionGroup } from "../molecules/OptionGroup";
import { Screen } from "../templates/Screen";

const SCALES = [0.9, 1, 1.2, 1.4, 1.7].map((value) => ({
  value,
  label: `${Math.round(value * 100)} %`,
}));
const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "Araka ny finday" },
  { value: "light", label: "Mazava" },
  { value: "dark", label: "Maizina" },
];

interface SettingsPageProps {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}

export function SettingsPage({ settings, onChange }: SettingsPageProps) {
  const { show } = useNavigation();
  return (
    <Screen title="Fikirana" onBack={() => show("ask")}>
      <OptionGroup
        label="Haben’ny soratra"
        options={SCALES}
        value={settings.fontScale}
        onChange={(fontScale) => onChange({ fontScale })}
      />
      <OptionGroup
        label="Loko"
        options={THEMES}
        value={settings.theme}
        onChange={(theme) => onChange({ theme })}
      />
      <fieldset className="option-group">
        <legend>Andiany perikopa</legend>
        <Message>
          {settings.series
            ? `Andiany ${settings.series.series} tamin’ny taona litorjika ${settings.series.liturgical_year}.`
            : "Tsy mbola voafidy."}
        </Message>
        <Button variant="ghost" onClick={() => onChange({ series: null })}>
          Ovay ny andiany
        </Button>
      </fieldset>
    </Screen>
  );
}
