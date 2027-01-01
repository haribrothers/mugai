import { OpeningScreen } from "../../src";

export const about = { group: "Whole screens", order: 2, height: 560, width: 1000 } as const;

const Example = () => (
  <div>
    <p className="cap">After two and a half seconds it says that it is still opening</p>
    <div
      className="relative overflow-hidden border border-border"
      style={{ height: 480, borderRadius: "var(--radius-card)" }}
    >
      <OpeningScreen slow={0} />
    </div>
  </div>
);
export default Example;
