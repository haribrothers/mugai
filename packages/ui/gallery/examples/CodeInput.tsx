import { useId, useState } from "react";
import { Button, CodeInput } from "../../src";

export const about = { group: "Inputs", order: 3, height: 200, width: 760 } as const;

export const css = `
.two { display: grid; grid-template-columns: 320px 320px; gap: 48px; align-items: start; }
.say { margin: 10px 0 0; font-size: 13px; color: var(--muted-foreground); }
.say.no { color: var(--danger-text); }
`;
function One({ start, right }: { start: string; right: string }) {
  const [v, setV] = useState(start),
    [bad, setBad] = useState(start.length === 6),
    [done, setDone] = useState(false),
    id = useId();
  return (
    <div>
      <CodeInput
        label="Code from your email"
        note={id}
        value={v}
        bad={bad}
        disabled={done}
        onChange={(x) => {
          setV(x);
          setBad(false);
        }}
        onDone={(x) => {
          if (x === right) setDone(true);
          else setBad(true);
        }}
      />
      <p id={id} role={bad ? "alert" : undefined} className={bad ? "say no" : "say"}>
        {done
          ? "That's it. You're signed in."
          : bad
            ? "That isn't the code. Look at the newest email."
            : `Try ${right}. It goes on by itself after the sixth digit.`}
      </p>
      {(v || done) && (
        <Button
          size="sm"
          variant="ghost"
          style={{ marginTop: 8 }}
          onClick={() => {
            setV("");
            setBad(false);
            setDone(false);
          }}
        >
          Start again
        </Button>
      )}
    </div>
  );
}
const Example = () => (
  <div className="two">
    <div>
      <p className="cap">Half typed</p>
      <One start="428" right="428193" />
    </div>
    <div>
      <p className="cap">Wrong</p>
      <One start="771204" right="428193" />
    </div>
  </div>
);
export default Example;
