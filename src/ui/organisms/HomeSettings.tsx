import { useWords } from "../../application/language/store";
import { glide } from "../../application/appearance/reveal";
import { useChurch } from "../../application/church/store";
import { openingTab, tabsOf } from "../../application/navigation/tabs";
import { moveBlock, orderedBlocks, showBlock } from "../../application/settings/home";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { Switch } from "../atoms/Switch";
import { EditableRow } from "../molecules/EditableRow";
import { SegmentedControl, segmentsOf } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

/** Ce que montre l’accueil, dans quel ordre, et l’onglet d’ouverture. */
export function HomeSettings() {
  const {
    homeSettings: words,
    home: { blocks: names },
    tabs,
  } = useWords();
  const { settings, update } = useSettings();
  const { profile } = useChurch();
  const { home, start } = settings;
  const blocks = orderedBlocks(home).filter((block) => block !== "devotion" || profile.devotion);
  return (
    <section className="settings-group">
      <Heading level={3}>{words.title}</Heading>
      <SettingRow title={words.resume} detail={words.resumeDetail}>
        <Switch
          label={words.resume}
          checked={start === "last"}
          onChange={(resume) => update({ start: resume ? "last" : "ask" })}
        />
      </SettingRow>
      {start !== "last" && (
        <SettingRow title={words.first} detail={words.firstDetail} stacked>
          <SegmentedControl
            label={words.first}
            segments={segmentsOf(tabsOf(profile), tabs)}
            value={openingTab(start, profile)}
            onChange={(tab) => update({ start: tab })}
          />
        </SettingRow>
      )}
      <SettingRow title={words.blocks} detail={words.blocksDetail} stacked>
        <ul className="list">
          {blocks.map((block, index) => (
            <EditableRow
              key={block}
              id={block}
              label={names[block]}
              first={index === 0}
              last={index === blocks.length - 1}
              onShift={(step) =>
                glide(() => update({ home: moveBlock(home, block, step, blocks) }))
              }
            >
              <Switch
                label={names[block]}
                checked={!home.hidden.includes(block)}
                onChange={(shown) => update({ home: showBlock(home, block, shown) })}
              />
            </EditableRow>
          ))}
        </ul>
      </SettingRow>
    </section>
  );
}
