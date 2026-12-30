import { useState } from "react";
import type { Playback } from "../../application/solfa/usePlayback";
import { useWords } from "../../application/language/store";
import { pacesOf } from "../../domain/solfa/pace";
import { toneName, toneOf } from "../../domain/solfa/pitch";
import type { Volumes } from "../../domain/solfa/mix";
import { voicesOf, type Tune, type Voice } from "../../domain/solfa/score";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Switch } from "../atoms/Switch";
import { RangeField } from "./RangeField";
import { SettingRow } from "./SettingRow";
import { VoiceVolumes } from "./VoiceVolumes";

export interface SolfaChoices {
  /** Demi-tons ajoutés à la tonalité écrite. */
  shift: number;
  /** Part de l’allure indiquée : 1 la garde. */
  pace: number;
  /** Voix à voir et à entendre au-dessus des autres. */
  voice: Voice | "all";
  volumes: Volumes;
  metronome: boolean;
  /** Des notes de passage dans les longues tenues, quand toutes les voix chantent. */
  ornaments: boolean;
}

interface SolfaPlayerProps {
  tune: Tune;
  /** Une seule voix : rien à mettre en avant. */
  solo: boolean;
  playback: Playback;
  choices: SolfaChoices;
  onChange: (choices: Partial<SolfaChoices>) => void;
}

const HALF_OCTAVE = 6;
/** Le tempo de l’auteur reste au milieu du curseur. */
const SLOWEST = 0.5;
const FASTEST = 1.5;
/** Au-delà, les boutons des voix ne tiennent plus sur la ligne d’un téléphone. */
const USUAL_VOICES = 4;
const signed = (value: number) => (value > 0 ? `+${value}` : String(value).replace("-", "−"));

/** Écoute, tonalité et voix ; reste en vue pendant que la partition défile. */
export function SolfaPlayer({ tune, solo, playback, choices, onChange }: SolfaPlayerProps) {
  const { solfa: words } = useWords();
  const [open, setOpen] = useState(false);
  const { shift, pace, voice, volumes, metronome, ornaments } = choices;
  const written = pacesOf(tune)[0];
  const present = voicesOf(tune);
  return (
    <div className="solfa-player" data-playing={playback.playing}>
      <div className="solfa-player__row" data-many={present.length > USUAL_VOICES}>
        <Button
          className="solfa-player__play"
          aria-label={playback.playing ? words.pause : words.play}
          onClick={playback.toggle}
        >
          <Icon name={playback.playing ? "pause" : "play"} />
        </Button>
        <button
          type="button"
          className="solfa-player__about"
          aria-expanded={open}
          title={words.options}
          onClick={() => setOpen(!open)}
        >
          <strong>{words.key(toneName(toneOf(tune.key) + shift))}</strong>
          <span>
            {tune.time}
            <Icon name="down" />
          </span>
        </button>
        {!solo && (
          <div className="solfa-player__voices" role="group" aria-label={words.voices}>
            {present.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={words.voice[name]}
                aria-pressed={name === voice}
                onClick={() => onChange({ voice: name === voice ? "all" : name })}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      {open && (
        <div className="solfa-player__options">
          <span>{words.transpose}</span>
          <RangeField
            label={words.transpose}
            value={shift}
            min={-HALF_OCTAVE}
            max={HALF_OCTAVE}
            step={1}
            format={signed}
            onChange={(next) => onChange({ shift: next })}
          />
          <span>{words.tempo}</span>
          <RangeField
            label={words.tempo}
            value={Math.round(written * pace)}
            min={Math.round(written * SLOWEST)}
            max={Math.round(written * FASTEST)}
            step={1}
            format={words.beatsPerMinute}
            onChange={(next) => onChange({ pace: next / written })}
          />
          <SettingRow title={words.metronome} detail={words.metronomeDetail}>
            <Switch
              label={words.metronome}
              checked={metronome}
              onChange={(next) => onChange({ metronome: next })}
            />
          </SettingRow>
          {!solo && tune.frame && (
            <SettingRow title={words.ornaments} detail={words.ornamentsDetail}>
              <Switch
                label={words.ornaments}
                checked={ornaments}
                onChange={(next) => onChange({ ornaments: next })}
              />
            </SettingRow>
          )}
          {!solo && (
            <>
              <span>{words.volume}</span>
              <VoiceVolumes
                voices={present}
                volumes={volumes}
                onChange={(next) => onChange({ volumes: next })}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
