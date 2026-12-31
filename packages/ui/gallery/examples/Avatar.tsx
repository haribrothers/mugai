import { Avatar, AvatarGroup } from "../../src";

export const about = { group: "Marks", order: 4, height: 290 } as const;

export const css = `
.nobody { width: 20px; height: 20px; border-radius: 50%; border: 1px dashed var(--input-hover); }
`;
const names = ["Asha Kumar", "Ravi Menon", "Meera Iyer"];
function Example() {
  return (
    <div className="col">
      <div>
        <p className="cap">Beside a name, and the ring that means nobody yet</p>
        <div className="row" style={{ gap: 20, fontSize: 14 }}>
          {names.map((n) => (
            <span key={n} className="row" style={{ gap: 8 }}>
              <Avatar name={n} size="xs" />
              {n}
            </span>
          ))}
          <span className="row" style={{ gap: 8 }}>
            <span className="nobody" />
            Nobody
          </span>
        </div>
      </div>
      <div>
        <p className="cap">20, 24, 32, 40 and 64</p>
        <div className="row">
          {(["xs", "sm", "md", "lg", "xl"] as const).map((s) => (
            <Avatar key={s} name="Meera Iyer" size={s} />
          ))}
        </div>
      </div>
      <div className="row" style={{ gap: 40, alignItems: "flex-start" }}>
        <div>
          <p className="cap">Who is here: online, away, offline</p>
          <div className="row">
            {names.map((n, i) => (
              <Avatar key={n} name={n} status={(["online", "away", "offline"] as const)[i]} />
            ))}
          </div>
        </div>
        <div>
          <p className="cap">People together</p>
          <AvatarGroup max={2}>
            {names.map((n) => (
              <Avatar key={n} name={n} />
            ))}
          </AvatarGroup>
        </div>
        <div>
          <p className="cap">A team is square, and no name shows a person</p>
          <div className="row">
            <Avatar name="Tiffin" shape="square" />
            <Avatar />
          </div>
        </div>
      </div>
    </div>
  );
}
export default Example;
