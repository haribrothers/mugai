import { StateMark } from "../../src";
import { states } from "../data";

export const about = { group: "Marks", order: 2, height: 140 } as const;

function Example() {
  const part = { triage: 0, backlog: 0, unstarted: 0, started: 0.5, completed: 1, cancelled: 1 };
  return (
    <div className="col">
      <div className="row" style={{ gap: 20 }}>
        {states.map((s) => (
          <span key={s.id} className="row" style={{ gap: 8, fontSize: 14 }}>
            <StateMark state={s} part={part[s.group]} />
            {s.name}
          </span>
        ))}
      </div>
      <div>
        <p className="cap">Steps between started and finished fill the ring</p>
        <div className="row">
          {[0.25, 0.5, 0.75].map((p) => (
            <StateMark
              key={p}
              state={{ id: "x", name: "", group: "started", color: "marigold" }}
              part={p}
              size={24}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
export default Example;
