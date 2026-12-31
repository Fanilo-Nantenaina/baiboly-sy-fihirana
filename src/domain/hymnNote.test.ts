import { describe, expect, it } from "vitest";
import { hymnNote, stanzaNote } from "./hymnNote";

describe("the note of a hymn", () => {
  const starred = { note: "*) na : « vehivavy »" };
  const author = { note: "(H. RATSIMBAZAFY)" };
  const called = { lines: ["Mba ho tena lehilahy*", "Voahosotrao."] };
  const plain = { lines: ["Manan-jara, ry Jesosy,"] };

  it("goes with the stanza whose star calls it", () => {
    expect(hymnNote(starred)).toBeNull();
    expect(stanzaNote(starred, called)).toBe(starred.note);
    expect(stanzaNote(starred, plain)).toBeNull();
  });

  it("stays under the title when it speaks of the whole hymn", () => {
    expect(hymnNote(author)).toBe(author.note);
    expect(stanzaNote(author, called)).toBeNull();
    expect(hymnNote({ note: null })).toBeNull();
  });
});
