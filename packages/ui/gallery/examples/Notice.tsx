import { CircleAlert, CloudOff, Lightbulb, UserPlus } from "lucide-react";
import { Button, Notice } from "../../src";

export const about = { group: "Content", order: 7, height: 500, width: 860 } as const;

export const css = `
.page { width: 760px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--background); }
.page p.text { margin: 0; padding: 20px 20px 28px; color: var(--muted-foreground); }
.stack { display: grid; gap: 12px; width: 560px; }
`;
const Example = () => (
  <div className="col" style={{ fontSize: 14 }}>
    <div>
      <p className="cap">In a page or a dialog, between other things</p>
      <div className="stack">
        <Notice icon={<CircleAlert size={16} />}>
          Two of the 214 pages have pictures that are too large. They come in without them.
        </Notice>
        <Notice tone="green" icon={<UserPlus size={16} />}>
          Meera can open this vault now. Tell them, they don't get an email.
        </Notice>
        <Notice
          tone="red"
          role="alert"
          icon={<CircleAlert size={16} />}
          actions={<Button size="sm">Try again</Button>}
        >
          The backup didn't finish. The last good one is from yesterday, 02:00.
        </Notice>
        <Notice tone="grey" icon={<Lightbulb size={16} />}>
          You can change all of this later, in Settings.
        </Notice>
      </div>
    </div>
    <div>
      <p className="cap">As a bar, above a whole page</p>
      <div className="page">
        <Notice
          bar
          icon={<CloudOff size={15} />}
          actions={
            <>
              <Button size="sm" variant="ghost">
                Later
              </Button>
              <Button size="sm">Look at both</Button>
            </>
          }
        >
          This page was changed on your iPhone too, while you were offline.
        </Notice>
        <p className="text">The page itself stays where it is, and can be read and changed.</p>
      </div>
    </div>
  </div>
);
export default Example;
