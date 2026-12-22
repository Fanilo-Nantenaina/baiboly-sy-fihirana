import { version } from "../../../package.json";
import { useChurch } from "../../application/church/store";
import { Heading } from "../atoms/Heading";

export function AboutSection() {
  const { profile } = useChurch();
  return (
    <section className="settings-group">
      <Heading level={3} subtitle={`Baiboly sy Fihirana ${version}`}>
        Momba
      </Heading>
      <p className="note">{profile.name}</p>
      <p className="note">
        Baiboly Malagasy 1865 (MG-Bible-65), Fihirana FFPM, Fanampiny ary Antema (Fihirana-FFPM).
        Perikopa FJKM : fjkm.mg sy fjkmbrest.fr. Hira, vakiteny ary lamesa katolika : katolika.org.
      </p>
      <p className="note">
        Tsy mila aterineto ny app, afa-tsy ny fanavaozana ny perikopa FJKM. Kaody : lisansa MIT.
      </p>
    </section>
  );
}
