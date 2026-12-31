import { parts } from "@mugai/copy";
import { type ComponentType, StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { applyLook, Button, PartWordsProvider, Toaster } from "../src";
import { type LookName, lookNames, looks } from "./looks";
import "../src/styles/index.css";
import "./gallery.css";

interface Example {
  about: { group: string; order: number; height: number; width?: number; floats?: boolean };
  /** Styles of the example alone, not of the part. */
  css?: string;
  default: ComponentType;
}

/** One file per part: a new file in examples/ is in the list, and in the checks, without another line. */
const examples = Object.fromEntries(
  Object.entries(import.meta.glob<Example>("./examples/*.tsx", { eager: true })).map(([path, example]) => [
    path.slice("./examples/".length, -".tsx".length),
    example,
  ]),
);
const groups = [...Map.groupBy(Object.entries(examples), ([, { about }]) => about.group)].map(
  ([group, list]) => [group, list.sort((a, b) => a[1].about.order - b[1].about.order)] as const,
);

const asked = new URLSearchParams(location.search);
const askedLook = asked.get("look") as LookName | null;
const firstLook: LookName = askedLook && askedLook in looks ? askedLook : "quiet-light";
const part = asked.get("part");

/** Alone, the way a test or a picture needs it. */
function Bare({ name }: { name: string }) {
  const example = examples[name];
  useEffect(() => {
    document.fonts.ready.then(() => {
      document.documentElement.dataset.ready = "";
    });
  }, []);
  if (!example) return <p className="example">No example is called “{name}”.</p>;
  const Shown = example.default;
  return (
    <main className="example">
      {example.css && <style>{example.css}</style>}
      <Shown />
    </main>
  );
}

function Overview() {
  const [look, setLook] = useState(firstLook);
  const [name, setName] = useState(() => location.hash.slice(1) || "Button");
  useEffect(() => applyLook(looks[look]), [look]);
  useEffect(() => {
    const follow = () => setName(location.hash.slice(1) || "Button");
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);
  const about = examples[name]?.about;
  return (
    <div className="gallery">
      <nav aria-label="Parts">
        {groups.map(([group, list]) => (
          <section key={group}>
            <h2>{group}</h2>
            {list.map(([id]) => (
              <a key={id} href={`#${id}`} aria-current={id === name ? "page" : undefined}>
                {id}
              </a>
            ))}
          </section>
        ))}
      </nav>
      <main>
        <fieldset className="looks" aria-label="Look">
          {lookNames.map((id) => (
            <Button
              key={id}
              size="sm"
              variant={id === look ? "default" : "secondary"}
              aria-pressed={id === look}
              onClick={() => setLook(id)}
            >
              {id}
            </Button>
          ))}
        </fieldset>
        <iframe
          key={`${name} ${look}`}
          title={name}
          src={`?part=${name}&look=${look}`}
          style={{ width: about?.width ?? 760, height: about?.height ?? 480 }}
        />
      </main>
    </div>
  );
}

if (part) {
  // An example that opens something by itself must not take the focus from the page around it.
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options) {
    if (navigator.userActivation.hasBeenActive || asked.has("focus")) focus.call(this, options);
  };
  // The links in an example lead nowhere.
  addEventListener("click", (e) => {
    if ((e.target as Element).closest("a[href]")) e.preventDefault();
  });
}

applyLook(looks[firstLook]);
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <PartWordsProvider value={parts}>
        {part ? <Bare name={part} /> : <Overview />}
        <Toaster />
      </PartWordsProvider>
    </StrictMode>,
  );
