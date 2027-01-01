// Made from crates/contract by `pnpm contract`. Changes here are lost.

/**
 * Why a command didn't work. The screens turn a code into words.
 */
export type ErrorCode = "E_INVALID" | "E_NOT_FOUND" | "E_FORBIDDEN" | "E_SIGNED_OUT" | "E_WRONG_CODE" | "E_FRESH" | "E_WAIT" | "E_EXPIRED" | "E_LOCKED" | "E_CHANGED" | "E_LOOP" | "E_IN_USE" | "E_FULL" | "E_OFFLINE" | "E_OUTSIDE" | "E_LIMIT" | "E_ASK_FIRST" | "E_NEEDS_SYSTEM" | "E_UNAVAILABLE" | "E_OLD_APP" | "E_NEWER_DATA" | "E_DAMAGED" | "E_BROKEN";

export type Error = { code: ErrorCode, field?: string, facts?: Record<string, unknown>, };

/**
 * The command that takes a change back.
 */
export type Undo = { command: string, input: unknown, };

export type Reply<T> = { ok: true; value: T; undo?: Undo } | { ok: false; error: Error };
