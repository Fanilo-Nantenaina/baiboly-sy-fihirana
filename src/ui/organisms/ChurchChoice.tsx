import { useChurch } from "../../application/church/store";
import { useSettings } from "../../application/settings/store";
import type { Profile } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface ChurchChoiceProps {
  /** Personne n’a encore choisi : aucune Église n’est marquée d’avance. */
  undecided: boolean;
  onDone: () => void;
}

const contentOf = ({ hymnals, lectionary, liturgy, rites = [] }: Profile) =>
  [
    `Fihirana ${hymnals.length}`,
    lectionary.title,
    ...(liturgy ? ["Litorjia"] : []),
    ...rites.map(({ title }) => title),
  ].join(" · ");

/** Première question de l’app : un appui y répond et mène à la suite. */
export function ChurchChoice({ undecided, onDone }: ChurchChoiceProps) {
  const { profiles } = useChurch();
  const { settings, update } = useSettings();
  return (
    <>
      <p className="start__question">Iza amin’ireo ny fiangonanao ?</p>
      <p className="note">
        Hanaraka azy ny fihirana, ny vakiteny ary ny litorjia. Azo ovaina ao amin’ny Fikirana foana
        izany.
      </p>
      <div className="churches" role="group" aria-label="Fiangonana">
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
            <span className="church__content">{contentOf(profile)}</span>
            <Icon name="forward" />
          </button>
        ))}
      </div>
      <Button variant="ghost" className="start__later" onClick={onDone}>
        Hijery fotsiny aloha
      </Button>
    </>
  );
}
