import { Braces, Copy, FileText, Table2 } from "lucide-react";
import { DropdownMenuItem, type PadBlock, type PadInk, type PadMark, toast } from "../src";

const tell = (title: string) => () => toast({ title });

/** Lines with their colours: `{label:Rent}  42,000`. In the app these come from the rules and from the code editor. */
export function inked(lines: readonly string[]): { text: string; marks: PadMark[][] } {
  const read = lines.map((line) => {
    const marks: PadMark[] = [];
    let text = "";
    let at = 0;
    for (const m of line.matchAll(/\{(label|name|note|op|word|head|keyword|string|number):(.*?)\}/g)) {
      text += line.slice(at, m.index);
      marks.push([text.length, text.length + (m[2] ?? "").length, m[1] as PadInk]);
      text += m[2];
      at = m.index + m[0].length;
    }
    return { text: text + line.slice(at), marks };
  });
  return { text: read.map((line) => line.text).join("\n"), marks: read.map((line) => line.marks) };
}

export const languages = [
  ["text", "Text"],
  ["checklist", "Checklist"],
  ["calc", "Calculation"],
  ["plain", "Fixed-width text"],
  ["json", "JSON"],
  ["shell", "Shell"],
  ["sql", "SQL"],
  ["typescript", "TypeScript"],
] as const;

/** What the examples do with everything that isn't kept: they say it. */
export const padActs = {
  languages,
  onIcon: tell("A new icon"),
  onWrap: tell("Long lines go on below"),
  onDuplicate: tell("A second one"),
  onCopy: tell("Copied"),
  onDownload: tell("Downloaded"),
  onCompare: tell("Compare"),
  onMakePage: tell("A new page"),
  tools: () => (
    <DropdownMenuItem icon={<Braces size={15} />} onClick={tell("Tidied")}>
      Take out empty lines
    </DropdownMenuItem>
  ),
  send: () => (
    <>
      <DropdownMenuItem icon={<FileText size={15} />} onClick={tell("Sent to a page")}>
        To a page…
      </DropdownMenuItem>
      <DropdownMenuItem icon={<Table2 size={15} />} onClick={tell("Sent to a table")}>
        To a table…
      </DropdownMenuItem>
      <DropdownMenuItem icon={<Copy size={15} />} onClick={tell("Copied")}>
        To the clipboard
      </DropdownMenuItem>
    </>
  ),
  quick: ({ language }: PadBlock) =>
    language === "json" || language === "sql"
      ? { label: "Format", icon: <Braces size={13} />, onUse: tell("Already tidy") }
      : undefined,
};
