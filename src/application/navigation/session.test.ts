import { describe, expect, it } from "vitest";
import { HOME, move, opened, tabTarget, type Location } from "./model";
import { openable, resumed, sessionOf, type Session } from "./session";

const service: Location = { tab: "sunday", service: "2026-12-27" };
const hymn: Location = { tab: "hymns", query: "ffpm 452" };
const search: Location = { tab: "ask", query: "fitiavana" };
const home = () => "ask" as const;

const HOUR = 60 * 60 * 1000;
const later = (hours: number, today = "2026-12-27") => ({ now: hours * HOUR, today });

describe("session", () => {
  const walked = [service, hymn, search].reduce((state, to) => move(state, to), opened("ask"));
  const session = sessionOf(walked, 0);

  it("resumes the very page when the phone closed the app meanwhile", () => {
    expect(resumed(session, later(1), home).current).toEqual(search);
  });

  it("opens on the chosen page after a long absence, every tab still in place", () => {
    const reopened = resumed(session, later(5), home);
    expect(reopened.current).toEqual(HOME);
    expect(tabTarget(reopened, "sunday")).toEqual(service);
    expect(tabTarget(reopened, "hymns")).toEqual(hymn);
  });

  it("lets go of a service once its day is over", () => {
    const reopened = resumed(session, later(20, "2026-12-28"), home);
    expect(tabTarget(reopened, "sunday")).toEqual({ tab: "sunday" });
  });

  it("forgets a page that this version cannot open", () => {
    const places = { hymns: hymn, menu: { tab: "menu", page: "radio" }, bible: { tab: "ask" } };
    const { tab, at } = session;
    expect(openable({ tab, at, places } as unknown as Session).places).toEqual({ hymns: hymn });
  });

  it("does not aim at a verse again", () => {
    const state = move(opened("bible"), { tab: "bible", query: "Jaona 3", focus: 16 });
    expect(sessionOf(state, 0).places.bible).toEqual({ tab: "bible", query: "Jaona 3" });
  });
});
