import { ArrowUpRight } from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";
import type { CanvasColor, CanvasLook, TextStyles } from "#lib/canvas";
import { type CanvasThingProps, useCanvasGround, useSketch } from "#lib/canvas-context";
import { highlight } from "#lib/highlight";
import type { KindName } from "#lib/types";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Avatar } from "#ui/avatar";
import { CanvasGrid, CanvasKanban, type GridThing, type KanbanThing } from "./canvas-lists";
import { CanvasText, inkOnCanvas, Words } from "./canvas-text";
import { Glyph } from "./glyph";
import type { MarkedItem } from "./item-mark";
import { KindMark } from "./kind";
import { StateMark } from "./state-mark";

interface Looks {
  /** Of the words, in px. */
  size?: number;
  /** Its own look. Without one it follows the canvas. */
  look?: CanvasLook;
}
export interface FrameThing extends Looks {
  type: "frame";
  title: string;
  fill: CanvasColor;
}
export interface IconThing extends Looks {
  type: "icon";
  /** An emoji, a drawn icon with its colour ("i:truck:marigold"), or the address of a picture. */
  icon: string;
  label: string;
  /** Hides the label. It is still the icon's name. */
  bare?: boolean;
}
export interface TextThing extends TextStyles {
  type: "text";
  text: string;
  look?: CanvasLook;
}
export interface MindThing extends Looks {
  type: "mind";
  text: string;
  /** The middle of the map. */
  root?: boolean;
  tint: CanvasColor;
}
export interface CodeThing {
  type: "code";
  text: string;
  /** Such as "typescript". */
  lang: string;
  size?: number;
}
export interface ImageThing {
  type: "image";
  src: string;
  /** What the picture shows. */
  alt: string;
}
export interface StampThing {
  type: "stamp";
  emoji: string;
}
/** A live card for something in the workspace. Without the item it says that it is in the trash. */
export interface ItemThing {
  type: "item";
  item:
    | (Omit<MarkedItem, "type"> & { type: KindName; title: string /** An issue's key. */; hint?: string })
    | null;
  /** The name of who works on it. */
  assignee?: string;
  /** What is in it, small. */
  picture?: ReactNode;
  size?: number;
}
/** What a canvas keeps, for each kind of thing. Notes, shapes, lines and comments have their own part. */
export type CanvasItemProps =
  | FrameThing
  | IconThing
  | TextThing
  | MindThing
  | CodeThing
  | ImageThing
  | StampThing
  | ItemThing
  | KanbanThing
  | GridThing;

type On<T> = T & Omit<CanvasThingProps<T>, "onChange"> & { onChange?: (change: Partial<T>) => void };
export type CanvasItemActs = Omit<CanvasThingProps<never>, "onChange"> & {
  /** Gets what changed. Without it the thing can only be looked at. */
  onChange?: (change: Record<string, unknown>) => void;
  /** Opens the item of a card. */
  onOpen?: () => void;
  /** Adds a topic to a mind map: under this one, or beside it. */
  onBranch?: (how: "child" | "sibling") => void;
  /** Makes an issue from a card of a board. */
  onIssue?: (card: string) => void;
};

/** One thing on a canvas that is no note, shape, line or comment. */
export function CanvasItem(props: CanvasItemProps & CanvasItemActs) {
  switch (props.type) {
    case "frame":
      return <FrameItem {...props} />;
    case "icon":
      return <IconItem {...props} />;
    case "text":
      return <TextItem {...props} />;
    case "mind":
      return <MindItem {...props} />;
    case "code":
      return <CodeItem {...props} />;
    case "image":
      return <ImageItem key={props.src} {...props} />;
    case "stamp":
      return <StampItem {...props} />;
    case "item":
      return <ItemCard {...props} />;
    case "kanban":
      return <CanvasKanban {...props} />;
    case "grid":
      return <CanvasGrid {...props} />;
  }
}

