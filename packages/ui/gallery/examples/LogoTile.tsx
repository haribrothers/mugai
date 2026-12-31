import { LogoTile, ServiceLogo } from "../../src";

export const about = { group: "Marks", order: 6, height: 260 } as const;

export const css = `
.list { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px 24px; }
.one { display: flex; align-items: center; gap: 12px; font-size: 14px; }
.one small { display: block; font-size: 12px; color: var(--muted-foreground); }
`;
const list = [
  ["github", "GitHub", "Code"],
  ["gitlab", "GitLab", "Code"],
  ["slack", "Slack", "Chat"],
  ["jira", "Jira", "Issues"],
  ["gcal", "Google Calendar", "Calendar"],
  ["figma", "Figma", "Design"],
] as const;
const Example = () => (
  <div className="col">
    <div>
      <p className="cap">In a list of services</p>
      <div className="list">
        {list.map(([id, name, what]) => (
          <span key={id} className="one">
            <LogoTile id={id} size={36} />
            <span>
              {name}
              <small>{what}</small>
            </span>
          </span>
        ))}
      </div>
    </div>
    <div>
      <p className="cap">24, 32, 40 and 48, then the bare logo for a menu or a line of text</p>
      <div className="row">
        {[24, 32, 40, 48].map((n) => (
          <LogoTile key={n} id="slack" size={n} />
        ))}
        <span className="row" style={{ gap: 6, marginLeft: 12, fontSize: 14 }}>
          <ServiceLogo id="slack" size={14} />
          Share in Slack
        </span>
      </div>
    </div>
  </div>
);
export default Example;
