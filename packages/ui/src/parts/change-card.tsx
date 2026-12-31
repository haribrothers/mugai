import { ArrowRight, Check, LogIn, MessageSquare, Send, Undo2 } from "lucide-react";
import { type ReactNode, useId } from "react";
import type { IssueState } from "#lib/types";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { ServiceLogo } from "../logos/service-logo";
import { AiText } from "./ai-text";
import { ItemMark, type MarkedItem } from "./item-mark";
import { KindIcon } from "./kind";
import { PriorityMark } from "./priority-mark";
import { StateMark } from "./state-mark";

/** An issue that AI would make. */
export interface AiNewIssue {
  id: string;
  title: string;
  /** 0 none, 1 urgent, 2 high, 3 medium, 4 low. */
  priority: 0 | 1 | 2 | 3 | 4;
  /** The first of its labels. */
  label?: string;
  note?: string;
  /** The box in front of it. */
  keep: boolean;
}
/** A status, with how much of its ring is filled. */
export interface AiStatus {
  state: IssueState;
  part?: number;
}
/** What AI wants to change. */
export type AiChange =
  | {
      kind: "issue";
      /** The project's name, or that it is in none. */
      place: string;
      /** They are smaller steps of one issue. */
      steps?: boolean;
      list: readonly AiNewIssue[];
      /** The status that new issues start with. */
      starts: IssueState;
    }
  | { kind: "page"; place: string; title: string /** Markdown. */; text: string }
  | { kind: "status" /** The issue's title. */; name: string; from: AiStatus; to: AiStatus }
  | { kind: "comment"; name: string; text: string }
  | {
      kind: "draw";
      /** The canvas. Left out, it makes a new one. */
      name?: string;
      /** The diagram, drawn to fill its box. */
      drawing: ReactNode;
      shapes: number;
      arrows: number;
    }
  | {
      kind: "send";
      /** The connected service: "slack". */
      service: string;
      /** Where, such as "#festival". */
      to: string;
      text: string;
    };

export interface ChangeCardProps {
  change: AiChange;
  /** "ask" waits for an answer, "done" has happened, "no" was refused. */
  state: "ask" | "done" | "no";
  /** Gets the change after a line was left out or the message was edited. */
  onChange?: (change: AiChange) => void;
  onDo: () => void;
  onRefuse: () => void;
  /** Allows this kind from now on, and makes the change. For an agent it names the agent and its project. */
  trust?: { agent?: string; project?: string; onAllow: () => void };
  /** This kind is allowed, but it read something from outside, so it asks. */
  outside?: boolean;
  /** It happened without asking, because this kind is allowed. */
  allowed?: boolean;
  /** The service is signed in on another device. The button then signs in here. */
  away?: { service: string; device: string; onSignIn: () => void };
  /** Opens what was changed or made. */
  onOpen?: () => void;
  opens?: MarkedItem;
  /** Left out for a message: what was sent can't be taken back. */
  onUndo?: () => void;
  /** A few words at the right of the last line. */
  note?: string;
  className?: string;
}
/** What the words about a change are made of. */
const facts = (change: AiChange) => {
  const what =
    change.kind === "issue" && change.steps
      ? "steps"
      : change.kind === "draw" && !change.name
        ? "canvas"
        : change.kind;
  const name = "place" in change ? change.place : change.kind === "send" ? change.to : (change.name ?? "");
  const kept = change.kind === "issue" ? change.list.filter((issue) => issue.keep).length : 0;
  return { what, name, kept, all: change.kind === "issue" ? change.list.length : 0 } as const;
};

