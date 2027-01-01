import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { CopyButton } from "#ui/copy-button";

export interface CopyableProps {
  /** What is copied, and shown as it is. Line breaks stay. */
  text: string;
  /** What it is: "Address", "Command". */
  label: string;
  /** Puts the text on the clipboard. Left out, the browser does it. */
  onCopy?: (text: string) => void | Promise<void>;
  className?: string;
}
/** Words to copy somewhere else: an address, a command, a file. */
export function Copyable({ text, label, onCopy, className }: CopyableProps) {
  const words = useWords();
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
      <CopyButton
        value={text}
        write={onCopy}
        size="sm"
        variant="inline"
        aria-label={words.copyThis(label.toLowerCase())}
      />
    </div>
  );
}
