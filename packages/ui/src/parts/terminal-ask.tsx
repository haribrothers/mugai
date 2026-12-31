import { FolderGit2, KeyRound, TriangleAlert } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { Input } from "#ui/input";
import { Select } from "./select";

const card =
  "mg-rise my-2 max-w-[680px] rounded-card border border-border bg-popover p-4 font-sans text-ui text-foreground";

export type TerminalAnswer = "run" | "skip" | "stop" | "always";
export interface TerminalAskProps {
  /** The command, as it was written. */
  command: string;
  /** It can delete or stop something. */
  harm?: boolean;
  /** The entries of the vault it reads. */
  uses?: readonly { id: string; name: string }[];
  /** The names it uses that aren't in the vault, without the dollar sign. */
  lacks?: readonly string[];
  /** The project where "Always run this here" counts. Left out: it isn't offered. */
  project?: string;
  onAnswer: (answer: TerminalAnswer) => void;
  /** Opens an entry of the vault. */
  onOpen: (id: string) => void;
}
/** A task, a runbook or a page wants to run something that can do harm or that reads the vault. */
export function TerminalAsk({
  command,
  harm,
  uses = [],
  lacks = [],
  project,
  onAnswer,
  onOpen,
}: TerminalAskProps) {
  const words = useWords().terminal.ask;
  const first = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another command is another question
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "nearest" });
  }, [command]);
  const missing = words.missing(lacks);
  const title = harm ? words.harm : uses.length ? words.reads : missing;
  return (
    <div
      ref={box}
      role="alertdialog"
      aria-label={title}
      className={card}
      data-card=""
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onAnswer("stop");
      }}
    >
      <h2 className="flex items-center gap-2 text-heading font-semibold">
        {harm ? (
          <TriangleAlert size={17} className="text-marigold-text" />
        ) : (
          <KeyRound size={16} className={uses.length ? "text-accent-text" : "text-marigold-text"} />
        )}
        {title}
      </h2>
      <pre className="mt-3 overflow-x-auto rounded-control bg-code px-3 py-2 font-mono text-mono whitespace-pre-wrap">
        {command}
      </pre>
      {uses.length > 0 && (
        <p className="mt-3 text-pretty text-muted-foreground">
          {words.gets[0]}
          {uses.map(({ id, name }, i) => (
            <span key={id}>
              {i > 0 && (i === uses.length - 1 ? words.and : ", ")}
              <button
                type="button"
                onClick={() => onOpen(id)}
                className="font-medium text-accent-text underline underline-offset-2"
              >
                {name}
              </button>
            </span>
          ))}
          {words.gets[1]}
        </p>
      )}
      {lacks.length > 0 && (
        <p className="mt-3 text-muted-foreground">
          {title !== missing && `${missing}. `}
          {words.nothing(lacks.length)}
        </p>
      )}
      {harm && <p className="mt-3 text-muted-foreground">{words.noUndo}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button ref={harm ? undefined : first} onClick={() => onAnswer("run")}>
          {words.run}
        </Button>
        <Button ref={harm ? first : undefined} variant="secondary" onClick={() => onAnswer("skip")}>
          {words.skip}
        </Button>
        <Button variant="ghost" onClick={() => onAnswer("stop")}>
          {words.stop}
        </Button>
        {project && (
          <>
            <span className="flex-1" />
            <Button variant="ghost" title={words.alwaysNote(project)} onClick={() => onAnswer("always")}>
              {words.always}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

const shells = ["zsh", "bash", "fish"] as const;
export type ShellName = (typeof shells)[number];
export interface TerminalFolderProps {
  project: string;
  /** This device, in words: "this Mac". */
  device: string;
  /** What stands in the field at first. */
  suggestion: string;
  /** Takes the folder, or says that it isn't there by returning false. */
  onUse: (folder: string, shell: ShellName) => boolean | Promise<boolean>;
  onLater: () => void;
}
/** The first terminal in a project without a folder: says what the terminal can do, and asks where. */
export function TerminalFolder({ project, device, suggestion, onUse, onLater }: TerminalFolderProps) {
  const words = useWords().terminal.folder;
  const [folder, setFolder] = useState(suggestion);
  const [shell, setShell] = useState<ShellName>("zsh");
  const [missing, setMissing] = useState("");
  const note = useId();
  const use = async (e: FormEvent) => {
    e.preventDefault();
    const asked = folder.trim();
    if (asked && !(await onUse(asked, shell))) setMissing(asked);
  };
  return (
    <form aria-label={words.name(project)} onSubmit={use} className={card} data-card="">
      <h2 className="text-heading font-semibold text-balance">{words.title(project, device)}</h2>
      <p className="mt-1 text-pretty text-muted-foreground">{words.note(device)}</p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="grid min-w-52 flex-1 gap-1.5 font-medium">
          {words.folder}
          <Input
            value={folder}
            invalid={Boolean(missing)}
            aria-describedby={missing ? note : undefined}
            spellCheck={false}
            autoCapitalize="off"
            onChange={(e) => {
              setFolder(e.target.value);
              setMissing("");
            }}
            start={<FolderGit2 size={15} />}
            className="font-mono text-meta"
          />
        </label>
        <div className="grid gap-1.5 font-medium">
          <span aria-hidden="true">{words.shell}</span>
          <Select
            label={words.shell}
            className="w-28"
            value={shell}
            onChange={(next) => setShell(next as ShellName)}
            options={shells.map((name) => [name, name] as const)}
          />
        </div>
        <Button type="submit" disabled={!folder.trim()}>
          {words.use}
        </Button>
        <Button variant="ghost" onClick={onLater}>
          {words.later}
        </Button>
      </div>
      {missing && (
        <p id={note} role="alert" className="mt-2 text-danger-text">
          {words.missing(missing)}
        </p>
      )}
    </form>
  );
}
