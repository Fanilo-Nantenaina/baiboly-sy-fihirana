import { useTabLocation } from "../../application/navigation/store";
import { api } from "../../infrastructure/api";
import { BookletPage } from "./BookletPage";

export function LiturgyPage() {
  return <BookletPage title="Litorjia" location={useTabLocation("liturgy")} load={api.liturgy} />;
}
