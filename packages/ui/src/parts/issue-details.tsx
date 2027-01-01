import { CalendarDays, ChevronDown, Flag, Gauge, IterationCw, Plus, Repeat, Tag } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDays } from "#lib/days";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Glyph } from "./glyph";
import { IssueOutside, type IssueOutsideData } from "./issue-outside";
import {
  AssigneeItems,
  CycleItems,
  EstimateItems,
  estimateName,
  type Issue,
  type IssueChange,
  type IssueOptions,
  isOpen,
  LabelItems,
  MilestoneItems,
  PersonFace,
  PriorityItems,
  ProjectItems,
  PropertyMenu,
  RepeatItems,
  StateItems,
  StatusMark,
  stateOf,
} from "./issue-parts";
import { LabelPill } from "./pill";
import { PriorityMark } from "./priority-mark";
import { StepIdeas, type StepIdeasProps } from "./step-ideas";

/** Another issue, as a line that opens it. */
export type IssueRef = Pick<Issue, "id" | "key" | "title" | "state" | "assignee">;
export interface IssueDetailsProps {
  issue: Issue;
  options: IssueOptions;
  onChange: (change: IssueChange) => void;
  onTitle: (title: string) => void;
  /** Opens another issue: a step, the one it is part of, one that is in the way. */
  onOpen: (id: string) => void;
  /** Its words. The app puts the page editor here. */
  children?: ReactNode;
  /** What whoever looks at it may do. Default: "edit". */
  can?: "edit" | "comment" | "read";
  /** It was given to whoever looks at it. They move it on and set its date also without the right to change the rest. */
  yours?: boolean;
  /** It waits in triage, and somebody else decides about it. */
  waits?: boolean;
  /** The smaller steps under it. */
  steps?: readonly IssueRef[];
  onStep?: (id: string, change: IssueChange) => void;
  onAddStep?: (title: string) => void;
  /** The assistant's suggestions. Leave it out while there is no assistant, or once the issue is finished. */
  ideas?: StepIdeasProps;
  /** The issues it waits for, and those that wait for it. */
  blockedBy?: readonly IssueRef[];
  blocks?: readonly IssueRef[];
  onUnblock?: (id: string) => void;
  /** It was reported twice, and this is the one that is kept. */
  sameAs?: Pick<Issue, "id" | "title">;
  onNotSame?: () => void;
  /** The other reports of the same thing. */
  twins?: readonly Pick<Issue, "id" | "key">[];
  /** What other services know about it. Leave it out for somebody who can't change the issue. */
  outside?: IssueOutsideData & { onLink: () => void; onUnlink: (id: string) => void };
  /** Beside other work, or on a phone: the properties stand above the words in two columns. */
  narrow?: boolean;
}

const row =
  "flex min-h-8 w-full items-center gap-2.5 rounded-control px-2 text-left hover:bg-hover pointer-coarse:min-h-touch-min";
const quiet = "text-muted-foreground";
const icon = "shrink-0 text-muted-foreground";

/** A title that is written in place, on as many lines as it needs. */
function TitleField({ value, onChange }: { value: string; onChange: (title: string) => void }) {
  const words = useWords();
  const field = useRef<HTMLTextAreaElement>(null);
  const fit = useRef(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "0";
    el.style.height = `${el.scrollHeight}px`;
  }).current;
  // biome-ignore lint/correctness/useExhaustiveDependencies: other words can need another height
  useLayoutEffect(fit, [value]);
  // The words also need another height when the width changes, and when the font arrives late.
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    watch.observe(el);
    document.fonts?.addEventListener("loadingdone", fit);
    return () => {
      watch.disconnect();
      document.fonts?.removeEventListener("loadingdone", fit);
    };
  }, [fit]);
  return (
    <textarea
      ref={field}
      rows={1}
      value={value}
      aria-label={words.issue.title}
      placeholder={words.issue.untitled}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      className="mb-4 block w-full resize-none overflow-hidden bg-transparent text-title font-bold tracking-[-0.025em] text-balance outline-none placeholder:text-placeholder focus-visible:outline-none"
    />
  );
}

