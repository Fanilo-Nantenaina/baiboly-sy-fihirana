import { Icon } from "../atoms/Icon";

interface CheckButtonProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckButton({ label, checked, onChange }: CheckButtonProps) {
  return (
    <button
      type="button"
      className="check-button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      <span className="check-button__box">
        <Icon name="check" />
      </span>
    </button>
  );
}
