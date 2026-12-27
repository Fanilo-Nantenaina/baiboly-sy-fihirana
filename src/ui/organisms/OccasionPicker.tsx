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
  { value: "communion", icon: "communion", title: "Misy Fanasan’ny Tompo", short: "Misy Fanasana" },
  { value: "no_communion", icon: "book", title: "Tsy misy Fanasana", short: "Tsy misy Fanasana" },
] as const;

/** Demande d’abord si la Sainte-Cène a lieu, puis laisse le choix modifiable en tête de page. */
export function OccasionPicker({ sections, value, onChange }: OccasionPickerProps) {
  if (value) {
    return (
      <SegmentedControl
        label="Fanasan’ny Tompo"
        segments={OCCASIONS.map((occasion) => ({ value: occasion.value, label: occasion.short }))}
        value={value}
        onChange={onChange}
      />
    );
  }
  const choices = OCCASIONS.map(({ value, icon, title }): Choice<Occasion> => {
    const skipped = skippedNumbers(sections, value);
    const detail = skipped && `Dinganina ny fizarana ${skipped[0]} hatramin’ny ${skipped[1]}.`;
    return { value, icon, title, detail };
  });
  return (
    <>
      <Message>Misy Fanasan’ny Tompo ve amin’ity fotoam-pivavahana ity ?</Message>
      <ChoiceCards label="Fanasan’ny Tompo" choices={choices} value={value} onChange={onChange} />
      <div className="empty">
        <Landscape />
      </div>
    </>
  );
}
