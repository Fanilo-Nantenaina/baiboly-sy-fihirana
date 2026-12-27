import { describe, expect, it } from "vitest";
import { Failure, failureOf, plain } from "./failure";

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
});
