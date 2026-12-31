import { Copy, Download } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { dialogButtons } from "#ui/dialog";
import { Input } from "#ui/input";

/** What somebody typed, as the key means it: O is 0, I and L are 1, and dashes and spaces don't count. */
const plain = (typed: string) =>
  typed
    .toUpperCase()
    .replaceAll("O", "0")
    .replace(/[IL]/g, "1")
    .replace(/[^0-9A-HJKMNP-TV-Z]/g, "");

export interface RecoveryKeyProps {
  /** The key as it was made, in groups of four with dashes. It is only shown here, never made or kept. */
  value: string;
  /** What it opens: the vault, a synced copy, or the copies of a server. Default: "vault". */
  opens?: "vault" | "sync" | "copies";
  /** The name of what comes next: "Open the vault". */
  action: string;
  /** The last four were typed and are right. */
  onDone: () => void;
  onCopy: () => void;
  onSave: () => void;
  onLater?: () => void;
  /** What the second button says. Default: "Remind me later". */
  later?: string;
  /** It stands in a dialog, and its buttons as in any other dialog. */
  dialog?: boolean;
}
/** The one other way in. It is shown when it is made, and checked before anybody trusts that it was kept. */
export function RecoveryKey({
  value,
  opens = "vault",
  action,
  onDone,
  onCopy,
  onSave,
  onLater,
  later,
  dialog,
}: RecoveryKeyProps) {
  const words = useWords();
  const id = useId();
  const [last, setLast] = useState("");
  const [told, setTold] = useState(false);
  const right = last === plain(value).slice(-4);
  const wrong = told && !right;
  const check = (e: FormEvent) => {
    e.preventDefault();
    if (right) onDone();
    else setTold(true);
  };
  const next = <Button type="submit">{action}</Button>;
  return (
    <form onSubmit={check}>
      <div className="rounded-card border border-border bg-code px-4 pt-5 pb-3">
        <div
          role="img"
          aria-label={`${words.recovery.names[opens]}: ${value}`}
          className={cn(
            "grid gap-y-2 font-mono text-heading tracking-[0.08em]",
            opens === "sync"
              ? "grid-cols-[repeat(4,max-content)] justify-center gap-x-5 max-sm:gap-x-3"
              : "grid-cols-3 gap-x-3 text-center",
          )}
        >
          {value.split("-").map((group, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a group is its place in the key
              key={i}
              className="mg-rise"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              {group}
            </span>
          ))}
        </div>
        <div className="mt-4 flex justify-center gap-1 border-t border-border pt-2.5">
          <Button type="button" size="sm" variant="ghost" startIcon={<Copy size={14} />} onClick={onCopy}>
            {words.copy}
          </Button>
          <Button type="button" size="sm" variant="ghost" startIcon={<Download size={14} />} onClick={onSave}>
            {words.recovery.save}
          </Button>
        </div>
      </div>
      <label htmlFor={id} className="mt-5 mb-1.5 block font-medium">
        {words.recovery.last}
      </label>
      <Input
        id={id}
        value={last}
        onChange={(e) => setLast(plain(e.target.value).slice(0, 4))}
        invalid={wrong}
        autoComplete="off"
        spellCheck={false}
        placeholder="····"
        className="w-32 font-mono"
        aria-describedby={`${id}-n`}
      />
      <p
        id={`${id}-n`}
        role={wrong ? "alert" : undefined}
        className={cn("mt-1.5", wrong ? "text-danger-text" : "text-muted-foreground")}
      >
        {wrong ? words.recovery.wrong : words.recovery.why}
      </p>
      <div className={cn("mt-5", dialog ? dialogButtons : "flex flex-wrap gap-2")}>
        {!dialog && next}
        {onLater && (
          <Button type="button" variant="ghost" onClick={onLater}>
            {later ?? words.recovery.later}
          </Button>
        )}
        {dialog && next}
      </div>
    </form>
  );
}
