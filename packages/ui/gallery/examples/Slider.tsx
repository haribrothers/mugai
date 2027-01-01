import { useState } from "react";
import { Slider } from "../../src";

export const about = { group: "Inputs", order: 5, height: 280 } as const;

export const css = `
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-8) var(--space-10); align-items: start; }
.line { display: flex; align-items: center; justify-content: space-between; height: 32px; }
.line > span { display: flex; align-items: center; gap: var(--space-3); width: 200px; }
.line output { width: 20px; text-align: right; font-variant-numeric: tabular-nums; }
.room { padding-top: var(--space-6); }
`;
function Example() {
  const [length, setLength] = useState(20),
    [limit, setLimit] = useState(40),
    [hours, setHours] = useState([7, 22]);
  return (
    <div className="two">
      <div className="col">
        <span className="cap">With the number beside it</span>
        <div className="line">
          Length
          <span>
            <Slider
              aria-label="Length"
              min={8}
              max={48}
              value={length}
              onValueChange={(n) => setLength(Number(n))}
            />
            <output>{length}</output>
          </span>
        </div>
      </div>
      <div className="col">
        <span className="cap">Not possible right now</span>
        <div className="line">
          Words
          <span>
            <Slider aria-label="Words" min={3} max={8} value={4} disabled />
            <output>4</output>
          </span>
        </div>
      </div>
      <div className="col">
        <span className="cap">Monthly limit, always showing its value</span>
        <div className="room">
          <Slider
            aria-label="Monthly limit in dollars"
            max={100}
            step={5}
            marks={[0, 25, 50, 75, 100]}
            showValue
            value={limit}
            onValueChange={(n) => setLimit(Number(n))}
          />
        </div>
      </div>
      <div className="col">
        <span className="cap">Kitchen hours, a range</span>
        <div className="room">
          <Slider
            aria-label="Kitchen hours"
            thumbLabels={["Opens", "Closes"]}
            max={24}
            marks={[0, 6, 12, 18, 24]}
            showValue
            value={hours}
            onValueChange={(n) => setHours(n as number[])}
          />
        </div>
      </div>
    </div>
  );
}
export default Example;
