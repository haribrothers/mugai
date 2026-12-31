import { CircleHelp, Copy, FileText, SlidersHorizontal, Table2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { DropdownMenu, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator } from "#ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { type PadMark, PadWords, type PadWordsMoves } from "./pad-words";
import { Select } from "./select";

/** One worked-out line. What it holds is finished: nothing is calculated here. */
export interface CalcLine {
  kind: "blank" | "note" | "head" | "result" | "error";
  /** What the result is called: "Rent". Without it, the line itself. */
  label?: string;
  /** The result as it is written: "₹1,21,248". */
  text?: string;
  /** What kind of thing it is. Everything but a number is in a quieter colour. */
  value?: { kind: string };
  /** Why it can't be worked out, in words. */
  error?: string;
  /** Worth a second look, such as a total that doesn't match, in words. */
  warn?: string;
  /** The lines it is made from. */
  uses: readonly number[];
  /** It only gives an amount a name. */
  set?: boolean;
  total?: boolean;
  /** What this part comes to so far. */
  running?: string;
  marks: readonly PadMark[];
}
export type ResultUse = "copy" | "page" | "table";
export interface CalcLinesProps extends PadWordsMoves {
  text: string;
  onText: (text: string) => void;
  /** One for each line of the text. */
  lines: readonly CalcLine[];
  /** The names from above that can be used here. */
  names?: readonly string[];
  /** Shows what each part comes to so far. */
  running?: boolean;
  label?: string;
  still?: boolean;
  /** Copies a result, or uses it somewhere else where it stays up to date. */
  onResult: (line: number, use: ResultUse) => void;
}

const nameOf = (line: CalcLine, raw: string) => line.label ?? raw.replace(/\s\/\/.*$/, "").trim();

/** Lines of words and amounts, with the results on the right. */
export function CalcLines({
  text,
  onText,
  lines,
  names = [],
  running,
  label,
  still,
  onResult,
  ...moves
}: CalcLinesProps) {
  const words = useWords().calc;
  const [at, setAt] = useState(-1);
  const raw = text.split("\n");
  const wide = Math.min(240, Math.max(84, ...lines.map((l) => (l.text?.length ?? 0) * 8.4 + 40)));
  // The marks belong to the text they were made for. While the new ones are on their way, the words have no colours.
  const fits = lines.length === raw.length;
  return (
    <PadWords
      {...moves}
      mode="calc"
      text={text}
      onText={onText}
      label={label || words.name}
      hint={words.hint}
      still={still}
      marks={fits ? lines.map((l) => l.marks) : undefined}
      strong={(k) => Boolean(lines[k]?.total)}
      offers={
        still ? undefined : [...names.map((name) => ({ label: name, detail: words.above })), ...words.phrases]
      }
      onLine={setAt}
      room={wide + (running ? 96 : 0)}
      side={(k) => {
        const line = lines[k];
        return (
          line && (
            <Result
              line={line}
              name={nameOf(line, raw[k] ?? "")}
              running={running ? line.running : undefined}
              lit={Boolean(lines[at]?.uses.includes(k))}
              busy={at === k}
              wide={wide}
              still={still}
              onUse={(use) => onResult(k, use)}
            />
          )
        );
      }}
    />
  );
}

interface ResultProps {
  line: CalcLine;
  name: string;
  running?: string;
  /** The line that is typed is made from it. */
  lit: boolean;
  /** It is the line that is typed. What is wrong with it waits. */
  busy: boolean;
  wide: number;
  still?: boolean;
  onUse: (use: ResultUse) => void;
}
const place =
  "pointer-events-auto absolute top-0 right-3 flex max-w-[60%] items-center justify-end font-normal";
/** One amount on the right. Pressing it says what can be done with it. */
function Result({ line, name, running, lit, busy, wide, still, onUse }: ResultProps) {
  const words = useWords().calc;
  const { text = "" } = line;
  if (line.kind === "error")
    return busy ? null : (
      <span role="note" className={cn(place, "mg-fade")} title={line.error}>
        <span className="flex min-w-0 items-center gap-1.5 rounded-control bg-surface pl-2 text-meta text-muted-foreground normal-nums">
          <span className="truncate">{line.error}</span>
          <CircleHelp size={13} className="shrink-0 text-marigold-text" />
        </span>
      </span>
    );
  if (line.kind !== "result") return null;
  const quiet = !line.total && (line.set || (line.value && line.value.kind !== "number"));
  return (
    <>
      {line.total && (
        <span
          aria-hidden="true"
          className="absolute top-px right-3 h-px bg-input"
          style={{ width: wide - 20 }}
        />
      )}
      {running && running !== text && (
        <span
          className="absolute top-px text-meta font-normal text-muted-foreground tabular-nums"
          title={words.soFar}
          style={{ right: wide + 6 }}
        >
          {running}
        </span>
      )}
      <span className={place}>
        {line.warn && (
          <span className="mr-1.5 flex min-w-0 items-center gap-1 rounded-full bg-marigold-subtle px-2 text-meta text-marigold-text">
            <TriangleAlert size={12} className="shrink-0" />
            <span className="truncate">{line.warn}</span>
          </span>
        )}
        <DropdownMenu
          align="end"
          trigger={
            <button
              type="button"
              aria-label={`${name}: ${text}`}
              title={words.use}
              className={cn(
                "min-w-6 truncate rounded-mark px-1.5 text-right tabular-nums transition-colors hover:bg-hover",
                line.total && "font-semibold",
                quiet && "text-muted-foreground",
                lit && "bg-accent-subtle text-accent-text",
              )}
            >
              {text}
            </button>
          }
        >
          <DropdownMenuGroup label={name.length > 34 ? `${name.slice(0, 34)}…` : name}>
            <DropdownMenuItem icon={<Copy size={15} />} onClick={() => onUse("copy")}>
              {words.copy(text)}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {!still && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup label={words.follow}>
                <DropdownMenuItem icon={<FileText size={15} />} onClick={() => onUse("page")}>
                  {words.inPage}
                </DropdownMenuItem>
                <DropdownMenuItem icon={<Table2 size={15} />} onClick={() => onUse("table")}>
                  {words.inTable}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenu>
      </span>
    </>
  );
}

/** How a scratchpad writes, rounds and adds its numbers. */
export interface CalcNumbers {
  group: "lakh" | "million";
  places: 0 | 1 | 2 | 3 | 4;
  /** Shows the decimals also when they are all zero. */
  fixed: boolean;
  round: "half" | "even" | "up" | "down";
  /** Totals add the amounts as they are shown, or the exact ones behind them. */
  total: "shown" | "exact";
  negative: "minus" | "brackets";
  /** How 01/04/2026 is read. */
  dates: "dmy" | "mdy";
}
export interface NumbersButtonProps {
  /** A large number, written this way. */
  sample: string;
  value: CalcNumbers;
  onChange: (value: CalcNumbers) => void;
}
export function NumbersButton({ sample, value, onChange }: NumbersButtonProps) {
  const words = useWords().calc;
  const { numbers } = words;
  const rows: { id: keyof CalcNumbers; label: string; options: readonly [string, string][] }[] = [
    { id: "group", label: numbers.group, options: Object.entries(numbers.groups) },
    { id: "places", label: numbers.places, options: numbers.decimals.map((name, n) => [String(n), name]) },
    { id: "fixed", label: numbers.fixed, options: Object.entries(numbers.whole) },
    { id: "round", label: numbers.round, options: Object.entries(numbers.rounds) },
    { id: "total", label: numbers.total, options: Object.entries(numbers.totals) },
    { id: "negative", label: numbers.negative, options: Object.entries(numbers.negatives) },
    { id: "dates", label: numbers.dates, options: Object.entries(numbers.orders) },
  ];
  const read = (id: keyof CalcNumbers, chosen: string) =>
    id === "places" ? Number(chosen) : id === "fixed" ? chosen === "true" : chosen;
  return (
    <Popover align="end">
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`${numbers.title}: ${sample}`}
            title={numbers.title}
            className="flex h-7 items-center gap-1.5 rounded-control px-2 text-meta text-muted-foreground tabular-nums hover:bg-hover hover:text-foreground"
          >
            <SlidersHorizontal size={13} />
            <span className="@max-[620px]:hidden">{sample}</span>
          </button>
        }
      />
      <PopoverContent aria-label={numbers.title} className="grid w-88 gap-2.5 text-ui">
        <p className="mb-1 text-center text-title font-semibold tabular-nums">{sample}</p>
        {rows.map(({ id, label, options }) => (
          <div key={id} className="flex items-center justify-between gap-4">
            <span>{label}</span>
            <Select
              label={label}
              value={String(value[id])}
              onChange={(chosen) => onChange({ ...value, [id]: read(id, chosen) })}
              options={options}
              className="w-44"
            />
          </div>
        ))}
        <p className="mt-1 text-meta text-muted-foreground">{numbers.note}</p>
      </PopoverContent>
    </Popover>
  );
}