function FrameItem({
  title,
  fill,
  size = 13,
  look,
  w = 400,
  h = 300,
  picked,
  writing,
  onWriting,
  onChange,
}: On<FrameThing>) {
  const words = useWords().canvas;
  const { zoom, picture } = useCanvasGround();
  const sketch = useSketch(look);
  const line = `color-mix(in oklab, var(--cv-${fill}-line) 46%, transparent)`;
  return (
    <div
      className={cn("relative rounded-control border-[1.5px]", sketch && "border-dashed", picked && "cv-on")}
      style={{
        width: w,
        height: h,
        borderColor: line,
        background: `color-mix(in oklab, var(--cv-${fill}) ${fill === "paper" ? 72 : 36}%, transparent)`,
      }}
    >
      {/* The name keeps its size while the canvas gets smaller. */}
      <div
        className="absolute bottom-full left-0 origin-bottom-left px-1 pb-1.5"
        style={{ transform: `scale(${picture ? 1 : clamp(1 / zoom, 0.7, 3)})` }}
      >
        <Words
          value={title}
          single
          label={words.frameName}
          placeholder={words.frame}
          writing={writing}
          onWriting={onWriting}
          onChange={onChange && ((value) => onChange({ title: value }))}
          className={cn(
            "min-w-10 font-semibold whitespace-nowrap text-muted-foreground",
            sketch && "font-hand",
          )}
          style={{ fontSize: size }}
        />
      </div>
    </div>
  );
}

/** How big an icon is drawn in its room. Without a label it fills the room. */
export const iconSide = (width: number, bare?: boolean) =>
  bare ? clamp(width - 12, 28, 140) : Math.max(28, Math.min(width, 260) * 0.54);
const address = (icon: string) => /^(https?:|data:|blob:|\.{0,2}\/)/.test(icon);
function IconItem({
  icon,
  label,
  bare,
  size,
  look,
  w = 104,
  h,
  picked,
  writing,
  onWriting,
  onChange,
}: On<IconThing>) {
  const words = useWords().canvas;
  const sketch = useSketch(look);
  const side = iconSide(w, bare);
  return (
    <div
      title={bare ? label : undefined}
      className={cn("flex flex-col items-center gap-1.5 rounded-control pt-1.5", picked && "cv-on")}
      style={{ width: w, height: h ?? w }}
    >
      {address(icon) ? (
        <img src={icon} alt="" width={side} height={side} draggable={false} className="shrink-0" />
      ) : (
        <Glyph icon={icon} size={side} />
      )}
      {bare ? (
        <span className="sr-only">{label}</span>
      ) : (
        <Words
          value={label}
          label={words.iconName}
          placeholder={picked ? words.name : undefined}
          writing={writing}
          onWriting={onWriting}
          onChange={onChange && ((value) => onChange({ label: value }))}
          className={cn("w-[140%] shrink-0 text-center leading-tight font-medium", sketch && "font-hand")}
          style={{ fontSize: size ?? (sketch ? 14 : 12.5) }}
        />
      )}
    </div>
  );
}

function TextItem({
  type: _,
  text,
  look,
  w,
  h: _h,
  picked,
  writing,
  onWriting,
  onChange,
  ...styles
}: On<TextThing>) {
  const words = useWords().canvas;
  const sketch = useSketch(look);
  return (
    <div
      className={cn("rounded-badge px-1.5 py-0.5", !w && "w-max max-w-[640px]", picked && "cv-on")}
      style={{ width: w }}
    >
      <CanvasText
        value={text}
        look={styles}
        auto={20}
        hand={sketch}
        base="var(--foreground)"
        tone={inkOnCanvas}
        label={words.text}
        placeholder={words.text}
        writing={writing}
        onWriting={onWriting}
        onChange={onChange && ((value) => onChange({ text: value }))}
        className={cn("min-w-4 leading-[1.2]", styles.bold && "tracking-[-0.02em]")}
      />
    </div>
  );
}

function MindItem({
  text,
  root,
  tint,
  size = root ? 19 : 14,
  look,
  picked,
  writing,
  onWriting,
  onChange,
  onBranch,
}: On<MindThing> & Pick<CanvasItemActs, "onBranch">) {
  const words = useWords().canvas;
  const sketch = useSketch(look);
  const line = `var(--cv-${tint}-line)`;
  return (
    <div
      className={cn(
        "w-max min-w-14 rounded-full border-2 px-4 text-center",
        root ? "py-2.5 font-semibold" : "py-1.5",
        sketch && "font-hand",
        picked && "cv-on",
      )}
      style={{
        fontSize: size,
        lineHeight: 1.45,
        maxWidth: Math.max(280, size * 14),
        borderColor: line,
        background: root
          ? `color-mix(in oklab, ${line} var(--strong), var(--cv-${tint}-ink))`
          : `var(--cv-${tint})`,
        color: root ? "var(--canvas-ground)" : `var(--cv-${tint}-ink)`,
      }}
    >
      <Words
        value={text}
        label={words.idea}
        placeholder={words.idea}
        writing={writing}
        onWriting={onWriting}
        onChange={onChange && ((value) => onChange({ text: value }))}
        // Tab goes on under this topic, Enter beside it.
        onKey={({ name, back }) => {
          if (!onBranch || back || (name !== "Tab" && name !== "Enter")) return false;
          onBranch(name === "Tab" || root ? "child" : "sibling");
          return true;
        }}
      />
    </div>
  );
}

