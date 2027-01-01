import { useEffect } from "react";
import { Button, Toast, toast } from "../../src";

export const about = { group: "Overlays", order: 5, height: 480, floats: true } as const;

export const css = `
.two { display: grid; grid-template-columns: 360px minmax(0, 1fr); gap: var(--space-8); align-items: start; }
.kinds { display: grid; gap: var(--space-3); }
.tries { display: flex; flex-wrap: wrap; gap: var(--space-2); }
`;
const undo = { label: "Undo", onClick: () => toast({ title: "Page is back" }) };
function Example() {
  useEffect(() => {
    toast.success({ title: "Connected", description: "Both items now show the link.", duration: 0 });
    toast({ title: "Link copied", duration: 0 });
    toast({ title: "Page moved to trash", action: undo });
  }, []);
  return (
    <div className="two">
      <div className="col">
        <span className="cap">The kinds</span>
        <div className="kinds">
          <Toast title="Saved as a page" action={{ label: "Open", onClick: () => {} }} />
          <Toast variant="success" title="Issues now start with KIT" />
          <Toast variant="warning" title="That image is over 6 MB" description="Pick a smaller one." />
          <Toast
            variant="error"
            title="The export didn't work"
            description="Try with fewer pictures on the canvas."
          />
          <Toast variant="loading" title="Reading the recording" />
        </div>
      </div>
      <div className="col">
        <span className="cap">Raise one. They stack in the corner, and spread out under the pointer.</span>
        <div className="tries">
          <Button size="sm" variant="outline" onClick={() => toast({ title: "Link copied" })}>
            Copy link
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => toast({ title: "Page moved to trash", action: undo })}
          >
            Move to trash
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void toast.promise(new Promise((ok) => setTimeout(ok, 1600)), {
                loading: "Reading the recording",
                success: "Recording read",
                error: "The recording couldn't be read",
              })
            }
          >
            Read a recording
          </Button>
        </div>
      </div>
    </div>
  );
}
export default Example;
