import type { CSSProperties } from "react";

interface ProgressBarProps {
  label: string;
  value: number;
  total: number;
}

export function ProgressBar({ label, value, total }: ProgressBarProps) {
  const style = { "--progress": total > 0 ? value / total : 0 } as CSSProperties;
  return (
    <span
      className="progress-bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
      style={style}
    >
      <i className="progress-bar__fill" />
    </span>
  );
}
