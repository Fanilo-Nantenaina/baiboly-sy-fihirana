import { useWords } from "../../application/language/store";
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
  const { sunday } = useWords();
  return (
    <SegmentedControl
      label={sunday.seriesTitle}
      segments={groups.map((group) => ({ value: group[0], label: sunday.series(group) }))}
      value={groups.find((group) => value !== null && group.includes(value))?.[0] ?? 0}
      onChange={(series) => onChange({ liturgical_year: liturgicalYear, series })}
    />
  );
}
