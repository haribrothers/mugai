import { useEffect, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Logo } from "../logos/logo";

export interface OpeningScreenProps {
  /** After how many milliseconds it says that it is still opening. Default: 2500. */
  slow?: number;
}
/** A quiet block where something will be. */
const Bone = ({ className, width, wait }: { className: string; width?: string; wait?: number }) => (
  <span
    className={cn("pg-bone block rounded-badge bg-muted", className)}
    style={{ width, animationDelay: wait ? `${wait}ms` : undefined }}
  />
);
/** The window while a workspace opens: its shape first, and a word when it takes long. */
export function OpeningScreen({ slow = 2500 }: OpeningScreenProps) {
  const words = useWords().page;
  const [late, setLate] = useState(false);
  useEffect(() => {
    const wait = setTimeout(() => setLate(true), slow);
    return () => clearTimeout(wait);
  }, [slow]);
  return (
    <div
      role="status"
      aria-label={words.opening}
      data-pane="sheet"
      className="mg-fade flex h-full overflow-clip [animation-delay:120ms] [animation-fill-mode:both]"
    >
      <div
        data-pane="side"
        className="w-60 shrink-0 border-r border-border p-4 max-md:hidden"
        aria-hidden="true"
      >
        <Bone className="mb-7 h-7 w-32" />
        {[88, 64, 76, 58, 70].map((w, i) => (
          <Bone key={w} className="mb-3.5 h-3.5" width={`${w}%`} wait={i * 90} />
        ))}
        <Bone className="mt-9 mb-4 h-3 w-16" />
        {[72, 84, 60].map((w, i) => (
          <Bone key={w} className="mb-3.5 h-3.5" width={`${w}%`} wait={i * 90 + 450} />
        ))}
      </div>
      <div className="relative min-w-0 flex-1 p-8 pt-16 max-md:p-5">
        <div aria-hidden="true">
          <Bone className="mb-3 h-9 w-72 max-w-full" />
          <Bone className="mb-9 h-4 w-48" />
          <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
            <Bone className="col-span-2 h-48 rounded-card max-md:col-span-1" />
            <Bone className="h-48 rounded-card" wait={120} />
            <Bone className="h-40 rounded-card" wait={240} />
            <Bone className="col-span-2 h-40 rounded-card max-md:col-span-1" wait={360} />
          </div>
        </div>
        {late && (
          <div
            data-float=""
            className="mg-rise absolute inset-x-0 bottom-10 mx-auto flex w-fit max-w-[calc(100%-32px)] items-center gap-3 look-float px-4 py-3 text-ui"
          >
            <Logo size={24} />
            <p>
              <span className="font-medium">{words.stillOpening}</span>{" "}
              <span className="text-muted-foreground">{words.openingNote}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
