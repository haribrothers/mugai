import { PriorityMark } from "../../src";

export const about = { group: "Marks", order: 3, height: 140 } as const;

const names = ["No priority", "Urgent", "High", "Medium", "Low"],
  order = [1, 2, 3, 4, 0];
const Example = () => (
  <div className="col">
    <div className="row" style={{ gap: 20 }}>
      {order.map((n) => (
        <span key={n} className="row" style={{ gap: 8, fontSize: 14 }}>
          <PriorityMark priority={n} />
          {names[n]}
        </span>
      ))}
    </div>
    <div>
      <p className="cap">Larger, on the card of an issue template</p>
      <div className="row">
        {order.map((n) => (
          <PriorityMark key={n} priority={n} size={26} />
        ))}
      </div>
    </div>
  </div>
);
export default Example;
