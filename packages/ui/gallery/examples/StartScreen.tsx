import { useState } from "react";
import { Button, CoverArt, Field, Input, Logo, StartScreen, Steps } from "../../src";

export const about = { group: "Whole screens", order: 1, height: 700, width: 1200 } as const;

export const css = `
.frame { height: 620px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); }
.picture { position: relative; height: 100%; overflow: hidden; border-radius: var(--radius-overlay); }
.form { display: grid; gap: 16px; }
.form h1 { margin: 20px 0 0; font-size: 28px; line-height: 1.2; font-weight: 600; letter-spacing: -0.02em; }
.form .say { margin: 0; color: var(--muted-foreground); }
`;
export default function Example() {
  const [name, setName] = useState("Asha's notes");
  return (
    <div>
      <p className="cap">Words and one thing to do at the left, a picture at the right</p>
      <div className="frame">
        <StartScreen
          art={
            <div className="picture">
              <CoverArt cover={{ kind: "hills", value: "green", seed: 6 }} className="absolute inset-0" />
            </div>
          }
        >
          <Logo size={40} />
          <div className="form">
            <h1>Give your workspace a name</h1>
            <p className="say">You can have more than one, such as one for home and one for work.</p>
            <Steps at={1} names={["Where it is kept", "Name", "Look"]} />
            <Field name="Name">
              {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <div className="row">
              <Button disabled={!name.trim()}>Go on</Button>
              <Button variant="ghost">Back</Button>
            </div>
          </div>
        </StartScreen>
      </div>
    </div>
  );
}
