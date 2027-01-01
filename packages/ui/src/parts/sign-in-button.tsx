import type { ReactNode } from "react";
import { Button } from "#ui/button";
import { SignInMark, type SignInWay } from "../logos/sign-in-mark";

export interface SignInButtonProps {
  id: SignInWay;
  /** The service's name. */
  children: ReactNode;
  onClick: () => void;
}
export function SignInButton({ id, children, onClick }: SignInButtonProps) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      className="flex h-10 flex-1 basis-0 gap-2.5 px-3 hover:border-input-hover [&_svg]:size-auto"
    >
      <SignInMark id={id} />
      {children}
    </Button>
  );
}
