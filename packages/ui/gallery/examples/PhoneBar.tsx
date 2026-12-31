import {
  CalendarDays,
  Check,
  CircleHelp,
  FilePlus2,
  Flame,
  House,
  Inbox,
  Library,
  Milestone,
  Network,
  Plus,
  Settings,
  SquareCheckBig,
  SquareTerminal,
  UserRound,
  Users,
  Vault,
} from "lucide-react";
import { useState } from "react";
import { DropdownMenuItem, type Issue, IssueRow, type IssueShow, PhoneBar } from "../../src";
import { isoDay } from "../../src/lib/days";
import { issueOptions, sampleIssues as known } from "../issues";
import { SampleSidebar } from "../tree";

export const about = { group: "Navigation", order: 4, height: 720, width: 390 } as const;
export const css = `
.example { padding: 0; }
.phone { height: 720px; }
.page { padding: 16px; }
.page h1 { margin: 0 0 12px; font-size: 20px; font-weight: 600; }
.page h2 { margin: 16px 0 4px; font-size: 13px; font-weight: 600; color: var(--muted-foreground); }
.page ul { margin: 0 -8px; }
`;

const issue = (id: string, title: string, due: number, assignee: string, rest: Partial<Issue>): Issue => ({
  id,
  key: `ORD-${id}`,
  title,
  state: "todo",
  priority: 3,
  due: isoDay(due),
  assignee,
  ...rest,
});
const first: Issue[] = [
  known["38"],
  known["42"],
  known["31"],
  issue("59", "Spare printer for the dosa station", 5, "asha", { state: "doing" }),
  known["45"],
  issue("50", "Load test for festival traffic", 2, "asha", { priority: 1 }),
  issue("52", "Show the delivery time before checkout", 6, "asha", { priority: 2 }),
  issue("56", "Freeze menu prices for three days", 10, "ravi", { priority: 3 }),
];
const show = new Set<IssueShow>(["due", "assignee"]);
const place = (id: string, name: string, icon: typeof House) => ({ id, name, icon, href: `#${id}` });
const places = [
  place("home", "Home", House),
  { ...place("inbox", "Inbox", Inbox), unread: 3 },
  place("issues", "Issues", SquareCheckBig),
  place("library", "Library", Library),
];
const more = [
  place("today", "Today", CalendarDays),
  place("habits", "Habits", Flame),
  place("roadmap", "Roadmap", Milestone),
  place("graph", "Graph", Network),
  place("vault", "Vault", Vault),
  place("terminal", "Terminal", SquareTerminal),
  place("settings", "Settings", Settings),
  place("help", "Help", CircleHelp),
];
export default function Example() {
  const [here, setHere] = useState("issues");
  const [issues, setIssues] = useState(first);
  return (
    <div className="phone">
      <PhoneBar
        platform="ios"
        workspace="Tiffin"
        workspaceMenu={
          <>
            <DropdownMenuItem icon={<Users size={15} />} label="Tiffin">
              <span className="flex items-center gap-2">
                Tiffin
                <Check size={14} className="ml-auto" />
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem icon={<UserRound size={15} />}>Asha</DropdownMenuItem>
          </>
        }
        places={places}
        more={more}
        current={here}
        onGo={(to) => setHere(to.id)}
        create={
          <>
            <DropdownMenuItem icon={<FilePlus2 size={15} />}>Page</DropdownMenuItem>
            <DropdownMenuItem icon={<Plus size={15} />}>Issue</DropdownMenuItem>
          </>
        }
        onAsk={() => {}}
        onSearch={() => {}}
        drawer={<SampleSidebar />}
        drawerFoot="On this phone"
      >
        <div className="page">
          <h1>Issues</h1>
          {[
            { name: "In progress", list: issues.slice(0, 4) },
            { name: "To do", list: issues.slice(4) },
          ].map(({ name, list }) => (
            <section key={name}>
              <h2>{name}</h2>
              <ul>
                {list.map((one) => (
                  <IssueRow
                    key={one.id}
                    issue={one}
                    options={issueOptions}
                    show={show}
                    onOpen={() => {}}
                    onChange={(change) =>
                      setIssues((was) => was.map((i) => (i.id === one.id ? { ...i, ...change } : i)))
                    }
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </PhoneBar>
    </div>
  );
}
