import { SecretMark } from "../../src";
import { items } from "../data";

export const about = { group: "Marks", order: 7, height: 420 } as const;

export const css = `
.kinds { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px 16px; font-size: 14px; }
.kinds > span { display: flex; align-items: center; gap: 10px; }
`;
const groups = [
  [
    "Everyday",
    [
      ["login", "Login"],
      ["card", "Card"],
      ["bank", "Bank account"],
      ["code", "Door or PIN code"],
      ["wifi", "Wi-Fi"],
      ["membership", "Membership"],
      ["note", "Secure note"],
      ["custom", "Something else"],
    ],
  ],
  [
    "Papers",
    [
      ["identity", "Identity"],
      ["passport", "Passport"],
      ["driving", "Driving licence"],
    ],
  ],
  [
    "Building",
    [
      ["key", "API key"],
      ["env", "Environment file"],
      ["ssh", "SSH key"],
      ["database", "Database"],
      ["licence", "Software licence"],
      ["recovery", "Recovery codes"],
    ],
  ],
] as const;
function Example() {
  const doors = items.doors;
  return (
    <div className="col">
      {groups.map(([name, kinds]) => (
        <div key={name}>
          <p className="cap">{name}</p>
          <div className="kinds">
            {kinds.map(([k, says]) => (
              <span key={k}>
                <SecretMark kind={k} size={26} />
                {says}
              </span>
            ))}
          </div>
        </div>
      ))}
      <div>
        <p className="cap">An entry with an icon of its own, at 32 in the list and 48 in the entry</p>
        <div className="row">
          {[32, 48].map((n) => (
            <SecretMark key={n} kind="code" icon={doors.icon} size={n} />
          ))}
          <span style={{ fontSize: 14 }}>{doors.name}</span>
        </div>
      </div>
    </div>
  );
}
export default Example;
