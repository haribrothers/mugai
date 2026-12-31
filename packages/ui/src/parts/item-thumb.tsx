import { type ReactNode, useEffect, useState } from "react";
import { useDays } from "#lib/days";
import type { Cover, IssueState, KindName, SecretKind } from "#lib/types";
import { cn } from "#lib/utils";
import { CanvasBoard, type CanvasLine, type CanvasThing } from "./canvas-board";
import { CoverArt } from "./cover";
import { type IssuePerson, PersonFace } from "./issue-parts";
import { kindIcons } from "./kind";
import { PriorityMark } from "./priority-mark";
import { SecretMark } from "./secret-mark";
import { StateMark } from "./state-mark";
import { fitPeaks } from "./voice-player";

/** One block of a page, as plain words. */
export type PageBit =
  | { kind: "text" | "heading" | "callout" | "code"; text: string }
  | { kind: "tasks"; tasks: readonly { text: string; done?: boolean }[] }
  | { kind: "table"; rows: readonly (readonly string[])[] };
/** One block of a scratchpad. */
export type PadBit =
  | { kind: "text" | "code"; text: string }
  | { kind: "tasks"; tasks: readonly { text: string; done?: boolean }[] }
  /** Lines with what they come to. The total has a line above it. */
  | { kind: "sum"; lines: readonly { text: string; result?: string; look?: "head" | "total" }[] };
/** A cell: its words, or one of a column's choices with its paint. */
export type TableBit = string | { name: string; color: string };

/** What a picture of an item is drawn from. */
export type ItemPicture =
  | { of: "page"; cover?: Cover; bits: readonly PageBit[] }
  | { of: "canvas"; things: CanvasThing[]; lines?: CanvasLine[] }
  | { of: "table"; columns: readonly string[]; rows: readonly (readonly TableBit[])[] }
  | { of: "pad"; bits: readonly PadBit[] }
  | {
      of: "issue";
      key: string;
      state: IssueState;
      part?: number;
      priority: number;
      person?: IssuePerson;
      text?: string;
      labels?: readonly string[];
      /** As 2026-12-28. */
      due?: string;
    }
  | { of: "voice"; peaks: readonly number[] }
  | { of: "image"; src: string }
  /** Never the value: only its mark and dots. */
  | { of: "secret"; secret: SecretKind; icon?: string }
  /** Nothing to show yet but its kind. */
  | { of: "kind"; type: KindName };

export interface ItemThumbProps {
  picture: ItemPicture;
  /** Gives it its size. */
  className?: string;
}
/** What an item looks like at a glance. It says nothing to a screen reader, and nothing in it can be used. */
export function ItemThumb({ picture, className }: ItemThumbProps) {
  return (
    <div inert aria-hidden="true" className={cn("relative overflow-hidden bg-surface text-left", className)}>
      {draw(picture)}
    </div>
  );
}
function draw(p: ItemPicture): ReactNode {
  switch (p.of) {
    case "page":
      return (
        <div className="flex h-full flex-col">
          {p.cover && <CoverArt cover={p.cover} live={false} className="h-[34%] shrink-0" />}
          <PageBits bits={p.bits} />
        </div>
      );
    case "canvas":
      return <CanvasPicture things={p.things} lines={p.lines} />;
    case "table":
      return <TableBits columns={p.columns} rows={p.rows} />;
    case "pad":
      return <PadBits bits={p.bits} />;
    case "issue":
      return <IssuePicture {...p} />;
    case "voice":
      return (
        <div className="grid h-full place-items-center">
          <div className="flex h-10 items-center gap-[3px]">
            {fitPeaks(p.peaks, 26).map((loud, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its place in the sound
                key={i}
                className="w-[3px] rounded-full bg-(--obj-voice-ink)"
                style={{ height: `${Math.max(10, loud * 100)}%` }}
              />
            ))}
          </div>
        </div>
      );
    case "image":
      return <img src={p.src} alt="" className="size-full object-cover" />;
    case "secret":
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 bg-muted/60">
          <SecretMark kind={p.secret} icon={p.icon} size={40} />
          <span className="font-mono text-tiny tracking-[0.2em] text-faint-foreground">••••••••</span>
        </div>
      );
    case "kind": {
      const Icon = kindIcons[p.type];
      return (
        <div
          className="grid h-full place-items-center"
          style={{ background: `var(--obj-${p.type})`, color: `var(--obj-${p.type}-ink)` }}
        >
          <Icon size={26} strokeWidth={1.6} />
        </div>
      );
    }
  }
}

/** Drawn by the canvas's own parts, once it is in view or close to it. */
function CanvasPicture({ things, lines }: { things: CanvasThing[]; lines?: CanvasLine[] }) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!box || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver((all) => setNear(all.at(-1)?.isIntersecting ?? false), {
      rootMargin: "300px",
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [box]);
  return (
    <div ref={setBox} className="h-full bg-canvas-ground">
      {near && <CanvasBoard label="" things={things} lines={lines} picture />}
    </div>
  );
}

