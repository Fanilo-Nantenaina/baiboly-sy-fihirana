import { Icon, type IconName } from "../atoms/Icon";

interface ActionRowProps {
  icon: IconName;
  label: string;
  disabled?: boolean;
  onSelect: () => void;
}

export function ActionRow({ icon, label, disabled, onSelect }: ActionRowProps) {
  return (
    <button type="button" className="action-row" disabled={disabled} onClick={onSelect}>
      <Icon name={icon} />
      {label}
    </button>
  );
}
