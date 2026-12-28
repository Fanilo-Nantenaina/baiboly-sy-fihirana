import { useWords } from "../../application/language/store";
import type { Volumes } from "../../domain/solfa/mix";
import type { Voice } from "../../domain/solfa/score";

interface VoiceVolumesProps {
  voices: Voice[];
  volumes: Volumes;
  onChange: (volumes: Volumes) => void;
}

const STEP = 0.05;

/** Une petite console : un curseur par voix. */
export function VoiceVolumes({ voices, volumes, onChange }: VoiceVolumesProps) {
  const { solfa: words, units } = useWords();
  return (
    <div className="voice-volumes" role="group" aria-label={words.volume}>
      {voices.map((voice) => (
        <label key={voice} title={words.voice[voice]}>
          <b>{voice}</b>
          <input
            type="range"
            aria-label={words.voiceVolume(words.voice[voice])}
            min={0}
            max={1}
            step={STEP}
            value={volumes[voice]}
            onChange={(event) => onChange({ ...volumes, [voice]: Number(event.target.value) })}
          />
          <output>{units.percent(volumes[voice])}</output>
        </label>
      ))}
    </div>
  );
}
