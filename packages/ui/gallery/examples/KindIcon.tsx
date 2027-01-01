import { ItemMark, KindIcon, KindMark } from "../../src";
import { list } from "../data";

export const about = { group: "Marks", order: 1, height: 350 } as const;

const kinds = [
  ["page", "Page"],
  ["canvas", "Canvas"],
  ["table", "Table"],
  ["pad", "Scratchpad"],
  ["issue", "Issue"],
  ["runbook", "Runbook"],
  ["secret", "Secret"],
  ["voice", "Voice note"],
  ["file", "File"],
  ["cards", "Study set"],
] as const;
function Example() {
  return (
    <div className="col">
      <div>
        <p className="cap">In a menu or a list, drawn the way the style in use draws kinds</p>
        <div className="row" style={{ gap: "12px 20px" }}>
          {kinds.map(([k, name]) => (
            <span key={k} className="row" style={{ gap: 8, fontSize: 14 }}>
              <KindIcon type={k} />
              {name}
            </span>
          ))}
        </div>
      </div>
      <div>
        <p className="cap">As a tile, the same in every style</p>
        <div className="row">
          {kinds.map(([k]) => (
            <KindMark key={k} type={k} size={36} />
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          {kinds.map(([k]) => (
            <KindMark key={k} type={k} size={24} />
          ))}
        </div>
      </div>
      <div>
        <p className="cap">In front of a name: the item's own icon, or its kind until it has one</p>
        <div className="row" style={{ gap: "12px 20px" }}>
          {list("arch", "retries", "costs", "doors", "webhook", "voice", "cache").map((item) => (
            <span key={item.id} className="row" style={{ gap: 8, fontSize: 14 }}>
              <ItemMark item={item} size={18} />
              {item.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
export default Example;
