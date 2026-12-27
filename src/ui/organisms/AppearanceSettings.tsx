import { DEVICE_NAME } from "../../application/deviceName";
import { PALETTES } from "../../application/appearance/palettes";
import { originOf } from "../../application/appearance/reveal";
import type { ColorMode } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { Swatch } from "../atoms/Swatch";
import { Switch } from "../atoms/Switch";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

const MODES: { value: ColorMode; label: string }[] = [
  { value: "light", label: "Mazava" },
  { value: "dark", label: "Maizina" },
  { value: "system", label: `Araka ny ${DEVICE_NAME}` },
];

export function AppearanceSettings() {
  const { settings, update } = useSettings();
  const { appearance } = settings;
  return (
    <section className="settings-group">
      <Heading level={3}>Endrika</Heading>
      <SegmentedControl
        label="Loko fototra"
        segments={MODES}
        value={appearance.mode}
        onChange={(mode, element) => update({ appearance: { mode } }, originOf(element))}
      />
      <div className="swatches" role="group" aria-label="Lokon’ny endrika">
        {PALETTES.map((palette) => (
          <Swatch
            key={palette.id}
            label={palette.label}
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
      <SettingRow title="Mainty tanteraka" detail="Ho an’ny efijery OLED, amin’ny loko maizina">
        <Switch
          label="Mainty tanteraka"
          checked={appearance.trueBlack}
          onChange={(trueBlack) => update({ appearance: { trueBlack } })}
        />
      </SettingRow>
      <SettingRow title="Fifanoherana mafy" detail="Soratra sy loko mazava kokoa">
        <Switch
          label="Fifanoherana mafy"
          checked={appearance.highContrast}
          onChange={(highContrast) => update({ appearance: { highContrast } })}
        />
      </SettingRow>
      <SettingRow title="Fihetsehana voafetra" detail="Esorina ny fiovana mihetsika">
        <Switch
          label="Fihetsehana voafetra"
          checked={settings.reducedMotion}
          onChange={(reducedMotion) => update({ reducedMotion })}
        />
      </SettingRow>
    </section>
  );
}
