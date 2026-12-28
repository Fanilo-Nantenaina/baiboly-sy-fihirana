import { crossfade } from "../../application/appearance/reveal";
import { speak, useLanguage, useWords } from "../../application/language/store";
import { LANGUAGES } from "../../domain/language";
import { SegmentedControl } from "./SegmentedControl";

/** Chaque langue sous son propre nom, pour qui ne lit pas celle de l’écran. */
export function LanguagePicker() {
  const { language } = useWords();
  return (
    <SegmentedControl
      label={language.title}
      segments={LANGUAGES.map(({ id, name }) => ({ value: id, label: name }))}
      value={useLanguage()}
      onChange={(next) => crossfade(() => speak(next))}
    />
  );
}