/** Something AI wants to do, shown before it happens. */
export function ChangeCard(props: ChangeCardProps) {
  const { change, state, className } = props;
  const words = useWords().change;
  const { what, name, kept, all } = facts(change);
  const head = words.head[what](all);
  return (
    <section
      aria-label={head}
      className={cn(
        "mg-rise overflow-hidden rounded-card border bg-surface text-ui",
        state === "ask" ? "border-input" : "border-border",
        className,
      )}
    >
      <header className="flex h-9 items-center gap-2 border-b border-border px-3 text-meta">
        <span className="shrink-0 font-medium text-foreground">{head}</span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{words.where[what](name)}</span>
        {state === "done" && (
          <span className="flex shrink-0 items-center gap-1 text-accent-text">
            <Check size={13} strokeWidth={2.4} aria-hidden="true" />
            {words.did[what](kept, name)}
          </span>
        )}
        {state === "no" && <span className="shrink-0 text-muted-foreground">{words.refused}</span>}
      </header>
      <div
        className={cn(
          "px-3 py-2.5",
          state === "no" && "text-muted-foreground [&_img]:opacity-50 [&_svg]:opacity-50",
        )}
      >
        <What {...props} />
      </div>
      {state === "ask" && <Asks {...props} />}
      {state === "done" && <Done {...props} />}
    </section>
  );
}

function What({ change, state, onChange }: ChangeCardProps) {
  const words = useWords().change;
  const ask = state === "ask";
  switch (change.kind) {
    case "issue":
      return (
        <ul className="-mx-1 grid gap-px">
          {change.list.map((issue) => (
            <Issue
              key={issue.id}
              issue={issue}
              starts={change.starts}
              ask={ask}
              plain={change.steps}
              onKeep={(keep) =>
                onChange?.({
                  ...change,
                  list: change.list.map((other) => (other === issue ? { ...issue, keep } : other)),
                })
              }
            />
          ))}
        </ul>
      );
    case "page":
      return (
        <>
          <p className="mb-2 flex items-center gap-2 font-semibold">
            <KindIcon type="page" />
            {change.title}
          </p>
          <section
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a long page scrolls, and the keyboard has to reach it
            tabIndex={0}
            aria-label={change.title}
            className="-m-1 max-h-64 overflow-y-auto rounded-control p-1 text-meta"
          >
            <AiText text={change.text} />
          </section>
        </>
      );
    case "status":
      return (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="basis-full truncate font-medium">{change.name}</span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <StateMark {...change.from} />
            {change.from.state.name}
          </span>
          <ArrowRight size={13} className="text-muted-foreground" role="img" aria-label={words.to} />
          <span className="flex items-center gap-1.5">
            <StateMark {...change.to} />
            {change.to.state.name}
          </span>
        </div>
      );
    case "comment":
      return (
        <p className="flex gap-2">
          <MessageSquare size={14} className="mt-[3px] shrink-0 text-muted-foreground" aria-hidden="true" />
          {change.text}
        </p>
      );
    case "draw":
      return (
        <>
          <div
            aria-hidden="true"
            className="h-40 overflow-hidden rounded-control border border-border bg-canvas-ground"
          >
            {change.drawing}
          </div>
          <p className="mt-1.5 text-meta text-muted-foreground">
            {words.drawn(change.shapes, change.arrows)}
          </p>
        </>
      );
    case "send":
      return (
        <>
          <p className="mb-1.5 flex items-center gap-1.5 text-meta text-muted-foreground">
            <ServiceLogo id={change.service} size={14} />
            {change.to}
          </p>
          {ask ? (
            <textarea
              aria-label={words.message}
              value={change.text}
              onChange={(e) => onChange?.({ ...change, text: e.target.value })}
              className="field-sizing-content max-h-48 min-h-14 w-full resize-none rounded-control border border-border bg-background px-2.5 py-2"
            />
          ) : (
            <p className="whitespace-pre-wrap">{change.text}</p>
          )}
        </>
      );
  }
}

