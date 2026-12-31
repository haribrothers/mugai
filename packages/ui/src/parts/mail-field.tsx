import { X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { isMail } from "#lib/mail";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

export interface MailFieldProps {
  /** The addresses so far, in small letters, each one once. Also those that aren't right yet. */
  value: readonly string[];
  onChange: (value: string[]) => void;
  /** What a screen reader says: "Email addresses". */
  label: string;
  /** Why an address can't be used again, such as "Ravi Menon is already here". Nothing when it is new. */
  taken: (mail: string) => string | undefined;
  autoFocus?: boolean;
}
/** Several addresses at once: typed, or pasted from anywhere. Each becomes a chip that says whether it will work. */
export function MailField({ value, onChange, label, taken, autoFocus }: MailFieldProps) {
  const words = useWords().mails;
  const [typed, setTyped] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const noteId = useId();
  const bad = value.filter((mail) => !isMail(mail));
  const here = [...new Set(value.map(taken).filter((why) => why !== undefined))];
  const note = [...bad.map(words.bad), ...here.map((why) => `${why}.`)].join(" ");

  // From a pasted list only the addresses are kept. A single word stays, so that its chip can say what is wrong.
  const add = (raw: string) => {
    const pieces = raw
      .split(/[\s,;<>]+/)
      .map((piece) => piece.trim().toLowerCase())
      .filter(Boolean);
    const mails = pieces.length > 1 ? pieces.filter((piece) => piece.includes("@")) : pieces;
    onChange([...new Set([...value, ...mails])]);
    setTyped("");
  };
  const takeOut = (mail: string) => {
    onChange(value.filter((other) => other !== mail));
    field.current?.focus();
  };

  return (
    <div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: only makes the room around the field a bigger target for it */}
      <div
        onClick={(e) => e.target === e.currentTarget && field.current?.focus()}
        className="flex min-h-20 cursor-text flex-wrap content-start gap-1.5 rounded-control border border-input bg-surface p-2 has-[input:focus-visible]:border-ring has-[input:focus-visible]:shadow-focus-halo"
      >
        {value.map((mail) => (
          <span
            key={mail}
            className={cn(
              "mg-pop flex h-7 max-w-full items-center gap-1 rounded-full pr-1 pl-3",
              !isMail(mail)
                ? "bg-danger-subtle text-danger-text"
                : taken(mail)
                  ? "bg-marigold-subtle text-marigold-text"
                  : "bg-accent-subtle text-accent-text",
            )}
          >
            <span className="truncate">{mail}</span>
            <button
              type="button"
              aria-label={words.takeOut(mail)}
              onClick={() => takeOut(mail)}
              className="reach grid size-5 shrink-0 place-items-center rounded-full hover:bg-hover"
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          ref={field}
          // biome-ignore lint/a11y/noAutofocus: the screen that asks for addresses says so
          autoFocus={autoFocus}
          type="text"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={typed}
          aria-label={label}
          aria-invalid={bad.length > 0}
          aria-describedby={note ? noteId : undefined}
          placeholder={value.length ? "" : words.sample}
          onChange={(e) => (/[,;\s]$/.test(e.target.value) ? add(e.target.value) : setTyped(e.target.value))}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (!/[\s,;]/.test(pasted.trim())) return;
            e.preventDefault();
            add(pasted);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && typed.trim()) {
              e.preventDefault();
              add(typed);
            }
            if (e.key === "Backspace" && !typed && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => typed.trim() && add(typed)}
          className="h-7 min-w-40 flex-1 bg-transparent px-1 outline-none placeholder:text-placeholder focus-visible:outline-none"
        />
      </div>
      <p
        id={noteId}
        role="alert"
        className={cn("text-meta", note && "mt-1.5", bad.length ? "text-danger-text" : "text-marigold-text")}
      >
        {note}
      </p>
    </div>
  );
}
