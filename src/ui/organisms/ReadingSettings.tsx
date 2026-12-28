import { useWords } from "../../application/language/store";
import type { ReadingSettings as Reading } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { Switch } from "../atoms/Switch";
import { SettingRow } from "../molecules/SettingRow";

const OPTIONS: (keyof Reading)[] = [
  "verseNumbers",
  "bookLayout",
  "notes",
  "refrainEveryStanza",
  "keepAwake",
];

export function ReadingSettings() {
  const { readingSettings: words } = useWords();
  const { settings, update } = useSettings();
  return (
    <section className="settings-group">
      <Heading level={3}>{words.title}</Heading>
      {OPTIONS.map((option) => (
        <SettingRow key={option} {...words.options[option]}>
          <Switch
            label={words.options[option].title}
            checked={settings.reading[option]}
            onChange={(checked) => update({ reading: { [option]: checked } })}
          />
        </SettingRow>
      ))}
    </section>
  );
}
