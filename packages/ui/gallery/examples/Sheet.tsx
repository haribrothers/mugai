import { House, Inbox, Library, Network, SquareCheckBig, Vault } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Glyph,
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../src";
import { projects } from "../data";

export const about = { group: "Overlays", order: 2, height: 560, width: 1100, floats: true } as const;

export const css = `
.three { display: grid; grid-template-columns: 300px minmax(0, 1fr) 300px; gap: var(--space-4); }
.stage { position: relative; height: 460px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); padding: var(--space-4); }
.more { width: 86% !important; background: var(--sidebar); padding: var(--space-3); }
.places { display: grid; gap: var(--space-1); }
.places div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-1); }
.places a { display: flex; align-items: center; gap: var(--space-3); height: 44px; padding: 0 var(--space-3); border-radius: var(--radius-control); color: var(--foreground); text-decoration: none; }
.places a[aria-current] { background: var(--nav-active); font-weight: 500; }
.places small { padding: var(--space-4) var(--space-3) var(--space-1); font-size: var(--size-tiny); color: var(--muted-foreground); }
.facts { display: grid; grid-template-columns: 96px 1fr; gap: var(--space-3); margin: 0; }
.facts dt { color: var(--muted-foreground); }
.facts dd { margin: 0; }
`;
const places = [
  ["Home", House],
  ["Inbox", Inbox],
  ["Issues", SquareCheckBig],
  ["Library", Library],
  ["Graph", Network],
  ["Vault", Vault],
] as const;
/** A box the sheet stays in, so that three can be seen side by side. In the app it covers the window. */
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
  const kitchen = projects[1]!;
  return (
    <div className="three">
      <Stage name="From the left, on a phone">
        {(box) => (
          <Sheet defaultOpen side="left" container={box}>
            <SheetTrigger size="sm">More</SheetTrigger>
            <SheetContent aria-label="Projects and more" closeButton={false} className="more">
              <nav className="places" aria-label="More">
                <div>
                  {places.map(([n, I]) => (
                    <a key={n} href="#/" aria-current={n === "Home" ? "page" : undefined}>
                      <I size={18} />
                      {n}
                    </a>
                  ))}
                </div>
                <small>Projects</small>
                {projects.map((p) => (
                  <a key={p.id} href="#/">
                    <Glyph icon={p.icon} size={18} />
                    {p.name}
                  </a>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        )}
      </Stage>
      <Stage name="From the right, with a title, a body and a footer">
        {(box) => (
          <Sheet defaultOpen container={box}>
            <SheetTrigger size="sm">About this project</SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Kitchen display</SheetTitle>
                <SheetDescription>{kitchen.summary}</SheetDescription>
              </SheetHeader>
              <SheetBody>
                <dl className="facts">
                  <dt>Lead</dt>
                  <dd>Meera Iyer</dd>
                  <dt>Members</dt>
                  <dd>Meera and Asha</dd>
                  <dt>Issue key</dt>
                  <dd>KIT</dd>
                  <dt>Labels</dt>
                  <dd>Bug, Feature, Kitchen, Printing</dd>
                </dl>
              </SheetBody>
              <SheetFooter>
                <SheetClose size="sm" variant="ghost">
                  Close
                </SheetClose>
                <SheetClose size="sm" variant="default">
                  Open the project
                </SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        )}
      </Stage>
      <Stage name="A dialog as a drawer">
        {(box) => (
          <Dialog defaultOpen adaptive="drawer" container={box}>
            <DialogTrigger size="sm">Delete project</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete "New project"?</DialogTitle>
                <DialogDescription>It is empty.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose variant="ghost">Cancel</DialogClose>
                <DialogClose variant="destructive">Delete project</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </Stage>
    </div>
  );
}
export default Example;
