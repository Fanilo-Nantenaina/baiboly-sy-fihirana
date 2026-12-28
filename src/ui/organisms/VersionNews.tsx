import { useWords } from "../../application/language/store";
import { isLater, type VersionNotes } from "../../domain/release";
import { NoteList } from "../molecules/NoteList";

interface VersionNewsProps {
  versions: VersionNotes[];
  /** Dernière version connue : seules les suivantes sont montrées. */
  since?: string;
}

export function VersionNews({ versions, since }: VersionNewsProps) {
  const { updates } = useWords();
  const shown = versions.filter(({ version }) => !since || isLater(version, since));
  return shown.map(({ version, notes }) => (
    <section key={version} className="version-news">
      {shown.length > 1 && <h3 className="version-news__title">{updates.version(version)}</h3>}
      <NoteList notes={notes} />
    </section>
  ));
}
