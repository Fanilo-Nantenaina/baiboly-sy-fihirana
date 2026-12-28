import { CONTENT_LANGUAGE } from "../../domain/language";
import { useWords } from "../../application/language/store";
import { TEXT_LIMITS, type FontFamily, type TextAlign } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { ChoiceCards, type Choice } from "../molecules/ChoiceCards";
import { RangeField } from "../molecules/RangeField";
import { SegmentedControl, segmentsOf } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

const FAMILIES: FontFamily[] = ["serif", "sans", "readable"];

/** Un verset de la Bible lue, pour juger des réglages. */
const VERSE =
  "Fa toy izao no nitiavan’Andriamanitra izao tontolo izao : nomeny ny Zanani-lahy Tokana…";

const sample = (align: TextAlign) => (
  <span className="align-sample" style={{ textAlign: align }} lang={CONTENT_LANGUAGE}>
    {VERSE}
  </span>
);

const ALIGNS = [
  { value: "start", icon: "alignStart" },
  { value: "justify", icon: "alignJustify" },
] as const;

export function TextSettings() {
  const { textSettings: words, reader, units } = useWords();
  const { settings, update } = useSettings();
  const { text } = settings;
  return (
    <section className="settings-group">
      <Heading level={3}>{reader.text}</Heading>
      <p className="text-preview" lang={CONTENT_LANGUAGE}>
        <sup className="verse__number">16</sup>
        {VERSE}
      </p>
      <SettingRow title={reader.size} stacked>
        <RangeField
          label={reader.textSize}
          value={text.scale}
          {...TEXT_LIMITS.scale}
          format={units.percent}
          onChange={(scale) => update({ text: { scale } })}
        />
      </SettingRow>
      <SettingRow title={reader.lineSpacing} stacked>
        <RangeField
          label={reader.lineSpacing}
          value={text.lineHeight}
          {...TEXT_LIMITS.lineHeight}
          format={units.ratio}
          onChange={(lineHeight) => update({ text: { lineHeight } })}
        />
      </SettingRow>
      <SettingRow title={words.font} stacked>
        <SegmentedControl
          label={words.font}
          segments={segmentsOf(FAMILIES, words.fonts)}
          value={text.family}
          onChange={(family) => update({ text: { family } })}
        />
      </SettingRow>
      <SettingRow title={words.layout} stacked>
        <ChoiceCards
          label={words.layout}
          choices={ALIGNS.map(({ value, icon }): Choice<TextAlign> => ({
            value,
            icon,
            title: words.layouts[value],
            detail: sample(value),
          }))}
          value={text.align}
          onChange={(align) => update({ text: { align } })}
        />
      </SettingRow>
    </section>
  );
}
