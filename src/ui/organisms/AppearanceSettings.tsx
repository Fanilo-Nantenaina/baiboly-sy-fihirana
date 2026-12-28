import { useWords } from "../../application/language/store";
import { PALETTES } from "../../application/appearance/palettes";
import { originOf } from "../../application/appearance/reveal";
import type { ColorMode } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { Swatch } from "../atoms/Swatch";
import { Switch } from "../atoms/Switch";
import { SegmentedControl, segmentsOf } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

const MODES: ColorMode[] = ["light", "dark", "system"];

export function AppearanceSettings() {
  const { appearance: words } = useWords();
  const { settings, update } = useSettings();
  const { appearance } = settings;
  return (
    <section className="settings-group">
      <Heading level={3}>{words.title}</Heading>
      <SegmentedControl
        label={words.mode}
        segments={segmentsOf(MODES, words.modes)}
        value={appearance.mode}
        onChange={(mode, element) => update({ appearance: { mode } }, originOf(element))}
      />
      <div className="swatches" role="group" aria-label={words.colors}>
        {PALETTES.map((palette) => (
          <Swatch
            key={palette.id}
            label={words.palettes[palette.id]}
            light={palette.light}
            dark={palette.dark}
            warm={palette.warm.light}
            selected={palette.id === appearance.palette}
            onSelect={(element) =>
              update({ appearance: { palette: palette.id } }, originOf(element))
            }
          />
        ))}
      </div>
      <SettingRow title={words.black} detail={words.blackDetail}>
        <Switch
          label={words.black}
          checked={appearance.trueBlack}
          onChange={(trueBlack) => update({ appearance: { trueBlack } })}
        />
      </SettingRow>
      <SettingRow title={words.contrast} detail={words.contrastDetail}>
        <Switch
          label={words.contrast}
          checked={appearance.highContrast}
          onChange={(highContrast) => update({ appearance: { highContrast } })}
        />
      </SettingRow>
      <SettingRow title={words.stillness} detail={words.stillnessDetail}>
        <Switch
          label={words.stillness}
          checked={settings.reducedMotion}
          onChange={(reducedMotion) => update({ reducedMotion })}
        />
      </SettingRow>
    </section>
  );
}
