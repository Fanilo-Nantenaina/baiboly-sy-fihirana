import { useNavigation } from "../../application/navigation/store";
import { useUpdates } from "../../application/updates/store";
import { Icon } from "../atoms/Icon";
import { ListRow } from "../molecules/ListRow";

/** Annonce discrète, tant que la nouvelle version n’est pas installée. */
export function UpdateNotice() {
  const { go } = useNavigation();
  const { release } = useUpdates();
  return (
    release && (
      <ul className="list">
        <ListRow
          lead={<Icon name="update" />}
          title={`Misy kinova vaovao�: ${release.version}`}
          detail="Tsindrio hanavaozana ny app"
          onSelect={() => go({ tab: "menu", page: "update" })}
        />
      </ul>
    )
  );
}
