import { Check, CloudOff, LogOut, type LucideIcon, RefreshCw, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import type { MarkedItem } from "./item-mark";
import { KindIcon } from "./kind";

/** Something that was changed on this device and hasn't gone anywhere yet. */
export interface WaitingItem extends MarkedItem {
  id: string;
  /** The name of a secret is never shown here. */
  name: string;
  /** When it was changed: "2 minutes ago". */
  when: string;
}

interface NoteProps {
  icon: LucideIcon;
  title: string;
  about?: ReactNode;
  /** What goes on as always. */
  works: readonly string[];
  /** What waits. */
  waits?: { icon: LucideIcon; words: string };
  className?: string;
  children?: ReactNode;
}
function Note({ icon: Icon, title, about, works, waits, className, children }: NoteProps) {
  const row = "flex items-start gap-2.5 py-1.5";
  return (
    <div className={cn("text-ui", className)}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-marigold-subtle text-marigold-text">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold break-words">{title}</h2>
          {about && <p className="text-muted-foreground">{about}</p>}
        </div>
      </div>
      <ul className="mt-3 border-t border-border pt-2">
        {works.map((line) => (
          <li key={line} className={row}>
            <Check
              size={16}
              strokeWidth={2.4}
              className="mt-0.5 shrink-0 text-accent-text"
              aria-hidden="true"
            />
            <span>{line}</span>
          </li>
        ))}
        {waits && (
          <li className={cn(row, "text-muted-foreground")}>
            <waits.icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{waits.words}</span>
          </li>
        )}
      </ul>
      {children}
    </div>
  );
}

export interface OfflineNoteProps {
  /** What this device is called: "this Mac", "this iPhone". */
  here: string;
  /** What waits here, the last change first. */
  waiting?: readonly WaitingItem[];
  /** Whether models can run on this device. */
  models?: boolean;
  /** Whether the workspace is also kept somewhere else, so that syncing waits. */
  synced?: boolean;
  className?: string;
}
/** What still works without a connection, and what waits. */
export function OfflineNote({ here, waiting = [], models, synced, className }: OfflineNoteProps) {
  const all = useWords();
  const words = all.offline;
  const more = waiting.length - 4;
  return (
    <Note
      icon={CloudOff}
      title={words.title}
      about={waiting.length ? words.waiting(waiting.length, here) : words.nothing}
      works={[words.works, models ? words.models(here) : words.device]}
      waits={{ icon: WifiOff, words: words.waits({ synced: Boolean(synced), models: Boolean(models) }) }}
      className={className}
    >
      {waiting.length > 0 && (
        <ul className="mt-2 border-t border-border pt-2">
          {waiting.slice(0, 4).map((item) => (
            <li key={item.id} className="flex h-8 items-center gap-2.5">
              <KindIcon type={item.type} />
              <span className="min-w-0 flex-1 truncate">
                {item.type === "secret" ? words.secret : item.name || all.kinds[item.type]}
              </span>
              <span className="text-meta text-muted-foreground">{item.when}</span>
            </li>
          ))}
          {more > 0 && <li className="py-1 text-meta text-muted-foreground">{words.more(more)}</li>}
        </ul>
      )}
    </Note>
  );
}

interface ServerNoteProps {
  /** The server's address. */
  server: string;
  /** The workspace's name. */
  workspace: string;
  /** What this device is called: "this Mac". */
  here: string;
  /** How many changes made here haven't reached the server. */
  waiting?: number;
  /** It is being tried right now. */
  busy?: boolean;
  className?: string;
}
export interface SilentNoteProps extends ServerNoteProps {
  /** Since when it doesn't answer: "09:12". */
  since: string;
  /** Who looks after the server. */
  keeper?: string;
  onRetry: () => void;
}
/** The team's server doesn't answer. Everything is on this device too, so the work goes on. */
export function SilentNote(props: SilentNoteProps) {
  const { server, workspace, here, waiting = 0, busy, className, since, keeper, onRetry } = props;
  const words = useWords().silent;
  return (
    <Note
      icon={CloudOff}
      title={words.title(server)}
      about={words.since(since)}
      works={[words.works(workspace, here), waiting ? words.waiting(waiting) : words.later]}
      waits={{ icon: CloudOff, words: words.others }}
      className={className}
    >
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Button
          size="sm"
          variant="secondary"
          loading={busy}
          startIcon={<RefreshCw size={14} />}
          onClick={onRetry}
        >
          {words.retry}
        </Button>
        {keeper && <span className="text-meta text-muted-foreground">{words.keeper(keeper)}</span>}
      </div>
    </Note>
  );
}

export interface SignedOutNoteProps extends ServerNoteProps {
  /** Why: somebody wasn't here for a long time, or the password was changed. */
  why?: "long" | "password";
  onSignIn: () => void;
}
/** The server wants a new sign-in. The copy on this device stays, so the work goes on. */
export function SignedOutNote(props: SignedOutNoteProps) {
  const { server, workspace, here, waiting = 0, busy, className, why, onSignIn } = props;
  const words = useWords().signedOut;
  const { works } = useWords().silent;
  return (
    <Note
      icon={LogOut}
      title={words.title(server)}
      about={why && words.why[why]}
      works={[...(waiting ? [words.waiting(waiting, here)] : []), works(workspace, here)]}
      className={className}
    >
      <div className="mt-3 border-t border-border pt-3">
        <Button size="sm" loading={busy} onClick={onSignIn}>
          {words.signIn}
        </Button>
      </div>
    </Note>
  );
}
