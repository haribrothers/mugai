import { cn } from "#lib/utils";
import mugai from "./mugai.svg";

/** Mugai's own app icon. */
export function Logo({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <img src={mugai} width={size} height={size} alt="" className={cn("shrink-0 rounded-[24%]", className)} />
  );
}
