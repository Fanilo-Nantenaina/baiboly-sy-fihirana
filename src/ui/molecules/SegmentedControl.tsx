import type { CSSProperties } from "react";

export interface Segment<T> {
  value: T;
  label: string;
}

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
          key={segment.label}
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
