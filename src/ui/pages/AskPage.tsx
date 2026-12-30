import { useNavigation, usePlace } from "../../application/navigation/store";
import { SearchBar } from "../molecules/SearchBar";
import { HomePage } from "./HomePage";
import { ReaderPage } from "./ReaderPage";

export function AskPage() {
  const location = usePlace();
  const { open } = useNavigation();
  const { query } = location;
  if (query !== undefined) {
    return (
      <ReaderPage
        location={{ ...location, query }}
        headline={<SearchBar value={query} onSubmit={open} compact />}
      />
    );
  }
  return <HomePage />;
}
