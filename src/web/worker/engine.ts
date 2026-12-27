/** Le moteur Rust, derrière sa frontière d’octets : voir `crates/fihirana-web/src/abi.rs`. */

import { failureOf, type PlainFailure } from "../../domain/failure";

const PREFIX = 4;

interface Exports {
  memory: WebAssembly.Memory;
  reserve(length: number): number;
  release(start: number, length: number): void;
  open(base: number, baseLength: number, kept: number, keptLength: number): number;
  load(name: number, nameLength: number, part: number, partLength: number): number;
  ask(question: number, length: number): number;
  restore(kept: number, length: number): number;
  written(): number;
}

export type Answer =
  | { value: unknown; changed: boolean }
  | { needed: string[]; useful: string[] }
  | { error: PlainFailure };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export class Engine {
  private readonly rust: Exports;

  private constructor(instance: WebAssembly.Instance) {
    this.rust = instance.exports as unknown as Exports;
  }

  static async start(module: Response | ArrayBuffer): Promise<Engine> {
    const bytes = module instanceof ArrayBuffer ? module : await module.arrayBuffer();
    return new Engine((await WebAssembly.instantiate(bytes, {})).instance);
  }

  open(base: Uint8Array, kept: string) {
    this.outcome(this.rust.open(...this.put(base), ...this.put(encoder.encode(kept))));
  }

  load(name: string, part: Uint8Array) {
    this.outcome(this.rust.load(...this.put(encoder.encode(name)), ...this.put(part)));
  }

  restore(kept: string) {
    this.outcome(this.rust.restore(...this.put(encoder.encode(kept))));
  }

  written(): string {
    return this.take(this.rust.written());
  }

  ask(command: string, args: Record<string, unknown>, without: string[]): Answer {
    const now = Math.floor(Date.now() / 1000);
    const question = encoder.encode(JSON.stringify({ command, args, without, now }));
    return JSON.parse(this.take(this.rust.ask(...this.put(question)))) as Answer;
  }

  private put(bytes: Uint8Array): [number, number] {
    const start = this.rust.reserve(bytes.length);
    new Uint8Array(this.rust.memory.buffer, start, bytes.length).set(bytes);
    return [start, bytes.length];
  }

  private take(start: number): string {
    const { buffer } = this.rust.memory;
    const length = new DataView(buffer).getUint32(start, true);
    const text = decoder.decode(new Uint8Array(buffer, start + PREFIX, length));
    this.rust.release(start, PREFIX + length);
    return text;
  }

  private outcome(start: number) {
    const { error } = JSON.parse(this.take(start)) as { error?: PlainFailure };
    if (error) throw failureOf(error);
  }
}
