import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Arrival, complete, Gone } from "./download";

const content = Uint8Array.from({ length: 5000 }, (_, i) => (i * 31) & 0xff);
const mark = createHash("sha256").update(content).digest("hex").slice(0, 10);
const file = { url: `https://site/soratra.${mark}.bin`, size: content.length };

/** Donne `upTo` octets, puis coupe. */
function broken(from: number, upTo: number, status: number): Response {
  let sent = false;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent) return controller.error(new Error("coupure"));
      sent = true;
      controller.enqueue(content.slice(from, upTo));
    },
  });
  return new Response(body, { status });
}

function answers(...responses: (() => Response)[]) {
  const asked: (string | null)[] = [];
  vi.stubGlobal("fetch", (_: string, { headers }: RequestInit) => {
    asked.push(new Headers(headers).get("Range"));
    return Promise.resolve(responses.shift()!());
  });
  return asked;
}

async function arrive(reception = {}, arrival = new Arrival(file)) {
  let pending = true;
  const done = complete(arrival, reception).finally(() => (pending = false));
  done.catch(() => {});
  while (pending) {
    await vi.runAllTimersAsync();
    await new Promise((resolve) => setImmediate(resolve));
  }
  return { arrival, done: await done };
}

describe("complete", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("addEventListener", () => {});
    vi.stubGlobal("removeEventListener", () => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("resumes where the connection dropped", async () => {
    const asked = answers(
      () => broken(0, 1200, 200),
      () => broken(1200, 3000, 206),
      () => new Response(content.slice(3000), { status: 206 }),
    );
    const progress: number[] = [];
    const { arrival, done } = await arrive({ onProgress: (n: number) => progress.push(n) });
    expect(done).toBe(true);
    expect(arrival.bytes).toEqual(content);
    expect(asked).toEqual([null, "bytes=1200-", "bytes=3000-"]);
    expect(progress).toEqual([1200, 3000, 5000]);
  });

  it("starts again when the server ignores the range or answers something else", async () => {
    answers(
      () => broken(0, 1200, 200),
      () => new Response("<html>Midira aloha</html>".padEnd(6000)),
      () => new Response("x".repeat(5000)),
      () => new Response(content),
    );
    const { arrival, done } = await arrive();
    expect(done).toBe(true);
    expect(arrival.bytes).toEqual(content);
  });

  it("asks for nothing more once every byte is there", async () => {
    const asked = answers();
    const arrival = new Arrival(file);
    arrival.append(content);
    expect((await arrive({}, arrival)).done).toBe(true);
    expect(asked).toEqual([]);
  });

  it("does not insist on a file the site no longer has", async () => {
    answers(() => new Response(null, { status: 404 }));
    await expect(arrive()).rejects.toThrow(Gone);
  });
});
