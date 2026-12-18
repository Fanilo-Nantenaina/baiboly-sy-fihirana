import type { ReactNode } from "react";

export function Message({
  tone = "info",
  children,
}: {
  tone?: "info" | "error";
  children: ReactNode;
}) {
  return (
    <p className={`message message--${tone}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
