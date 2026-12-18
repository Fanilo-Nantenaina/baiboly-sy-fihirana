import type { SeriesSetting } from "../../domain/types";
import { SegmentedControl } from "../molecules/SegmentedControl";

const SERIES = [1, 2, 3].map((value) => ({ value, label: ["I", "II", "III"][value - 1] }));

interface SeriesPickerProps {
  liturgicalYear: number;
  value: SeriesSetting | null;
  onChange: (setting: SeriesSetting) => void;
}

export function SeriesPicker({ liturgicalYear, value, onChange }: SeriesPickerProps) {
  return (
    <SegmentedControl
      label="Andiany perikopa"
      segments={SERIES}
      value={value?.series ?? 0}
      onChange={(series) => onChange({ liturgical_year: liturgicalYear, series })}
    />
  );
}
