import { Check, GitPullRequest, Hourglass, ListTree, Repeat } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { dayDiff, useDays } from "#lib/days";
import type { IssueState } from "#lib/types";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Avatar } from "#ui/avatar";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuItem } from "#ui/dropdown-menu";
import { Tooltip } from "#ui/tooltip";
import { Glyph } from "./glyph";
import { PriorityMark } from "./priority-mark";
import { paint, StateMark } from "./state-mark";

export interface IssuePerson {
  id: string;
  name: string;
  picture?: string;
  /** Whoever looks at it now. The list of people says so. */
  you?: boolean;
}
export interface IssueProject {
  id: string;
  name: string;
  icon: string;
}
export type PullState = "open" | "merged" | "draft";
export interface Issue {
  id: string;
  /** The number people say: "ORD-42". */
  key: string;
  title: string;
  /** The id of its status. */
  state: string;
  /** 0 none, 1 urgent, 2 high, 3 medium, 4 low. */
  priority: number;
  /** The id of the person it is given to. */
  assignee?: string;
  /** The names of its labels. */
  labels?: readonly string[];
  /** As 2026-12-28. */
  due?: string;
  /** How it comes back, in words: "Every Monday". */
  repeat?: string;
  /** One of the project's sizes. */
  estimate?: number;
  /** The id of its cycle. */
  cycle?: string;
  /** The id of its milestone. */
  milestone?: string;
  /** The id of its project. */
  project?: string;
  /** What it is a smaller step of. */
  parent?: { id: string; title: string };
  /** Its own smaller steps. */
  steps?: { done: number; total: number };
  /** The numbers of the open issues it waits for. */
  blockedBy?: readonly string[];
  pull?: { number: number; state: PullState };
}
/** What the project offers. A list that is left out isn't used there, so its property doesn't show. */
export interface IssueOptions {
  states: readonly IssueState[];
  people: readonly IssuePerson[];
  labels: readonly { name: string; color: string }[];
  /** The sizes, as pairs of number and name: [3, "3"], or [4, "XL"]. */
  estimates?: readonly (readonly [number, string])[];
  /** The sizes are points and not shirts, so they are said with that word. */
  points?: boolean;
  /** The cycles to choose from, and those that issues are in. The note says their days. */
  cycles?: readonly { id: string; name: string; note?: string }[];
  milestones?: readonly { id: string; name: string }[];
  projects?: readonly IssueProject[];
  /** The ways an issue can come back, in words: "Every week on Monday". */
  repeats?: readonly string[];
}
export type IssueChange = Partial<
  Pick<
    Issue,
    | "state"
    | "priority"
    | "assignee"
    | "labels"
    | "due"
    | "repeat"
    | "estimate"
    | "cycle"
    | "milestone"
    | "project"
  >
>;

const lost: IssueState = { id: "", name: "", group: "backlog", color: "grey" };
export const stateOf = (states: readonly IssueState[], id: string): IssueState =>
  states.find((state) => state.id === id) ?? states[0] ?? lost;
export const isOpen = (state: IssueState) => state.group !== "completed" && state.group !== "cancelled";
/** How much of a status's ring is filled. With several statuses for started work, the later ones are fuller. */
export function statePart(states: readonly IssueState[], state: IssueState): number {
  if (!isOpen(state)) return 1;
  if (state.group !== "started") return 0;
  const started = states.filter((other) => other.group === "started");
  if (started.length < 2) return 0.5;
  const at = Math.max(
    0,
    started.findIndex((other) => other.id === state.id),
  );
  return 0.35 + (at / (started.length - 1)) * 0.45;
}
/** The mark of a status, filled as far as the project's list says. */
export const StatusMark = ({
  states,
  id,
  size,
}: {
  states: readonly IssueState[];
  id: string;
  size?: number;
}) => {
  const state = stateOf(states, id);
  return <StateMark state={state} part={statePart(states, state)} size={size} />;
};

/** The person an issue is given to, or an empty ring for nobody. */
export function PersonFace({ person }: { person?: IssuePerson }) {
  const words = useWords();
  if (person) return <Avatar name={person.name} src={person.picture} size="xs" title={person.name} />;
  return (
    <span
      role="img"
      aria-label={words.issue.nobodyYet}
      title={words.issue.nobodyYet}
      className="inline-block size-5 shrink-0 rounded-full border border-dashed border-input-hover"
    />
  );
}

