import { CalendarDays, Plug } from "lucide-react";
import { cn, tileRadius } from "#lib/utils";
import { logos } from "./logos";

/** Too dark to see on a dark background. */
const deep = new Set(["sentry", "datadog", "postgres"]);

export interface ServiceLogoProps {
  /** The service: "github", "slack", "figma" and so on. An id without a logo shows a plug. */
  id: string;
  /** In px. Default: 18. */
  size?: number;
  className?: string;
}
/** A service's own logo. */
export function ServiceLogo({ id, size = 18, className }: ServiceLogoProps) {
  const logo = Object.hasOwn(logos, id) ? logos[id] : undefined;
  if (!logo) {
    const Icon = id === "outlook" ? CalendarDays : Plug;
    return <Icon size={size} className={className} aria-hidden="true" />;
  }
  if (logo.svg)
    return (
      <img
        src={`data:image/svg+xml,${encodeURIComponent(logo.svg)}`}
        width={size}
        height={size}
        alt=""
        draggable={false}
        className={cn("shrink-0 object-contain", className)}
        style={{ width: size, height: size }}
      />
    );
  const rule = logo.box ? "evenodd" : undefined;
  return (
    <svg
      width={size}
      height={size}
      viewBox={logo.box ?? "0 0 24 24"}
      fill={logo.color ?? "currentColor"}
      className={cn("shrink-0", deep.has(id) && "logo-deep", className)}
      aria-hidden="true"
    >
      <path d={logo.d} fillRule={rule} clipRule={rule} />
    </svg>
  );
}

export interface LogoTileProps {
  id: string;
  /** The tile, in px. Default: 40. */
  size?: number;
  className?: string;
}
export function LogoTile({ id, size = 40, className }: LogoTileProps) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center border border-border bg-surface text-foreground",
        className,
      )}
      style={{ width: size, height: size, borderRadius: tileRadius(size) }}
    >
      <ServiceLogo id={id} size={Math.round(size * 0.52)} />
    </span>
  );
}
