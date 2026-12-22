import { describe, expect, it } from "vitest";
import { settled, track } from "./loading";

const after = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const pause = () => after(1);

describe("loading", () => {
  it("waits for loads started by other loads", async () => {
    const seen: string[] = [];
    track(
      after(5).then(() => {
        seen.push("first");
        track(after(5).then(() => seen.push("second")));
      }),
    );
    await settled(1000, pause);
    expect(seen).toEqual(["first", "second"]);
  });

  it("does not wait for ever, nor stop at a failure", async () => {
    track(Promise.reject(new Error("no"))).catch(() => {});
    await settled(1000, pause);
    track(new Promise(() => {}));
    await settled(10, pause);
  });
});
