import { parts } from "@mugai/copy";
import { type ComponentType, StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { applyTheme, Button, PartWordsProvider, Toaster } from "../src";
import { type ThemeName, themeNames, themes } from "./themes";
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
const askedTheme = asked.get("theme") as ThemeName | null;
const firstTheme: ThemeName = askedTheme && askedTheme in themes ? askedTheme : "quiet-light";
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
  const [theme, setTheme] = useState(firstTheme);
  const [name, setName] = useState(() => location.hash.slice(1) || "Button");
  useEffect(() => applyTheme(themes[theme]), [theme]);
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
        <fieldset className="themes" aria-label="Theme">
          {themeNames.map((id) => (
            <Button
              key={id}
              size="sm"
              variant={id === theme ? "default" : "secondary"}
              aria-pressed={id === theme}
              onClick={() => setTheme(id)}
            >
              {id}
            </Button>
          ))}
        </fieldset>
        <iframe
          key={`${name} ${theme}`}
          title={name}
          src={`?part=${name}&theme=${theme}`}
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

applyTheme(themes[firstTheme]);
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
