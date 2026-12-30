import { describe, expect, it } from "vitest";
import { Overlays } from "./overlays";

function stacked(names: string[]) {
  const overlays = new Overlays();
  const closed: string[] = [];
  for (const name of names) {
    const forget = overlays.add(() => {
      closed.push(name);
      forget();
    });
  }
  return { overlays, closed };
}

describe("overlays", () => {
  it("close one at a time on the way back, then let the page change", () => {
    const { overlays, closed } = stacked(["selection", "sheet"]);
    expect([overlays.closeLast(), overlays.closeLast(), overlays.closeLast()]).toEqual([
      true,
      true,
      false,
    ]);
    expect(closed).toEqual(["sheet", "selection"]);
  });

  it("serve once, even before the page has drawn them closed", () => {
    const overlays = new Overlays();
    const closed: string[] = [];
    overlays.add(() => closed.push("selection"));
    overlays.closeAll();
    expect(overlays.closeLast()).toBe(false);
    overlays.add(() => closed.push("sheet"));
    expect([overlays.closeLast(), overlays.closeLast()]).toEqual([true, false]);
    expect(closed).toEqual(["selection", "sheet"]);
  });

  it("never follow the reader to another page", () => {
    const { overlays, closed } = stacked(["selection", "sheet"]);
    overlays.closeAll();
    expect(closed).toEqual(["sheet", "selection"]);
    expect(overlays.closeLast()).toBe(false);
  });
});