const Task = ({ text, done }: { text: string; done?: boolean }) => (
  <div className="flex items-center gap-1">
    <span
      className={cn("size-2 shrink-0 rounded-tick border border-input", done && "border-accent bg-accent")}
    />
    <span className="truncate">{text}</span>
  </div>
);

function PageBits({ bits }: { bits: readonly PageBit[] }) {
  const one = (bit: PageBit) => {
    switch (bit.kind) {
      case "heading":
        return <div className="mt-1 text-tiny font-semibold text-foreground">{bit.text}</div>;
      case "callout":
        return <div className="my-1 rounded-mark bg-accent-subtle px-1.5 py-1">{bit.text}</div>;
      case "code":
        return <div className="my-1 truncate rounded-mark bg-code px-1.5 py-1 font-mono">{bit.text}</div>;
      case "tasks":
        return bit.tasks.slice(0, 3).map((task) => <Task key={task.text} {...task} />);
      case "table":
        return (
          <div className="my-1 grid overflow-hidden rounded-tick border border-border">
            {bit.rows.slice(0, 4).map((row, y) => (
              <div
                key={row.join()}
                className={cn(
                  "flex gap-2 px-1.5 py-px",
                  y ? "border-t border-border" : "font-semibold text-foreground",
                )}
              >
                {row.slice(0, 3).map((cell) => (
                  <span key={cell} className="min-w-0 flex-1 truncate">
                    {cell}
                  </span>
                ))}
              </div>
            ))}
          </div>
        );
      default:
        return <div className="line-clamp-2">{bit.text}</div>;
    }
  };
  return (
    <div className="min-h-0 flex-1 overflow-hidden px-4 pt-3 text-mini leading-[1.5] text-muted-foreground">
      {bits.slice(0, 9).map((bit, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a block is its place on the page
        <div key={i} className="contents">
          {one(bit)}
        </div>
      ))}
    </div>
  );
}

function TableBits({
  columns,
  rows,
}: {
  columns: readonly string[];
  rows: readonly (readonly TableBit[])[];
}) {
  const cell = "truncate border-b border-border px-1.5 py-1";
  return (
    <table className="mt-2 ml-3 w-[calc(100%-12px)] table-fixed text-mini text-muted-foreground">
      <tbody>
        <tr>
          {columns.slice(0, 4).map((name) => (
            <th key={name} className={cn(cell, "text-left font-semibold text-foreground")}>
              {name}
            </th>
          ))}
        </tr>
        {rows.slice(0, 6).map((row, y) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a row is its place in the table
          <tr key={y}>
            {row.slice(0, 4).map((bit, x) => (
              <td key={columns[x]} className={cell}>
                {typeof bit === "string" ? (
                  bit
                ) : (
                  <span
                    className="rounded-full px-1"
                    style={{ background: `var(--cv-${bit.color})`, color: `var(--cv-${bit.color}-ink)` }}
                  >
                    {bit.name}
                  </span>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PadBits({ bits }: { bits: readonly PadBit[] }) {
  const one = (bit: PadBit) => {
    switch (bit.kind) {
      case "tasks":
        return bit.tasks.slice(0, 9).map((task) => <Task key={task.text} {...task} />);
      case "sum":
        return bit.lines.slice(0, 12).map((line, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place in the sum
            key={i}
            className={cn(
              "flex min-h-[1.55em] gap-2",
              line.look && "font-semibold text-foreground",
              line.look === "total" && "border-t border-border",
            )}
          >
            <span className="min-w-0 flex-1 truncate">{line.text}</span>
            <span className="tabular-nums">{line.result}</span>
          </div>
        ));
      default:
        return (
          <div
            className={cn(
              "break-words whitespace-pre-wrap",
              bit.kind === "code" && "font-mono",
              bit.kind === "code" && bits.length > 1 && "rounded-mark bg-code px-1.5 py-1",
            )}
          >
            {bit.text.slice(0, 900)}
          </div>
        );
    }
  };
  return (
    <div className="grid h-full content-start gap-1.5 overflow-hidden px-4 pt-3 text-mini leading-[1.55] text-muted-foreground">
      {bits.slice(0, 6).map((bit, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a block is its place in the scratchpad
        <div key={i}>{one(bit)}</div>
      ))}
    </div>
  );
}

function IssuePicture(p: Extract<ItemPicture, { of: "issue" }>) {
  const { due } = useDays();
  return (
    <div className="flex h-full flex-col px-4 pt-3 pb-3 text-mini leading-[1.5] text-muted-foreground">
      <div className="flex items-center gap-1.5 text-meta">
        <StateMark state={p.state} part={p.part} size={14} />
        <span className="tabular-nums">{p.key}</span>
        <span className="flex-1" />
        <PriorityMark priority={p.priority} />
        {p.person && <PersonFace person={p.person} />}
      </div>
      <p className="mt-2 line-clamp-2">{p.text}</p>
      <div className="mt-auto flex gap-1 overflow-hidden">
        {p.labels?.map((label) => (
          <span key={label} className="shrink-0 rounded-full border border-border px-1.5">
            {label}
          </span>
        ))}
        {p.due && <span className="ml-auto shrink-0 text-foreground">{due(p.due)}</span>}
      </div>
    </div>
  );
}
