import { useReminders } from "../../application/settings/useReminders";
import type { ReminderHours } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

const REMINDERS: { key: keyof ReminderHours; title: string; detail: string; hours: number[] }[] = [
  {
    key: "eve",
    title: "Vakiteny ho an’ny ampitso",
    detail: "Ny hariva mialoha ny Alahady sy ny fety",
    hours: [16, 18, 19, 20],
  },
  {
    key: "verse",
    title: "Andinin-teny androany",
    detail: "Isan’andro",
    hours: [5, 6, 7, 12],
  },
];

export function ReminderSettings() {
  const { reminders, choose } = useReminders();
  return (
    <section className="settings-group">
      <Heading level={3}>Fampahatsiahivana</Heading>
      {REMINDERS.map(({ key, title, detail, hours }) => (
        <SettingRow key={key} title={title} detail={detail} stacked>
          <SegmentedControl<number | null>
            label={title}
            segments={[
              { value: null, label: "Tsia" },
              ...hours.map((hour) => ({ value: hour, label: `${hour} ora` })),
            ]}
            value={reminders[key]}
            onChange={(hour) => void choose(key, hour)}
          />
        </SettingRow>
      ))}
    </section>
  );
}
