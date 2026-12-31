import { useEffect, useRef } from "react";
import { useWords } from "#lib/words";

export interface NameFieldProps {
  value: string;
  /** Gets the new name, or nothing to keep the old one, and whether the focus goes back to the row. */
  onDone: (name: string | undefined, back: boolean) => void;
}
/** A name typed over where it stands. Enter saves it, Escape keeps the old one. */
export function NameField({ value, onDone }: NameFieldProps) {
  const words = useWords().sidebar;
  const field = useRef<HTMLInputElement>(null);
  const ready = useRef(false);
  // The menu that started this gives the focus back as it closes, so the field waits for that.
  useEffect(() => {
    const wait = setTimeout(() => {
      field.current?.focus();
      field.current?.select();
      ready.current = true;
    }, 90);
    return () => clearTimeout(wait);
  }, []);
  const finish = (name: string | undefined, back: boolean) => {
    if (!ready.current) return;
    ready.current = false;
    onDone(name, back);
  };
  return (
    <input
      ref={field}
      defaultValue={value}
      aria-label={words.name}
      onBlur={(e) => finish(e.target.value.trim(), false)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(e.currentTarget.value.trim(), true);
        if (e.key === "Escape") finish(undefined, true);
      }}
      className="-ml-1 h-6 min-w-0 flex-1 rounded-badge bg-surface px-1 text-foreground outline-2 outline-ring focus-visible:outline-2"
    />
  );
}
