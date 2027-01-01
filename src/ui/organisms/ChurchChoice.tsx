import type { Words } from "../../application/language/catalogs";
import { useWords } from "../../application/language/store";
import { useChurch } from "../../application/church/store";
import { useSettings } from "../../application/settings/store";
import type { Profile } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { LanguagePicker } from "../molecules/LanguagePicker";

interface ChurchChoiceProps {
  /** Personne n’a encore choisi : aucune Église n’est marquée d’avance. */
  undecided: boolean;
  onDone: () => void;
}

const contentOf = ({ hymnals, lectionary, liturgy, rites, devotion }: Profile, words: Words) =>
  [
    words.church.hymnals(hymnals.length),
    lectionary.title,
    ...(liturgy ? [words.tabs.liturgy] : []),
    ...(rites ? [words.pages.rites] : []),
    ...(devotion ? [words.home.blocks.devotion] : []),
  ].join(" · ");

/** Première question de l’app : un appui y répond et mène à la suite. */
export function ChurchChoice({ undecided, onDone }: ChurchChoiceProps) {
  const words = useWords();
  const { church } = words;
  const { profiles } = useChurch();
  const { settings, update } = useSettings();
  return (
    <>
      <LanguagePicker />
      <p className="start__question">{church.question}</p>
      <p className="note">{church.explanation}</p>
      <div className="churches" role="group" aria-label={church.title}>
        {profiles.map((profile) => (
          <button
            key={profile.id}
            type="button"
            className="church"
            aria-pressed={!undecided && profile.id === settings.profile}
            onClick={() => {
              if (profile.id !== settings.profile) update({ profile: profile.id });
              onDone();
            }}
          >
            <span className="church__name">{profile.short}</span>
            <span className="church__detail">{profile.name}</span>
            <span className="church__content">{contentOf(profile, words)}</span>
            <Icon name="forward" />
          </button>
        ))}
      </div>
      <Button variant="ghost" className="start__later" onClick={onDone}>
        {church.later}
      </Button>
    </>
  );
}
