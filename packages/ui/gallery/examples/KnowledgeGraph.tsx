import { KnowledgeGraph } from "../../src";
import { graph } from "../graph";

export const about = { group: "Terminal and graph", order: 2, height: 840, width: 1100 } as const;

const corners = { borderRadius: "var(--radius-card)" };
const Card = ({
  title,
  ...rest
}: {
  title: string;
  focus?: string;
  query?: string;
  types?: Set<"issue" | "page">;
}) => (
  <div>
    <p className="cap">{title}</p>
    <div className="overflow-hidden border border-border bg-surface" style={{ height: 260, ...corners }}>
      <KnowledgeGraph {...graph} size="mini" {...rest} />
    </div>
  </div>
);
const work = new Set(["issue", "page"] as const);
const Example = () => (
  <>
    <p className="cap">The whole workspace. Drag a dot, drag the ground, or turn the wheel</p>
    <div className="overflow-hidden border border-border bg-background" style={{ height: 460, ...corners }}>
      <KnowledgeGraph {...graph} size="full" />
    </div>
    <div className="mt-5 grid grid-cols-3 gap-5">
      <Card title="As under the pointer: one page and what it touches" focus="caching" />
      <Card title={'Looking for "menu"'} query="menu" />
      <Card title="Only issues and pages" types={work} />
    </div>
  </>
);
export default Example;
