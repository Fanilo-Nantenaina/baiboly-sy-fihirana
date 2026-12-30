import { describe, expect, it } from "vitest";
import { Failure, failureAsking, failureOf, originOf, plain } from "./failure";

describe("failures", () => {
  it("keep their code from the engine to the page", () => {
    const failure = failureOf({ code: "storage", detail: "disk full" });
    expect(failure).toBeInstanceOf(Failure);
    expect([failure.code, failure.message]).toEqual(["storage", "disk full"]);
    expect(plain(failure)).toEqual({ code: "storage", detail: "disk full" });
    expect(failureOf(failure)).toBe(failure);
  });

  it("are unexpected when nobody named them", () => {
    expect(plain(new TypeError("x is not a function"))).toEqual({
      code: "unexpected",
      detail: "TypeError: x is not a function",
    });
    expect(plain({ code: "hafa", detail: "" }).code).toBe("unexpected");
    expect(plain("tapaka").detail).toBe("tapaka");
  });

  it("say what the engine was asked, and nothing the reader wrote", () => {
    const missing = { code: "not_found", detail: "chant absent" };
    const asked = failureAsking(missing, "quote_hymn", {
      hymnal: "ffpm",
      number: 900,
      note: "aho",
    });
    expect(plain(asked)).toEqual({
      code: "not_found",
      detail: 'quote_hymn "ffpm" 900 : chant absent',
    });
  });

  it("say where they come from when nobody expected them", () => {
    expect(originOf(failureOf(new TypeError("x")))[0]).toContain("failure.test.ts");
    expect(originOf(failureOf({ code: "storage", detail: "" }))).toEqual([]);
  });
});
