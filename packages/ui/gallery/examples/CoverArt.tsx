import { parts } from "@mugai/copy";
import { Image } from "lucide-react";
import { useState } from "react";
import { Button, type Cover, CoverArt, CoverPicker, palettes } from "../../src";

export const about = { group: "Content", order: 4, height: 530 } as const;

export const css = `
.top { position: relative; }
.top .pick { position: absolute; right: 16px; bottom: 12px; }
.three { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.eight { display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px; }
.name { margin: 6px 0 0; font-size: 12px; color: var(--muted-foreground); }
`;
const kinds = [
  ["hills", "Places", "green"],
  ["gradient", "Colours, soft", "blue"],
  ["color", "Colours, plain", "clay"],
  ["fireflies", "Moving, Fireflies", "night"],
  ["dawn", "Moving, First light", "green"],
  ["drift", "Moving, Slow colour", "marigold"],
] as const;
function Example() {
  const [cover, setCover] = useState<Cover | null>({ kind: "hills", value: "marigold", seed: 6 });
  return (
    <div className="col">
      <div className="top">
        {cover ? <CoverArt cover={cover} className="h-36 rounded-card" /> : <div className="h-36" />}
        <div className="pick">
          <CoverPicker cover={cover} onChange={setCover} keep={async (file) => URL.createObjectURL(file)}>
            <Button size="sm" variant="outline" startIcon={<Image size={14} />}>
              {cover ? "Change cover" : "Add a cover"}
            </Button>
          </CoverPicker>
        </div>
      </div>
      <div className="three">
        {kinds.map(([kind, name, value]) => (
          <div key={kind}>
            <CoverArt cover={{ kind, value, seed: 4 }} className="h-20 rounded-control" />
            <p className="name">{name}</p>
          </div>
        ))}
      </div>
      <div className="eight">
        {palettes.map((p) => (
          <div key={p.id}>
            <CoverArt cover={{ kind: "hills", value: p.id, seed: 3 }} className="h-12 rounded-control" />
            <p className="name">{parts.cover.palettes[p.id as keyof typeof parts.cover.palettes]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
export default Example;
