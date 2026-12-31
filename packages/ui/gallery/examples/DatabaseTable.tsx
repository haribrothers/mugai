import { useEffect, useRef, useState } from "react";
import {
  DatabaseTable,
  type LookChange,
  type RowPlace,
  type TableActs,
  type TableColumn,
  type TableKind,
  type TableLook,
  type TableRow,
  type TableValue,
  toast,
} from "../../src";
import { people } from "../people";

export const about = { group: "Pages and tables", order: 3, height: 1310, width: 1100 } as const;
export const css = `
.frame { width: 1052px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--background); }
/* As if the pointer were over the second row: its handle shows. */
.over tr[data-row]:nth-child(2) [data-handle] { opacity: 1; }
`;

const firstColumns: readonly TableColumn[] = [
  { id: "item", name: "Item", type: "text", width: 220 },
  {
    id: "group",
    name: "Group",
    type: "select",
    options: [
      { id: "marketing", name: "Marketing", color: "pink" },
      { id: "hosting", name: "Hosting", color: "blue" },
      { id: "kitchen", name: "Kitchen", color: "marigold" },
    ],
  },
  { id: "planned", name: "Planned", type: "number", sum: true, money: true },
  { id: "spent", name: "Spent", type: "number", sum: true, money: true },
  { id: "left", name: "Left", type: "formula", sum: true, money: true },
  { id: "track", name: "On track?", type: "ai", width: 200, ready: true },
];
const line = (item: string, group: string, planned: number, spent: number, track: string): TableRow => ({
  id: item,
  cells: { item, group, planned, spent, track },
  page: item === "Ticket printers",
});
const firstRows = [
  line("Banner ads", "marketing", 60000, 42500, "Watch it: 71% gone"),
  line("Extra servers", "hosting", 38000, 12400, "Fine: 33% gone"),
  line("Ticket printers", "kitchen", 54000, 54000, "All spent"),
  line("Rider bonus", "kitchen", 80000, 0, "Not started"),
  line("SMS credits", "marketing", 15000, 6200, "Fine: 41% gone"),
];
const view = (kind: TableKind, name: string): TableLook => ({ id: kind, kind, name, filters: [], sort: [] });
const firstLooks = [
  view("table", "Table"),
  view("board", "Board"),
  view("gallery", "Gallery"),
  view("calendar", "Calendar"),
];
const numbers = {
  read: (typed: string) => {
    const n = Number(typed.replace(/[₹,\s]/g, ""));
    return Number.isFinite(n) ? n : null;
  },
  write: (n: number, column: TableColumn) => `${column.money ? "₹" : ""}${n.toLocaleString("en-IN")}`,
  plain: String,
};
const tell = (title: string) => () => void toast({ title });

