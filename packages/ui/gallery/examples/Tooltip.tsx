import { Lock, SquareTerminal, Star } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Button, Tooltip } from "../../src";

export const about = { group: "Overlays", order: 4, height: 220, floats: true } as const;

export const css = `
.four { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-6); }
.box { display: grid; justify-items: center; align-content: start; gap: var(--space-4); }
.tool { display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: var(--radius-control); background: none; color: var(--muted-foreground); cursor: pointer; }
.tool:hover { background: var(--hover); color: var(--foreground); }
`;
/** Open from the start. Once the pointer moves it comes and goes as it does in the app. */
function Shown(props: Omit<ComponentProps<typeof Tooltip>, "open" | "onOpenChange" | "side">) {
  const [open, setOpen] = useState(true),
    live = useRef(false);
  useEffect(() => {
    const go = () => {
      live.current = true;
      setOpen(false);
    };
    addEventListener("pointermove", go, { once: true });
    addEventListener("keydown", go, { once: true });
    return () => {
      removeEventListener("pointermove", go);
      removeEventListener("keydown", go);
    };
  }, []);
  return <Tooltip side="bottom" open={open} onOpenChange={(o) => live.current && setOpen(o)} {...props} />;
}
function Example() {
  return (
    <div className="four">
      <div className="box">
        <span className="cap">A label</span>
        <Shown content="Add to favourites">
          <button type="button" className="tool" aria-label="Add to favourites">
            <Star size={15} />
          </button>
        </Shown>
      </div>
      <div className="box">
        <span className="cap">With its keys</span>
        <Shown content="Terminal" shortcut="Ctrl+`">
          <button type="button" className="tool" aria-label="Terminal">
            <SquareTerminal size={15} />
          </button>
        </Shown>
      </div>
      <div className="box">
        <span className="cap">Longer than a line</span>
        <Shown content="Only an admin can change how the workspace looks">
          <button type="button" className="tool" aria-label="Who can change this">
            <Lock size={15} />
          </button>
        </Shown>
      </div>
      <div className="box">
        <span className="cap">On a button that is off</span>
        <Shown content="Write what it should do first">
          <Button size="sm" disabled>
            Turn on
          </Button>
        </Shown>
      </div>
    </div>
  );
}
export default Example;
