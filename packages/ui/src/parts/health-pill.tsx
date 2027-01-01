import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

export type Health = "good" | "risk" | "off";
const signs = {
  good: { icon: CircleCheck, tone: "bg-accent-subtle text-accent-text" },
  risk: { icon: CircleAlert, tone: "bg-marigold-subtle text-marigold-text" },
  off: { icon: CircleX, tone: "bg-danger-subtle text-danger-text" },
} as const;

/** How a project is going, always with its word and its icon. */
export function HealthPill({ health }: { health: Health }) {
  const words = useWords();
  const { icon: Icon, tone } = signs[health];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-meta font-medium",
        tone,
      )}
    >
      <Icon size={14} aria-hidden="true" />
      {words.health[health]}
    </span>
  );
}
