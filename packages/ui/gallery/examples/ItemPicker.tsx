import { Link } from "lucide-react";
import { useState } from "react";
import { Button, ItemMark, ItemPicker } from "../../src";
import { items, list, type SampleId } from "../data";

export const about = { group: "Inputs", order: 7, height: 520, width: 760, floats: true } as const;

function Example() {
  const [open, setOpen] = useState(true),
    [first, setFirst] = useState(false),
    [id, setId] = useState<SampleId>(),
    picked = id ? items[id] : undefined;
  return (
    <div className="col" style={{ justifyItems: "start" }}>
      <span className="cap">Something to connect the caching decision to</span>
      <div className="row">
        <Button size="sm" variant="outline" startIcon={<Link />} onClick={() => setOpen(true)}>
          Connect to an item
        </Button>
        <Button size="sm" variant="outline" onClick={() => setFirst(true)}>
          When there is no canvas yet
        </Button>
        {picked && (
          <>
            <ItemMark item={picked} size={18} />
            {picked.name}
          </>
        )}
      </div>
      <ItemPicker
        open={open}
        onOpenChange={setOpen}
        title="Connect to…"
        items={list("arch", "costs", "redis", "retries", "cache", "webhook", "runbook", "doors", "voice")}
        onPick={(x) => setId(x as SampleId)}
      />
      <ItemPicker
        open={first}
        onOpenChange={setFirst}
        title="Which canvas?"
        items={[]}
        onPick={() => undefined}
        none={{ name: "New canvas", make: () => setFirst(false) }}
      />
    </div>
  );
}
export default Example;
