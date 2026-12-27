import type { ReminderHours } from "../../domain/types";
import { allowNotifications } from "../../infrastructure/device";
import { useToast } from "../toast";
import { useSettings } from "./store";

export function useReminders() {
  const { settings, update } = useSettings();
  const notify = useToast();
  const choose = async (key: keyof ReminderHours, hour: number | null) => {
    if (hour === null || (await allowNotifications())) update({ reminders: { [key]: hour } });
    else notify("Mila avela hampahatsiahy ny app, ao amin’ny fikiran’ny finday.");
  };
  return { reminders: settings.reminders, choose };
}
