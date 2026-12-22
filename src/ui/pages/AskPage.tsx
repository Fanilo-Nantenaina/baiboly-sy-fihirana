import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { SearchBar } from "../molecules/SearchBar";
import { AnnotationsPage } from "./AnnotationsPage";
import { CollectionPage } from "./CollectionPage";
import { HomePage } from "./HomePage";
import { ReaderPage } from "./ReaderPage";

export function AskPage() {
  const location = useTabLocation("ask");
  const { open } = useNavigation();
  const { query, collection, annotations } = location;
  if (query !== undefined) {
    return (
      <ReaderPage
        location={{ ...location, query }}
        headline={<SearchBar value={query} onSubmit={open} compact />}
      />
    );
  }
  if (collection !== undefined) return <CollectionPage id={collection} />;
  if (annotations) return <AnnotationsPage />;
  return <HomePage />;
}
