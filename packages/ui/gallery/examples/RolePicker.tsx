import { type ComponentProps, useState } from "react";
import { Avatar, RolePicker } from "../../src";

export const about = { group: "Inputs", order: 9, height: 400, width: 760, floats: true } as const;

export const css = `
.list { width: 520px; margin: 0; padding: 0; list-style: none; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); }
.list li { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 0 8px 0 16px; border-bottom: 1px solid var(--border); }
.list li:last-child { border-bottom: 0; }
.list b { display: block; font-weight: 500; }
.list span span { font-size: 12px; color: var(--muted-foreground); }
`;
type Seat = ComponentProps<typeof RolePicker>["value"];
const people: [string, string, Seat][] = [
  ["Asha Raman", "asha@tiffin.example", "owner"],
  ["Meera Iyer", "meera@tiffin.example", "admin"],
  ["Ravi Menon", "ravi@tiffin.example", "editor"],
  ["Nila Das", "nila@lantern.example", "guest"],
];
function Example() {
  const [seats, setSeats] = useState(people.map((p) => p[2]));
  return (
    <div>
      <p className="cap">Press a role to see what each one can do. The owner's can't be changed here.</p>
      <ul className="list">
        {people.map(([name, mail], i) => (
          <li key={mail}>
            <Avatar name={name} size="md" />
            <span style={{ flex: 1 }}>
              <b>{name}</b>
              <span>{mail}</span>
            </span>
            <RolePicker
              label={`What ${name} is`}
              value={seats[i]!}
              disabled={i === 0}
              options={["admin", "editor", "viewer", "guest"]}
              onChange={(s) => setSeats(seats.map((x, k) => (k === i ? s : x)))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
export default Example;
