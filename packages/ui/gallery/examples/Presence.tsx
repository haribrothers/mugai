import { useState } from "react";
import { Button, Following, PersonCursor, Presence } from "../../src";
import { people } from "../people";

export const about = { group: "Working together", order: 2, height: 340, width: 760 } as const;

export const css = `
.page { position: relative; width: 680px; height: 260px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--background); }
.bar { display: flex; align-items: center; justify-content: flex-end; height: 48px; padding: 0 8px; border-bottom: 1px solid var(--border); }
.text { margin: 0; padding: 20px 28px; max-width: 60ch; line-height: 1.6; }
.mark { background: color-mix(in oklab, var(--cv-violet-line) 24%, transparent); }
`;
const others = [people.ravi, people.meera];
export default function Example() {
  const [follow, setFollow] = useState<string | undefined>("meera");
  return (
    <div>
      <p className="cap">Press a face to see what they see. Escape stops it.</p>
      <div className="page">
        <div className="bar">
          <Presence live people={others} writing="ravi" follow={follow} onFollow={setFollow} />
          <Button size="sm" variant="secondary">
            Share
          </Button>
        </div>
        <p className="text">
          About one card payment in twenty fails the first time, and{" "}
          <span className="mark">
            two thirds
            <PersonCursor person={people.meera} />
          </span>{" "}
          of those succeed on a second try. If the bank says nothing for 8 seconds, we tell the customer
          <PersonCursor person={people.ravi} />
        </p>
        <Following person={others.find((p) => p.id === follow)} onStop={() => setFollow(undefined)} />
      </div>
    </div>
  );
}
