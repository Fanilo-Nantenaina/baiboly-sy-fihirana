import { useWords } from "../../application/language/store";
import { loadLiturgy } from "../../application/church/readings";
import { useTabLocation } from "../../application/navigation/store";
import { BookletPage } from "./BookletPage";

export function LiturgyPage() {
  const { tabs, service } = useWords();
  return (
    <BookletPage
      title={tabs.liturgy}
      flourish={service.flourish}
      location={useTabLocation("liturgy")}
      load={loadLiturgy}
    />
  );
}
