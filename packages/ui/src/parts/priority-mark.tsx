export interface PriorityMarkProps {
  /** 0 none, 1 urgent, 2 high, 3 medium, 4 low. */
  priority: number;
  /** In px. Default: 14. */
  size?: number;
}
/** How urgent an issue is, as three bars, or as a filled sign for the most urgent. */
export function PriorityMark({ priority, size = 14 }: PriorityMarkProps) {
  if (priority === 1)
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="shrink-0" aria-hidden="true">
        <rect x={1.5} y={1.5} width={13} height={13} rx={3.5} fill="var(--danger-text)" />
        <path d="M8 4.6v4M8 11.2v.1" stroke="var(--background)" strokeWidth={1.9} strokeLinecap="round" />
      </svg>
    );
  const none = priority === 0;
  const on = none ? 0 : 5 - priority;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className="shrink-0" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={2 + i * 4.4}
          y={none ? 7.2 : 10 - i * 3.4}
          width={3}
          height={none ? 1.8 : 4 + i * 3.4}
          rx={1}
          fill="currentColor"
          opacity={none ? 0.45 : i < on ? 0.9 : 0.25}
        />
      ))}
    </svg>
  );
}
