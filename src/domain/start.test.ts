import { describe, expect, it } from "vitest";
import { startPages } from "./start";

describe("what the app says as it opens", () => {
  it("asks a newcomer for a church, then shows the way around", () => {
    expect(startPages({}, "0.8.0")).toEqual(["church", "tour"]);
  });

  it("tells what is new once the app has been updated", () => {
    expect(startPages({ version: "0.7.0", church: true }, "0.8.0")).toEqual(["news"]);
    expect(startPages({ version: "0.7.0" }, "0.8.0")).toEqual(["church", "news"]);
  });

  it("says nothing of a version without news", () => {
    expect(startPages({ version: "0.8.1", church: true }, "0.8.0")).toEqual([]);
  });

  it("announces each update only once", () => {
    const told = { version: "0.8.0", church: true };
    expect(startPages(told, "0.8.0", "0.9.0")).toEqual(["update"]);
    expect(startPages({ ...told, update: "0.9.0" }, "0.8.0", "0.9.0")).toEqual([]);
    expect(startPages({ ...told, update: "0.9.0" }, "0.8.0", "0.10.0")).toEqual(["update"]);
  });

  it("stays silent the rest of the time", () => {
    expect(startPages({ version: "0.8.0", church: true }, "0.8.0")).toEqual([]);
  });
});
