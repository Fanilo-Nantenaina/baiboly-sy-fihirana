import { Button } from "../atoms/Button";

interface OptionGroupProps<T> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function OptionGroup<T>({ label, options, value, onChange }: OptionGroupProps<T>) {
  return (
    <fieldset className="option-group">
      <legend>{label}</legend>
      <div className="option-group__options">
        {options.map((option) => (
          <Button
            key={option.label}
            variant="chip"
            active={option.value === value}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}
