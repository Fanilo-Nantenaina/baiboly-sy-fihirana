import { renderToStaticMarkup } from "react-dom/server";
import { LANGUAGES, type Language } from "../../domain/language";
import { Page } from "./Page";
import { WORDS } from "./words/index";

const [{ id: FIRST }] = LANGUAGES;
const folderOf = (language: Language) => (language === FIRST ? "" : `${language}/`);

export interface Rendered {
  language: Language;
  /** Le dossier de la page, sous celui de la présentation. */
  folder: string;
  title: string;
  description: string;
  body: string;
}

/** La page dans chaque langue ; le malgache est à la racine. */
export const pages = (): Rendered[] =>
  LANGUAGES.map(({ id: language }) => {
    const folder = folderOf(language);
    const root = folder && "../";
    const addresses = LANGUAGES.map(({ id }) => [id, `${root}${folderOf(id)}` || "./"]);
    return {
      language,
      folder,
      title: WORDS[language].title,
      description: WORDS[language].description,
      body: renderToStaticMarkup(
        <Page
          language={language}
          app={`${root}../`}
          addresses={Object.fromEntries(addresses) as Record<Language, string>}
        />,
      ),
    };
  });
