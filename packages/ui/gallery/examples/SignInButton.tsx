import { Button, Or, SignInButton, SignInMark } from "../../src";

export const about = { group: "Actions", order: 3, height: 210, width: 760 } as const;

export const css = `
.box { width: 400px; }
.ways { display: flex; gap: 8px; }
.marks { display: flex; gap: 20px; align-items: center; }
`;
const Example = () => (
  <div className="row" style={{ alignItems: "flex-start", gap: 64 }}>
    <div className="box">
      <p className="cap">Side by side, all the same weight</p>
      <div className="ways">
        <SignInButton id="google" onClick={() => {}}>
          Google
        </SignInButton>
        <SignInButton id="github" onClick={() => {}}>
          GitHub
        </SignInButton>
        <SignInButton id="apple" onClick={() => {}}>
          Apple
        </SignInButton>
      </div>
      <Or>or with your email</Or>
      <Button className="w-full">Go on with email</Button>
    </div>
    <div>
      <p className="cap">The marks alone, 18 and 24</p>
      <div className="marks">
        <SignInMark id="google" />
        <SignInMark id="github" />
        <SignInMark id="apple" />
        <SignInMark id="google" size={24} />
        <SignInMark id="github" size={24} />
        <SignInMark id="apple" size={24} />
      </div>
    </div>
  </div>
);
export default Example;