interface IssueProps {
  issue: AiNewIssue;
  starts: IssueState;
  ask: boolean;
  /** Without its priority. */
  plain?: boolean;
  onKeep: (keep: boolean) => void;
}
function Issue({ issue, starts, ask, plain, onKeep }: IssueProps) {
  const words = useWords();
  const Line = ask ? "label" : "div";
  return (
    <li>
      <Line
        className={cn(
          "flex min-h-8 items-start gap-2 rounded-control px-1 py-1.5 pointer-coarse:min-h-touch-min",
          ask && "cursor-pointer hover:bg-hover",
          !issue.keep && "text-muted-foreground",
        )}
      >
        {ask ? (
          <input
            type="checkbox"
            checked={issue.keep}
            onChange={(e) => onKeep(e.target.checked)}
            className="mt-[3px] size-3.5 shrink-0 accent-(--accent)"
          />
        ) : (
          <span className="mt-[3px]">
            <StateMark state={starts} />
          </span>
        )}
        {!plain && (
          <span
            role="img"
            className="mt-[3px]"
            title={words.priorities[issue.priority]}
            aria-label={words.priorities[issue.priority]}
          >
            <PriorityMark priority={issue.priority} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className={cn("block", !issue.keep && "line-through")}>{issue.title}</span>
          {issue.note && <span className="block text-meta text-muted-foreground">{issue.note}</span>}
        </span>
        {issue.label && (
          <span className="mt-px shrink-0 rounded-full border border-border px-1.5 text-tiny text-muted-foreground">
            {issue.label}
          </span>
        )}
      </Line>
    </li>
  );
}

const foot = "flex flex-wrap items-center gap-1.5 border-t border-border px-2 py-1.5";
function Asks({ change, onDo, onRefuse, trust, outside, away }: ChangeCardProps) {
  const words = useWords().change;
  const id = useId();
  const { what, kept } = facts(change);
  const nothing = (change.kind === "issue" && !kept) || (change.kind === "send" && !change.text.trim());
  const small = "px-1.5 text-meta text-muted-foreground";
  return (
    <footer className={foot}>
      {away && (
        <p className="basis-full px-1 text-meta text-muted-foreground">
          {words.away(away.service, away.device)}
        </p>
      )}
      {away ? (
        <Button size="sm" startIcon={<LogIn />} onClick={away.onSignIn}>
          {words.signIn}
        </Button>
      ) : (
        <Button
          size="sm"
          disabled={nothing}
          startIcon={change.kind === "send" ? <Send /> : undefined}
          onClick={onDo}
        >
          {words.verb[what](kept)}
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={onRefuse}>
        {words.no}
      </Button>
      <span className="flex-1" />
      {change.kind === "send" ? (
        <span className={small}>{words.always}</span>
      ) : (
        trust && (
          <>
            <button
              type="button"
              disabled={nothing}
              aria-describedby={id}
              onClick={trust.onAllow}
              className={cn(
                small,
                "reach h-7 rounded-control hover:bg-hover hover:text-foreground disabled:opacity-50",
              )}
            >
              {words.allow}
            </button>
            <p id={id} className={cn(small, "basis-full pb-1 text-right text-pretty")}>
              {words.trust(words.may[change.kind], trust)}
            </p>
          </>
        )
      )}
      {outside && <p className={cn(small, "basis-full pb-1 text-pretty")}>{words.outside}</p>}
    </footer>
  );
}

function Done({ change, onOpen, opens, onUndo, allowed, note }: ChangeCardProps) {
  const words = useWords().change;
  const end = allowed ? words.allowed : note;
  const undo = change.kind === "send" ? undefined : onUndo;
  if (!onOpen && !undo && !end) return null;
  return (
    <footer className={foot}>
      {onOpen && (
        <Button
          size="sm"
          variant="ghost"
          startIcon={opens && <ItemMark item={opens} size={15} />}
          onClick={onOpen}
        >
          {words.open}
        </Button>
      )}
      {undo && (
        <Button size="sm" variant="ghost" startIcon={<Undo2 />} onClick={undo}>
          {words.undo}
        </Button>
      )}
      <span className="flex-1" />
      {end && <span className="px-1.5 text-meta text-muted-foreground">{end}</span>}
    </footer>
  );
}
