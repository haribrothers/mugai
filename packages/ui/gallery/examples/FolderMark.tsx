import { FolderMark } from "../../src";
import { folders } from "../data";

export const about = { group: "Marks", order: 5, height: 220 } as const;

const colours = ["green", "marigold", "blue", "pink", "violet", "grey"];
function Example() {
  return (
    <div className="col">
      <div>
        <p className="cap">Six colours, closed and open</p>
        <div className="row">
          {colours.map((c) => (
            <FolderMark key={c} color={c} size={28} />
          ))}
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          {colours.map((c) => (
            <FolderMark key={c} color={c} size={28} open />
          ))}
        </div>
      </div>
      <div>
        <p className="cap">Beside a name. The last one has an icon of its own</p>
        <div className="row" style={{ gap: 20, fontSize: 14 }}>
          {folders.map((f, i) => (
            <span key={f.id} className="row" style={{ gap: 8 }}>
              <FolderMark color={f.color} open={i === 0} />
              {f.name}
            </span>
          ))}
          <span className="row" style={{ gap: 8 }}>
            <FolderMark icon="💰" />
            Money
          </span>
        </div>
      </div>
    </div>
  );
}
export default Example;
