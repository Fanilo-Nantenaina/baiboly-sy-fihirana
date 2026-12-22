import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { usePlan } from "../../application/plan/store";
import { useShelf } from "../../application/shelf/store";
import { useAsync } from "../../application/useAsync";
import { hymnRefOf } from "../../domain/hymnEntry";
import type { Entry } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Heading } from "../atoms/Heading";
import { Icon } from "../atoms/Icon";
import { ListRow } from "../molecules/ListRow";
import { NumberGrid } from "../molecules/NumberGrid";
import { RecentChips } from "../molecules/RecentChips";
import { SettingsButton } from "../molecules/SettingsButton";
import { FavoriteList } from "../organisms/FavoriteList";
import { Screen } from "../templates/Screen";
import { PlanPage } from "./PlanPage";
import { ReaderPage } from "./ReaderPage";

const RECENT = 4;

const TESTAMENTS = [
  { id: "OT", label: "Testamenta Taloha" },
  { id: "NT", label: "Testamenta Vaovao" },
];

export function BiblePage() {
  const location = useTabLocation("bible");
  const { go, up } = useNavigation();
  const books = useAsync(api.books, []);
  const { favorites, history } = useShelf();
  const { plan } = usePlan();
  const { query } = location;
  const isPassage = (entry: Entry) => hymnRefOf(entry) === null;
  const liked = favorites.filter(isPassage);
  const recent = history.filter(isPassage).slice(0, RECENT);
  const book = books.data?.find((b) => b.id === location.book);
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  if (location.plan) return <PlanPage />;
  return (
    <Screen
      title={book?.name ?? "Baiboly"}
      onBack={book && up}
      actions={<SettingsButton />}
      error={books.error}
      scrollKey={book?.id ?? "books"}
    >
      {book ? (
        <NumberGrid
          count={book.chapters}
          label={(n) => `Toko ${n}`}
          onSelect={(n) => go({ tab: "bible", book: book.id, query: `${book.name} ${n}` })}
        />
      ) : (
        <>
          <RecentChips
            caption="Novakina farany"
            empty="Mbola tsy nisy novakinao"
            items={recent.map((entry) => ({ entry, label: entry.label }))}
            onOpen={(entry) => go({ tab: "bible", query: entry.query })}
          />
          <ul className="list">
            <ListRow
              lead={<Icon name="calendar" />}
              title="Drafitra famakiana"
              detail={
                plan
                  ? `${plan.title} · ${plan.done} / ${plan.steps.length}`
                  : "Vakio tsikelikely ny Baiboly"
              }
              onSelect={() => go({ tab: "bible", plan: true })}
            />
          </ul>
          <FavoriteList
            title="Andinin-teny tiako"
            entries={liked}
            onOpen={(position) => go({ tab: "bible", query: liked[position].query })}
          />
          {TESTAMENTS.map((testament) => (
            <section key={testament.id}>
              <Heading level={3}>{testament.label}</Heading>
              <ul className="list">
                {books.data
                  ?.filter((b) => b.testament === testament.id)
                  .map((b) => (
                    <ListRow
                      key={b.id}
                      title={b.name}
                      detail={b.title === b.name ? undefined : b.title}
                      onSelect={() => go({ tab: "bible", book: b.id })}
                    />
                  ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </Screen>
  );
}
