import type { ReactNode } from "react";

export interface StartScreenProps {
  /** Fills the other side, or the band on top on a phone. Usually a cover. It isn't read out. */
  art: ReactNode;
  /** The logo, the words and the form. */
  children: ReactNode;
  /** A small button to the step before. */
  back?: ReactNode;
}
/** The frame of every screen before a workspace is open: words and one thing to do on one side, a picture on the other. */
export function StartScreen({ art, children, back }: StartScreenProps) {
  return (
    <main data-pane="sheet" className="relative flex h-full max-md:flex-col max-md:overflow-y-auto">
      <div className="relative flex w-[46%] min-w-[430px] flex-col overflow-y-auto px-12 max-md:order-2 max-md:w-full max-md:min-w-0 max-md:overflow-visible max-md:px-5 max-md:pt-6 max-md:pb-[calc(var(--safe-bottom)+40px)] lg:px-16">
        {back && (
          <div className="absolute top-5 left-10 max-md:static max-md:-mt-2 max-md:mb-1 max-md:-ml-2 lg:left-14">
            {back}
          </div>
        )}
        <div className="w-full md:my-auto md:max-w-[460px] md:py-16">{children}</div>
      </div>
      <div
        aria-hidden="true"
        className="min-w-0 max-md:order-1 max-md:h-[calc(224px+var(--safe-top))] max-md:shrink-0 max-md:bg-background-sunken max-md:pt-(--safe-top) md:flex-1 md:p-3 md:pl-0"
      >
        {art}
      </div>
    </main>
  );
}
