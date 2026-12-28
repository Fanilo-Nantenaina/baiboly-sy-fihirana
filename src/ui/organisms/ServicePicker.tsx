import { useWords } from "../../application/language/store";
import type { Service } from "../../domain/types";
import { SegmentedControl } from "../molecules/SegmentedControl";

/** « LAMESA — Vavaka fisaorana II » → « Vavaka fisaorana II » */
const shortTitle = (title: string) => title.split(" — ").at(-1) ?? title;

interface ServicePickerProps {
  label?: string;
  services: Service[];
  value: number;
  onChange: (service: number) => void;
}

/** Liturgie suivie, quand l’Église en a plusieurs. */
export function ServicePicker({ label, services, value, onChange }: ServicePickerProps) {
  const { tabs } = useWords();
  if (services.length < 2) return null;
  return (
    <SegmentedControl
      label={label ?? tabs.liturgy}
      segments={services.map(({ title }, index) => ({ value: index, label: shortTitle(title) }))}
      value={value}
      onChange={onChange}
    />
  );
}
