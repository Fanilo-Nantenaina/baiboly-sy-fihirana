import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "chip";
  active?: boolean;
}

export function Button({
  variant = "primary",
  active = false,
  className = "",
  ...rest
}: ButtonProps) {
  const classes = ["button", `button--${variant}`, active ? "is-active" : "", className];
  return <button type="button" className={classes.filter(Boolean).join(" ")} {...rest} />;
}
