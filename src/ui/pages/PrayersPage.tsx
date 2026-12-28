import { useWords } from "../../application/language/store";
import { useChurch } from "../../application/church/store";
import { usePrayers } from "../../application/content/texts";
import { useNavigation } from "../../application/navigation/store";
import { useKept } from "../../application/useKept";
import { firstWords, prayerQuery } from "../../domain/prayers";
import type { Prayer } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { FilterStrip } from "../molecules/FilterStrip";
import { ListRow } from "../molecules/ListRow";
import { PrayerCard } from "../molecules/PrayerCard";
import { Screen } from "../templates/Screen";

/** Ce que chaque Église dit par cœur ; toutes sont ouvertes, à commencer par la sienne. */
export function PrayersPage() {
  const { pages, church: words } = useWords();
  const { go, up } = useNavigation();
  const { profile, profiles } = useChurch();
  const [kept, keep] = useKept<string | null>(`prayers.${profile.id}`, null);
  const church = profiles.find(({ id }) => id === kept)?.id ?? profile.id;
  const { data: groups = [], error } = usePrayers(church);
  const [featured] = groups.flatMap(({ prayers }) => prayers);
  const read = (prayer: Prayer) =>
    go({ tab: "menu", page: "prayers", query: prayerQuery(church, prayer) });
  return (
    <Screen
      title={pages.prayers}
      onBack={up}
      error={error}
      scrollKey={`prayers ${church}`}
      toolbar={
        <FilterStrip
          label={words.title}
          options={profiles.map(({ id, short }) => ({ value: id, content: short }))}
          value={church}
          onChange={keep}
        />
      }
    >
      <div key={church} className="prayers">
        {featured && <PrayerCard prayer={featured} onSelect={() => read(featured)} />}
        {groups.map(({ title, prayers }) => (
          <section key={title}>
            <Heading level={3}>{title}</Heading>
            <ul className="list">
              {prayers
                .filter((prayer) => prayer !== featured)
                .map((prayer) => (
                  <ListRow
                    key={prayer.id}
                    title={prayer.title}
                    detail={prayer.subtitle ?? firstWords(prayer)}
                    onSelect={() => read(prayer)}
                  />
                ))}
            </ul>
          </section>
        ))}
      </div>
    </Screen>
  );
}
