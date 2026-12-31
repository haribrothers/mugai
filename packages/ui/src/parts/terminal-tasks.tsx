import { FolderGit2, KeyRound, Play, Plus, Trash2, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { IconButton, reveal } from "./icon-button";

export interface TerminalTasksProps {
  /** The commands of the project. */
  commands: readonly { id: string; name: string; run: string }[];
  runbooks: readonly { id: string; name: string; steps: number }[];
  /** The project's folder on this computer. */
  folder: string;
  /** The names a command can use, and the entry of the vault each stands for. */
  names: readonly { name: string; entry: string; from: string }[];
  /** The commands that run without asking. */
  sure?: readonly string[];
  /** Whoever leads the project changes its commands. Everybody runs them. */
  leads?: boolean;
  /** Gets the id of the command or the runbook. */
  onRun: (what: { command: string } | { runbook: string }) => void;
  onAdd: (command: { name: string; run: string }) => void;
  onRemove: (id: string) => void;
  /** Opens a runbook or an entry of the vault. */
  onOpen: (id: string) => void;
  onNewRunbook: () => void;
  onFolder: (folder: string) => void;
  /** A command asks again from now on. */
  onAskAgain: (command: string) => void;
  /** Without room of its own around it. */
  bare?: boolean;
}
const row = "group/row flex h-9 items-center gap-2.5 rounded-control px-2 hover:bg-hover";
const field =
  "h-8 min-w-0 rounded-control border border-input bg-surface px-2.5 outline-none placeholder:text-placeholder focus:border-ring focus-visible:outline-none";
const quiet = "rounded-control px-2 text-left text-muted-foreground hover:text-foreground";

/** What a project can run: its own commands, its runbooks, and the vault names they can use. */
export function TerminalTasks({
  commands,
  runbooks,
  folder,
  names,
  sure = [],
  leads = true,
  onRun,
  onAdd,
  onRemove,
  onOpen,
  onNewRunbook,
  onFolder,
  onAskAgain,
  bare,
}: TerminalTasksProps) {
  const words = useWords().terminal.tasks;
  const [draft, setDraft] = useState<{ name: string; run: string } | null>(null);
  const start = () => setDraft({ name: "", run: "" });
  const add = (e: FormEvent) => {
    e.preventDefault();
    const run = draft?.run.trim();
    if (draft && run) onAdd({ name: draft.name.trim() || run, run });
    setDraft(null);
  };
  const go = (name: string, run: () => void) => (
    <button
      type="button"
      aria-label={words.runThis(name)}
      title={words.run}
      onClick={run}
      className="reach grid size-6 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent-text hover:bg-accent hover:text-accent-foreground"
    >
      <Play size={12} fill="currentColor" />
    </button>
  );
  return (
    <div
      className={cn(
        "grid content-start gap-x-8 gap-y-5 text-ui @[720px]:grid-cols-3",
        !bare && "min-h-0 flex-1 overflow-y-auto px-4 py-3",
      )}
    >
      <section>
        <h3 className="mb-1 flex h-7 items-center px-2 font-semibold">
          <span className="flex-1">{words.commands}</span>
          {leads && (
            <IconButton label={words.add} onClick={start}>
              <Plus size={14} />
            </IconButton>
          )}
        </h3>
        {commands.map(({ id, name, run }) => (
          <div key={id} className={row}>
            {go(name, () => onRun({ command: id }))}
            <span className="min-w-0 flex-1 truncate">
              {name}
              <code className="ml-2 font-mono text-tiny text-muted-foreground">{run}</code>
            </span>
            {leads && (
              <span className={reveal("row")}>
                <IconButton label={words.remove(name)} onClick={() => onRemove(id)}>
                  <Trash2 size={13} />
                </IconButton>
              </span>
            )}
          </div>
        ))}
        {draft ? (
          <form className="grid gap-1.5 p-2" onSubmit={add}>
            <input
              // biome-ignore lint/a11y/noAutofocus: somebody asked to add a command
              autoFocus
              className={field}
              value={draft.name}
              placeholder={words.nameHint}
              aria-label={words.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
            <input
              className={cn(field, "font-mono text-meta")}
              value={draft.run}
              placeholder={words.commandHint}
              aria-label={words.command}
              spellCheck={false}
              autoCapitalize="off"
              onChange={(e) => setDraft({ ...draft, run: e.target.value })}
            />
            <div className="flex gap-1.5">
              <Button size="sm" type="submit" disabled={!draft.run.trim()}>
                {words.addIt}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
                {words.cancel}
              </Button>
            </div>
          </form>
        ) : (
          !commands.length &&
          (leads ? (
            <button type="button" onClick={start} className={quiet}>
              {words.first}
            </button>
          ) : (
            <p className="px-2 text-muted-foreground">{words.none}</p>
          ))
        )}
      </section>
      <section>
        <h3 className="mb-1 flex h-7 items-center px-2 font-semibold">{words.runbooks}</h3>
        {runbooks.map(({ id, name, steps }) => (
          <div key={id} className={row}>
            {go(name, () => onRun({ runbook: id }))}
            <button
              type="button"
              onClick={() => onOpen(id)}
              className="min-w-0 flex-1 truncate rounded-badge text-left outline-offset-[-2px] hover:underline"
            >
              {name}
            </button>
            <span className="text-meta text-muted-foreground">{words.steps(steps)}</span>
          </div>
        ))}
        {!runbooks.length && (
          <button type="button" onClick={onNewRunbook} className={quiet}>
            {words.firstRunbook}
          </button>
        )}
      </section>
      <section>
        <h3 className="mb-1 flex h-7 items-center px-2 font-semibold">{words.names}</h3>
        <label className="mb-2 flex items-center gap-2 px-2">
          <FolderGit2 size={15} className="shrink-0 text-muted-foreground" />
          <input
            className={cn(field, "flex-1 font-mono text-meta")}
            value={folder}
            placeholder={words.folderHint}
            aria-label={words.folder}
            spellCheck={false}
            autoCapitalize="off"
            onChange={(e) => onFolder(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1.5 px-2">
          {names.slice(0, 12).map(({ name, entry, from }) => (
            <button
              key={name}
              type="button"
              title={words.from(from)}
              onClick={() => onOpen(entry)}
              className="flex h-6 items-center gap-1 rounded-full border border-border px-2 font-mono text-tiny text-muted-foreground hover:border-input-hover hover:text-foreground"
            >
              <KeyRound size={11} />${name}
            </button>
          ))}
          {!names.length && <span className="text-muted-foreground">{words.noNames}</span>}
        </div>
        {sure.length > 0 && (
          <div className="mt-4 px-2">
            <p className="text-muted-foreground">{words.sure}</p>
            {sure.map((command) => (
              <div
                key={command}
                className="group/row -mx-2 flex h-8 items-center gap-2 rounded-control px-2 hover:bg-hover"
              >
                <code className="min-w-0 flex-1 truncate font-mono text-tiny" title={command}>
                  {command}
                </code>
                <span className={reveal("row")}>
                  <IconButton label={words.askAgain(command)} onClick={() => onAskAgain(command)}>
                    <X size={13} />
                  </IconButton>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
