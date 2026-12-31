import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";

export interface LanguagePickerProps {
  value: string;
  /** Pairs of id and name. */
  options: readonly (readonly [id: string, name: string])[];
  onPick: (id: string) => void;
  align?: "start" | "end";
  className?: string;
}
/** The one in use is in view when the list opens. */
const inView = (el: HTMLElement | null) => {
  const list = el?.parentElement;
  if (el && list) list.scrollTop = el.offsetTop - list.offsetTop - list.clientHeight / 2;
};
/** Picks a language by typing a few letters of it. */
export function LanguagePicker({ value, options, onPick, align = "end", className }: LanguagePickerProps) {
  const words = useWords().pad;
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const find = typed.trim().toLowerCase();
  const hits = options.filter(([, name]) => name.toLowerCase().includes(find));
  const name = options.find(([id]) => id === value)?.[1] ?? value;
  const show = (on: boolean) => {
    setOpen(on);
    if (!on) setTyped("");
  };
  const pick = (id: string) => {
    onPick(id);
    show(false);
  };
  return (
    <Popover open={open} onOpenChange={show} align={align}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={words.languageIs(name)}
            className={cn(
              "flex h-7 items-center gap-1 rounded-control px-2 text-meta text-muted-foreground hover:bg-hover hover:text-foreground",
              className,
            )}
          >
            {name}
            <ChevronDown size={12} />
          </button>
        }
      />
      <PopoverContent aria-label={words.language} className="w-52 min-w-0 p-1.5 text-ui">
        <input
          // biome-ignore lint/a11y/noAutofocus: the panel is there to type in
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (!find) show(false);
            else if (hits[0]) pick(hits[0][0]);
          }}
          placeholder={words.findLanguage}
          aria-label={words.findLanguage}
          className="mb-1 h-8 w-full bg-transparent px-2 outline-none placeholder:text-placeholder focus-visible:outline-none"
        />
        <div className="ring-in max-h-72 overflow-y-auto border-t border-border pt-1">
          {hits.map(([id, says]) => (
            <button
              key={id}
              type="button"
              aria-current={id === value || undefined}
              ref={id === value && !find ? inView : undefined}
              onClick={() => pick(id)}
              className="flex h-8 w-full items-center rounded-control px-2 text-left hover:bg-hover"
            >
              <span className="flex-1">{says}</span>
              {id === value && <Check size={14} className="text-accent-text" />}
            </button>
          ))}
          {!hits.length && <p className="px-2 py-3 text-muted-foreground">{words.noLanguage}</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}
