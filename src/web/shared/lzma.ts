/** Décodeur LZMA (format « alone »), tel que l’écrit la construction du site. */

const HEADER = 13;
const PROBABILITY_BITS = 11;
const EVEN = 1 << (PROBABILITY_BITS - 1);
const RENEWAL = 2 ** 24;
const STATES = 12;
const LITERAL_STATES = 7;
const MATCH_BASE = 2;
const DIRECT_BITS_FROM = 14;

type Probabilities = Uint16Array;

const even = (length: number): Probabilities => new Uint16Array(length).fill(EVEN);

interface Lengths {
  choice: Probabilities;
  low: Probabilities[];
  mid: Probabilities[];
  high: Probabilities;
}

const lengths = (): Lengths => ({
  choice: even(2),
  low: Array.from({ length: 16 }, () => even(8)),
  mid: Array.from({ length: 16 }, () => even(8)),
  high: even(256),
});

class RangeDecoder {
  private readonly input: Uint8Array;
  private range = 0xffffffff;
  private code: number;
  private position = HEADER + 5;

  constructor(input: Uint8Array) {
    this.input = input;
    this.code = new DataView(input.buffer, input.byteOffset).getUint32(HEADER + 1);
  }

  private renew() {
    if (this.range >= RENEWAL) return;
    this.range = (this.range << 8) >>> 0;
    this.code = ((this.code << 8) | this.input[this.position++]) >>> 0;
  }

  bit(probabilities: Probabilities, index: number): 0 | 1 {
    this.renew();
    const probability = probabilities[index];
    const bound = (this.range >>> PROBABILITY_BITS) * probability;
    if (this.code < bound) {
      this.range = bound;
      probabilities[index] = probability + ((2048 - probability) >> 5);
      return 0;
    }
    this.range -= bound;
    this.code -= bound;
    probabilities[index] = probability - (probability >> 5);
    return 1;
  }

  tree(probabilities: Probabilities, bits: number): number {
    let node = 1;
    for (let i = 0; i < bits; i++) node = (node << 1) | this.bit(probabilities, node);
    return node - (1 << bits);
  }

  reversed(probabilities: Probabilities, bits: number, offset = 0): number {
    let node = 1;
    let value = 0;
    for (let i = 0; i < bits; i++) {
      const bit = this.bit(probabilities, offset + node);
      node = (node << 1) | bit;
      value |= bit << i;
    }
    return value;
  }

  direct(bits: number): number {
    let value = 0;
    for (let i = 0; i < bits; i++) {
      this.renew();
      this.range >>>= 1;
      const bit = this.code >= this.range ? 1 : 0;
      if (bit) this.code -= this.range;
      value = value * 2 + bit;
    }
    return value;
  }

  length({ choice, low, mid, high }: Lengths, place: number): number {
    if (!this.bit(choice, 0)) return MATCH_BASE + this.tree(low[place], 3);
    if (!this.bit(choice, 1)) return MATCH_BASE + 8 + this.tree(mid[place], 3);
    return MATCH_BASE + 16 + this.tree(high, 8);
  }
}

export function unlzma(input: Uint8Array): Uint8Array<ArrayBuffer> {
  const literalContext = input[0] % 9;
  const packed = Math.floor(input[0] / 9);
  const literalMask = (1 << (packed % 5)) - 1;
  const placeMask = (1 << Math.floor(packed / 5)) - 1;
  const out = new Uint8Array(new DataView(input.buffer, input.byteOffset).getUint32(5, true));

  const range = new RangeDecoder(input);
  const literals = even(0x300 << (literalContext + (packed % 5)));
  const isMatch = even(STATES << 4);
  const isRepeat = even(STATES);
  const isRepeat0 = even(STATES);
  const isRepeat1 = even(STATES);
  const isRepeat2 = even(STATES);
  const isRepeat0Long = even(STATES << 4);
  const matchLengths = lengths();
  const repeatLengths = lengths();
  const slots = Array.from({ length: 4 }, () => even(64));
  const special = even(128);
  const aligned = even(16);
  let distances = [1, 1, 1, 1];
  let state = 0;

  const literal = (at: number) => {
    const before = at ? out[at - 1] : 0;
    const context = ((at & literalMask) << literalContext) + (before >> (8 - literalContext));
    const table = literals.subarray(0x300 * context);
    let symbol = 1;
    if (state >= LITERAL_STATES) {
      let expected = out[at - distances[0]];
      while (symbol < 0x100) {
        const hint = (expected >> 7) & 1;
        expected <<= 1;
        const bit = range.bit(table, ((1 + hint) << 8) + symbol);
        symbol = (symbol << 1) | bit;
        if (hint !== bit) break;
      }
    }
    while (symbol < 0x100) symbol = (symbol << 1) | range.bit(table, symbol);
    out[at] = symbol;
    state = state < 4 ? 0 : state < 10 ? state - 3 : state - 6;
  };

  const distance = (length: number) => {
    const slot = range.tree(slots[Math.min(length - MATCH_BASE, 3)], 6);
    if (slot < 4) return slot + 1;
    const bits = (slot >> 1) - 1;
    const start = (2 | (slot & 1)) * 2 ** bits;
    if (slot < DIRECT_BITS_FROM) return start + range.reversed(special, bits, start - slot) + 1;
    return start + range.direct(bits - 4) * 16 + range.reversed(aligned, 4) + 1;
  };

  const repeated = () => {
    if (!range.bit(isRepeat1, state)) return 1;
    return range.bit(isRepeat2, state) ? 3 : 2;
  };

  for (let at = 0; at < out.length;) {
    const place = at & placeMask;
    if (!range.bit(isMatch, (state << 4) + place)) {
      literal(at++);
      continue;
    }
    const afterLiteral = state < LITERAL_STATES;
    let length: number;
    if (!range.bit(isRepeat, state)) {
      length = range.length(matchLengths, place);
      state = afterLiteral ? 7 : 10;
      distances = [distance(length), ...distances.slice(0, 3)];
    } else if (!range.bit(isRepeat0, state)) {
      if (range.bit(isRepeat0Long, (state << 4) + place)) {
        length = range.length(repeatLengths, place);
        state = afterLiteral ? 8 : 11;
      } else {
        length = 1;
        state = afterLiteral ? 9 : 11;
      }
    } else {
      const [again] = distances.splice(repeated(), 1);
      distances.unshift(again);
      length = range.length(repeatLengths, place);
      state = afterLiteral ? 8 : 11;
    }
    for (const end = Math.min(at + length, out.length); at < end; at++)
      out[at] = out[at - distances[0]];
  }
  return out;
}