/** One issue opened up: its words, and beside them the properties that say where it stands. */
export function IssueDetails({
  issue,
  options,
  onChange,
  onTitle,
  onOpen,
  children,
  can = "edit",
  yours,
  waits,
  steps = [],
  onStep,
  onAddStep,
  ideas,
  blockedBy = [],
  blocks = [],
  onUnblock,
  sameAs,
  onNotSame,
  twins = [],
  outside,
  narrow,
}: IssueDetailsProps) {
  const words = useWords();
  const says = words.issue;
  const { due } = useDays();
  const [step, setStep] = useState("");
  const edits = can === "edit";
  const mine = edits || Boolean(yours);
  const moves = mine && !waits;
  const lists = { issue, options, onChange };
  const personOf = (id?: string) => options.people.find((p) => p.id === id);
  const isDone = (ref: IssueRef) => !isOpen(stateOf(options.states, ref.state));

  /** One property: its name, and what it is now. Whoever may change it gets the choices with it. */
  const property = (
    name: keyof typeof says.names,
    /** Left out when what is shown says it all. */
    now: string | undefined,
    shown: ReactNode,
    items?: ReactNode,
    className?: string,
  ) => (
    <Property name={says.names[name]} narrow={narrow}>
      {items ? (
        <PropertyMenu align={name === "project" ? "end" : "start"} items={items}>
          <button type="button" aria-label={now && says.property(name, now)} className={cn(row, className)}>
            {shown}
          </button>
        </PropertyMenu>
      ) : (
        <div className={cn(row, "hover:bg-transparent", className)}>{shown}</div>
      )}
    </Property>
  );
  const text = (value: string | undefined, none: string) => (
    <span className={cn("truncate", !value && quiet)}>{value ?? none}</span>
  );

  const state = stateOf(options.states, issue.state);
  const person = personOf(issue.assignee);
  const labels = issue.labels ?? [];
  const size = estimateName(options, issue.estimate);
  const estimate =
    issue.estimate === undefined ? undefined : options.points ? says.points(issue.estimate) : size;
  const cycle = options.cycles?.find((c) => c.id === issue.cycle)?.name;
  const milestone = options.milestones?.find((m) => m.id === issue.milestone)?.name;
  const project = options.projects?.find((p) => p.id === issue.project);
  const noLabels = edits ? says.addLabels : says.none.labels;
  const noDue = mine ? says.setDate : says.none.due;

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!step.trim()) return;
    onAddStep?.(step.trim());
    setStep("");
  };
  const elsewhere = edits && outside && <IssueOutside {...outside} narrow={narrow} />;

  return (
    <div className={cn("flex h-full overflow-y-auto", narrow && "flex-col")}>
      <div className={cn("min-w-0", narrow ? "order-last flex-none" : "flex-1")}>
        <div className={cn("mx-auto w-full max-w-[760px] pb-24", narrow ? "px-5 pt-2" : "px-10 pt-9")}>
          {issue.parent && (
            <button
              type="button"
              onClick={() => issue.parent && onOpen(issue.parent.id)}
              className="mb-2 text-meta text-muted-foreground hover:underline"
            >
              {says.partOf(issue.parent.title)}
            </button>
          )}
          <div className="mb-1 text-meta text-muted-foreground tabular-nums">{issue.key}</div>
          {sameAs && (
            <p className="mb-2 flex flex-wrap items-center gap-x-2 rounded-control bg-muted px-3 py-2 text-ui">
              <span className={quiet}>{says.twice}</span>
              <button type="button" onClick={() => onOpen(sameAs.id)} className="font-medium hover:underline">
                {sameAs.title}
              </button>
              <span className="flex-1" />
              {moves && edits && onNotSame && (
                <button
                  type="button"
                  onClick={onNotSame}
                  className="text-meta text-muted-foreground hover:text-foreground hover:underline"
                >
                  {says.notSame}
                </button>
              )}
            </p>
          )}
          {twins.length > 0 && (
            <p className="mb-1 text-meta text-muted-foreground">
              {says.also}
              {twins.map((twin) => (
                <button
                  key={twin.id}
                  type="button"
                  onClick={() => onOpen(twin.id)}
                  className="ml-1.5 hover:text-foreground hover:underline"
                >
                  {twin.key}
                </button>
              ))}
            </p>
          )}
          {edits ? (
            <TitleField value={issue.title} onChange={onTitle} />
          ) : (
            <h1 className="mb-1 text-title font-bold tracking-[-0.025em] text-balance">{issue.title}</h1>
          )}
          {!edits && (
            <p role="status" className="mb-4 text-meta text-muted-foreground">
              {can === "comment" ? says.comment : says.read}
            </p>
          )}
          <InTheWay
            by={blockedBy}
            of={blocks}
            options={options}
            onOpen={onOpen}
            onUnblock={edits ? onUnblock : undefined}
          />
          {children}
          {(edits || steps.length > 0) && (
            <h2 className="mb-1 font-semibold">
              {says.steps}
              {steps.length > 0 && (
                <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                  {says.of(steps.filter(isDone).length, steps.length)}
                </span>
              )}
            </h2>
          )}
          {steps.length > 0 && (
            <ul>
              {steps.map((it) => {
                const mark = <StatusMark states={options.states} id={it.state} size={15} />;
                const now = says.property("state", stateOf(options.states, it.state).name);
                return (
                  <li
                    key={it.id}
                    className="-mx-2 flex h-9 items-center gap-2 rounded-control px-2 hover:bg-hover"
                  >
                    {mine && onStep ? (
                      <PropertyMenu
                        items={
                          <StateItems
                            issue={{ ...it, priority: 0 }}
                            options={options}
                            onChange={(change) => onStep(it.id, change)}
                          />
                        }
                      >
                        <button
                          type="button"
                          aria-label={now}
                          className="grid size-6 shrink-0 place-items-center rounded-full hover:bg-muted-hover"
                        >
                          {mark}
                        </button>
                      </PropertyMenu>
                    ) : (
                      <span role="img" aria-label={now} className="grid size-6 shrink-0 place-items-center">
                        {mark}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpen(it.id)}
                      className="min-w-0 flex-1 truncate text-left"
                    >
                      {it.title}
                    </button>
                    <PersonFace person={personOf(it.assignee)} />
                  </li>
                );
              })}
            </ul>
          )}
          {edits && onAddStep && (
            <form onSubmit={add} className="-mx-2 flex h-9 items-center gap-3 px-2.5 text-muted-foreground">
              <Plus size={15} aria-hidden="true" />
              <input
                value={step}
                onChange={(e) => setStep(e.target.value)}
                placeholder={says.addStep}
                aria-label={says.addStep}
                className="flex-1 bg-transparent text-foreground outline-none placeholder:text-placeholder focus-visible:outline-none"
              />
            </form>
          )}
          {edits && ideas && <StepIdeas {...ideas} />}
          {narrow && elsewhere}
        </div>
      </div>
      <aside
        aria-label={says.properties}
        className={cn(
          "shrink-0 text-ui",
          narrow
            ? "grid grid-cols-2 gap-x-2 px-3 pt-3"
            : "sticky top-0 min-h-full w-[288px] self-start border-l border-border px-4 pt-6",
        )}
      >
        {property(
          "state",
          state.name,
          <>
            <StatusMark states={options.states} id={issue.state} />
            {state.name}
          </>,
          moves && <StateItems {...lists} />,
        )}
        {property(
          "priority",
          says.priorities[issue.priority] ?? "",
          <>
            <PriorityMark priority={issue.priority} />
            <span className={cn(!issue.priority && quiet)}>{says.priorities[issue.priority]}</span>
          </>,
          edits && <PriorityItems {...lists} />,
        )}
        {property(
          "assignee",
          undefined,
          <>
            <span className="sr-only">{says.property("assignee", "")}</span>
            <span aria-hidden="true" className="contents">
              <PersonFace person={person} />
            </span>
            {text(person?.name, says.nobody)}
          </>,
          edits && <AssigneeItems {...lists} />,
        )}
        {property(
          "labels",
          labels.join(", ") || says.none.labels,
          labels.length ? (
            labels.map((name) => (
              <LabelPill key={name} name={name} color={options.labels.find((l) => l.name === name)?.color} />
            ))
          ) : (
            <>
              <Tag size={14} className={icon} aria-hidden="true" />
              <span className={cn(quiet, "ml-1.5")}>{noLabels}</span>
            </>
          ),
          edits && <LabelItems {...lists} />,
          "flex-wrap gap-1 py-1",
        )}
        <Property name={says.names.due} narrow={narrow}>
          <span
            className={cn(
              row,
              "relative has-focus-visible:outline-2 has-focus-visible:outline-ring",
              !mine && "hover:bg-transparent",
            )}
          >
            <CalendarDays size={14} className={icon} aria-hidden="true" />
            {text(issue.due && due(issue.due), noDue)}
            {mine && (
              <input
                type="date"
                value={issue.due ?? ""}
                aria-label={says.names.due}
                onClick={(e) => {
                  try {
                    e.currentTarget.showPicker();
                  } catch {
                    // The field still takes typing.
                  }
                }}
                onChange={(e) => onChange({ due: e.target.value || undefined })}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            )}
          </span>
        </Property>
        {property(
          "repeat",
          issue.repeat ?? says.never,
          <>
            <Repeat size={14} className={icon} aria-hidden="true" />
            {text(issue.repeat, says.never)}
          </>,
          edits && options.repeats && <RepeatItems {...lists} />,
        )}
        {options.estimates &&
          property(
            "estimate",
            estimate ?? says.none.estimate,
            <>
              <Gauge size={14} className={icon} aria-hidden="true" />
              {text(estimate, says.none.estimate)}
            </>,
            edits && <EstimateItems {...lists} />,
          )}
        {options.cycles &&
          property(
            "cycle",
            cycle ?? says.none.cycle,
            <>
              <IterationCw size={14} className={icon} aria-hidden="true" />
              {text(cycle, says.none.cycle)}
            </>,
            edits && <CycleItems {...lists} />,
          )}
        {options.milestones &&
          property(
            "milestone",
            milestone ?? says.none.short,
            <>
              <Flag size={14} className={icon} aria-hidden="true" />
              {text(milestone, says.none.short)}
            </>,
            edits && <MilestoneItems {...lists} />,
          )}
        {options.projects &&
          property(
            "project",
            project?.name ?? says.none.project,
            <>
              {project && <Glyph icon={project.icon} size={edits ? 14 : 15} />}
              {text(project?.name, says.none.project)}
              {edits && <ChevronDown size={12} className={icon} aria-hidden="true" />}
            </>,
            edits && <ProjectItems {...lists} />,
          )}
        {!narrow && elsewhere}
      </aside>
    </div>
  );
}

