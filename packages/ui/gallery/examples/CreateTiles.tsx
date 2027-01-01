import { useState } from "react";
import {
  type CreateTile,
  CreateTiles,
  FolderMark,
  Glyph,
  NameForm,
  PlaceButton,
  type TableBit,
  type TemplateTile,
  TemplateTiles,
} from "../../src";
import { isoDay } from "../../src/lib/days";
import { folders, projects } from "../data";

export const about = { group: "Content", order: 2, height: 840, width: 1088 } as const;
/* The blocks of Studio are the tallest of the three. */
export const css = `
.tall { min-height: 682px; align-content: start; }
`;

const table = (columns: string[], rows: TableBit[][]) => ({ of: "table", columns, rows }) as const;
const pill = (name: string, color: string) => ({ name, color });
const tables: TemplateTile[] = [
  { id: "table", name: "Blank table", hint: "Rows and columns" },
  {
    id: "budget",
    name: "Budget",
    hint: "Planned, spent, left",
    picture: table(
      ["Item", "Group", "Planned", "Spent"],
      [
        ["Rent", pill("Fixed", "blue"), "32000", "32000"],
        ["Food", pill("Variable", "marigold"), "14000", "9150"],
        ["Travel", pill("Variable", "marigold"), "5000", "2300"],
        ["Emergency fund", pill("Savings", "green"), "10000", "10000"],
      ],
    ),
  },
  {
    id: "tracker",
    name: "Project tracker",
    hint: "Owner, status, date",
    picture: table(
      ["Task", "Status", "Owner", "Due"],
      [
        ["Agree the scope", pill("Done", "green"), "asha", isoDay(-2)],
        ["Draft the plan", pill("In progress", "marigold"), "ravi", isoDay(2)],
        ["Book a review", pill("Not started", "grey"), "meera", isoDay(6)],
      ],
    ),
  },
  {
    id: "contacts",
    name: "Contacts",
    hint: "People and companies",
    picture: table(
      ["Name", "Company", "Kind", "Site"],
      [
        ["", "", "", ""],
        ["", "", "", ""],
      ],
    ),
  },
  {
    id: "reading",
    name: "Reading list",
    hint: "Books with a gallery view",
    picture: table(
      ["Title", "Author", "State", "Pages"],
      [
        ["The Design of Everyday Things", "Don Norman", pill("Finished", "green"), "368"],
        ["Designing Data-Intensive Applications", "Martin Kleppmann", pill("Reading", "marigold"), "616"],
        ["Thinking in Systems", "Donella Meadows", pill("To read", "grey"), "240"],
      ],
    ),
  },
];
const places = projects.flatMap(({ id, name, icon }) => [
  { id, name, mark: <Glyph icon={icon} size={14} /> },
  ...(id === "ordering"
    ? folders.map((folder) => ({
        id: folder.id,
        name: folder.name,
        mark: <FolderMark color={folder.color} size={14} />,
        depth: 1,
      }))
    : []),
]);

function Tiles({ first }: { first?: CreateTile }) {
  const [place, setPlace] = useState<string>();
  const panel = (tile: CreateTile) => {
    if (tile === "project")
      return <NameForm hint="Name the project" button="Create project" onDone={() => {}} />;
    if (tile === "folder")
      return (
        <NameForm hint="Name the folder" button="Create folder" onDone={() => {}}>
          <PlaceButton needed places={places} value={place ?? "ordering"} onChange={setPlace} />
        </NameForm>
      );
    if (tile === "table") return <TemplateTiles list={tables} onPick={() => {}} />;
    return (
      <TemplateTiles list={[{ id: tile, name: "Blank", hint: "Start from nothing" }]} onPick={() => {}} />
    );
  };
  return (
    <CreateTiles
      defaultOpen={first}
      panel={panel}
      place={(tile) =>
        tile !== "project" &&
        tile !== "folder" && <PlaceButton places={places} value={place} onChange={setPlace} />
      }
      onTemplates={() => {}}
    />
  );
}
export default function Example() {
  return (
    <div className="col tall">
      <div>
        <p className="cap">Everything that can be made, one press away</p>
        <Tiles />
      </div>
      <div>
        <p className="cap">Table is pressed: start empty, or from a template</p>
        <Tiles first="table" />
      </div>
    </div>
  );
}
