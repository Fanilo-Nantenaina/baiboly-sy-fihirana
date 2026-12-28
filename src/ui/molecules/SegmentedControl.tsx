import type { CSSProperties } from "react";

export interface Segment<T> {
  value: T;
  label: string;
}

/** Un segment par valeur, sous le nom que l’interface lui donne. */
export const segmentsOf = <T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
): Segment<T>[] => values.map((value) => ({ value, label: labels[value] }));

interface SegmentedControlProps<T> {
  label: string;
  segments: Segment<T>[];
  value: T;
  onChange: (value: T, element: HTMLButtonElement) => void;
}

export function SegmentedControl<T>({
  label,
  segments,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const index = segments.findIndex((segment) => segment.value === value);
  const style = { "--count": segments.length, "--index": Math.max(index, 0) } as CSSProperties;
  return (
    <div className="segmented" role="group" aria-label={label} style={style}>
      {index >= 0 && <i className="segmented__thumb" />}
      {segments.map((segment) => (
        <button
          key={String(segment.value)}
          type="button"
          aria-pressed={segment.value === value}
          onClick={(event) => onChange(segment.value, event.currentTarget)}
        >
          {segment.label}
        </button>
      ))}
    </div>
  );
}
