import type { ReactNode } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Badge } from "#ui/badge";
import { paint } from "./state-mark";

const tones = {
  grey: ["secondary", "text-muted-foreground"],
  green: ["accent", ""],
  marigold: ["secondary", "bg-marigold-subtle text-marigold-text"],
  red: ["danger", ""],
} as const;

export interface PillProps {
  /** Default: "grey". */
  tone?: keyof typeof tones;
  /** The words, with a 12px icon before them where something needs attention. */
  children: ReactNode;
}
export function Pill({ tone = "grey", children }: PillProps) {
  const [variant, paints] = tones[tone];
  return (
    <Badge variant={variant} className={cn("h-[22px] rounded-full text-meta font-normal", paints)}>
      <span className="flex items-center gap-1.5">{children}</span>
    </Badge>
  );
}

/** Says that something is made up, once, where it matters. */
export function Sample({ children }: { children?: ReactNode }) {
  const words = useWords();
  return (
    <Badge variant="secondary" className="rounded-full text-tiny font-normal text-muted-foreground">
      {children ?? words.sample}
    </Badge>
  );
}

export interface LabelPillProps {
  /** The label's name. */
  name: string;
  /** One of the paints. Default: "grey". */
  color?: string;
}
/** A label of an issue. */
export function LabelPill({ name, color = "grey" }: LabelPillProps) {
  return (
    <Badge variant="outline" className="rounded-full text-tiny font-normal text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="size-1.5 rounded-full" style={{ background: paint(color) }} />
        {name}
      </span>
    </Badge>
  );
}
