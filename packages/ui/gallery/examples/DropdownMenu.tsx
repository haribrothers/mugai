import { ArrowUpRight, ChevronDown, Copy, FolderInput, Lock, Pencil, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  Glyph,
} from "../../src";
import { projects } from "../data";

export const about = { group: "Actions", order: 4, height: 340, width: 780, floats: true } as const;

export const css = `.two { display: grid; grid-template-columns: 460px 1fr; }`;
function Example() {
  const [sort, setSort] = useState("new"),
    [show, setShow] = useState(["dates"]),
    [first, setFirst] = useState(true);
  const put = (x: string) => (on: boolean) => setShow(on ? [...show, x] : show.filter((y) => y !== x));
  return (
    <div className="two">
      <div>
        <p className="cap">Actions for one page</p>
        <DropdownMenu
          defaultOpen
          modal={false}
          onOpenChange={() => setFirst(false)}
          className="min-w-52"
          trigger={
            <Button variant="outline" size="sm" endIcon={<ChevronDown />}>
              Caching decision
            </Button>
          }
        >
          <DropdownMenuItem icon={<ArrowUpRight />}>Open</DropdownMenuItem>
          <DropdownMenuItem icon={<Pencil />} shortcut="F2">
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem icon={<Star />}>Add to favourites</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuSub label="Move to" icon={<FolderInput />} defaultOpen={first}>
            {projects.map((p) => (
              <DropdownMenuItem key={p.id} label={p.name} icon={<Glyph icon={p.icon} size={14} />}>
                {p.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSub>
          <DropdownMenuItem icon={<Copy />} shortcut="Mod+D">
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem icon={<Lock />} disabled>
            Unlock page
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem icon={<Trash2 />} variant="destructive">
            Move to trash
          </DropdownMenuItem>
        </DropdownMenu>
      </div>
      <div>
        <p className="cap">Choices, which leave the menu open</p>
        <DropdownMenu
          defaultOpen
          modal={false}
          className="min-w-52"
          trigger={
            <Button variant="outline" size="sm" endIcon={<ChevronDown />}>
              View
            </Button>
          }
        >
          <DropdownMenuRadioGroup label="Order" value={sort} onValueChange={setSort}>
            <DropdownMenuRadioItem value="own">Your own order</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="new">Last changed</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup label="Show">
            <DropdownMenuCheckboxItem checked={show.includes("dates")} onCheckedChange={put("dates")}>
              Dates
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={show.includes("people")} onCheckedChange={put("people")}>
              People
            </DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
        </DropdownMenu>
      </div>
    </div>
  );
}
export default Example;
