import { useWords } from "../../application/language/store";
import { useReminders } from "../../application/settings/useReminders";
import type { ReminderHours } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

const REMINDERS: { key: keyof ReminderHours; hours: number[] }[] = [
  {
    key: "eve",
    hours: [16, 18, 19, 20],
  },
  {
    key: "verse",
    hours: [5, 6, 7, 12],
  },
];

export function ReminderSettings() {
  const { reminders: words } = useWords();
  const { reminders, choose } = useReminders();
  return (
    <section className="settings-group">
      <Heading level={3}>{words.title}</Heading>
      {REMINDERS.map(({ key, hours }) => (
        <SettingRow key={key} {...words.kinds[key]} stacked>
          <SegmentedControl<number | null>
            label={words.kinds[key].title}
            segments={[
              { value: null, label: words.none },
              ...hours.map((hour) => ({ value: hour, label: words.hour(hour) })),
            ]}
            value={reminders[key]}
            onChange={(hour) => void choose(key, hour)}
          />
        </SettingRow>
      ))}
    </section>
  );
}
