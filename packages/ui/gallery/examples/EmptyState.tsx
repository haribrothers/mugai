import { Plus } from "lucide-react";
import { Button, EmptyState, Loading } from "../../src";

export const about = { group: "Content", order: 5, height: 500 } as const;

export const css = `
.box { border: 1px solid var(--border); border-radius: var(--radius-card); font-size: 14px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: stretch; }
.wait { height: 200px; }
`;
const Example = () => (
  <div className="col">
    <div className="box">
      <EmptyState
        title="Nothing in this folder yet"
        action={<Button startIcon={<Plus size={15} />}>Add something</Button>}
      >
        Make something here, or drag things in from the sidebar.
      </EmptyState>
    </div>
    <div className="two">
      <div>
        <p className="cap">A filter that leaves nothing</p>
        <div className="box wait">
          <EmptyState
            title="No issue matches this view"
            action={
              <Button size="sm" variant="secondary">
                Show all issues
              </Button>
            }
          />
        </div>
      </div>
      <div>
        <p className="cap">Something heavy on its way</p>
        <div className="box wait">
          <Loading />
        </div>
      </div>
    </div>
  </div>
);
export default Example;
