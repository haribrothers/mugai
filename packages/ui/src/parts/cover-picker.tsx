import { ImageUp, MoveVertical, Shuffle, Trash2 } from "lucide-react";
import { type ReactElement, useRef, useState } from "react";
import type { Cover } from "#lib/types";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { toast } from "#ui/toast";
import { SmallButton } from "./copyable";
import { CoverArt } from "./cover";
import { palettes } from "./palettes";

const tabs = ["hills", "moving", "color", "image"] as const;
type Tab = (typeof tabs)[number];
const moving = ["fireflies", "dawn", "drift"] as const;
const plain = ["color", "gradient"] as const;
/** 6 MB. */
const largest = 6_000_000;

function tabOf(cover?: Cover | null): Tab {
  if (!cover || cover.kind === "hills") return "hills";
  if (cover.kind === "image") return "image";
  return cover.kind === "color" || cover.kind === "gradient" ? "color" : "moving";
}

export interface CoverPickerProps {
  cover: Cover | null | undefined;
  /** Runs at every choice. Null takes the cover away. */
  onChange: (cover: Cover | null) => void;
  /** Keeps a picture that somebody chose, and answers with its address. */
  keep: (file: File) => Promise<string>;
  /** The button that opens it. */
  children: ReactElement;
  /** Its name for a screen reader. "Cover" when left out. */
  title?: string;
}
export function CoverPicker({ cover, onChange, keep, children, title }: CoverPickerProps) {
  const words = useWords().cover;
  const [tab, setTab] = useState<Tab>(tabOf(cover));
  const [first, setFirst] = useState(cover?.seed ?? 3);
  const file = useRef<HTMLInputElement>(null);

  const palette = cover && cover.kind !== "image" ? cover.value : "green";
  const ring = "ring-2 ring-ring ring-offset-2 ring-offset-popover";
  const tile = "overflow-hidden rounded-control";
  const paint = (value: string) => {
    if (tab === "hills")
      onChange({ kind: "hills", value, seed: cover?.kind === "hills" ? cover.seed : first });
    else onChange({ kind: cover && tabOf(cover) === "moving" ? cover.kind : "fireflies", value });
  };
  const take = async (picked?: File) => {
    if (!picked) return;
    if (picked.size > largest) toast.error(words.tooBig);
    else onChange({ kind: "image", value: await keep(picked), y: 50 });
  };

  return (
    <Popover side="bottom" align="end">
      <PopoverTrigger render={children} />
      <PopoverContent className="w-[376px] p-3" aria-label={title ?? words.title}>
        <div className="mb-3 flex items-center gap-1">
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "h-7 rounded-control px-2.5 text-meta font-medium",
                tab === id ? "bg-nav-active text-foreground" : "text-muted-foreground hover:bg-hover",
              )}
            >
              {words.tabs[id]}
            </button>
          ))}
          <span className="flex-1" />
          {tab === "hills" && (
            <SmallButton label={words.others} onClick={() => setFirst((n) => n + 6)}>
              <Shuffle size={14} />
            </SmallButton>
          )}
          {cover && (
            <SmallButton
              label={words.remove}
              onClick={() => onChange(null)}
              className="hover:text-danger-text"
            >
              <Trash2 size={14} />
            </SmallButton>
          )}
        </div>
        {(tab === "hills" || tab === "moving") && (
          <div className="mb-3 grid grid-cols-8 gap-1.5" role="group" aria-label={words.colours}>
            {palettes.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-label={words.palettes[p.id]}
                title={words.palettes[p.id]}
                aria-pressed={palette === p.id}
                onClick={() => paint(p.id)}
                className={cn("h-7 rounded-control", palette === p.id && ring)}
                style={{ background: `linear-gradient(${p.high} 45%, ${p.ground} 45%)` }}
              />
            ))}
          </div>
        )}
        {tab === "hills" && (
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <button
                key={first + n}
                type="button"
                aria-label={words.place(n + 1)}
                aria-pressed={cover?.kind === "hills" && cover.seed === first + n}
                onClick={() => onChange({ kind: "hills", value: palette, seed: first + n })}
                className={cn(tile, cover?.kind === "hills" && cover.seed === first + n && ring)}
              >
                <CoverArt cover={{ kind: "hills", value: palette, seed: first + n }} className="h-16" />
              </button>
            ))}
          </div>
        )}
        {tab === "moving" && (
          <div className="grid grid-cols-3 gap-2">
            {moving.map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={cover?.kind === kind}
                onClick={() => onChange({ kind, value: palette })}
                className="rounded-control text-meta text-muted-foreground"
              >
                <CoverArt
                  cover={{ kind, value: palette }}
                  className={cn("mb-1.5 h-16 rounded-control", cover?.kind === kind && ring)}
                />
                {words.kinds[kind]}
              </button>
            ))}
          </div>
        )}
        {tab === "color" &&
          plain.map((kind) => (
            <div key={kind} role="group" aria-label={words.kinds[kind]} className="mb-2 last:mb-0">
              <p className="mb-1.5 text-tiny text-muted-foreground">{words.kinds[kind]}</p>
              <div className="grid grid-cols-4 gap-2">
                {palettes.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={words.palettes[p.id]}
                    title={words.palettes[p.id]}
                    aria-pressed={cover?.kind === kind && cover.value === p.id}
                    onClick={() => onChange({ kind, value: p.id })}
                    className={cn(tile, cover?.kind === kind && cover.value === p.id && ring)}
                  >
                    <CoverArt cover={{ kind, value: p.id }} className="h-10" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        {tab === "image" && (
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => file.current?.click()}
              className="grid h-24 w-full place-items-center rounded-card border border-dashed border-input text-muted-foreground hover:border-input-hover hover:bg-hover"
            >
              <span className="flex items-center gap-2 text-ui">
                <ImageUp size={16} />
                {words.choose}
              </span>
            </button>
            {cover?.kind === "image" && (
              <label className="flex items-center gap-2 text-meta text-muted-foreground">
                <MoveVertical size={14} />
                {words.position}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cover.y ?? 50}
                  onChange={(e) => onChange({ ...cover, y: clamp(Number(e.target.value), 0, 100) })}
                  className="flex-1 accent-(--accent)"
                />
              </label>
            )}
            <input
              ref={file}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => void take(e.target.files?.[0])}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
