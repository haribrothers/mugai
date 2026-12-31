import { ListPlus, RotateCcw, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { SmallButton } from "./copyable";
import { Sample } from "./pill";

export interface StepIdeasProps {
  /** "rest" before anybody asked, "busy" while the assistant thinks, "here" when there is an answer. */
  state: "rest" | "busy" | "here";
  /** The steps it suggests. */
  ideas?: readonly string[];
  /** Why there is no answer, in words. */
  error?: string;
  /** The page the steps were taken from. */
  from?: { name: string; onOpen: () => void };
  /** The answer is made up, because no assistant is connected. */
  sample?: boolean;
  onAsk: () => void;
  /** Adds the ones that were kept, the way they were changed. */
  onAdd: (steps: string[]) => void;
  onClose: () => void;
}
/** Smaller steps that the assistant suggests. Nothing is added until somebody says so. */
export function StepIdeas({ state, ideas = [], error, from, sample, onAsk, onAdd, onClose }: StepIdeasProps) {
  const words = useWords();
  const says = words.issue.ideas;
  if (state !== "here")
    return (
      <button
        type="button"
        disabled={state === "busy"}
        onClick={onAsk}
        className="-ml-2 flex h-8 items-center gap-2 rounded-control px-2 text-meta text-muted-foreground hover:bg-hover hover:text-foreground"
      >
        {state === "busy" ? (
          <span role="status" className="flex items-center gap-2">
            <span className="breathe text-accent" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {says.busy}
          </span>
        ) : (
          <>
            <Sparkles size={14} aria-hidden="true" />
            {says.ask}
          </>
        )}
      </button>
    );
  return (
    <section
      aria-label={says.title}
      className="mg-rise mt-2 rounded-card border border-border bg-surface p-3.5 text-ui"
    >
      <div className="mb-1.5 flex items-center gap-2">
        <Sparkles size={15} className="text-accent-text" aria-hidden="true" />
        <h3 className="flex-1 font-medium">{says.title}</h3>
        {sample && <Sample />}
        <SmallButton label={words.close} onClick={onClose}>
          <X size={14} />
        </SmallButton>
      </div>
      {error ? (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      ) : (
        <Ideas key={ideas.join("\n")} ideas={ideas} onAdd={onAdd} />
      )}
      {from && (
        <p className="mt-1.5 text-meta text-muted-foreground">
          {says.from}{" "}
          <button
            type="button"
            onClick={from.onOpen}
            className="font-medium text-accent-text underline underline-offset-2"
          >
            {from.name}
          </button>
        </p>
      )}
      <Button size="sm" variant="ghost" className="mt-2" startIcon={<RotateCcw />} onClick={onAsk}>
        {says.again}
      </Button>
    </section>
  );
}

function Ideas({ ideas, onAdd }: { ideas: readonly string[]; onAdd: (steps: string[]) => void }) {
  const says = useWords().issue.ideas;
  const [list, setList] = useState(() => ideas.map((text, id) => ({ id, text, keep: true })));
  const change = (id: number, part: Partial<{ text: string; keep: boolean }>) =>
    setList(list.map((idea) => (idea.id === id ? { ...idea, ...part } : idea)));
  const kept = list.filter((idea) => idea.keep && idea.text.trim());
  if (!list.length) return <p className="text-muted-foreground">{says.enough}</p>;
  return (
    <>
      <ul>
        {list.map(({ id, text, keep }) => (
          <li key={id} className="flex h-9 items-center gap-2.5">
            <input
              type="checkbox"
              checked={keep}
              aria-label={says.keep(text)}
              onChange={(e) => change(id, { keep: e.target.checked })}
              className="size-4 shrink-0 accent-(--accent)"
            />
            <input
              value={text}
              aria-label={says.step(id + 1)}
              onChange={(e) => change(id, { text: e.target.value })}
              className="h-8 min-w-0 flex-1 rounded-control bg-transparent px-1.5 outline-none hover:bg-hover focus:bg-hover focus-visible:outline-none"
            />
          </li>
        ))}
      </ul>
      <Button
        size="sm"
        className="mt-3"
        startIcon={<ListPlus />}
        disabled={!kept.length}
        onClick={() => onAdd(kept.map((idea) => idea.text.trim()))}
      >
        {says.add(kept.length)}
      </Button>
    </>
  );
}
