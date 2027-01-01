import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../src";

export const about = { group: "Actions", order: 1, height: 280 } as const;

function Example() {
  const [busy, setBusy] = useState(false);
  return (
    <div className="col">
      <div>
        <p className="cap">One main action, and the ones beside it</p>
        <div className="row">
          <Button>Create project</Button>
          <Button variant="outline">Import</Button>
          <Button variant="secondary">Use a template</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive" startIcon={<Trash2 />}>
            Delete 3 items
          </Button>
          <Button variant="link">Read how it works</Button>
        </div>
      </div>
      <div>
        <p className="cap">Small, normal and large</p>
        <div className="row">
          <Button size="sm" startIcon={<Plus />}>
            New
          </Button>
          <Button startIcon={<Plus />}>New issue</Button>
          <Button size="lg">Get started</Button>
        </div>
      </div>
      <div>
        <p className="cap">Working, and not possible right now</p>
        <div className="row">
          <Button
            loading={busy}
            onClick={() => {
              setBusy(true);
              setTimeout(() => setBusy(false), 1600);
            }}
          >
            {busy ? "Saving" : "Save"}
          </Button>
          <Button loading variant="outline">
            Checking the key
          </Button>
          <Button disabled>Save</Button>
        </div>
      </div>
    </div>
  );
}
export default Example;
