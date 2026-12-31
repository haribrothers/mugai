import { Search } from "lucide-react";
import { useState } from "react";
import { Input, Kbd } from "../../src";

export const about = { group: "Inputs", order: 1, height: 315 } as const;

export const css = `
.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-5) var(--space-8); }
.field { display: grid; align-content: start; gap: var(--space-1\\.5); }
.field > b { font-weight: 500; }
.field > small { font-size: calc(var(--ui) - 1px); color: var(--muted-foreground); }
.field > small.bad { color: var(--danger-text); }
`;
function Example() {
  const [q, setQ] = useState("sam"),
    [at, setAt] = useState("tiffin.example/orders"),
    bad = !at.startsWith("https://");
  return (
    <div className="fields">
      <label className="field">
        <b>What is it for?</b>
        <Input size="sm" placeholder="Nightly report" />
        <small>The name stands above the field, not in it.</small>
      </label>
      <label className="field">
        <b>Find an entry</b>
        <Input
          size="sm"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          start={<Search />}
          clearable
        />
        <small>Clear, or Escape, empties it.</small>
      </label>
      <label className="field">
        <b>Address</b>
        <Input
          size="sm"
          value={at}
          invalid={bad}
          aria-describedby="why"
          onChange={(e) => setAt(e.target.value)}
        />
        <small id="why" className={bad ? "bad" : ""}>
          {bad ? "Use a full address that starts with https://" : "That works."}
        </small>
      </label>
      <label className="field">
        <b>Password</b>
        <Input size="sm" type="password" defaultValue="Sample-lantern-93" autoComplete="off" />
        <small>The eye shows it and hides it again.</small>
      </label>
      <label className="field">
        <b>Monthly limit</b>
        <Input
          size="sm"
          type="number"
          defaultValue="20"
          end={<span style={{ paddingRight: 6 }}>dollars</span>}
        />
      </label>
      <label className="field">
        <b>Workspace address</b>
        <Input size="sm" disabled value="tiffin" readOnly end={<Kbd keys={["mod", "K"]} />} />
      </label>
    </div>
  );
}
export default Example;
