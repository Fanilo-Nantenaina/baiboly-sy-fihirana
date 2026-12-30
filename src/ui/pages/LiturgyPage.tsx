import { useWords } from "../../application/language/store";
import { loadLiturgy } from "../../application/church/readings";
import { usePlace } from "../../application/navigation/store";
import { BookletPage } from "./BookletPage";

export function LiturgyPage() {
  const { tabs, service } = useWords();
  return (
    <BookletPage
      title={tabs.liturgy}
      flourish={service.flourish}
      location={usePlace()}
      load={loadLiturgy}
    />
  );
}
