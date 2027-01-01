import { Fragment } from "react";
import { Kbd } from "../../src";

export const about = { group: "Marks", order: 9, height: 160 } as const;

export const css = `
.keys { display: grid; grid-template-columns: repeat(2, max-content 1fr); gap: 10px 16px; align-items: center; font-size: 14px; max-width: 760px; }
`;
const list = [
  [["mod", "K"], "Search or run a command"],
  [["C"], "Create something"],
  [["mod", "J"], "Ask AI about what is on screen"],
  [["G", "then", "I"], "Go to the inbox"],
  [["mod", "\\"], "Show or hide the sidebar"],
  [["F2"], "Rename a row in the sidebar"],
  [["ctrl", "`"], "Open the terminal"],
  [["mod", "Enter"], "Create the issue"],
] as const;
const Example = () => (
  <div className="keys">
    {list.map(([keys, says]) => (
      <Fragment key={says}>
        <Kbd keys={[...keys]} />
        <span>{says}</span>
      </Fragment>
    ))}
  </div>
);
export default Example;
