import { Icon, type IconName } from "../atoms/Icon";

interface ActionRowProps {
  icon: IconName;
  label: string;
  onSelect: () => void;
}

export function ActionRow({ icon, label, onSelect }: ActionRowProps) {
  return (
    <button type="button" className="action-row" onClick={onSelect}>
      <Icon name={icon} />
      {label}
    </button>
  );
}
