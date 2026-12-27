import { loadLiturgy } from "../../application/church/readings";
import { useTabLocation } from "../../application/navigation/store";
import { BookletPage } from "./BookletPage";

export function LiturgyPage() {
  return (
    <BookletPage
      title="Litorjia"
      flourish="Amin’ny fihaingoana masina"
      location={useTabLocation("liturgy")}
      load={loadLiturgy}
    />
  );
}
