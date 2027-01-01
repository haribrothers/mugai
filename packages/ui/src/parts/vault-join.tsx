import { KeyRound } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { Input } from "#ui/input";

export interface VaultJoinProps {
  /** Why there are two: set up twice, a passphrase changed twice, or entries of the vault that was here before. */
  how: "device" | "passphrase" | "earlier";
  /** The device the other one comes from. */
  from: string;
  /** How many entries wait for it. */
  count: number;
  /** Tries the passphrase, and says whether it was the right one. */
  onJoin: (passphrase: string) => boolean | Promise<boolean>;
  className?: string;
}
/** Two vaults that were set up apart: the passphrase of the other one is typed once, and they are one. */
export function VaultJoin({ how, from, count, onJoin, className }: VaultJoinProps) {
  const words = useWords().vault.join;
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const join = async (e: FormEvent) => {
    e.preventDefault();
    if (!typed || busy) return;
    setBusy(true);
    const right = await Promise.resolve(onJoin(typed)).finally(() => setBusy(false));
    if (right) setTyped("");
    else {
      setWrong(true);
      field.current?.focus();
    }
  };
  return (
    <section
      aria-label={words.name}
      className={cn("mg-rise rounded-card bg-marigold-subtle px-4 py-3.5 text-marigold-text", className)}
    >
      <p className="flex items-start gap-2.5">
        <KeyRound size={16} className="mt-0.5 shrink-0" />
        <label htmlFor={id}>{words[how](from, count)}</label>
      </p>
      <form
        onSubmit={join}
        noValidate
        className="mt-3 flex flex-wrap items-start gap-2 pl-[26px] max-sm:pl-0"
      >
        <Input
          ref={field}
          id={id}
          type="password"
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value);
            setWrong(false);
          }}
          invalid={wrong}
          aria-describedby={wrong ? `${id}-wrong` : undefined}
          autoComplete="off"
          aria-label={words.field}
          placeholder={words.field}
          className="w-72 max-w-full text-foreground max-sm:w-full"
        />
        <Button type="submit" disabled={!typed} loading={busy}>
          {words.join}
        </Button>
        {wrong && (
          <p id={`${id}-wrong`} role="alert" className="basis-full text-meta text-danger-text">
            {words.wrong(how, from)}
          </p>
        )}
      </form>
    </section>
  );
}
