import { useState } from "react";
import { Terminal, type TerminalLine, type TerminalSession, TerminalTasks, toast } from "../../src";

export const about = { group: "Terminal and graph", order: 1, height: 720, width: 1100 } as const;
export const css = `
.frame { overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); }
.tasks { padding: 16px; background: var(--term-ground); }
`;

let count = 0;
const line = (kind: TerminalLine["kind"], ...parts: TerminalLine["parts"][number][]): TerminalLine => {
  count += 1;
  return { id: `l${count}`, kind, parts };
};
const typed = (path: string, command: string) =>
  line("in", { text: path, ink: "path" }, " ", { text: "❯", ink: "arrow" }, ` ${command}`);
const pods = () => [
  line("out", "NAME                             READY   STATUS    RESTARTS   AGE"),
  line("out", "orders-worker-7c9f6d8b5-2xk4q    1/1     Running   0          3d"),
  line("out", "orders-worker-7c9f6d8b5-9tmwz    1/1     Running   0          3d"),
  line("dim", "sample output"),
];
const step = (n: string, command: string) => line("in", { text: n, ink: "dim" }, ` ${command}`);

const start: readonly TerminalSession[] = [
  {
    id: "t1",
    name: "Ordering app",
    icon: "🛵",
    path: "Ordering app",
    past: ["run Restart the ticket printer", "done ORD-45", "cat Redis URL"],
    lines: [
      typed("Ordering app", "cat Redis URL"),
      line("bad", "Secrets are never printed. Open the vault to see this one."),
      typed("Ordering app", "done ORD-45"),
      line("ok", "ORD-45 is done"),
      typed("Ordering app", "run Restart the ticket printer"),
      line("dim", "Running ", { text: "Restart the ticket printer", item: "restart" }, ", 3 steps"),
      step("1/3", "kubectl get pods -l app=printer"),
      ...pods(),
      step("2/3", "exit 3"),
      line("bad", "Step 2 ended with 3. The rest didn't run. ", { text: "Carry on from 2", act: "carry-on" }),
    ],
  },
  {
    id: "t2",
    name: "Kitchen display",
    icon: "🍲",
    path: "Kitchen display",
    past: ["run Drain the orders queue"],
    lines: [
      typed("Kitchen display", "run Drain the orders queue"),
      line("dim", "Running ", { text: "Drain the orders queue", item: "drain" }, ", 3 steps"),
      step("1/3", "kubectl get pods -l app=orders-worker"),
      ...pods(),
      step("2/3", "redis-cli -u $REDIS_URL LLEN orders"),
    ],
    ask: {
      command: "redis-cli -u $REDIS_URL LLEN orders",
      uses: [{ id: "redis", name: "Redis URL" }],
      project: "Kitchen display",
    },
  },
  { id: "t3", name: "Workspace", path: "~", lines: [] },
];
const projects = [
  { id: "ordering", name: "Ordering app", icon: "🛵" },
  { id: "kitchen", name: "Kitchen display", icon: "🍲" },
];
const commandsAtFirst = [
  { id: "k1", name: "Start the app", run: "npm run dev" },
  { id: "k2", name: "Run the tests", run: "npm test" },
  { id: "k3", name: "Deploy to staging", run: "./deploy.sh staging" },
];
const names = [
  ["REDIS_URL", "Redis URL"],
  ["PAYMENT_KEY", "Payment key"],
  ["DATABASE_URL", "Staging"],
  ["UPI_MERCHANT", "Staging"],
  ["JWT_SECRET", "Staging"],
  ["MENU_CACHE_SECONDS", "Staging"],
  ["CODE_HOST", "Code host"],
].map(([name = "", from = ""]) => ({ name, from, entry: name }));
const known = ["help", "ls", "cd", "open", "find", "done", "run", "clear"];
const open = () => toast({ title: "It opens beside the terminal" });

function Example() {
  const [sessions, setSessions] = useState(start);
  const [[active, beside], setShown] = useState<readonly [string, string | undefined]>(["t1", "t2"]);
  const [tab, setTab] = useState<"terminal" | "tasks">("terminal");
  const [commands, setCommands] = useState(commandsAtFirst);
  const [folder, setFolder] = useState("~/code/tiffin/orders");
  const change = (id: string, more: (s: TerminalSession) => Partial<TerminalSession>) =>
    setSessions((all) => all.map((s) => (s.id === id ? { ...s, ...more(s) } : s)));
  const say = (id: string, ...lines: TerminalLine[]) =>
    change(id, (s) => ({ lines: [...s.lines, ...lines] }));
  const add = (project?: string | null) => {
    const at = projects.find((p) => p.id === project);
    const id = `n${sessions.length}${Date.now()}`;
    const session = { id, name: at?.name ?? "Workspace", icon: at?.icon, path: at?.name ?? "~", lines: [] };
    setSessions([...sessions, session]);
    return id;
  };
  const tasks = {
    commands,
    runbooks: [
      { id: "drain", name: "Drain the orders queue", steps: 3 },
      { id: "restart", name: "Restart the ticket printer", steps: 3 },
    ],
    folder,
    names,
    onRun: () => toast({ title: "It runs in the project's terminal" }),
    onAdd: (command: { name: string; run: string }) =>
      setCommands([...commands, { ...command, id: `k${commands.length}${Date.now()}` }]),
    onRemove: (id: string) => setCommands(commands.filter((c) => c.id !== id)),
    onOpen: open,
    onNewRunbook: open,
    onFolder: setFolder,
    onAskAgain: () => {},
  };
  return (
    <div className="col">
      <div>
        <p className="cap">
          A runbook that stopped, a question before a command runs, and the list of all three
        </p>
        <div className="frame" style={{ height: 380 }}>
          <Terminal
            sessions={sessions}
            active={active}
            beside={beside}
            tab={tab}
            onTab={setTab}
            tasks={tasks}
            projects={projects}
            onActive={(id) => id !== active && id !== beside && setShown([id, undefined])}
            onNew={(project) => setShown([add(project), undefined])}
            onSplit={(id) => setShown([id, add("ordering")])}
            onClose={(id) => setSessions(sessions.filter((s) => s.id !== id))}
            onRename={(id, name) => change(id, () => ({ name }))}
            onClear={(id) => change(id, () => ({ lines: [] }))}
            complete={(_, words) => known.find((k) => k.startsWith(words) && k !== words)}
            onRun={(id, command) => {
              change(id, (s) => ({
                past: command ? [command, ...(s.past ?? [])] : s.past,
                lines: [
                  ...s.lines,
                  typed(s.path, command),
                  ...(command ? [line("dim", "The example doesn't run anything.")] : []),
                ],
              }));
            }}
            onAnswer={(id, answer) => {
              change(id, () => ({ ask: undefined }));
              say(
                id,
                answer === "run" || answer === "always"
                  ? line("out", "(integer) 38")
                  : line("dim", "Stopped"),
              );
            }}
            onAct={(id) => say(id, line("ok", "Finished"))}
            onOpen={open}
          />
        </div>
      </div>
      <div>
        <p className="cap">Tasks: what the project can run, and the names it can use from the vault</p>
        <div className="frame tasks @container">
          <TerminalTasks {...tasks} bare />
        </div>
      </div>
    </div>
  );
}
export default Example;
