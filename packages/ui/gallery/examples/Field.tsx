import { useState } from "react";
import { Button, Field, Input, Or, PassInput } from "../../src";

export const about = { group: "Inputs", order: 2, height: 330, width: 900 } as const;

export const css = `
.two { display: grid; grid-template-columns: 360px 360px; gap: 56px; align-items: start; }
.form { display: grid; gap: 16px; }
`;
function Example() {
  const [mail, setMail] = useState("asha@tiffin.example"),
    [pass, setPass] = useState("tiffin-morning"),
    [server, setServer] = useState("notes.tiffin"),
    bad = !/\.[a-z]{2,}$/i.test(server);
  return (
    <div className="two">
      <div className="form">
        <p className="cap" style={{ margin: 0 }}>
          A name, a field and a note
        </p>
        <Field name="Email" note="Only used to sign in and to write to you.">
          {(id, note) => (
            <Input
              id={id}
              aria-describedby={note}
              type="email"
              value={mail}
              onChange={(e) => setMail(e.target.value)}
            />
          )}
        </Field>
        <Field name="Password" note="At least 10 characters. Three words are easy to remember.">
          {(id, note) => (
            <PassInput
              id={id}
              describedBy={note}
              autoComplete="new-password"
              value={pass}
              onChange={setPass}
            />
          )}
        </Field>
        <div>
          <Button>Make the account</Button>
        </div>
      </div>
      <div className="form">
        <p className="cap" style={{ margin: 0 }}>
          The note becomes the way out when something is wrong
        </p>
        <Field
          name="Server"
          bad={bad}
          note={
            bad
              ? "This isn't a whole address. It ends in something like .com or .in."
              : "The address your team gave you."
          }
        >
          {(id, note) => (
            <Input
              id={id}
              aria-describedby={note}
              invalid={bad}
              value={server}
              onChange={(e) => setServer(e.target.value)}
            />
          )}
        </Field>
        <Or>or</Or>
        <Button variant="secondary">Send me a link</Button>
      </div>
    </div>
  );
}
export default Example;
