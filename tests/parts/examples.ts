import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const examples = join(import.meta.dirname, "../../packages/ui/gallery/examples");
/** What an example says about itself, read without running it. */
export const about = (part: string) => {
  const line = /export const about = \{([\s\S]*?)\}/.exec(
    readFileSync(join(examples, `${part}.tsx`), "utf8"),
  );
  const size = (name: string) =>
    Number(new RegExp(`${name}: (\\d+)`).exec(line?.[1] ?? "")?.[1]) || undefined;
  return { width: size("width") ?? 760, height: size("height") ?? 480 };
};
/** Every part of the gallery. */
export const parts = readdirSync(examples)
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => file.slice(0, -".tsx".length));
