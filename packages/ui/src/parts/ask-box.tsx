import { ArrowUp, ChevronDown, FileX2, Plus, Square, X } from "lucide-react";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "#ui/dropdown-menu";
import { Glyph } from "./glyph";
import { IconButton } from "./icon-button";
import { ItemMark, type MarkedItem } from "./item-mark";

/** Something that is read along with the question. */
export interface AskChip {
  id: string;
  name: string;
  item?: MarkedItem;
  /** A project's icon, in place of an item. */
  icon?: string;
  /** It can't be left out: the project that the question is asked in. */
  fixed?: boolean;
}
export interface AskBoxProps {
  value: string;
  onChange: (value: string) => void;
  /** Runs with the question, without the spaces around it. The caller empties the box. */
  onAsk: (question: string) => void;
  /** An answer is on its way. */
  busy?: boolean;
  onStop?: () => void;
  /** Escape in an empty box closes the panel around it. */
  onClose?: () => void;
  /** What will be read along with the question. */
  chips?: readonly AskChip[];
  onLeaveOut?: (id: string) => void;
  /** AI may not read what is open. The question can still be asked. */
  closed?: boolean;
  /** Something was asked in this chat already. */
  talking?: boolean;
  /** Opens a list of things to read. Leave secrets out of it. */
  onAdd?: () => void;
  /** Which model answers: "Automatic", "Sample answers". */
  model: string;
  /** Models to choose from. */
  models?: readonly { id: string; name: string }[];
  modelId?: string;
  /** Left out: the choice is shown, but somebody else makes it. */
  onModel?: (id: string) => void;
  /** More lines at the foot of the list of models, such as the way to the settings. */
  menu?: ReactNode;
  /** On a page of its own. Left out: beside the work. */
  wide?: boolean;
  /** Puts the cursor in the box, except under a finger: that would bring up the keys. */
  autoFocus?: boolean;
  className?: string;
}
/** Where somebody asks AI a question, or says what to make. It always shows what will be read along with it. */
export function AskBox(props: AskBoxProps) {
  const { value, onChange, onAsk, busy, onStop, onClose, chips = [], onLeaveOut, closed, talking } = props;
  const { wide, autoFocus, className } = props;
  const words = useWords().ask;
  const area = useRef<HTMLTextAreaElement>(null);
  const question = value.trim();
  const ask = () => question && !busy && onAsk(question);

  useEffect(() => {
    if (autoFocus && !matchMedia("(pointer: coarse)").matches) area.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  // The box is as tall as its words. The class name stops it at 180.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measures again when the words change
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "0";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <div className={cn("shrink-0 pt-1 pb-3", wide ? "px-0" : "px-3", className)}>
      <form
        aria-label={words.label}
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
        className="rounded-overlay border border-input bg-surface transition-[border-color,box-shadow] duration-fast has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:shadow-focus-halo"
      >
        {(chips.length > 0 || closed) && (
          <ul aria-label={words.along} className="flex flex-wrap gap-1 px-2.5 pt-2.5">
            {chips.map((chip) => (
              <li
                key={chip.id}
                className={cn(
                  "flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-badge bg-muted pl-1.5 text-meta",
                  chip.fixed ? "pr-1.5" : "pr-1",
                )}
              >
                {chip.item && <ItemMark item={chip.item} size={13} />}
                {chip.icon && <Glyph icon={chip.icon} size={13} />}
                <span className="truncate">{chip.name}</span>
                {!chip.fixed && (
                  <button
                    type="button"
                    aria-label={words.leaveOut(chip.name)}
                    onClick={() => {
                      onLeaveOut?.(chip.id);
                      area.current?.focus();
                    }}
                    className="reach grid size-4 shrink-0 place-items-center rounded-mark text-muted-foreground hover:text-foreground"
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
            {closed && (
              <li className="flex h-6 items-center gap-1.5 text-meta text-muted-foreground">
                <FileX2 size={13} aria-hidden="true" />
                {words.closed}
              </li>
            )}
          </ul>
        )}
        <textarea
          ref={area}
          value={value}
          rows={1}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              ask();
            }
            if (e.key === "Escape" && !value) {
              e.currentTarget.blur();
              onClose?.();
            }
          }}
          placeholder={talking ? words.more : words.hint}
          aria-label={words.label}
          className="block max-h-[180px] w-full resize-none bg-transparent px-3.5 pt-3 pb-1 outline-none placeholder:text-placeholder focus-visible:outline-none max-md:text-read"
        />
        <div className="flex items-center gap-0.5 p-1.5">
          {props.onAdd && (
            <IconButton label={words.add} side="top" onClick={props.onAdd}>
              <Plus size={16} aria-hidden="true" />
            </IconButton>
          )}
          <Models {...props} />
          <span className="flex-1" />
          {busy ? (
            <button
              type="button"
              aria-label={words.stop}
              title={words.stop}
              onClick={onStop}
              className="grid size-8 shrink-0 place-items-center rounded-full bg-muted hover:bg-muted-hover pointer-coarse:size-touch-min"
            >
              <Square size={11} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label={words.ask}
              disabled={!question}
              className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-colors duration-fast hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground pointer-coarse:size-touch-min"
            >
              <ArrowUp size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Models({ model, models = [], modelId, onModel, menu }: AskBoxProps) {
  const words = useWords().ask;
  if (!models.length && !menu)
    return <span className="truncate px-2 text-meta text-muted-foreground">{model}</span>;
  return (
    <DropdownMenu
      align="start"
      className="min-w-60"
      trigger={
        <button
          type="button"
          aria-label={words.model(model)}
          className="reach flex h-7 min-w-0 items-center gap-1 rounded-control px-2 text-meta text-muted-foreground hover:bg-hover hover:text-foreground"
        >
          <span className="truncate">{model}</span>
          <ChevronDown size={12} aria-hidden="true" />
        </button>
      }
    >
      {models.length > 0 && (
        <DropdownMenuRadioGroup label={words.answerWith} value={modelId} onValueChange={onModel}>
          {models.map((m) => (
            <DropdownMenuRadioItem key={m.id} value={m.id} label={m.name} disabled={!onModel}>
              {m.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      )}
      {models.length > 0 && menu && <DropdownMenuSeparator />}
      {menu}
    </DropdownMenu>
  );
}
