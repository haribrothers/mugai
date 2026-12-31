import { Copy, Ellipsis, FileText, Pin, RefreshCw, Star, Trash2, X } from "lucide-react";
import { useState } from "react";
import { IconButton, ItemMark } from "../../src";
import { items } from "../data";

export const about = { group: "Actions", order: 2, height: 220, width: 620 } as const;

export const css = `
.bar { display: flex; align-items: center; gap: var(--space-1); max-width: 520px; padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4); border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); }
.bar > strong { flex: 1; min-width: 0; margin-left: var(--space-1); font-weight: 500; }
.set { display: flex; gap: var(--space-1); }
.state { display: grid; justify-items: center; gap: var(--space-1); min-width: 88px; font-size: 12px; color: var(--muted-foreground); }
`;
function Example() {
  const page = items.caching,
    [pinned, setPinned] = useState(true);
  return (
    <div className="col">
      <div>
        <p className="cap">Beside a title. Point at one, or press Tab, to read its name</p>
        <div className="bar">
          <ItemMark item={page} size={18} />
          <strong>{page.name}</strong>
          <IconButton label={pinned ? "Unpin" : "Pin"} active={pinned} onClick={() => setPinned(!pinned)}>
            <Pin size={15} />
          </IconButton>
          <IconButton label="Copy link">
            <Copy size={15} />
          </IconButton>
          <IconButton label="More">
            <Ellipsis size={16} />
          </IconButton>
          <IconButton label="Close" shortcut="Esc">
            <X size={16} />
          </IconButton>
        </div>
      </div>
      <div>
        <p className="cap">States</p>
        <div className="set">
          <span className="state">
            <IconButton label="Save as a page">
              <FileText size={15} />
            </IconButton>
            At rest
          </span>
          <span className="state">
            <IconButton label="Favourite" active>
              <Star size={15} />
            </IconButton>
            On
          </span>
          <span className="state">
            <IconButton label="Try again" disabled>
              <RefreshCw size={15} />
            </IconButton>
            Not possible
          </span>
          <span className="state">
            <IconButton label="Delete" className="hover:text-danger-text">
              <Trash2 size={15} />
            </IconButton>
            Deletes
          </span>
        </div>
      </div>
    </div>
  );
}
export default Example;
