import { expect, it, vi } from "vitest";
import { takeTurn } from "./turn";

it("arrête l’air en cours quand un autre commence, jamais celui qui repart", () => {
  const [first, second] = [vi.fn(), vi.fn()];
  takeTurn(first);
  takeTurn(first);
  expect(first).not.toHaveBeenCalled();
  takeTurn(second);
  expect(first).toHaveBeenCalledOnce();
  expect(second).not.toHaveBeenCalled();
  takeTurn(first);
  expect(second).toHaveBeenCalledOnce();
});