/** When it is due: in marigold today, in red once it is late, quiet otherwise and when it is finished. */
export function DueText({ day, open }: { day: string; open: boolean }) {
  const { date, due } = useDays();
  const away = dayDiff(day);
  return (
    <span
      className={cn(
        "shrink-0 text-meta tabular-nums",
        open && away < 0
          ? "text-danger-text"
          : open && away === 0
            ? "font-medium text-marigold-text"
            : "text-muted-foreground",
      )}
    >
      {open ? due(day) : date(day)}
    </span>
  );
}
export const RepeatMark = ({ says }: { says: string }) => (
  <span title={says} className="inline-flex shrink-0 items-center text-muted-foreground">
    <Repeat size={12} aria-hidden="true" />
    <span className="sr-only">{says}</span>
  </span>
);
export function StepsDone({ steps }: { steps: NonNullable<Issue["steps"]> }) {
  const words = useWords();
  return (
    <span
      title={words.issue.stepsDone}
      className="flex shrink-0 items-center gap-1 text-meta text-muted-foreground tabular-nums"
    >
      <ListTree size={12} aria-hidden="true" />
      {words.issue.of(steps.done, steps.total)}
    </span>
  );
}
export const pullInk: Record<PullState, string> = {
  open: "text-accent-text",
  merged: "text-(--cv-violet-line)",
  draft: "text-muted-foreground",
};
export function PullMark({ pull }: { pull: NonNullable<Issue["pull"]> }) {
  const words = useWords();
  const says = words.issue.pull(pull.number, words.issue.pulls[pull.state]);
  return (
    <span role="img" aria-label={says} title={says} className={pullInk[pull.state]}>
      <GitPullRequest size={13} aria-hidden="true" />
    </span>
  );
}
export function BlockedMark({ by }: { by: readonly string[] }) {
  const words = useWords();
  const says = words.issue.blocked(by);
  return (
    <Tooltip content={says}>
      <span className="inline-flex shrink-0 items-center text-muted-foreground">
        <Hourglass size={13} aria-hidden="true" />
        <span className="sr-only">{says}</span>
      </span>
    </Tooltip>
  );
}
export const EstimateMark = ({ name }: { name: string }) => {
  const words = useWords();
  return (
    <span
      title={words.issue.names.estimate}
      className="grid h-5 min-w-5 place-items-center rounded-badge bg-muted px-1 text-tiny text-muted-foreground tabular-nums"
    >
      {name}
    </span>
  );
};
export const estimateName = (options: IssueOptions, size?: number) =>
  size === undefined ? "" : (options.estimates?.find(([n]) => n === size)?.[1] ?? String(size));

/** A property as a button that opens its choices. */
export const PropertyMenu = ({
  items,
  align = "start",
  children,
}: {
  items: ReactNode;
  align?: "start" | "end";
  children: ReactElement;
}) => (
  <DropdownMenu align={align} trigger={children} className="min-w-48">
    {items}
  </DropdownMenu>
);
function Choice({
  on,
  icon,
  label,
  onClick,
}: {
  on: boolean;
  icon?: ReactNode;
  label: string;
  onClick: () => void;
}) {
  const words = useWords();
  return (
    <DropdownMenuItem label={label} icon={icon} onClick={onClick}>
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <span className="truncate">{label}</span>
        {on && (
          <Check
            size={14}
            role="img"
            aria-label={words.issue.chosen}
            className="ml-auto shrink-0 text-accent-text"
          />
        )}
      </span>
    </DropdownMenuItem>
  );
}

