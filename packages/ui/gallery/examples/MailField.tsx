import { useState } from "react";
import { MailField } from "../../src";

export const about = { group: "Inputs", order: 4, height: 330, width: 900 } as const;

export const css = `
.two { display: grid; grid-template-columns: 400px 400px; gap: 40px; align-items: start; }
`;
const here: Record<string, string> = {
  "ravi@tiffin.example": "Ravi Menon is already here",
  "meera@tiffin.example": "Meera Iyer is already here",
};
function Mails({ first = [] }: { first?: string[] }) {
  const [value, setValue] = useState(first);
  return <MailField label="Email addresses" value={value} onChange={setValue} taken={(mail) => here[mail]} />;
}
export default function Example() {
  return (
    <div className="two">
      <div>
        <p className="cap">Each address becomes a chip</p>
        <Mails first={["devi@tiffin.example", "arun@tiffin.example"]} />
      </div>
      <div>
        <p className="cap">One is here already, and one isn't an address</p>
        <Mails first={["devi@tiffin.example", "ravi@tiffin.example", "kavya@tiffin"]} />
      </div>
      <div>
        <p className="cap">Empty. Paste a whole list to try it</p>
        <Mails />
      </div>
    </div>
  );
}
