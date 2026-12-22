import { seriesLabel } from "../../domain/series";
import type { SeriesSetting } from "../../domain/types";
import { SegmentedControl } from "../molecules/SegmentedControl";

interface SeriesPickerProps {
  liturgicalYear: number;
  /** Séries réunies lorsqu’elles ont les mêmes lectures. */
  groups: number[][];
  value: number | null;
  onChange: (setting: SeriesSetting) => void;
}

export function SeriesPicker({ liturgicalYear, groups, value, onChange }: SeriesPickerProps) {
  return (
    <SegmentedControl
      label="Andiany perikopa"
      segments={groups.map((group) => ({ value: group[0], label: seriesLabel(group) }))}
      value={groups.find((group) => value !== null && group.includes(value))?.[0] ?? 0}
      onChange={(series) => onChange({ liturgical_year: liturgicalYear, series })}
    />
  );
}
