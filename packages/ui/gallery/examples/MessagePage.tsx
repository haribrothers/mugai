import { Check, CircleArrowUp, CloudOff, Lock } from "lucide-react";
import { Button, MessagePage } from "../../src";

export const about = { group: "Whole screens", order: 3, height: 890, width: 1120 } as const;

export const css = `
.four { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.frame { height: 380px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); }
.ways { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px; }
`;
const Example = () => (
  <div className="four">
    <div>
      <p className="cap">Grey: a closed door, and nothing is wrong</p>
      <div className="frame">
        <MessagePage
          mark={<Lock size={24} />}
          title="This isn't open to you"
          words="It is private to somebody in Tiffin, or it was deleted. Mugai doesn't say which, so that private things stay private."
        >
          <div className="ways">
            <Button>Ask to see it</Button>
            <Button variant="secondary">Go to Home</Button>
          </div>
        </MessagePage>
      </div>
    </div>
    <div>
      <p className="cap">Marigold: something waits, and goes on by itself</p>
      <div className="frame">
        <MessagePage
          tone="marigold"
          mark={<CloudOff size={25} />}
          title="notes.tiffin.example doesn't answer"
          words="Your internet works, so it is the server. It may be updating, which takes a minute. What you hadn't sent yet is kept in this tab."
        >
          <div className="ways">
            <Button>Try now</Button>
          </div>
        </MessagePage>
      </div>
    </div>
    <div>
      <p className="cap">Green: there is something to do, and it is good</p>
      <div className="frame">
        <MessagePage
          tone="green"
          mark={<CircleArrowUp size={26} />}
          title="Update Mugai to go on with Tiffin"
          words="The server speaks a newer language now. Seven changes wait safely on this Mac, and go out after the update."
        >
          <div className="ways">
            <Button>Update now</Button>
            <Button variant="secondary">Go on without syncing</Button>
          </div>
        </MessagePage>
      </div>
    </div>
    <div>
      <p className="cap">Done: it worked</p>
      <div className="frame">
        <MessagePage
          tone="done"
          mark={<Check size={26} />}
          title="The server is ready"
          words="People can sign in at notes.tiffin.example. The first thing to do is invite somebody."
        >
          <div className="ways">
            <Button>Invite people</Button>
            <Button variant="secondary">Look around first</Button>
          </div>
        </MessagePage>
      </div>
    </div>
  </div>
);
export default Example;
