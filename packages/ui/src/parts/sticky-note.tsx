import { fitText, type StickyColor, type TextStyles } from "#lib/canvas";
import { type CanvasThingProps, useSketch } from "#lib/canvas-context";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { CanvasText, inkOnPaper } from "./canvas-text";

/** What a canvas keeps for one note. A size left out makes the words fit the paper. */
export interface StickyNoteProps extends TextStyles {
  text: string;
  color: StickyColor;
  /** Its own look. Without one it follows the canvas. */
  look?: "clean" | "sketch";
  /** Who wrote it. The note shows the first name. */
  by?: string;
  tags?: string[];
}
/** A thought on a piece of paper. */
export function StickyNote({
  text,
  color,
  look,
  by,
  tags = [],
  w = 160,
  h = 160,
  picked,
  writing,
  onWriting,
  onChange,
  ...styles
}: StickyNoteProps & CanvasThingProps<StickyNoteProps>) {
  const words = useWords().canvas;
  const sketch = useSketch(look);
  return (
    <div
      data-inks="light"
      data-drawn={sketch ? "sketch" : "clean"}
      className={cn("cv-paper flex flex-col rounded-tick p-3.5", picked && "cv-on")}
      style={{ width: w, height: h, background: `var(--sticky-${color})`, color: "var(--sticky-ink)" }}
    >
      <CanvasText
        value={text}
        look={styles}
        auto={fitText(text || words.addNote, w - 28, h - 38)}
        hand={sketch}
        base="var(--sticky-ink)"
        tone={inkOnPaper}
        label={words.note}
        placeholder={words.addNote}
        writing={writing}
        onWriting={onWriting}
        onChange={onChange && ((value) => onChange({ text: value }))}
        className="min-h-0 flex-1 overflow-hidden leading-[1.28]"
      />
      {(by || tags.length > 0) && (
        <div className="mt-1 flex items-center gap-1 text-tiny">
          {tags.map((tag) => (
            <span key={tag} className="cv-tag rounded-full px-1.5">
              {tag}
            </span>
          ))}
          <span className="ml-auto">{by?.split(" ")[0]}</span>
        </div>
      )}
    </div>
  );
}
