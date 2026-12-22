import { version } from "../../../package.json";
import { api } from "../../infrastructure/api";
import { useAsync } from "../../application/useAsync";
import { Heading } from "../atoms/Heading";

export function AboutSection() {
  const profile = useAsync(api.profile, []);
  return (
    <section className="settings-group">
      <Heading level={3} subtitle={`Baiboly sy Fihirana ${version}`}>
        Momba
      </Heading>
      <p className="note">{profile.data?.name}</p>
      <p className="note">
        Baiboly Malagasy 1865 (MG-Bible-65), Fihirana FFPM, Fanampiny ary Antema (Fihirana-FFPM).
        Kaody : lisansa MIT.
      </p>
    </section>
  );
}