const Property = ({ name, narrow, children }: { name: string; narrow?: boolean; children: ReactNode }) => (
  <div className={cn("grid items-start", narrow ? "grid-cols-1" : "grid-cols-[76px_minmax(0,1fr)]")}>
    <span className={cn("flex h-8 items-center text-meta text-muted-foreground", narrow && "sr-only")}>
      {name}
    </span>
    {children}
  </div>
);

/** What it waits for, and what waits for it. */
function InTheWay({
  by,
  of,
  options,
  onOpen,
  onUnblock,
}: {
  by: readonly IssueRef[];
  of: readonly IssueRef[];
  options: IssueOptions;
  onOpen: (id: string) => void;
  onUnblock?: (id: string) => void;
}) {
  const says = useWords().issue;
  const box = useRef<HTMLUListElement>(null);
  if (!by.length && !of.length) return null;
  const line = (word: string, it: IssueRef, end?: ReactNode) => (
    <li key={it.id} className="flex items-center gap-x-3 py-1 max-md:items-start max-md:py-1.5">
      <button
        type="button"
        onClick={() => onOpen(it.id)}
        className="group/line flex min-h-6 min-w-0 flex-1 items-center gap-2 text-left max-md:flex-wrap max-md:gap-y-0.5 pointer-coarse:min-h-touch-min"
      >
        <span className="shrink-0 text-muted-foreground md:w-[70px]">{word}</span>
        <StatusMark states={options.states} id={it.state} />
        <span className="shrink-0 text-meta text-muted-foreground tabular-nums">{it.key}</span>
        <span className="min-w-0 font-medium group-hover/line:underline max-md:basis-full">{it.title}</span>
      </button>
      {end}
    </li>
  );
  return (
    <ul
      ref={box}
      tabIndex={-1}
      aria-label={says.inTheWay}
      className="mb-4 rounded-control bg-muted px-3 py-1 text-ui outline-none"
    >
      {by.map((it) =>
        line(
          says.blockedBy,
          it,
          onUnblock && (
            <button
              type="button"
              aria-label={says.unblockThis(it.key)}
              onClick={() => {
                onUnblock(it.id);
                box.current?.focus();
              }}
              className="reach min-h-6 shrink-0 text-meta text-muted-foreground hover:text-foreground hover:underline"
            >
              {says.unblock}
            </button>
          ),
        ),
      )}
      {of.map((it) => line(says.blocks, it))}
    </ul>
  );
}