function Budget({ open = "table" }: { open?: TableKind }) {
  const [title, setTitle] = useState("Launch budget");
  const [icon, setIcon] = useState<string | undefined>("💰");
  const [columns, setColumns] = useState(firstColumns);
  const [rows, setRows] = useState<readonly TableRow[]>(firstRows);
  const [looks, setLooks] = useState<readonly TableLook[]>(firstLooks);
  const [at, setAt] = useState<string>(open);
  const [find, setFind] = useState("");
  const made = useRef(0);
  const id = () => `new${++made.current}`;

  const full = rows.map((row) => ({
    ...row,
    cells: { ...row.cells, left: Number(row.cells.planned ?? 0) - Number(row.cells.spent ?? 0) },
  }));
  const [sort] = looks.find((look) => look.id === at)?.sort ?? [];
  const value = (row: TableRow, column: string): TableValue => row.cells[column] ?? "";
  const shown = full.filter((row) =>
    Object.values(row.cells).some((cell) => String(cell).toLowerCase().includes(find.toLowerCase())),
  );
  if (sort) {
    shown.sort((a, b) => {
      const [x, y] = [value(a, sort.column), value(b, sort.column)];
      const way = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return sort.down ? -way : way;
    });
  }
  const column = (which: string, change: Partial<TableColumn>) =>
    setColumns((all) => all.map((c) => (c.id === which ? { ...c, ...change } : c)));
  const changeLook = (which: string, change: LookChange) =>
    setLooks((all) => all.map((look) => (look.id === which ? { ...look, ...change } : look)));
  const addLook = (look: TableLook) => {
    setLooks((all) => [...all, look]);
    setAt(look.id);
    return look.id;
  };
  const acts: TableActs = {
    onTitle: setTitle,
    onIcon: setIcon,
    onCell: (row, which, next) =>
      setRows((all) =>
        all.map((r) =>
          r.id === row ? { ...r, cells: { ...r.cells, [which]: next }, own: [...(r.own ?? []), which] } : r,
        ),
      ),
    onOption: (which, name) => {
      const option = { id: id(), name, color: "teal" };
      column(which, { options: [...(columns.find((c) => c.id === which)?.options ?? []), option] });
      return option.id;
    },
    onFill: tell("The assistant fills this in"),
    onFollow: tell("Pick a result of a scratchpad"),
    onAddRow: (cells = {}) => {
      const row = { id: id(), cells };
      setRows((all) => [...all, row]);
      return row.id;
    },
    onDeleteRow: (row) => setRows((all) => all.filter((r) => r.id !== row)),
    onMoveRow: (row: string, to: RowPlace) =>
      setRows((all) => {
        const mine = all.filter((r) => r.id === row);
        return all
          .filter((r) => r.id !== row)
          .flatMap((r) => {
            if ("after" in to) return r.id === to.after ? [r, ...mine] : [r];
            return r.id === to.before ? [...mine, r] : [r];
          });
      }),
    onAddColumn: (type) => {
      const next = { id: id(), name: "New column", type };
      setColumns((all) => [...all, next]);
      return next.id;
    },
    onColumn: column,
    onWiden: (which, width) => column(which, { width }),
    onMoveColumn: (which, before) =>
      setColumns((all) => {
        const mine = all.filter((c) => c.id === which);
        const others = all.filter((c) => c.id !== which);
        const place = before ? others.findIndex((c) => c.id === before) : others.length;
        return [...others.slice(0, place), ...mine, ...others.slice(place)];
      }),
    onDeleteColumn: (which) => setColumns((all) => all.filter((c) => c.id !== which)),
    onSetUp: tell("The form of this column opens here"),
    onAddLook: (kind) => addLook({ ...view(kind, "New view"), id: id() }),
    onCopyLook: (which) => {
      const look = looks.find((l) => l.id === which);
      if (look) addLook({ ...look, id: id(), name: `${look.name} copy` });
    },
    onDeleteLook: (which) => {
      const left = looks.filter((look) => look.id !== which);
      setLooks(left);
      setAt(left[0]?.id ?? "");
    },
  };
  return (
    <DatabaseTable
      title={title}
      icon={icon}
      columns={columns}
      rows={shown}
      bare={!rows.length}
      looks={looks}
      look={at}
      onLook={setAt}
      onLookChange={changeLook}
      find={find}
      onFind={setFind}
      onShowAll={() => setFind("")}
      onOpen={tell("The row opens as a page")}
      people={Object.values(people)}
      numbers={numbers}
      acts={acts}
    />
  );
}

/** What a mouse does that holds the fourth heading over the second one. It lets go when somebody presses anywhere. */
function hold(box: HTMLElement) {
  const [, to, , from] = box.querySelectorAll("th[data-column]");
  if (!to || !from) return () => {};
  const at = from.getBoundingClientRect();
  const send = (type: string, clientX: number) =>
    from.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerType: "mouse",
        clientX,
        clientY: at.top + 18,
      }),
    );
  const still = (e: Event) => e.isTrusted && e.stopImmediatePropagation();
  const end = () => {
    removeEventListener("pointermove", still, true);
    removeEventListener("pointerdown", end, true);
    dispatchEvent(new PointerEvent("pointercancel"));
  };
  send("pointerdown", at.left + 30);
  send("pointermove", to.getBoundingClientRect().left + 20);
  addEventListener("pointermove", still, true);
  addEventListener("pointerdown", end, true);
  return end;
}
export default function DatabaseTableExample() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => (box.current ? hold(box.current) : undefined), []);
  return (
    <div className="col">
      <div>
        <p className="cap">
          As a table: a choice, amounts with totals, a formula and a column that AI filled in. The second row
          shows its handle
        </p>
        <div className="frame over" style={{ height: 420 }}>
          <Budget />
        </div>
      </div>
      <div>
        <p className="cap">The same rows as a board, by group</p>
        <div className="frame" style={{ height: 470 }}>
          <Budget open="board" />
        </div>
      </div>
      <div>
        <p className="cap">A column on the move, with the drop line where it lands</p>
        <div className="frame" ref={box} style={{ height: 250 }}>
          <Budget />
        </div>
      </div>
    </div>
  );
}
