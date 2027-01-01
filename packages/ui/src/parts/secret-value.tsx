import { Copy, Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { IconButton } from "./icon-button";

/** Letters, digits and symbols in different inks, so a password can be read out without mistakes. */
export function Spelled({ value }: { value: string }) {
  const ink = (c: string) =>
    /\d/.test(c) ? "text-info-text" : /[\p{L}\s]/u.test(c) ? undefined : "text-marigold-text";
  return [...value].map((c, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a letter is its place in the word
    <span key={i} className={ink(c)}>
      {c}
    </span>
  ));
}

const dots = "••••••••••••";
export interface SecretValueProps {
  /** What it is. It names the buttons for a screen reader: "Show Password", "Copy Password". */
  label: string;
  /** The value, or nothing while a hidden one is closed: it is asked for only when somebody wants to see it. */
  value?: string;
  /** Twelve dots until somebody presses Show. */
  hidden?: boolean;
  /** There is no value yet. */
  empty?: boolean;
  /** Keeps line breaks, for keys and certificates. */
  long?: boolean;
  /** Somebody pressed Show or Hide. Give the value then, or take it away. */
  onShow?: (show: boolean) => void;
  /** Copies it. A hidden value can be copied without being shown. */
  onCopy: () => void;
}
/** One value as it is read: hidden until asked for, copied in one press. */
export function SecretValue({ label, value, hidden, empty, long, onShow, onCopy }: SecretValueProps) {
  const words = useWords();
  if (empty) return <span className="text-muted-foreground">{words.secret.empty}</span>;
  const shut = hidden && value === undefined;
  return (
    <span className="flex min-w-0 items-start gap-1">
      <button
        type="button"
        onClick={onCopy}
        title={words.copy}
        aria-label={shut ? words.copyThis(label) : undefined}
        className={cn(
          "-ml-1.5 min-w-0 rounded-control px-1.5 py-0.5 text-left hover:bg-hover",
          (hidden || long) && "font-mono text-mono",
          long && "whitespace-pre-wrap",
          shut ? "tracking-[0.12em] text-muted-foreground" : "break-words [overflow-wrap:anywhere]",
        )}
      >
        {shut ? dots : hidden && !long ? <Spelled value={value ?? ""} /> : value}
      </button>
      <span className="ml-auto flex shrink-0">
        {hidden && (
          <IconButton
            label={shut ? words.secret.show : words.secret.hide}
            aria-label={shut ? words.secret.showThis(label) : words.secret.hideThis(label)}
            onClick={() => onShow?.(Boolean(shut))}
          >
            {shut ? <Eye size={15} /> : <EyeOff size={15} />}
          </IconButton>
        )}
        <IconButton label={words.copy} aria-label={words.copyThis(label)} onClick={onCopy}>
          <Copy size={15} />
        </IconButton>
      </span>
    </span>
  );
}

/** How long a code lasts, in seconds. */
const life = 30;
export interface OneTimeCodeProps {
  /** Gives the code that counts now and when it ends, in ms since 1970. Null when the setup key can't be read. It is asked again when the code has ended. */
  read: () => Promise<{ code: string; ends: number } | null>;
  onCopy: (code: string) => void;
}
/** The six digits of an authenticator app, with the time they have left. */
export function OneTimeCode({ read, onCopy }: OneTimeCodeProps) {
  const words = useWords();
  const [now, setNow] = useState(Date.now);
  const [got, setGot] = useState<{ code: string; ends: number } | null>();
  const ask = useRef(read);
  ask.current = read;
  const asking = useRef(false);
  const ended = got ? now >= got.ends : got === undefined;
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);
  // Asked at every second until a code comes that still counts, and never twice at the same time.
  const due = ended ? now : 0;
  useEffect(() => {
    if (!due || asking.current) return;
    asking.current = true;
    void ask
      .current()
      .then((next) => {
        setGot(next);
        setNow(Date.now());
      })
      .finally(() => {
        asking.current = false;
      });
  }, [due]);

  if (got === null) return <span className="text-muted-foreground">{words.secret.unreadable}</span>;
  const left = got ? Math.max(0, Math.min(life, Math.ceil((got.ends - now) / 1000))) : life;
  return (
    <button
      type="button"
      disabled={!got}
      onClick={() => got && onCopy(got.code)}
      title={words.copy}
      className="-mx-1.5 flex items-center gap-2.5 rounded-control px-1.5 py-0.5 font-mono text-heading font-normal tracking-[0.06em] tabular-nums hover:bg-hover"
    >
      {got ? `${got.code.slice(0, 3)} ${got.code.slice(3)}` : "··· ···"}
      <svg
        width={18}
        height={18}
        viewBox="0 0 20 20"
        role="img"
        aria-label={words.secret.left(left)}
        className={cn("transition-colors", left <= 5 ? "text-danger-text" : "text-accent-text")}
      >
        <circle cx={10} cy={10} r={8} fill="none" stroke="var(--track)" strokeWidth={2.5} />
        <circle
          cx={10}
          cy={10}
          r={8}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          pathLength={life}
          strokeDasharray={`${left} ${life}`}
          transform="rotate(-90 10 10)"
          className="transition-[stroke-dasharray] duration-[1s] ease-linear"
        />
      </svg>
    </button>
  );
}
