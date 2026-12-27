import { useTabLocation } from "../../application/navigation/store";
import { api } from "../../infrastructure/api";
import { BookletPage } from "./BookletPage";

export function LiturgyPage() {
  return (
    <BookletPage
      title="Litorjia"
      flourish="Amin’ny fihaingoana masina"
      location={useTabLocation("liturgy")}
      load={api.liturgy}
    />
  );
}
