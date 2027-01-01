import { describe, expect, it } from "vitest";
import { faultyTexts, fileCount } from "../testing/shownTexts";

const MISPLACED_IN_FRENCH =
  / [:;!?»](?![:;!?])|«(?!\u00a0)|(?<!\u00a0)»|\p{L}[;!?](?=\s|$)|\p{L}:(?=\s)|\p{L}'\p{L}|\.\.\.|["“”]/u;

/** L’anglais colle ses signes au mot, et ses guillemets sont doubles. */
const MISPLACED_IN_ENGLISH = /[ \u00a0\u202f][:;!?%]|[«»"]|\p{L}'\p{L}|\.\.\./u;

/** Les trois langues voisinent dans les mots du lancement : chacune y suit déjà ses règles. */
const ENGLISH = /\/language\/en\/|\/words\/en\.ts/;
const FRENCH = /\/language\/fr\/|\/words\/fr\.ts/;
const NOT_ENGLISH = /^(?!.*(?:\/language\/en\/|\/words\/en\.ts|\/boot\/words)).*$/;

const ORDERS_IN_MALAGASY =
  /(?<!\p{L})(?:adikao|ajanony|akaro|akatony|alaivo|ampidino|ampio|apetraho|araho|asehoy|ataovy|atombohy|avelao|avereno|esory|fafao|fidio|havaozy|jereo|misafidiana|omano|omeo|ovay|safidio|sivano|sokafy|soraty|tadiavo|tehirizo|tohizo|tsindrio|vakio|zarao)(?!\p{L})/iu;

/** « Choisissez… » en tête de phrase ; « vous choisissez » n’ordonne rien. */
const ORDERS_IN_FRENCH = /(?:^|[.:;!?…]\s)\p{L}+ez(?!\p{L})/u;

/** Un mot écrit dans un écran au lieu des catalogues. */
const WRITTEN = /^\s*\p{Lu}\p{Ll}+(?:\s|$)|\p{L}’|\p{L} \p{L}.*[.?!]\s*$/u;
/** Le nom de l’app, celui d’un recueil, une touche du clavier, et le verset qui montre les réglages. */
const NOT_WORDS = /^(?:Baiboly sy Fihirana|Fihirana|Escape|Fa toy izao.*)$/u;

describe("texts of the screens", () => {
  it("follow the punctuation of their language", () => {
    expect(fileCount).toBeGreaterThan(50);
    expect(faultyTexts(MISPLACED_IN_FRENCH, NOT_ENGLISH)).toEqual([]);
    expect(faultyTexts(MISPLACED_IN_ENGLISH, ENGLISH)).toEqual([]);
  });

  it("name the action rather than give an order", () => {
    expect(faultyTexts(ORDERS_IN_MALAGASY)).toEqual([]);
    expect(faultyTexts(ORDERS_IN_FRENCH, FRENCH)).toEqual([]);
  });

  it("come from the catalogues, in every language", () => {
    const written = faultyTexts(WRITTEN, /\/ui\//);
    expect(written.filter((line) => !NOT_WORDS.test(line.split(" : ")[1]))).toEqual([]);
  });
});
