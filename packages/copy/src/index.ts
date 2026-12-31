import errors from "./errors.json" with { type: "json" };

export { app } from "./app";
export { first } from "./first";
export { parts } from "./parts";
export { errors };
/** The codes that a command can answer with. */
export type ErrorCode = keyof typeof errors;
/** What went wrong, and the way out. A code from a newer version reads as a fault of our own. */
export const errorWords = (code: string): { title: string; way: string } =>
  Object.hasOwn(errors, code) ? errors[code as ErrorCode] : errors.E_BROKEN;
