import type { Service } from "../../domain/types";
import { SegmentedControl } from "../molecules/SegmentedControl";

/** « LAMESA — Vavaka fisaorana II » → « Vavaka fisaorana II » */
const shortTitle = (title: string) => title.split(" — ").at(-1) ?? title;

interface ServicePickerProps {
  services: Service[];
  value: number;
  onChange: (service: number) => void;
}

/** Liturgie suivie, quand l’Église en a plusieurs. */
export function ServicePicker({ services, value, onChange }: ServicePickerProps) {
  if (services.length < 2) return null;
  return (
    <SegmentedControl
      label="Litorjia"
      segments={services.map(({ title }, index) => ({ value: index, label: shortTitle(title) }))}
      value={value}
      onChange={onChange}
    />
  );
}
