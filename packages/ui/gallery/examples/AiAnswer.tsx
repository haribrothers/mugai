import { useState } from "react";
import { AiAnswer, AiQuestion, type AiSource, AiTrouble } from "../../src";
import { items } from "../data";

export const about = { group: "Ask AI", order: 1, height: 700, width: 1100 } as const;

export const css = `
.two { display: grid; grid-template-columns: 560px 400px; gap: 64px; align-items: start; }
.chat { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }
.chat + .cap { margin-top: 32px; }
`;
const sources: AiSource[] = [
  { id: "caching", name: items.caching.name, item: items.caching },
  { id: "cache", name: items.cache.name, item: items.cache },
  { id: "names", name: "Cache key names", item: { type: "page", icon: "🔑" } },
];
const text = `Menu reads are 82% of traffic, and the catalogue changes about nine times a day [1]. Redis keeps it for 60 seconds. **Checkout always reads the database**, so nobody pays an old price [1].

### Still open

- [x] Read through the cache [2]
- [ ] Clear it when a dish changes [2]
- [ ] Graph the hit rate [2]

To clear one kitchen by hand, use the name from the list [3]:

\`\`\`
redis-cli DEL menu:42
\`\`\``;
const nothing = () => {};
const can = { onOpen: nothing, onCopy: nothing, onSave: nothing, onRetry: nothing, last: true, by: "Sample" };
export default function Example() {
  const [first, setFirst] = useState<1 | -1>();
  const [second, setSecond] = useState<1 | -1 | undefined>(1);
  return (
    <div className="two">
      <div>
        <p className="cap">On its own page: a question about one page, and an answer with its sources</p>
        <div className="chat">
          <AiQuestion text="Why do we cache the menu, and what is still open?" about={[items.caching.name]} />
          <AiAnswer
            {...can}
            wide
            text={text}
            steps={["Read Caching decision", 'Searched issues for "cache"', "Read Cache key names"]}
            sources={sources}
            rated={first}
            onRate={setFirst}
          />
        </div>
      </div>
      <div>
        <p className="cap">Beside the work: a question about one block</p>
        <div className="chat">
          <AiQuestion text="What does this do?" block="ping -c 3 printer-2.local" />
          <AiAnswer
            {...can}
            text="It asks the printer three times whether it is there, and prints how long each answer took."
            steps={["Read the block"]}
            rated={second}
            onRate={setSecond}
          />
        </div>
        <p className="cap">Looking things up</p>
        <div className="chat">
          <AiAnswer {...can} state="busy" text="" steps={['Searching issues for "printer"']} />
        </div>
        <p className="cap">Stopped by the person</p>
        <div className="chat">
          <AiAnswer {...can} state="stopped" text="Two things are late:" onRate={nothing} />
        </div>
        <p className="cap">Something went wrong</p>
        <div className="chat">
          <AiAnswer
            {...can}
            text=""
            trouble={
              <AiTrouble
                kind="failed"
                note="The answer stopped halfway. Try again."
                onRetry={nothing}
                onSettings={nothing}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
