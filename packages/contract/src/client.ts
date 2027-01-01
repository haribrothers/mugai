import { invoke } from "@tauri-apps/api/core";
import type { AppCommands } from "./made/app";
import type { ErrorCode, Error as Failure, Reply, Undo } from "./made/shared";

/** Every command by its name. Each router adds its own. */
export type Commands = AppCommands;

/** Takes a command to the core and brings the answer back. */
export type Carrier = (command: string, input: unknown) => Promise<Reply<unknown>>;

export interface Done<T> {
  value: T;
  /** The command that takes the change back. */
  undo?: Undo;
}

/** A command that didn't work. The screens turn `code` into words; nothing in here is shown as it is. */
export class CommandError extends globalThis.Error {
  readonly code: ErrorCode;
  readonly field?: string;
  readonly facts: Record<string, unknown>;

  constructor(command: string, failure: Failure) {
    super(`${command}: ${failure.code}`);
    this.name = "CommandError";
    this.code = failure.code;
    this.facts = failure.facts ?? {};
    if (failure.field !== undefined) this.field = failure.field;
  }
}

/** Inside an app. */
export const overIpc: Carrier = (command, input) => invoke("run", { command, input });

/** Tells the shell that the first screen stands, so that it can begin with what waited for it. */
export const tellDrawn = () => void invoke("drawn");

/** In a browser, with the core behind the same address. */
export const overHttp =
  (base = ""): Carrier =>
  async (command, input) => {
    let answer: Response;
    try {
      answer = await fetch(`${base}/rpc/${command}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
    } catch {
      return { ok: false, error: { code: "E_OFFLINE" } };
    }
    const reply: unknown = await answer.json().catch(() => null);
    // Something between us and the core may answer in its own words, such as a proxy.
    if (typeof reply === "object" && reply !== null && "ok" in reply) return reply as Reply<unknown>;
    return { ok: false, error: { code: "E_OUTSIDE", facts: { status: answer.status } } };
  };

export function makeClient(carry: Carrier) {
  return {
    async run<K extends keyof Commands>(
      command: K,
      input: Commands[K]["input"],
    ): Promise<Done<Commands[K]["output"]>> {
      const reply = (await carry(command, input)) as Reply<Commands[K]["output"]>;
      if (!reply.ok) throw new CommandError(command, reply.error);
      return reply.undo ? { value: reply.value, undo: reply.undo } : { value: reply.value };
    },
  };
}

export type Client = ReturnType<typeof makeClient>;
