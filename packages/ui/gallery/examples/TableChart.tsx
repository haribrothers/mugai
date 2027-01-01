import { useState } from "react";
import { type ChartChoice, type ChartForm, TableChart } from "../../src";

export const about = { group: "Pages and tables", order: 4, height: 820, width: 860 } as const;
export const css = `
.charts { width: 760px; font-size: 14px; }
`;
const dishes = [
  { dish: "Filter coffee flask", station: "Drinks", price: 260, orders: 310, earns: 80230 },
  { dish: "Festival thali", station: "Meals", price: 320, orders: 220, earns: 69120 },
  { dish: "Ghee podi dosa", station: "Dosa", price: 140, orders: 390, earns: 54560 },
  { dish: "Lemon rice box", station: "Meals", price: 110, orders: 360, earns: 38880 },
  { dish: "Mini idli, 14 pieces", station: "Steam", price: 90, orders: 325, earns: 29110 },
  { dish: "Jaggery payasam", station: "Sweets", price: 70, orders: 315, earns: 22050 },
  { dish: "Mysore pak, 6 pieces", station: "Sweets", price: 180, orders: 125, earns: 21840 },
  { dish: "Panakam", station: "Drinks", price: 40, orders: 380, earns: 15180 },
];
const numbers = [
  ["price", "Price"],
  ["orders", "Orders"],
  ["earns", "Earns"],
] as const;
const groups = [
  ["dish", "Dish"],
  ["station", "Station"],
] as const;
const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function points({ how, of = "earns", by }: ChartChoice) {
  const all = Map.groupBy(dishes, (row) => row[by as "dish" | "station"]);
  return [...all]
    .map(([name, rows]) => {
      const sum = rows.reduce((n, row) => n + row[of as "earns"], 0);
      const value = how === "count" ? rows.length : how === "sum" ? sum : sum / rows.length;
      return { id: name, name, value };
    })
    .sort((a, b) => b.value - a.value);
}
function One({ form }: { form: ChartForm }) {
  const [choice, setChoice] = useState<ChartChoice>({ form, how: "sum", of: "earns", by: "dish" });
  return (
    <TableChart
      points={points(choice)}
      choice={choice}
      onChange={setChoice}
      numbers={numbers}
      groups={groups}
      write={choice.of === "orders" ? undefined : money}
      named={choice.by === "dish"}
    />
  );
}
export default () => (
  <div className="col charts">
    <div>
      <p className="cap">Bars, with every number written beside its bar</p>
      <One form="bar" />
    </div>
    <div>
      <p className="cap">Parts of a whole, at most five</p>
      <One form="parts" />
    </div>
  </div>
);
