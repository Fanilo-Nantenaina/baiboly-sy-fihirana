import type { Hymnal } from "../../domain/types";
import { FilterStrip } from "./FilterStrip";
import { SegmentedControl } from "./SegmentedControl";

interface HymnalPickerProps {
  hymnals: Hymnal[];
  value: string;
  onChange: (hymnal: string) => void;
}

const SIDE_BY_SIDE = 3;

export function HymnalPicker({ hymnals, value, onChange }: HymnalPickerProps) {
  const names = hymnals.map(({ id, name }) => ({
    value: id,
    label: name.replace("Fihirana ", ""),
  }));
  if (hymnals.length <= SIDE_BY_SIDE) {
    return <SegmentedControl label="Fihirana" segments={names} value={value} onChange={onChange} />;
  }
  const options = names.map(({ value, label }) => ({ value, content: label }));
  return <FilterStrip label="Fihirana" options={options} value={value} onChange={onChange} />;
}
