import { useState } from "react";
import { Button } from "../atoms/Button";

interface ConfirmButtonProps {
  label: string;
  question: string;
  variant?: "primary" | "ghost";
  disabled?: boolean;
  onConfirm: () => void;
}

export function ConfirmButton({
  label,
  question,
  variant = "ghost",
  disabled,
  onConfirm,
}: ConfirmButtonProps) {
  const [confirming, setConfirming] = useState(false);
  return (
    <Button
      variant={confirming ? "primary" : variant}
      disabled={disabled}
      onClick={() => {
        setConfirming(!confirming);
        if (confirming) onConfirm();
      }}
      onBlur={() => setConfirming(false)}
    >
      {confirming ? question : label}
    </Button>
  );
}