/** What can be typed. Pressing an example adds it to the block. */
export function LessonsButton({
  onAdd,
  align = "end",
}: {
  onAdd: (line: string) => void;
  align?: "start" | "end";
}) {
  const words = useWords().calc;
  return (
    <Popover align={align}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={words.learn}
            title={words.learn}
            className="grid size-7 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground"
          >
            <CircleHelp size={14} />
          </button>
        }
      />
      <PopoverContent
        aria-label={words.learn}
        className="max-h-[min(560px,70vh)] w-96 overflow-y-auto p-2 text-ui"
      >
        {words.lessons.map(({ name, lines }) => (
          <section key={name} className="mb-1">
            <h3 className="px-2 pt-2 pb-1 text-meta font-medium text-muted-foreground">{name}</h3>
            {lines.map(([line, says]) => (
              <button
                key={line}
                type="button"
                onClick={() => onAdd(line)}
                className="block w-full rounded-control px-2 py-1.5 text-left hover:bg-hover"
              >
                <span className="block tabular-nums">{line}</span>
                <span className="block text-meta text-muted-foreground">{says}</span>
              </button>
            ))}
          </section>
        ))}
        <p className="px-2 pt-1 pb-2 text-meta text-muted-foreground">{words.lessonsNote}</p>
      </PopoverContent>
    </Popover>
  );
}
