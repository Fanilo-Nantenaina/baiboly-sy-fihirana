import type { ReactNode } from "react";

interface SettingRowProps {
  title: string;
  detail?: string;
  children: ReactNode;
  stacked?: boolean;
}

export function SettingRow({ title, detail, children, stacked = false }: SettingRowProps) {
  return (
    <div className={stacked ? "setting-row setting-row--stacked" : "setting-row"}>
      <div className="setting-row__text">
        <span className="setting-row__title">{title}</span>
        {detail && <span className="setting-row__detail">{detail}</span>}
      </div>
      <div className="setting-row__control">{children}</div>
    </div>
  );
}
