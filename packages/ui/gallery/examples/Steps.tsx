import { useState } from "react";
import { Button, Steps } from "../../src";

export const about = { group: "Navigation", order: 7, height: 240, width: 640 } as const;

const names = ["Address", "First person", "Email", "Ready"];
export default function Example() {
  const [at, setAt] = useState(1);
  return (
    <div className="col">
      <div>
        <p className="cap">Two steps</p>
        <Steps at={0} names={["Passphrase", "Recovery key"]} />
      </div>
      <div>
        <p className="cap">Four, with one behind you</p>
        <Steps at={at} names={names} />
        <div className="row">
          <Button size="sm" variant="secondary" disabled={!at} onClick={() => setAt(at - 1)}>
            Back
          </Button>
          <Button size="sm" disabled={at === names.length - 1} onClick={() => setAt(at + 1)}>
            Go on
          </Button>
        </div>
      </div>
    </div>
  );
}
