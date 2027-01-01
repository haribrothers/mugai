import type { CalcLine, ResultUse } from "./calc-lines";
import { Scratchpad, type ScratchpadProps } from "./scratchpad";

export interface CalculationProps
  extends Omit<ScratchpadProps, "blocks" | "onText" | "onRunning" | "onResult"> {
  id: string;
  text: string;
  onText: (text: string) => void;
  /** One for each line of the text, already worked out. */
  lines: readonly CalcLine[];
  /** The names that can be used in it. */
  names?: readonly string[];
  /** Shows what each part comes to so far. */
  running?: boolean;
  onRunning: (running: boolean) => void;
  onResult: (line: number, use: ResultUse) => void;
}
/** Sums written as lines of words and amounts, with each result at the right of its line: a scratchpad that holds one calculation. */
export function Calculation({
  id,
  text,
  onText,
  lines,
  names,
  running,
  onRunning,
  onResult,
  ...pad
}: CalculationProps) {
  return (
    <Scratchpad
      {...pad}
      blocks={[{ id, language: "calc", text, lines, names, running }]}
      onText={(_, next) => onText(next)}
      onRunning={(_, on) => onRunning(on)}
      onResult={(_, line, use) => onResult(line, use)}
    />
  );
}
