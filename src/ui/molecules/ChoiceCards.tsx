import type { ReactNode } from "react";
import { Icon, type IconName } from "../atoms/Icon";

export interface Choice<T> {
  value: T;
  icon: IconName;
  title: string;
  detail: ReactNode;
}

interface ChoiceCardsProps<T> {
  label: string;
  choices: Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
}

/** Choix illustrés, côte à côte : une icône, un nom, et ce que l’on obtient. */
export function ChoiceCards<T extends string>({
  label,
  choices,
  value,
  onChange,
}: ChoiceCardsProps<T>) {
  return (
    <div className="choice-cards" role="group" aria-label={label}>
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          className="choice-card"
          aria-pressed={choice.value === value}
          onClick={() => onChange(choice.value)}
        >
          <Icon name={choice.icon} inked />
          <span className="choice-card__title">{choice.title}</span>
          <span className="choice-card__detail">{choice.detail}</span>
        </button>
      ))}
    </div>
  );
}
