import { glide } from "../../application/appearance/reveal";
import { useChurch } from "../../application/church/store";
import { openingTab, tabsOf } from "../../application/navigation/tabs";
import {
  moveBlock,
  orderedBlocks,
  showBlock,
  type HomeBlock,
} from "../../application/settings/home";
import { useSettings } from "../../application/settings/store";
import { Heading } from "../atoms/Heading";
import { Switch } from "../atoms/Switch";
import { EditableRow } from "../molecules/EditableRow";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

const BLOCKS: Record<HomeBlock, string> = {
  sunday: "Alahady ho avy",
  verse: "Andinin-teny androany",
  moments: "Hira mety amin’izao",
  plan: "Drafitra famakiana",
  favorites: "Ankafiziko",
  collections: "Lisitra",
  annotations: "Marika sy naoty",
  history: "Vao novakina",
};

/** Ce que montre l’accueil, dans quel ordre, et l’onglet d’ouverture. */
export function HomeSettings() {
  const { settings, update } = useSettings();
  const { profile } = useChurch();
  const { home, start } = settings;
  const blocks = orderedBlocks(home);
  return (
    <section className="settings-group">
      <Heading level={3}>Fandraisana</Heading>
      <SettingRow title="Toerana farany" detail="Misokatra eo amin’ny pejy nilaozana ny app">
        <Switch
          label="Toerana farany"
          checked={start === "last"}
          onChange={(resume) => update({ start: resume ? "last" : "ask" })}
        />
      </SettingRow>
      {start !== "last" && (
        <SettingRow
          title="Sokafana voalohany"
          detail="Ny pejy hita rehefa misokatra ny app"
          stacked
        >
          <SegmentedControl
            label="Sokafana voalohany"
            segments={tabsOf(profile).map(({ tab, label }) => ({ value: tab, label }))}
            value={openingTab(start, profile)}
            onChange={(tab) => update({ start: tab })}
          />
        </SettingRow>
      )}
      <SettingRow
        title="Ao amin’ny « Hitady »"
        detail="Fidina izay hiseho sy ny filaharany"
        stacked
      >
        <ul className="list">
          {blocks.map((block, index) => (
            <EditableRow
              key={block}
              id={block}
              label={BLOCKS[block]}
              first={index === 0}
              last={index === blocks.length - 1}
              onShift={(step) => glide(() => update({ home: moveBlock(home, block, step) }))}
            >
              <Switch
                label={BLOCKS[block]}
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
