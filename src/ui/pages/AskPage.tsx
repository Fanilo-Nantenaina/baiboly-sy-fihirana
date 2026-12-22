import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { SearchBar } from "../molecules/SearchBar";
import { CollectionPage } from "./CollectionPage";
import { HomePage } from "./HomePage";
import { ReaderPage } from "./ReaderPage";

export function AskPage() {
  const location = useTabLocation("ask");
  const { open } = useNavigation();
  const { query, collection } = location;
  if (query !== undefined) {
    return (
      <ReaderPage
        location={{ ...location, query }}
        headline={<SearchBar value={query} onSubmit={open} compact />}
      />
    );
  }
  if (collection !== undefined) return <CollectionPage id={collection} />;
  return <HomePage />;
}
