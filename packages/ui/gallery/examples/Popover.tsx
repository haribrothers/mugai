import { CalendarDays, History, KeyRound, Plus, SlidersHorizontal, Star } from "lucide-react";
import { useState } from "react";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger, Select, Switch } from "../../src";

export const about = { group: "Overlays", order: 3, height: 410, width: 860, floats: true } as const;

export const css = `
.two { display: grid; grid-template-columns: 400px minmax(0, 1fr); gap: var(--space-8); align-items: start; }
.line { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); min-height: 32px; margin-bottom: var(--space-2); }
.line:last-child { margin: 0; }
.cards { width: 360px; max-width: none; padding: var(--space-2); }
.card { display: flex; gap: var(--space-3); width: 100%; padding: var(--space-2); border: 0; border-radius: var(--radius-control); background: none; text-align: left; color: inherit; font: inherit; cursor: pointer; }
.card:hover { background: var(--hover); }
.card svg { margin-top: 2px; color: var(--muted-foreground); }
.card b { display: block; font-weight: 500; }
.card small { font-size: calc(var(--ui) - 1px); color: var(--muted-foreground); }
`;
const cards = [
  [CalendarDays, "Due next", "Your issues by date"],
  [History, "Jump back in", "What you had open"],
  [Star, "Favourites", "What you starred"],
  [KeyRound, "Vault", "What expires soon"],
] as const;
function Example() {
  const [by, setBy] = useState("status"),
    [sort, setSort] = useState("priority"),
    [done, setDone] = useState(true);
  return (
    <div className="two">
      <div className="col" style={{ justifyItems: "start" }}>
        <span className="cap">Settings of a view, applied at once</span>
        <Popover defaultOpen align="start">
          <PopoverTrigger size="sm">
            <SlidersHorizontal size={14} />
            Display
          </PopoverTrigger>
          <PopoverContent aria-label="Display" className="w-72">
            <div className="line">
              Group by
              <Select
                label="Group by"
                className="w-40"
                value={by}
                onChange={setBy}
                options={[
                  ["status", "Status"],
                  ["assignee", "Assignee"],
                  ["priority", "Priority"],
                ]}
              />
            </div>
            <div className="line">
              Order by
              <Select
                label="Order by"
                className="w-40"
                value={sort}
                onChange={setSort}
                options={[
                  ["priority", "Priority"],
                  ["due", "Due date"],
                  ["updated", "Last edited"],
                ]}
              />
            </div>
            <div className="line">
              Show finished issues
              <Switch size="sm" aria-label="Show finished issues" checked={done} onCheckedChange={setDone} />
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <div className="col" style={{ justifyItems: "start" }}>
        <span className="cap">Wider, with an arrow</span>
        <Popover defaultOpen arrow align="start">
          <PopoverTrigger size="sm" variant="secondary">
            <Plus size={14} />
            Add a card
          </PopoverTrigger>
          <PopoverContent aria-label="Add a card" className="cards">
            {cards.map(([I, n, hint]) => (
              <PopoverClose key={n} render={<button type="button" className="card" />}>
                <I size={16} />
                <span>
                  <b>{n}</b>
                  <small>{hint}</small>
                </span>
              </PopoverClose>
            ))}
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
export default Example;
