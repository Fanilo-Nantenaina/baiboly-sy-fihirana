import { describe, expect, it } from "vitest";
import { faultyTexts, fileCount } from "../testing/shownTexts";

const MISPLACED =
  / [:;!?»](?![:;!?])|«(?!\u00a0)|(?<!\u00a0)»|\p{L}[;!?](?=\s|$)|\p{L}:(?=\s)|\p{L}'\p{L}|\.\.\.|["“”]/u;

const ORDERS =
  /(?<!\p{L})(?:adikao|ajanony|akaro|akatony|alaivo|ampidino|ampio|apetraho|araho|asehoy|ataovy|atombohy|avelao|avereno|esory|fafao|fidio|havaozy|jereo|misafidiana|omano|omeo|ovay|safidio|sivano|sokafy|soraty|tadiavo|tehirizo|tohizo|tsindrio|vakio|zarao)(?!\p{L})/iu;

describe("texts of the screens", () => {
  it("follow French punctuation", () => {
    expect(fileCount).toBeGreaterThan(50);
    expect(faultyTexts(MISPLACED)).toEqual([]);
  });

  it("name the action rather than give an order", () => {
    expect(faultyTexts(ORDERS)).toEqual([]);
  });
});
