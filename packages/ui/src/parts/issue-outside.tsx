import {
  ArrowUpRight,
  Check,
  CircleCheck,
  CircleDashed,
  CircleX,
  Copy,
  GitBranch,
  GitPullRequest,
  Plus,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { LogoTile, ServiceLogo } from "../logos/service-logo";
import { SmallButton } from "./copyable";
import { type PullState, pullInk } from "./issue-parts";
import { Pill, type PillProps } from "./pill";

export interface IssueCode {
  /** The service it is in: "github" or "gitlab". */
  service: string;
  /** Its pull request, with the checks in words. A check without an answer is still going. */
  pull?: {
    repo: string;
    number: number;
    state: PullState;
    checks?: readonly { name: string; ok?: boolean }[];
  };
  /** Without a pull request: a name for the branch. A pull request from it is linked by itself. */
  branch?: string;
  onCopyBranch?: () => void;
}
export interface IssueMessage {
  service: string;
  /** "#customers". */
  where: string;
  who: string;
  /** When it was written, in words. */
  when: string;
  text: string;
  /** How many answers it has, and what happens to them, in words. */
  note?: string;
}
export interface IssueTwin {
  service: string;
  /** The service's name. */
  name: string;
  key: string;
  state: string;
  /** Whether both are in step, in words. */
  note: ReactNode;
}
export interface IssueLink {
  id: string;
  service: string;
  title: string;
  note?: string;
  onOpen: () => void;
}
/** What other services know about an issue. */
export interface IssueOutsideData {
  code?: IssueCode;
  message?: IssueMessage;
  twin?: IssueTwin;
  links?: readonly IssueLink[];
}
export interface IssueOutsideProps extends IssueOutsideData {
  onLink: () => void;
  onUnlink: (id: string) => void;
  narrow?: boolean;
}

const pullTones: Record<PullState, PillProps["tone"] | "violet"> = {
  open: "green",
  merged: "violet",
  draft: "grey",
};
const card = "rounded-control border border-border bg-surface px-3 py-2.5";

const Section = ({
  name,
  logo,
  action,
  children,
}: {
  name: string;
  logo?: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <section aria-label={name}>
    <h3 className="mb-1 flex h-7 items-center gap-2 text-meta text-muted-foreground">
      {logo && <ServiceLogo id={logo} size={14} />}
      <span className="flex-1">{name}</span>
      {action}
    </h3>
    {children}
  </section>
);

function Checked({ name, ok }: { name: string; ok?: boolean }) {
  const says = useWords().issue.outside;
  const Icon = ok === undefined ? CircleDashed : ok ? CircleCheck : CircleX;
  return (
    <li className="flex items-center gap-2 text-muted-foreground">
      <Icon
        size={13}
        aria-hidden="true"
        className={ok === undefined ? undefined : ok ? "text-accent-text" : "text-danger-text"}
      />
      {ok === undefined ? says.going(name) : ok ? name : says.failed(name)}
    </li>
  );
}

function Branch({ branch, onCopy }: { branch: string; onCopy?: () => void }) {
  const words = useWords();
  const [did, setDid] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  return (
    <button
      type="button"
      title={words.issue.outside.branch}
      onClick={() => {
        onCopy?.();
        setDid(true);
        clearTimeout(wait.current);
        wait.current = setTimeout(() => setDid(false), 1400);
      }}
      className="flex h-8 w-full items-center gap-2 rounded-control border border-border bg-surface px-2.5 text-left hover:border-input-hover"
    >
      <GitBranch size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate font-mono text-meta">{branch}</span>
      {did ? (
        <Check size={14} className="shrink-0 text-accent-text" aria-hidden="true" />
      ) : (
        <Copy size={13} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <span className="sr-only">{did ? words.copied : words.issue.outside.copyBranch}</span>
    </button>
  );
}

/** Code, the message it came from, its twin in another tool, and links. */
export function IssueOutside({
  code,
  message,
  twin,
  links = [],
  onLink,
  onUnlink,
  narrow,
}: IssueOutsideProps) {
  const words = useWords();
  const says = words.issue.outside;
  const pull = code?.pull;
  const tone = pull && pullTones[pull.state];
  const state = pull && words.issue.pulls[pull.state];
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-border pt-4",
        narrow ? "mt-6" : "mt-4",
      )}
    >
      {code && (pull || code.branch) && (
        <Section name={says.code} logo={code.service}>
          {pull ? (
            <div className={card}>
              <p className="flex items-center gap-2">
                <GitPullRequest
                  size={14}
                  aria-hidden="true"
                  className={cn("shrink-0", pullInk[pull.state])}
                />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {pull.repo} #{pull.number}
                </span>
                {tone === "violet" ? (
                  <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-(--cv-violet) px-2 text-meta text-(--cv-violet-ink)">
                    {state}
                  </span>
                ) : (
                  <Pill tone={tone}>{state}</Pill>
                )}
              </p>
              {pull.checks && (
                <ul className="mt-2 grid gap-1 text-meta">
                  {pull.checks.map((check) => (
                    <Checked key={check.name} {...check} />
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <Branch branch={code.branch ?? ""} onCopy={code.onCopyBranch} />
          )}
        </Section>
      )}
      {message && (
        <Section name={says.from(message.where)} logo={message.service}>
          <blockquote className={card}>
            <p>
              <span className="font-medium">{message.who}</span>{" "}
              <span className="text-meta text-muted-foreground">{message.when}</span>
            </p>
            <p className="mt-0.5">{message.text}</p>
            {message.note && <p className="mt-1.5 text-meta text-muted-foreground">{message.note}</p>}
          </blockquote>
        </Section>
      )}
      {twin && (
        <Section name={twin.name} logo={twin.service}>
          <div className={card}>
            <p className="flex items-center gap-2">
              <span className="flex-1 font-medium">{twin.key}</span>
              <Pill tone="marigold">{twin.state}</Pill>
            </p>
            <p className="mt-1 text-meta text-muted-foreground">{twin.note}</p>
          </div>
        </Section>
      )}
      <Section
        name={says.links}
        action={
          <SmallButton label={says.link} onClick={onLink}>
            <Plus size={14} />
          </SmallButton>
        }
      >
        {links.length ? (
          <ul>
            {links.map((link) => (
              <li key={link.id} className="group/row flex items-center gap-3 py-1.5 text-ui">
                <LogoTile id={link.service} size={24} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{link.title}</span>
                  {link.note && (
                    <span className="block truncate text-meta text-muted-foreground">{link.note}</span>
                  )}
                </span>
                <span className="flex shrink-0 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
                  <SmallButton label={says.unlink(link.title)} onClick={() => onUnlink(link.id)}>
                    <X size={13} />
                  </SmallButton>
                </span>
                <SmallButton label={says.open(link.title)} onClick={link.onOpen}>
                  <ArrowUpRight size={15} />
                </SmallButton>
              </li>
            ))}
          </ul>
        ) : (
          <button
            type="button"
            onClick={onLink}
            className="text-meta text-muted-foreground hover:text-foreground"
          >
            {says.add}
          </button>
        )}
      </Section>
    </div>
  );
}
