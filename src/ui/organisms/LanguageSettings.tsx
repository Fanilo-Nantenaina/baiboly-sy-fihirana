import { useWords } from "../../application/language/store";
import { Heading } from "../atoms/Heading";
import { LanguagePicker } from "../molecules/LanguagePicker";

export function LanguageSettings() {
  const { language } = useWords();
  return (
    <section className="settings-group">
      <Heading level={3}>{language.title}</Heading>
      <LanguagePicker />
      <p className="note">{language.note}</p>
    </section>
  );
}
