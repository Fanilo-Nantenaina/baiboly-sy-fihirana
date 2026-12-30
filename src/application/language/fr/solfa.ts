import type { mg } from "../mg";

export const solfa: (typeof mg)["solfa"] = {
  key: (tone) => `Do = ${tone}`,
  tunes: "Airs",
  tune: (n) => `Air ${n}`,
  play: "Écouter",
  pause: "Mettre en pause",
  options: "Transposition, tempo, métronome et volume",
  transpose: "Transposition",
  tempo: "Tempo",
  beatsPerMinute: (n) => `${n} bpm`,
  metronome: "Métronome",
  metronomeDetail: "Bat les temps ; une mesure est comptée avant le chant.",
  ornaments: "Ornements",
  ornamentsDetail:
    "Des notes de passage animent les longues tenues, quand toutes les voix chantent.",
  volume: "Volume des voix",
  voiceVolume: (voice) => `Volume : ${voice}`,
  voices: "Voix mise en avant",
  voice: { D: "Déchant", S: "Soprano", A: "Alto", T: "Ténor", B: "Basse" },
  bar: (n) => `Mesure ${n}`,
};
