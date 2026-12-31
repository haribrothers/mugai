import { useState } from "react";
import { type CalcLine, type CalcNumbers, Calculation, toast } from "../../src";
import { inked, padActs } from "../pads";

export const about = { group: "Scratchpad", order: 2, height: 950, width: 1120 } as const;
export const css = `
.two { display: grid; grid-template-columns: 524px 524px; gap: 24px; }
.frame { overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--background); }
.wide { grid-column: 1 / -1; }
`;

type Row = readonly [line: string, text?: string, more?: Partial<CalcLine>];
/** Lines that were worked out before: the example doesn't calculate. */
function sums(rows: readonly Row[]): { text: string; lines: CalcLine[] } {
  const { text, marks } = inked(rows.map(([line]) => line));
  const lines = rows.map(([, result, more], k): CalcLine => {
    const [from, to, ink] = marks[k]?.[0] ?? [0, 0, "word"];
    return {
      kind: more?.error ? "error" : result ? "result" : "blank",
      text: result,
      label: ink === "label" ? text.split("\n")[k]?.slice(from, to) : undefined,
      uses: [],
      marks: marks[k] ?? [],
      ...more,
    };
  });
  return { text, lines };
}
const set = { set: true };
const other = { value: { kind: "date" } };

const month = sums([
  ["{label:Rent}  42,000", "42,000"],
  ["{label:Staff}  12 {op:×} 5,700", "68,400"],
  ["{label:Gas and electricity}  11,240", "11,240"],
  ["{label:Rice and lentils}  18,650", "18,650"],
  ["{word:total}", "1,40,290", { total: true, uses: [0, 1, 2, 3] }],
  [""],
  ["{head:# If we open on Mondays too}"],
  ["{label:extra days} {op:=} 4", "4", set],
  ["{label:Staff for those days}  {name:extra days} {op:×} 2,850", "11,400", { uses: [7] }],
  ["{label:Gas for those days}  {name:extra days} {op:×} 410", "1,640", { uses: [7] }],
  ["{word:subtotal}", "13,040", { total: true, uses: [8, 9] }],
  ["{label:GST} 5% {word:on} {word:subtotal}", "652", { uses: [10] }],
  ["{word:total}", "13,692", { total: true, uses: [10, 11] }],
]);
const units = sums([
  ["{word:$1} {op:=} ₹84.20", "₹84.20", { ...set, label: "1 USD" }],
  ["{label:server} {op:=} $120", "$120", set],
  ["{name:server} {op:×} 12 {word:in} ₹", "₹1,21,248", { uses: [0, 1] }],
  ["{name:server} {op:×} 12 {word:with} 18% {note:GST} {word:in} ₹", "₹1,43,072.64", { uses: [0, 1] }],
  [""],
  ["{head:# When}"],
  ["{label:festival} {op:=} 14 Jan 2027", "14 Jan 2027", set],
  ["{name:festival} {op:-} 3 {word:weeks}", "24 Dec 2026", { ...other, uses: [6] }],
  [""],
  ["{head:# How much of it}"],
  ["42,500 {word:as} {op:%} {word:of} 60,000", "70.83%", other],
  ["60,000 {op:-} 15%", "51,000"],
  ["0.1 {op:+} 0.2", "0.30"],
]);
const wrong = sums([
  ["{label:Orders}  6,240", "6,240"],
  ["{label:Riders}  48", "48"],
  ["{label:Orders each} {op:=} Orders / drivers", undefined, { error: `"drivers" isn't a name yet.` }],
  ["Orders ÷ 0", undefined, { error: "This divides by zero." }],
  ["€40 in ₹", undefined, { error: "Say the rate first, such as €1 = ₹…" }],
]);

const usual: CalcNumbers = {
  group: "lakh",
  places: 2,
  fixed: false,
  round: "half",
  total: "shown",
  negative: "minus",
  dates: "dmy",
};
const show = [
  {
    id: "month",
    says: "Names on the left, amounts on the right, and totals under what they add up",
    height: 560,
    title: "Kitchen costs, December",
    sum: month,
    counts: { lines: 13, words: 48, size: "248 B" },
    names: ["Rent", "Staff", "Gas and electricity", "Rice and lentils", "extra days"],
  },
  {
    id: "units",
    says: "Currencies, dates, percentages and time keep their units",
    height: 560,
    title: "A new server",
    sum: units,
    counts: { lines: 13, words: 46, size: "193 B" },
    names: ["server", "festival"],
  },
  {
    id: "wrong",
    says: "A line that can't be worked out says why. The rest goes on",
    height: 260,
    title: "Rough numbers",
    sum: wrong,
    counts: { lines: 5, words: 16, size: "80 B" },
    names: ["Orders", "Riders"],
  },
] as const;

function Pad({ id, title: first, sum, counts, names }: (typeof show)[number]) {
  const [title, setTitle] = useState<string>(first);
  const [text, setText] = useState(sum.text);
  const [running, setRunning] = useState(false);
  const [numbers, setNumbers] = useState(usual);
  // A line that was changed has no result here. In the app the rules work it out.
  const known = new Map(sum.text.split("\n").map((line, k) => [line, sum.lines[k]]));
  const lines = text
    .split("\n")
    .map((line): CalcLine => known.get(line) ?? { kind: "note", uses: [], marks: [] });
  return (
    <Calculation
      {...padActs}
      id={id}
      title={title}
      onTitle={setTitle}
      text={text}
      onText={setText}
      lines={text === sum.text ? sum.lines : lines}
      names={names}
      running={running}
      onRunning={setRunning}
      counts={counts}
      numbers={{ sample: "12,34,567.89", value: numbers, onChange: setNumbers }}
      onResult={(_, use) => toast({ title: use === "copy" ? "Copied" : "Pick where it goes" })}
      onLanguage={() => toast({ title: "Another kind of block" })}
      onName={() => {}}
      onFold={() => {}}
      onAdd={() => toast({ title: "A new block" })}
      onMove={() => {}}
      onDelete={() => {}}
    />
  );
}
export default () => (
  <div className="two">
    {show.map((one) => (
      <div key={one.id} className={one.id === "wrong" ? "wide" : undefined}>
        <p className="cap">{one.says}</p>
        <div className="frame" style={{ height: one.height }}>
          <Pad {...one} />
        </div>
      </div>
    ))}
  </div>
);
