import type { ReminderHours } from "../../domain/types";
import { allowNotifications } from "../../infrastructure/device";
import { useWords } from "../language/store";
import { useToast } from "../toast";
import { useSettings } from "./store";

export function useReminders() {
  const { settings, update } = useSettings();
  const { refused } = useWords().reminders;
  const notify = useToast();
  const choose = async (key: keyof ReminderHours, hour: number | null) => {
    if (hour === null || (await allowNotifications())) update({ reminders: { [key]: hour } });
    else notify(refused);
  };
  return { reminders: settings.reminders, choose };
}