export interface IssueItemsProps {
  issue: Issue;
  options: IssueOptions;
  onChange: (change: IssueChange) => void;
}
/* One list of choices for every property. The same lists serve rows, cards, the issue itself and its menu. */
export const StateItems = ({ issue, options, onChange, waits }: IssueItemsProps & { waits?: boolean }) => {
  const words = useWords();
  if (waits) return <DropdownMenuItem disabled>{words.issue.waits}</DropdownMenuItem>;
  return options.states.map((state) => (
    <Choice
      key={state.id}
      on={issue.state === state.id}
      label={state.name}
      icon={<StateMark state={state} part={statePart(options.states, state)} />}
      onClick={() => onChange({ state: state.id })}
    />
  ));
};
const priorityOrder = [1, 2, 3, 4, 0] as const;
export const PriorityItems = ({ issue, onChange }: Omit<IssueItemsProps, "options">) => {
  const words = useWords();
  return priorityOrder.map((priority) => (
    <Choice
      key={priority}
      on={issue.priority === priority}
      label={words.issue.priorities[priority]}
      icon={<PriorityMark priority={priority} />}
      onClick={() => onChange({ priority })}
    />
  ));
};
export const AssigneeItems = ({ issue, options, onChange }: IssueItemsProps) => {
  const words = useWords();
  return (
    <>
      {options.people.map((person) => (
        <Choice
          key={person.id}
          on={issue.assignee === person.id}
          label={person.you ? words.issue.you(person.name) : person.name}
          icon={<PersonFace person={person} />}
          onClick={() => onChange({ assignee: person.id })}
        />
      ))}
      <Choice
        on={!issue.assignee}
        label={words.issue.nobody}
        icon={<PersonFace />}
        onClick={() => onChange({ assignee: undefined })}
      />
    </>
  );
};
export const LabelItems = ({ issue, options, onChange }: IssueItemsProps) => {
  const words = useWords();
  const has = issue.labels ?? [];
  if (!options.labels.length) return <DropdownMenuItem disabled>{words.issue.makeLabels}</DropdownMenuItem>;
  return options.labels.map(({ name, color }) => (
    <DropdownMenuCheckboxItem
      key={name}
      label={name}
      checked={has.includes(name)}
      onCheckedChange={(on) => onChange({ labels: on ? [...has, name] : has.filter((l) => l !== name) })}
    >
      <span className="flex items-center gap-1.5">
        <span className="grid size-4 place-items-center">
          <span className="size-2 rounded-full" style={{ background: paint(color) }} />
        </span>
        {name}
      </span>
    </DropdownMenuCheckboxItem>
  ));
};
export const EstimateItems = ({ issue, options, onChange }: IssueItemsProps) => {
  const words = useWords();
  return (
    <>
      {options.estimates?.map(([size, name]) => (
        <Choice
          key={size}
          on={issue.estimate === size}
          label={options.points ? words.issue.points(size) : name}
          onClick={() => onChange({ estimate: size })}
        />
      ))}
      <Choice
        on={issue.estimate === undefined}
        label={words.issue.none.estimate}
        onClick={() => onChange({ estimate: undefined })}
      />
    </>
  );
};
export const CycleItems = ({ issue, options, onChange }: IssueItemsProps) => {
  const words = useWords();
  return (
    <>
      {options.cycles?.map((cycle) => (
        <Choice
          key={cycle.id}
          on={issue.cycle === cycle.id}
          label={cycle.note ? `${cycle.name}, ${cycle.note}` : cycle.name}
          onClick={() => onChange({ cycle: cycle.id })}
        />
      ))}
      <Choice
        on={!issue.cycle}
        label={words.issue.none.cycle}
        onClick={() => onChange({ cycle: undefined })}
      />
    </>
  );
};
export const MilestoneItems = ({ issue, options, onChange }: IssueItemsProps) => {
  const words = useWords();
  return (
    <>
      {options.milestones?.map((milestone) => (
        <Choice
          key={milestone.id}
          on={issue.milestone === milestone.id}
          label={milestone.name}
          onClick={() => onChange({ milestone: milestone.id })}
        />
      ))}
      <Choice
        on={!issue.milestone}
        label={words.issue.none.milestone}
        onClick={() => onChange({ milestone: undefined })}
      />
    </>
  );
};
export const ProjectItems = ({ issue, options, onChange }: IssueItemsProps) =>
  options.projects?.map((project) => (
    <Choice
      key={project.id}
      on={issue.project === project.id}
      label={project.name}
      icon={<Glyph icon={project.icon} size={15} />}
      onClick={() => onChange({ project: project.id })}
    />
  ));
/** The ways an issue can come back, in words. */
export const RepeatItems = ({ issue, options, onChange }: IssueItemsProps) => {
  const words = useWords();
  return (
    <>
      <Choice on={!issue.repeat} label={words.issue.never} onClick={() => onChange({ repeat: undefined })} />
      {options.repeats?.map((way) => (
        <Choice key={way} on={issue.repeat === way} label={way} onClick={() => onChange({ repeat: way })} />
      ))}
    </>
  );
};
