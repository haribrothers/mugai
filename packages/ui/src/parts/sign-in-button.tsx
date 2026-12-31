import type { ReactNode } from "react";
import { SignInMark, type SignInWay } from "../logos/sign-in-mark";

export interface SignInButtonProps {
  id: SignInWay;
  /** The service's name. */
  children: ReactNode;
  onClick: () => void;
}
export function SignInButton({ id, children, onClick }: SignInButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 flex-1 basis-0 items-center justify-center gap-2.5 rounded-control border border-input bg-surface px-3 font-medium whitespace-nowrap transition-colors hover:border-input-hover hover:bg-hover pointer-coarse:h-touch-min"
    >
      <SignInMark id={id} />
      {children}
    </button>
  );
}
