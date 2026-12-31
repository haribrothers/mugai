import { Check, Copy } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

export interface SmallButtonProps extends ComponentProps<"button"> {
  label: string;
  children: ReactNode;
}
/** A small button with only an icon, inside a field or a line of settings. */
export function SmallButton({ label, children, className, ...rest }: SmallButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground disabled:opacity-30",
        className,
      )}
    >
      {children}
    </button>
  );
}

export interface CopyableProps {
  /** What is copied, and shown as it is. Line breaks stay. */
  text: string;
  /** What it is: "Address", "Command". */
  label: string;
  /** Puts the text on the clipboard. Left out, the browser does it. */
  onCopy?: (text: string) => void;
  className?: string;
}
/** Words to copy somewhere else: an address, a command, a file. */
export function Copyable({ text, label, onCopy, className }: CopyableProps) {
  const words = useWords();
  const [did, setDid] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  const copy = () => {
    if (onCopy) onCopy(text);
    else void navigator.clipboard?.writeText(text);
    setDid(true);
    clearTimeout(wait.current);
    wait.current = setTimeout(() => setDid(false), 1400);
  };
  return (
    <div
      className={cn(
        "flex min-w-0 gap-1 rounded-control border border-border bg-background-sunken py-1 pr-1 pl-3",
        text.includes("\n") ? "items-start" : "items-center",
        className,
      )}
    >
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a line that is too long scrolls sideways, and the keyboard has to reach it
        tabIndex={0}
        role="group"
        aria-label={label}
        className="min-w-0 flex-1 overflow-x-auto py-1 font-mono text-meta leading-relaxed"
      >
        {text}
      </pre>
      <SmallButton label={did ? words.copied : words.copyThis(label.toLowerCase())} onClick={copy}>
        {did ? <Check size={14} className="text-accent-text" /> : <Copy size={14} />}
      </SmallButton>
    </div>
  );
}
