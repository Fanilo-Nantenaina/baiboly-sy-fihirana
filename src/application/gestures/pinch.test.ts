import { expect, it } from "vitest";
import { pinchedScale } from "./pinch";

it("follows the fingers by steps, within the limits of the settings", () => {
  expect(pinchedScale(1, 200, 250)).toBe(1.25);
  expect(pinchedScale(1, 200, 203)).toBe(1);
  expect(pinchedScale(1.5, 200, 900)).toBe(2.2);
  expect(pinchedScale(1, 200, 20)).toBe(0.8);
});
