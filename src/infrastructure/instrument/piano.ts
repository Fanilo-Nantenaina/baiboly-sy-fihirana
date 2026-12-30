/** Des cordes frappées : le « Salamander Grand Piano » d’Alexander Holm (CC BY 3.0), une note enregistrée sur trois. */

/** Chaque fichier porte le rang de sa note au clavier. */
const FILES = import.meta.glob<string>("./strings/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});
const RATE = 44_100;
const CONCERT_A = { rank: 69, hertz: 440 };
const OCTAVE = 12;
/** Le fichier commence par un silence : la corde part quand elle dépasse cette part de sa force. */
const HEARD = 0.02;
const BEFORE_HEARD = 0.002;
/** Secondes : l’enregistrement, coupé, s’efface avant de finir. */
const FADE = 1.2;

interface Recorded {
  rank: number;
  sound: AudioBuffer;
  /** Secondes de silence avant la frappe. */
  silence: number;
}

function silenceOf(sound: AudioBuffer): number {
  const samples = sound.getChannelData(0);
  const top = samples.reduce((most, it) => Math.max(most, Math.abs(it)), 0);
  const heard = samples.findIndex((it) => Math.abs(it) > top * HEARD);
  return Math.max(0, heard / sound.sampleRate - BEFORE_HEARD);
}

function faded(sound: AudioBuffer): AudioBuffer {
  const length = Math.round(FADE * sound.sampleRate);
  for (let side = 0; side < sound.numberOfChannels; side++) {
    const samples = sound.getChannelData(side);
    for (let left = 0; left < length; left++) samples[samples.length - 1 - left] *= left / length;
  }
  return sound;
}

async function recorded([path, url]: [string, string]): Promise<Recorded> {
  const file = await (await fetch(url)).arrayBuffer();
  const sound = faded(await new OfflineAudioContext(1, 1, RATE).decodeAudioData(file));
  return { rank: Number(path.match(/\d+/)![0]), sound, silence: silenceOf(sound) };
}

let strings: Recorded[] = [];
let loading: Promise<void> | undefined;

/** Une trentaine de Mo une fois déployé : à demander quand la musique part, pas avant. */
export function preparePiano(): Promise<void> {
  loading ??= Promise.all(Object.entries(FILES).map(recorded)).then(
    (all) => void (strings = all),
    (error) => {
      loading = undefined;
      throw error;
    },
  );
  return loading;
}

export interface Struck {
  source: AudioBufferSourceNode;
  /** Où commencer dans l’enregistrement. */
  offset: number;
}

/** La corde la plus proche de cette note, tendue à sa hauteur. */
export function struck(context: BaseAudioContext, frequency: number): Struck | undefined {
  if (!strings.length) return;
  const rank = CONCERT_A.rank + OCTAVE * Math.log2(frequency / CONCERT_A.hertz);
  const near = strings.reduce((best, it) =>
    Math.abs(it.rank - rank) < Math.abs(best.rank - rank) ? it : best,
  );
  const playbackRate = 2 ** ((rank - near.rank) / OCTAVE);
  return {
    source: new AudioBufferSourceNode(context, { buffer: near.sound, playbackRate }),
    offset: near.silence,
  };
}
