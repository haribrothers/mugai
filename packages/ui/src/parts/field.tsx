import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Input } from "#ui/input";

export interface FieldProps {
  name: string;
  /** What to write, or what is wrong with it. */
  note?: ReactNode;
  /** Something is wrong: the note is then said at once. */
  bad?: boolean;
  /** Gets the ids of the field and of its note. */
  children: (id: string, noteId: string) => ReactNode;
}
/** A name, a field and a note, one below the other. */
export function Field({ name, note, bad, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {name}
      </label>
      {children(id, noteId)}
      {note && (
        <p
          id={noteId}
          role={bad ? "alert" : undefined}
          className={cn("mt-1.5 text-meta", bad ? "text-danger-text" : "text-muted-foreground")}
        >
          {note}
        </p>
      )}
    </div>
  );
}

export interface PassInputProps {
  value: string;
  onChange: (value: string) => void;
  bad?: boolean;
  autoComplete: "current-password" | "new-password";
  id: string;
  /** The id of the note below. */
  describedBy?: string;
  autoFocus?: boolean;
}
/** A password. The field has its own button to look at what was typed. */
export function PassInput({ onChange, bad, describedBy, ...rest }: PassInputProps) {
  return (
    <Input
      {...rest}
      type="password"
      invalid={bad}
      spellCheck={false}
      aria-describedby={describedBy}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** Between two ways to do the same. */
export function Or({ children }: { children?: ReactNode }) {
  const words = useWords();
  return (
    <div className="my-5 flex items-center gap-3 text-meta text-muted-foreground">
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
      {children ?? words.or}
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );
}

const digits = [0, 1, 2, 3, 4, 5];
export interface CodeInputProps {
  /** The digits so far, at most six. */
  value: string;
  onChange: (value: string) => void;
  /** Runs once with all six, right after the last one. */
  onDone: (value: string) => void;
  /** What a screen reader says: "Code from your email". */
  label: string;
  /** The code was wrong. Clear it when the person types again. */
  bad?: boolean;
  /** The id of the sentence below that explains it. */
  note?: string;
  disabled?: boolean;
}
/** Six digits from an email or an app. One real field, drawn as six boxes. */
export function CodeInput({ value, onChange, onDone, label, bad, note, disabled }: CodeInputProps) {
  const [on, setOn] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  const type = (raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, 6);
    onChange(next);
    if (next.length === 6 && next !== value) onDone(next);
  };
  return (
    <div className="@container">
      <div
        className={cn(
          "relative w-fit",
          bad && "animate-[mg-shake_var(--duration-slow)_var(--ease-standard)]",
        )}
      >
        <div aria-hidden="true" className="flex gap-2">
          {digits.map((i) => (
            <span
              key={i}
              className={cn(
                "grid h-14 w-11 place-items-center rounded-control border bg-surface font-mono text-title tabular-nums transition-[border-color,box-shadow] duration-fast @max-[312px]:w-9",
                i === 3 && "ml-2",
                bad ? "border-danger" : "border-input",
                on && i === Math.min(value.length, 5) && "border-ring ring-2 ring-ring",
              )}
            >
              {value[i] ? (
                <span key={value[i]} className="mg-pop">
                  {value[i]}
                </span>
              ) : (
                on &&
                i === value.length && (
                  <span className="h-6 w-px animate-[mg-caret_1.1s_steps(1)_infinite] bg-foreground" />
                )
              )}
            </span>
          ))}
        </div>
        <input
          ref={field}
          value={value}
          disabled={disabled}
          onChange={(e) => type(e.target.value)}
          onFocus={() => setOn(true)}
          onBlur={() => setOn(false)}
          aria-label={label}
          aria-invalid={bad}
          aria-describedby={note}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={12}
          className="absolute inset-0 size-full cursor-text opacity-0"
        />
      </div>
    </div>
  );
}
