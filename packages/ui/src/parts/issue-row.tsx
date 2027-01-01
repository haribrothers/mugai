import { ChevronRight, Flag, IterationCw } from "lucide-react";
import type { ComponentProps, MouseEvent } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Glyph } from "./glyph";
import {
  AssigneeItems,
  BlockedMark,
  DueText,
  EstimateMark,
  estimateName,
  type Issue,
  type IssueChange,
  type IssueOptions,
  isOpen,
  PersonFace,
  PriorityItems,
  PropertyMenu,
  PullMark,
  RepeatMark,
  StateItems,
  StatusMark,
  StepsDone,
  stateOf,
} from "./issue-parts";
import { LabelPill } from "./pill";
import { PriorityMark } from "./priority-mark";

/** What a person can choose to see on a row or a card. Title, status and priority always show. */
export type IssueShow =
  "key" | "labels" | "due" | "estimate" | "assignee" | "milestone" | "cycle" | "project" | "pull";

/** What a row and a card have in common. */
export interface IssueViewProps {
  issue: Issue;
  options: IssueOptions;
  show: ReadonlySet<IssueShow>;
  onChange: (change: IssueChange) => void;
  /** Opens it. The event says which keys were down, for picking several. */
  onOpen: (e: MouseEvent<HTMLElement>) => void;
  /** It is being dragged, and a copy follows the pointer. */
  dragging?: boolean;
  /** It was just dropped here. */
  landed?: boolean;
}
export interface IssueRowProps extends IssueViewProps, Omit<ComponentProps<"li">, "onChange" | "children"> {
  /** The middle button on the title: shows it beside the list. */
  onPeek?: () => void;
  /** It is one of those that are picked. */
  picked?: boolean;
  /** It waits in triage, and somebody else decides about it. */
  waits?: boolean;
}
const mark =
  "grid size-6 shrink-0 place-items-center rounded-badge text-muted-foreground hover:bg-muted-hover";

/** One issue on one line of a list. Each mark on it is also the button that changes it. */
export function IssueRow({
  issue,
  options,
  show,
  onChange,
  onOpen,
  onPeek,
  picked,
  waits,
  dragging,
  landed,
  className,
  ...rest
}: IssueRowProps) {
  const words = useWords();
  const says = words.issue;
  const lists = { issue, options, onChange };
  const state = stateOf(options.states, issue.state);
  const open = isOpen(state);
  const person = options.people.find((p) => p.id === issue.assignee);
  const project = options.projects?.find((p) => p.id === issue.project);
  const milestone = options.milestones?.find((m) => m.id === issue.milestone);
  const cycle = options.cycles?.find((c) => c.id === issue.cycle);
  return (
    <li
      {...rest}
      className={cn(
        "@container flex h-10 items-center gap-2 rounded-control px-2 hover:bg-hover max-md:h-11 pointer-coarse:h-touch-min",
        picked && "bg-accent/15 hover:bg-accent/15",
        dragging && "opacity-40",
        landed && "mg-landed",
        className,
      )}
    >
      <PropertyMenu items={<PriorityItems {...lists} />}>
        <button
          type="button"
          aria-label={says.property("priority", says.priorities[issue.priority] ?? "")}
          className={mark}
        >
          <PriorityMark priority={issue.priority} />
        </button>
      </PropertyMenu>
      {show.has("key") && (
        <span className="w-[58px] shrink-0 text-meta text-muted-foreground tabular-nums max-md:hidden">
          {issue.key}
        </span>
      )}
      <PropertyMenu items={<StateItems {...lists} waits={waits} />}>
        <button
          type="button"
          aria-label={says.property("state", state.name)}
          className={cn(mark, "rounded-full")}
        >
          <StatusMark states={options.states} id={issue.state} size={15} />
        </button>
      </PropertyMenu>
      <button
        type="button"
        onClick={onOpen}
        onAuxClick={(e) => e.button === 1 && onPeek?.()}
        className="flex h-full min-w-0 flex-1 items-center gap-2 text-left"
      >
        <span className={cn("truncate", !open && "text-muted-foreground")}>{issue.title}</span>
        {issue.parent && (
          <span className="flex min-w-0 shrink-[3] items-center gap-1 text-meta text-muted-foreground max-md:hidden">
            <ChevronRight size={12} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{issue.parent.title}</span>
          </span>
        )}
        {open && Boolean(issue.blockedBy?.length) && <BlockedMark by={issue.blockedBy ?? []} />}
      </button>
      {issue.steps && <StepsDone steps={issue.steps} />}
      {/* The title comes first: where the row is narrow the project goes, then the rest. */}
      <span className="flex shrink-0 items-center gap-2 max-md:hidden @max-[560px]:hidden">
        {show.has("pull") && issue.pull && <PullMark pull={issue.pull} />}
        {show.has("labels") &&
          issue.labels?.map((name) => (
            <LabelPill key={name} name={name} color={options.labels.find((l) => l.name === name)?.color} />
          ))}
        {show.has("milestone") && milestone && (
          <span className="flex items-center gap-1 text-meta text-muted-foreground">
            <Flag size={12} aria-hidden="true" />
            {milestone.name}
          </span>
        )}
        {show.has("cycle") && cycle && (
          <span className="flex items-center gap-1 text-meta text-muted-foreground">
            <IterationCw size={12} aria-hidden="true" />
            {cycle.name}
          </span>
        )}
        {show.has("project") && project && (
          <span className="flex w-32 items-center gap-1.5 text-meta text-muted-foreground @max-[760px]:hidden">
            <Glyph icon={project.icon} size={14} />
            <span className="truncate">{project.name}</span>
          </span>
        )}
        {show.has("estimate") && issue.estimate !== undefined && options.estimates && (
          <EstimateMark name={estimateName(options, issue.estimate)} />
        )}
      </span>
      {show.has("due") && (
        <span className="flex w-[84px] shrink-0 items-center justify-end gap-1.5 max-md:w-auto">
          {issue.repeat && <RepeatMark says={issue.repeat} />}
          {issue.due && <DueText day={issue.due} open={open} />}
        </span>
      )}
      {show.has("assignee") && (
        <PropertyMenu align="end" items={<AssigneeItems {...lists} />}>
          <button type="button" className={cn(mark, "relative rounded-full")}>
            <span className="sr-only">{says.property("assignee", person?.name ?? says.nobody)}</span>
            <span className="grid" aria-hidden="true">
              <PersonFace person={person} />
            </span>
          </button>
        </PropertyMenu>
      )}
    </li>
  );
}
