import type { IssueState } from "#lib/types";

export const paint = (color: string) => `var(--cv-${color}-line)`;

export interface StateMarkProps {
  state: IssueState;
  /** How much of the ring is filled, 0 to 1. 1 for finished and cancelled. Default: 0. */
  part?: number;
  /** In px. Default: 14. */
  size?: number;
}
/** A status as a ring that fills as work moves on. */
export function StateMark({ state, part = 0, size = 14 }: StateMarkProps) {
  const color = paint(state.color);
  const r = 3.1;
  const dashes = state.group === "backlog" ? "2.2 2.2" : state.group === "triage" ? "1 2.6" : undefined;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className="shrink-0" aria-hidden="true">
      <circle
        cx={8}
        cy={8}
        r={6.4}
        fill={part === 1 ? color : "none"}
        stroke={color}
        strokeWidth={1.6}
        strokeDasharray={dashes}
        strokeLinecap="round"
      />
      {part > 0 && part < 1 && (
        <circle
          cx={8}
          cy={8}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={r * 1.9}
          strokeDasharray={`${part * 2 * Math.PI * r} 99`}
          transform="rotate(-90 8 8)"
          className="transition-[stroke-dasharray] duration-base"
        />
      )}
      {state.group === "completed" && (
        <path
          d="M5.1 8.2l2 2 3.9-4.2"
          fill="none"
          stroke="var(--background)"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {state.group === "cancelled" && (
        <path
          d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4"
          stroke="var(--background)"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
