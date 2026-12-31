import start, { calculate as run } from "../dist/rules.js";

/** How a calculation block writes its amounts. What is left out is as usual. */
export interface Settings {
  group?: "lakh" | "million";
  places?: 0 | 1 | 2 | 3 | 4;
  /** Show the decimals even when they are all zero. */
  fixed?: boolean;
  round?: "half" | "even" | "up" | "down";
  /** Add the amounts as they are shown, or the exact ones behind them. */
  total?: "shown" | "exact";
  negative?: "minus" | "brackets";
  /** How 01/04/2026 is read. */
  dates?: "dmy" | "mdy";
}

/** An exact value: `n / d`, whole numbers of any size. */
export type Value =
  | { kind: "number"; n: string; d: string; currency?: string }
  | { kind: "percent"; n: string; d: string }
  | { kind: "date"; on: string }
  | { kind: "span"; n: string; d: string; unit: "day" | "month" };

/** A code whose words are in `@mugai/copy`, and what they name. */
export interface Trouble {
  code: string;
  facts?: string[];
}

export interface Line {
  kind: "blank" | "note" | "head" | "result" | "error";
  label?: string;
  value?: Value;
  text?: string;
  /** Only an amount, with nothing worked out. */
  plain?: true;
  error?: Trouble;
  /** Worth a second look, such as a total that doesn't match. */
  warn?: Trouble;
  /** Lines of this block that the result is made from. */
  uses: number[];
  /** The line only gives an amount a name, so it stays out of totals. */
  set?: true;
  total?: true;
  role?: "total" | "subtotal" | "grand total" | "other";
  running?: string;
  marks: [from: number, to: number, kind: "label" | "name" | "note" | "op" | "word" | "head"][];
}

let ready: Promise<unknown> | undefined;

/** Loads the rules once. Without `source` they come from beside the script. */
export function loadRules(source?: BufferSource): Promise<unknown> {
  ready ??= start(source ? { module_or_path: source } : undefined);
  return ready;
}

/**
 * Works out calculation blocks from top to bottom; names carry on from one to the next. Call it after
 * `loadRules`. `today` is a day such as `2026-12-28`.
 */
export function calculate(
  blocks: { id: string; text: string }[],
  settings: Settings,
  today: string,
): { id: string; lines: Line[] }[] {
  return JSON.parse(run(JSON.stringify(blocks), JSON.stringify(settings), today));
}
