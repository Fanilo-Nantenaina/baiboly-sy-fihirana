import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { useAsync } from "../../application/useAsync";
import { hymnRefOf } from "../../domain/hymnEntry";
import { api } from "../../infrastructure/api";
import { SettingsButton } from "../molecules/SettingsButton";
import { FavoriteList } from "../organisms/FavoriteList";
import { HymnalCard } from "../organisms/HymnalCard";
import { Screen } from "../templates/Screen";
import { HymnListPage } from "./HymnListPage";
import { ReaderPage } from "./ReaderPage";

export function HymnsPage() {
  const location = useTabLocation("hymns");
  const { go } = useNavigation();
  const { favorites, history } = useShelf();
  const hymnals = useAsync(api.hymnals, []);
  const { query, hymnal } = location;
  const liked = favorites.filter(hymnRefOf);
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  const chosen = hymnals.data?.find(({ id }) => id === hymnal);
  if (chosen) return <HymnListPage hymnal={chosen.id} name={chosen.name} />;
  return (
    <Screen title="Fihirana" actions={<SettingsButton />} error={hymnals.error} scrollKey="hymnals">
      <div className="card-stack">
        {hymnals.data?.map(({ id, name }) => (
          <HymnalCard
            key={id}
            id={id}
            name={name}
            history={history}
            onOpen={(next) => go({ tab: "hymns", query: next })}
            onBrowse={() => go({ tab: "hymns", hymnal: id })}
          />
        ))}
      </div>
      <FavoriteList
        title="Hira tiako"
        entries={liked}
        onOpen={(position) =>
          go({
            tab: "hymns",
            query: liked[position].query,
            sequence: { entries: liked, position },
          })
        }
      />
    </Screen>
  );
}
