import type { ReadingSettings as Reading } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { Switch } from "../atoms/Switch";
import { SettingRow } from "../molecules/SettingRow";

const OPTIONS: { key: keyof Reading; title: string; detail: string }[] = [
  { key: "verseNumbers", title: "Laharan’andininy", detail: "Asehoy ny laharan’ny andininy" },
  {
    key: "bookLayout",
    title: "Filaharana araka ny boky",
    detail: "Fehezan-teny sy andalana toy ny ao amin’ny Baiboly",
  },
  { key: "notes", title: "Fanamarihana", detail: "Asehoy ny fanazavana ao anaty [ ]" },
  {
    key: "refrainEveryStanza",
    title: "Fiverenana isaky ny andininy",
    detail: "Averina aorian’ny andininy tsirairay",
  },
  {
    key: "keepAwake",
    title: "Efijery mirehitra foana",
    detail: "Tsy maty ny efijery mandritra ny famakiana",
  },
];

export function ReadingSettings() {
  const { settings, update } = useSettings();
  return (
    <section className="settings-group">
      <Heading level={3}>Famakiana</Heading>
      {OPTIONS.map((option) => (
        <SettingRow key={option.key} title={option.title} detail={option.detail}>
          <Switch
            label={option.title}
            checked={settings.reading[option.key]}
            onChange={(checked) => update({ reading: { [option.key]: checked } })}
          />
        </SettingRow>
      ))}
    </section>
  );
}
