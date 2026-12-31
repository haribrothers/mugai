import { type PointerEvent, useEffect, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { SegmentedControl } from "#ui/segmented-control";
import { PageTab } from "./page";
import { Select } from "./select";

export interface ChartPoint {
  id: string;
  /** What it is, as it is read: a dish, or a day such as "14 Jan". */
  name: string;
  value: number;
}
export const chartForms = ["bar", "line", "parts"] as const;
export type ChartForm = (typeof chartForms)[number];
export const chartHows = ["count", "sum", "average"] as const;
export type ChartHow = (typeof chartHows)[number];
export interface ChartChoice {
  form: ChartForm;
  how: ChartHow;
  /** The column with the numbers. Without meaning when rows are counted. */
  of?: string;
  /** The column whose values are compared. */
  by: string;
}
export interface TableChartProps {
  /** One for each value of the column. Days come in their order, everything else the largest first. */
  points: readonly ChartPoint[];
  choice: ChartChoice;
  onChange: (choice: ChartChoice) => void;
  /** The columns with numbers, as pairs of id and name. */
  numbers: readonly (readonly [string, string])[];
  /** The columns to compare by, as pairs of id and name. */
  groups: readonly (readonly [string, string])[];
  /** Writes a number the way its column does: "₹3,30,970". */
  write?: (value: number) => string;
  /** Every row has its own name, so only bars are easy to read. */
  named?: boolean;
}

const height = 260;
/** Where the lines of a chart start and end, in px from its sides. */
const inset = { left: 44, right: 16, top: 14, foot: 30 };

/** A table's rows as a chart. The same numbers are always one press away as a small table, so nobody has to read them from a colour. */
export function TableChart({ points, choice, onChange, numbers, groups, write, named }: TableChartProps) {
  const words = useWords();
  const says = words.chart;
  const { form, how, by } = choice;
  const [plain, setPlain] = useState(false);
  const [on, setOn] = useState<string | null>(null);
  const [width, setWidth] = useState(720);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry?.contentRect.width || 720)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const numberName = numbers.find(([id]) => id === choice.of)?.[1] ?? "";
  const groupName = groups.find(([id]) => id === by)?.[1] ?? "";
  const title = says.title(how, numberName, groupName);
  const text = (n: number) => (how === "count" || !write ? n.toLocaleString(words.days.locale) : write(n));
  const most = Math.max(1e-9, ...points.map((p) => p.value));
  const total = points.reduce((sum, p) => sum + Math.max(0, p.value), 0);

  // Past five, the smallest parts share one name.
  const many = points.length > 5;
  const largest = [...points].sort((a, b) => b.value - a.value);
  const parts = many
    ? [
        ...largest.slice(0, 4),
        { id: "", name: says.rest, value: largest.slice(4).reduce((sum, p) => sum + p.value, 0) },
      ]
    : largest;
  const partPaint = (i: number) => (many && i === 4 ? "var(--track)" : `var(--chart-${i + 1})`);

  const pick = (part: Partial<ChartChoice>) => onChange({ ...choice, ...part });
  return (
    <div className="mx-auto max-w-[920px]">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <SegmentedControl
          aria-label={says.form}
          size="sm"
          value={form}
          onValueChange={(next) => pick({ form: next as ChartForm })}
          options={chartForms.map((id) => ({ value: id, label: says.forms[id] }))}
        />
        <Select
          label={says.how}
          className="w-40"
          value={how}
          onChange={(next) =>
            pick({ how: next as ChartHow, of: next === "count" ? choice.of : (choice.of ?? numbers[0]?.[0]) })
          }
          options={chartHows
            .filter((id) => id === "count" || numbers.length)
            .map((id) => [id, says.hows[id]] as const)}
        />
        {how !== "count" && (
          <Select
            label={says.of}
            className="w-36"
            value={choice.of ?? ""}
            onChange={(of) => pick({ of })}
            options={numbers}
          />
        )}
        <span className="text-muted-foreground">{says.by}</span>
        <Select
          label={says.each}
          className="w-36"
          value={by}
          onChange={(next) => pick({ by: next })}
          options={groups}
        />
        <span className="flex-1" />
        <PageTab on={plain} onClick={() => setPlain(!plain)}>
          {says.plain}
        </PageTab>
      </div>
      <figure ref={box} className="rounded-card border border-border bg-surface p-5 max-md:p-4">
        <figcaption className="mb-4 flex items-baseline gap-3">
          <span className="font-semibold">{title}</span>
          {how !== "average" && (
            <span className="text-muted-foreground tabular-nums">{says.total(text(total))}</span>
          )}
        </figcaption>
        {!points.length ? (
          <p className="py-10 text-center text-muted-foreground">{says.nothing}</p>
        ) : plain ? (
          <table className="w-full">
            <thead>
              <tr className="text-left text-meta text-muted-foreground">
                <th className="pb-2 font-medium">{groupName}</th>
                <th className="pb-2 text-right font-medium">{how === "count" ? says.rows : numberName}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="py-2">{p.name}</td>
                  <td className="py-2 text-right tabular-nums">{text(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : form === "bar" ? (
          <ul className="grid gap-1.5" onPointerLeave={() => setOn(null)}>
            {points.map((p, i) => (
              <li
                key={p.id}
                onPointerEnter={() => setOn(p.id)}
                title={`${p.name}: ${text(p.value)}`}
                className="grid grid-cols-[minmax(0,168px)_minmax(0,1fr)] items-center gap-3 max-md:grid-cols-[minmax(0,110px)_minmax(0,1fr)]"
              >
                <span
                  className={cn(
                    "truncate text-right",
                    on === p.id ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {p.name}
                </span>
                <span className="flex h-7 items-center gap-2">
                  <span
                    className="mg-grow h-5 min-w-0.5 rounded-r-badge bg-(--chart-1)"
                    style={{
                      width: `${(Math.max(0, p.value) / most) * 78}%`,
                      animationDelay: `${i * 35}ms`,
                    }}
                  />
                  <span className="shrink-0 text-meta tabular-nums">{text(p.value)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : form === "parts" ? (
          <div onPointerLeave={() => setOn(null)}>
            <div className="flex h-9 gap-0.5 overflow-hidden rounded-badge" aria-hidden="true">
              {parts.map((p, i) => (
                <span
                  key={p.id}
                  title={`${p.name}: ${text(p.value)}`}
                  onPointerEnter={() => setOn(p.id)}
                  onPointerDown={() => setOn(p.id)}
                  className={cn("transition-opacity", on !== null && on !== p.id && "opacity-55")}
                  style={{
                    flexGrow: Math.max(0.0001, p.value),
                    flexBasis: 0,
                    background: partPaint(i),
                  }}
                />
              ))}
            </div>
            <ul className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
              {parts.map((p, i) => (
                <li key={p.id} className="flex items-center gap-2.5">
                  <span className="size-2.5 shrink-0 rounded-mark" style={{ background: partPaint(i) }} />
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className="text-muted-foreground tabular-nums">{text(p.value)}</span>
                  <span className="w-10 text-right tabular-nums">
                    {Math.round((p.value / (total || 1)) * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <Line points={points} most={most} width={width} title={title} text={text} on={on} onPoint={setOn} />
        )}
      </figure>
      {named && form !== "bar" && <p className="mt-3 text-meta text-muted-foreground">{says.named}</p>}
    </div>
  );
}

interface LineProps {
  points: readonly ChartPoint[];
  most: number;
  width: number;
  title: string;
  text: (n: number) => string;
  on: string | null;
  onPoint: (id: string | null) => void;
}
function Line({ points, most, width, title, text, on, onPoint }: LineProps) {
  const { days } = useWords();
  const room = width - inset.left - inset.right;
  const x = (i: number) => inset.left + (points.length < 2 ? room / 2 : (i * room) / (points.length - 1));
  const y = (value: number) => inset.top + (1 - value / most) * (height - inset.top - inset.foot);
  const short = (n: number) =>
    n.toLocaleString(days.locale, { notation: "compact", maximumFractionDigits: 1 });
  const follow = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * width;
    const near = points.reduce((best, _, i) => (Math.abs(x(i) - at) < Math.abs(x(best) - at) ? i : best), 0);
    onPoint(points[near]?.id ?? null);
  };
  const at = points.findIndex((p) => p.id === on);
  const held = points[at];
  const every = Math.ceil(points.length / Math.max(2, Math.floor(width / 84)));
  return (
    <div className="relative">
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title}. ${points.map((p) => `${p.name} ${text(p.value)}`).join(", ")}`}
        onPointerLeave={() => onPoint(null)}
        onPointerMove={follow}
        onPointerDown={follow}
      >
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={inset.left}
              x2={width - inset.right}
              y1={y(most * share)}
              y2={y(most * share)}
              stroke="var(--border)"
            />
            <text
              x={inset.left - 6}
              y={y(most * share) + 4}
              textAnchor="end"
              className="fill-muted-foreground text-tiny tabular-nums"
            >
              {short(most * share)}
            </text>
          </g>
        ))}
        {held && (
          <line
            x1={x(at)}
            x2={x(at)}
            y1={10}
            y2={height - inset.foot}
            stroke="var(--input-hover)"
            strokeDasharray="3 3"
          />
        )}
        <path
          d={points.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p.value)}`).join("")}
          fill="none"
          stroke="var(--chart-1)"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <circle
            key={p.id}
            cx={x(i)}
            cy={y(p.value)}
            r={on === p.id ? 5 : 4}
            fill="var(--chart-1)"
            stroke="var(--surface)"
            strokeWidth={2}
          />
        ))}
        {points.map((p, i) =>
          i % every ? null : (
            <text
              key={p.id}
              x={x(i)}
              y={height - 6}
              textAnchor="middle"
              className="fill-muted-foreground text-tiny"
            >
              {p.name.slice(0, 12)}
            </text>
          ),
        )}
      </svg>
      {held && (
        <div
          className="pointer-events-none absolute top-0 rounded-control border border-border bg-popover px-2.5 py-1.5 text-meta shadow-overlay"
          style={{ left: `clamp(0px, ${(x(at) / width) * 100}% + 10px, calc(100% - 130px))` }}
        >
          <span className="block text-muted-foreground">{held.name}</span>
          <span className="font-semibold tabular-nums">{text(held.value)}</span>
        </div>
      )}
    </div>
  );
}
