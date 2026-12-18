import type { ReactNode } from "react";

interface HeadingProps {
  level?: 1 | 2 | 3;
  children: ReactNode;
  subtitle?: ReactNode;
}

export function Heading({ level = 2, children, subtitle }: HeadingProps) {
  const Tag = `h${level}` as const;
  return (
    <header className={`heading heading--${level}`}>
      <Tag>{children}</Tag>
      {subtitle && <p className="heading__subtitle">{subtitle}</p>}
    </header>
  );
}
