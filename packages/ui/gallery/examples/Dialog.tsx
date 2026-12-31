import { type ReactNode, useState } from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  ItemMark,
  Select,
} from "../../src";
import { items } from "../data";

export const about = { group: "Overlays", order: 1, height: 500, width: 1060, floats: true } as const;

export const css = `
.two { display: grid; grid-template-columns: 432px minmax(0, 1fr); gap: var(--space-4); }
.stage { position: relative; height: 350px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); padding: var(--space-4); }
.form { display: grid; gap: var(--space-4); }
.field { display: grid; gap: var(--space-1\\.5); }
.field > b { font-weight: 500; }
.stack { display: grid; gap: var(--space-2); }
.things { display: grid; gap: var(--space-3); margin: 0; padding: 0; list-style: none; }
.things li { display: flex; align-items: center; gap: var(--space-2); }
`;
/** A dialog that stays inside its box, so that two can be seen side by side. In the app it covers the window. */
function Stage({ name, children }: { name: string; children: (box: HTMLElement) => ReactNode }) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  return (
    <div className="col">
      <span className="cap">{name}</span>
      <div className="stage" ref={setBox}>
        {box && children(box)}
      </div>
    </div>
  );
}
function Example() {
  const all = Object.values(items).filter((i) => i.type !== "secret");
  const [what, setWhat] = useState("Nightly report"),
    [may, setMay] = useState("read");
  return (
    <div className="col">
      <div className="two">
        <Stage name="Small: a question before something is deleted">
          {(box) => (
            <Dialog defaultOpen size="sm" adaptive="dialog" container={box}>
              <DialogTrigger size="sm">Delete project</DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete "Festival launch"?</DialogTitle>
                  <DialogDescription>
                    It waits in the trash for 30 days. It holds 9 items. Choose what happens to them.
                  </DialogDescription>
                </DialogHeader>
                <div className="stack">
                  <DialogClose variant="secondary">Keep the items, outside any project</DialogClose>
                  <DialogClose variant="destructive">Move the items to trash too</DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </Stage>
        <Stage name="Normal: a few fields and one button">
          {(box) => (
            <Dialog defaultOpen adaptive="dialog" container={box}>
              <DialogTrigger size="sm">New API key</DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New API key</DialogTitle>
                </DialogHeader>
                <DialogBody className="form">
                  <label className="field">
                    <b>What is it for?</b>
                    <Input
                      size="sm"
                      value={what}
                      onChange={(e) => setWhat(e.target.value)}
                      placeholder="Nightly report"
                    />
                  </label>
                  <div className="field">
                    <b>What may it do?</b>
                    <Select
                      label="What it may do"
                      className="w-full"
                      value={may}
                      onChange={setMay}
                      options={[
                        ["read", "Only read"],
                        ["write", "Read and change"],
                      ]}
                    />
                  </div>
                </DialogBody>
                <DialogFooter>
                  <DialogClose variant="ghost" size="sm">
                    Cancel
                  </DialogClose>
                  <Button size="sm" disabled={!what.trim()}>
                    Make the key
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </Stage>
      </div>
      <div className="row">
        <span className="cap">Over the whole window, with more than fits</span>
        <Dialog adaptive="dialog">
          <DialogTrigger size="sm">See what a guest sees</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>What a guest sees in Ordering app</DialogTitle>
              <DialogDescription>Everything but the vault.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <ul className="things">
                {all.map((i) => (
                  <li key={i.id}>
                    <ItemMark item={i} size={18} />
                    {i.name}
                  </li>
                ))}
              </ul>
            </DialogBody>
            <DialogFooter>
              <DialogClose size="sm">Close</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
export default Example;
