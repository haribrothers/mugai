import { Smile } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Glyph, IconPicker } from "../../src";
import { projects } from "../data";

export const about = { group: "Inputs", order: 6, height: 540, width: 760, floats: true } as const;

export const css = `
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-8); align-items: start; }
.head { display: flex; align-items: center; gap: var(--space-3); font-size: var(--size-heading); font-weight: 600; }
.mark { display: grid; place-items: center; width: 48px; height: 48px; border: 0; border-radius: var(--radius-overlay); background: var(--muted); cursor: pointer; }
`;
function Example() {
  const project = projects[1]!,
    [own, setOwn] = useState(project.icon),
    [recent, setRecent] = useState(["🍲", "i:rocket:green", "🪔"]),
    [icon, setIcon] = useState<string | undefined>("i:chef-hat:marigold"),
    at = useRef<HTMLButtonElement>(null);
  useEffect(() => at.current?.click(), []);
  return (
    <div className="two">
      <div className="col">
        <span className="cap">A project's icon</span>
        <div className="head">
          <IconPicker value={own} recent={recent} onRecent={setRecent} onPick={setOwn}>
            <button ref={at} type="button" className="mark" aria-label="Change icon">
              <Glyph icon={own} size={28} />
            </button>
          </IconPicker>
          {project.name}
        </div>
      </div>
      <div className="col">
        <span className="cap">A page's icon, which can be taken off</span>
        <div className="head">
          {icon ? (
            <IconPicker value={icon} onPick={setIcon} onRemove={() => setIcon(undefined)}>
              <button type="button" className="mark" aria-label="Change icon">
                <Glyph icon={icon} size={28} />
              </button>
            </IconPicker>
          ) : (
            <IconPicker onPick={setIcon}>
              <Button variant="ghost" size="sm" startIcon={<Smile />}>
                Add icon
              </Button>
            </IconPicker>
          )}
          Menu for the festival
        </div>
      </div>
    </div>
  );
}
export default Example;
