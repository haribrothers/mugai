import type { ComponentProps, KeyboardEvent, MouseEvent } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Glyph } from "./glyph";
import {
  AssigneeItems,
  BlockedMark,
  DueText,
  EstimateMark,
  estimateName,
  isOpen,
  PersonFace,
  PropertyMenu,
  PullMark,
  RepeatMark,
  StepsDone,
  stateOf,
} from "./issue-parts";
import type { IssueViewProps } from "./issue-row";
import { LabelPill } from "./pill";
import { PriorityMark } from "./priority-mark";

export interface IssueCardProps
  extends Omit<IssueViewProps, "onOpen">,
    Omit<ComponentProps<"div">, "onChange" | "children"> {
  onOpen: (e: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void;
}
/** One issue on a board. The column it stands in says its status, so the card doesn't repeat it. */
export function IssueCard({
  issue,
  options,
  show,
  onChange,
  onOpen,
  dragging,
  landed,
  className,
  ...rest
}: IssueCardProps) {
  const words = useWords();
  const says = words.issue;
  const open = isOpen(stateOf(options.states, issue.state));
  const person = options.people.find((p) => p.id === issue.assignee);
  const project = options.projects?.find((p) => p.id === issue.project);
  return (
    <div
      role="link"
      tabIndex={0}
      {...rest}
      onClick={(e) => {
        // A choice in the menu of people opens nothing, though React tells the card about it.
        if (e.currentTarget.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-keep]"))
          onOpen(e);
      }}
      onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && onOpen(e)}
      className={cn(
        "cursor-pointer rounded-card border border-border bg-surface p-3 transition-[border-color,opacity] hover:border-input-hover",
        dragging && "opacity-30",
        landed && "mg-landed",
        className,
      )}
    >
      <div className="mb-1 flex h-5 items-center gap-2 text-meta text-muted-foreground">
        {show.has("key") && <span className="tabular-nums">{issue.key}</span>}
        {issue.steps && <StepsDone steps={issue.steps} />}
        {open && Boolean(issue.blockedBy?.length) && <BlockedMark by={issue.blockedBy ?? []} />}
        <span className="flex-1" />
        {show.has("assignee") && (
          <PropertyMenu align="end" items={<AssigneeItems {...{ issue, options, onChange }} />}>
            <button
              type="button"
              data-keep=""
              className="relative -mr-1 grid size-6 place-items-center rounded-full hover:bg-hover"
            >
              <span className="sr-only">{says.property("assignee", person?.name ?? says.nobody)}</span>
              <span className="grid" aria-hidden="true">
                <PersonFace person={person} />
              </span>
            </button>
          </PropertyMenu>
        )}
      </div>
      <div className="mb-2.5 leading-snug font-medium">{issue.title}</div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          role="img"
          aria-label={says.property("priority", says.priorities[issue.priority] ?? "")}
          className="text-muted-foreground"
        >
          <PriorityMark priority={issue.priority} />
        </span>
        {show.has("pull") && issue.pull && <PullMark pull={issue.pull} />}
        {show.has("labels") &&
          issue.labels?.map((name) => (
            <LabelPill key={name} name={name} color={options.labels.find((l) => l.name === name)?.color} />
          ))}
        {show.has("estimate") && issue.estimate !== undefined && options.estimates && (
          <EstimateMark name={estimateName(options, issue.estimate)} />
        )}
        {show.has("project") && project && (
          <span role="img" aria-label={project.name} title={project.name}>
            <Glyph icon={project.icon} size={14} />
          </span>
        )}
        {show.has("due") && (
          <span className="ml-auto">
            {issue.repeat && (
              <span className="mr-1 inline-flex align-middle">
                <RepeatMark says={issue.repeat} />
              </span>
            )}
            {issue.due && <DueText day={issue.due} open={open} />}
          </span>
        )}
      </div>
    </div>
  );
}