function CodeItem({ text, lang, size = 12.5, w, picked, writing, onWriting, onChange }: On<CodeThing>) {
  const words = useWords().canvas;
  return (
    <div
      className={cn(
        "cv-lifted rounded-control border border-border bg-surface font-mono leading-[1.6]",
        !w && "w-max min-w-64",
        picked && "cv-on",
      )}
      style={{ fontSize: size, width: w }}
    >
      <div className="px-3 pt-2 text-tiny text-muted-foreground">{lang || words.code}</div>
      <Words
        value={text}
        label={words.code}
        placeholder={onChange ? words.writeCode : words.noCode}
        writing={writing}
        onWriting={onWriting}
        onChange={onChange && ((value) => onChange({ text: value }))}
        className="mx-3 mt-1 mb-3 whitespace-pre"
      >
        <CodeWords code={text} language={lang} />
      </Words>
    </div>
  );
}
/** Code with a colour for each kind of word in it. */
export function CodeWords({ code, language }: { code: string; language: string }) {
  return highlight(code, language).map(({ text, mark }, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the same word comes back many times
    <span key={i} data-code={mark}>
      {text}
    </span>
  ));
}

function ImageItem({ src, alt, w = 200, h = 110, picked }: On<ImageThing>) {
  const { cover } = useWords();
  const [broken, setBroken] = useState(false);
  const shape = cn("block rounded-control", picked && "cv-on");
  if (!src || broken)
    return (
      <div
        role="img"
        aria-label={[alt, cover.broken].filter(Boolean).join(". ")}
        className={cn(
          shape,
          "flex items-center justify-center overflow-hidden border border-dashed border-input bg-muted px-4 text-center text-ui text-muted-foreground",
        )}
        style={{ width: w, height: h }}
      >
        {cover.broken}
      </div>
    );
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      onError={() => setBroken(true)}
      className={cn(shape, "object-cover")}
      style={{ width: w, height: h }}
    />
  );
}

function StampItem({ emoji, w = 44, picked }: On<StampThing>) {
  return (
    <div
      role="img"
      aria-label={emoji}
      className={cn("mg-stamp grid place-items-center rounded-full leading-none", picked && "cv-on")}
      style={{ width: w, height: w, fontSize: w * 0.8 }}
    >
      {emoji}
    </div>
  );
}

function ItemCard({
  item,
  assignee,
  picture,
  size = 13,
  w = 248,
  picked,
  onOpen,
}: On<ItemThing> & Pick<CanvasItemActs, "onOpen">) {
  const all = useWords();
  const words = all.canvas;
  if (!item)
    return (
      <div className="w-max rounded-card border border-dashed border-input bg-surface px-3 py-2 text-muted-foreground">
        {words.trashed}
      </div>
    );
  return (
    <div
      className={cn("cv-lifted rounded-overlay border border-border bg-surface text-ui", picked && "cv-on")}
      style={{ width: w }}
    >
      <div className="flex items-center gap-2.5 px-3 py-2.5" style={{ zoom: size / 13 } as CSSProperties}>
        {item.type === "issue" && item.state ? (
          <span className="grid size-6 place-items-center">
            <StateMark state={item.state} part={item.part} />
          </span>
        ) : (
          <KindMark type={item.type} size={26} />
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{item.title}</div>
          <div className="truncate text-tiny text-muted-foreground">{item.hint ?? all.kinds[item.type]}</div>
        </div>
        {assignee && <Avatar name={assignee} size="xs" />}
        {onOpen && (
          <button
            type="button"
            aria-label={words.openBeside(item.title)}
            title={words.openBeside(item.title)}
            onClick={onOpen}
            className="reach grid size-6 place-items-center rounded-badge text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground"
          >
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        )}
      </div>
      {picture && <div className="h-24 overflow-hidden border-t border-border">{picture}</div>}
    </div>
  );
}
