import { TEXT_LIMITS, type FontFamily, type TextAlign } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { ChoiceCards, type Choice } from "../molecules/ChoiceCards";
import { RangeField } from "../molecules/RangeField";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

const FAMILIES: { value: FontFamily; label: string }[] = [
  { value: "serif", label: "Serif" },
  { value: "sans", label: "Sans" },
  { value: "readable", label: "Mora vakiana" },
];

const sample = (align: TextAlign) => (
  <span className="align-sample" style={{ textAlign: align }}>
    Fa toy izao no nitiavan’Andriamanitra izao tontolo izao : nomeny ny Zanani-lahy Tokana…
  </span>
);

const ALIGNS: Choice<TextAlign>[] = [
  { value: "start", icon: "alignStart", title: "Ankavia", detail: sample("start") },
  { value: "justify", icon: "alignJustify", title: "Mitovy sisiny", detail: sample("justify") },
];

const percent = (value: number) => `${Math.round(value * 100)} %`;

export function TextSettings() {
  const { settings, update } = useSettings();
  const { text } = settings;
  return (
    <section className="settings-group">
      <Heading level={3}>Soratra</Heading>
      <p className="text-preview">
        <sup className="verse__number">16</sup>Fa toy izao no nitiavan’Andriamanitra izao tontolo
        izao : nomeny ny Zanani-lahy Tokana…
      </p>
      <SettingRow title="Habe" stacked>
        <RangeField
          label="Haben’ny soratra"
          value={text.scale}
          {...TEXT_LIMITS.scale}
          format={percent}
          onChange={(scale) => update({ text: { scale } })}
        />
      </SettingRow>
      <SettingRow title="Elanelan’ny andalana" stacked>
        <RangeField
          label="Elanelan’ny andalana"
          value={text.lineHeight}
          {...TEXT_LIMITS.lineHeight}
          format={(value) => value.toFixed(2)}
          onChange={(lineHeight) => update({ text: { lineHeight } })}
        />
      </SettingRow>
      <SettingRow title="Endriky ny soratra" stacked>
        <SegmentedControl
          label="Endriky ny soratra"
          segments={FAMILIES}
          value={text.family}
          onChange={(family) => update({ text: { family } })}
        />
      </SettingRow>
      <SettingRow title="Fandaharana" stacked>
        <ChoiceCards
          label="Fandaharana"
          choices={ALIGNS}
          value={text.align}
          onChange={(align) => update({ text: { align } })}
        />
      </SettingRow>
    </section>
  );
}
