import { useWords } from "../../application/language/store";
import { skippedNumbers } from "../../domain/liturgy";
import type { LiturgySection, Occasion } from "../../domain/types";
import { Landscape } from "../art/Landscape";
import { Message } from "../atoms/Message";
import { ChoiceCards, type Choice } from "../molecules/ChoiceCards";
import { SegmentedControl } from "../molecules/SegmentedControl";

interface OccasionPickerProps {
  sections: LiturgySection[];
  value: Occasion | null;
  onChange: (occasion: Occasion) => void;
}

const OCCASIONS = [
  { value: "communion", icon: "communion" },
  { value: "no_communion", icon: "book" },
] as const;

/** Demande d’abord si la Sainte-Cène a lieu, puis laisse le choix modifiable en tête de page. */
export function OccasionPicker({ sections, value, onChange }: OccasionPickerProps) {
  const { service } = useWords();
  if (value) {
    return (
      <SegmentedControl
        label={service.communion}
        segments={OCCASIONS.map(({ value }) => ({
          value,
          label: service.occasions[value].short,
        }))}
        value={value}
        onChange={onChange}
      />
    );
  }
  const choices = OCCASIONS.map(({ value, icon }): Choice<Occasion> => {
    const skipped = skippedNumbers(sections, value);
    const detail = skipped && service.skipped(...skipped);
    return { value, icon, title: service.occasions[value].title, detail };
  });
  return (
    <>
      <Message>{service.askCommunion}</Message>
      <ChoiceCards label={service.communion} choices={choices} value={value} onChange={onChange} />
      <div className="empty">
        <Landscape />
      </div>
    </>
  );
}
