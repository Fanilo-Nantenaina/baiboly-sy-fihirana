import type { mg } from "../mg";

export const solfa: (typeof mg)["solfa"] = {
  key: (tone) => `Doh is ${tone}`,
  tunes: "Tunes",
  tune: (n) => `Tune ${n}`,
  play: "Listen",
  pause: "Pause",
  options: "Transpose, tempo, metronome and volume",
  transpose: "Transpose",
  tempo: "Tempo",
  beatsPerMinute: (n) => `${n} bpm`,
  metronome: "Metronome",
  metronomeDetail: "Beats time, after one bar counted in.",
  ornaments: "Ornaments",
  ornamentsDetail: "Passing notes fill the long held notes, when all voices sing.",
  volume: "Voice volume",
  voiceVolume: (voice) => `Volume: ${voice}`,
  voices: "Voice to bring out",
  voice: { D: "Descant", S: "Soprano", A: "Alto", T: "Tenor", B: "Bass" },
  bar: (n) => `Bar ${n}`,
};
