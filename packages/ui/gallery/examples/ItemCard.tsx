import { Pencil, Star, Trash2 } from "lucide-react";
import { type MouseEvent, useState } from "react";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  ItemCard,
  type ItemPicture,
  ItemRow,
  type MarkedItem,
} from "../../src";
import { workshop, workshopLines } from "../workshop";

export const about = { group: "Content", order: 3, height: 590, width: 1040 } as const;
export const css = `
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(224px, 1fr)); gap: 20px 12px; }
.list { border-top: 1px solid var(--border); }
`;

interface Sample {
  id: string;
  name: string;
  item: MarkedItem;
  when: string;
}
const marketing = { name: "Marketing", color: "pink" };
const hosting = { name: "Hosting", color: "blue" };
const kitchen = { name: "Kitchen", color: "marigold" };
const payload = `{
  "event": "payment.captured",
  "order": "TFN-20418",
  "amount": 34500,
  "currency": "INR",
  "method": "upi",
  "attempt": 2,
  "captured_at": "2026-12-24T19:04:11+05:30"
}`;
/** How loud the sample recording is, moment by moment. */
const peaks = Array.from({ length: 96 }, (_, i) => {
  const wave = Math.sin(i * 0.61) * Math.cos(i * 0.17) + Math.sin(i * 2.3) * 0.28;
  return 0.12 + Math.abs(wave) * 0.8 * (i % 17 > 13 ? 0.15 : 1);
});
const cards: (Sample & { picture: ItemPicture })[] = [
  {
    id: "workshop",
    name: "Festival day pre-mortem",
    item: { type: "canvas", icon: "🪔" },
    when: "3 h ago",
    picture: { of: "canvas", things: workshop, lines: workshopLines },
  },
  {
    id: "caching",
    name: "Caching decision",
    item: { type: "page", icon: "⚡" },
    when: "2 h ago",
    picture: {
      of: "page",
      cover: { kind: "gradient", value: "green" },
      bits: [
        {
          kind: "callout",
          text: "Decided. Cache the menu catalogue in Redis for 60 seconds. Checkout always reads the database.",
        },
        { kind: "heading", text: "Why now" },
        { kind: "text", text: "The menu is read forty times for every order." },
      ],
    },
  },
  {
    id: "budget",
    name: "Launch budget",
    item: { type: "table", icon: "💰" },
    when: "19 h ago",
    picture: {
      of: "table",
      columns: ["Item", "Group", "Planned", "Spent"],
      rows: [
        ["Banner ads", marketing, "60000", "42500"],
        ["Extra servers", hosting, "38000", "12400"],
        ["Ticket printers", kitchen, "54000", "54000"],
        ["Rider bonus", kitchen, "80000", "0"],
        ["SMS credits", marketing, "15000", "6200"],
      ],
    },
  },
  {
    id: "costs",
    name: "Kitchen costs, December",
    item: { type: "pad", icon: "🧾" },
    when: "yesterday",
    picture: {
      of: "pad",
      bits: [
        {
          kind: "text",
          text: "From the bills Meera sent on Monday. Gas is a guess until the real bill comes.",
        },
        {
          kind: "sum",
          lines: [
            { text: "Rent  42,000", result: "42,000" },
            { text: "Staff  12 × 5,700", result: "68,400" },
            { text: "Gas and electricity  11,240", result: "11,240" },
            { text: "Rice and lentils  18,650", result: "18,650" },
            { text: "total", result: "1,40,290", look: "total" },
          ],
        },
      ],
    },
  },
  {
    id: "webhook",
    name: "UPI webhook payload",
    item: { type: "pad" },
    when: "7 h ago",
    picture: { of: "pad", bits: [{ kind: "code", text: payload }] },
  },
  {
    id: "voice",
    name: "Kitchen visit, printers",
    item: { type: "voice" },
    when: "2 days ago",
    picture: { of: "voice", peaks },
  },
  {
    id: "payment",
    name: "Payment key",
    item: { type: "secret", secret: "key" },
    when: "6 days ago",
    picture: { of: "secret", secret: "key" },
  },
  {
    id: "runbook",
    name: "Drain the orders queue",
    item: { type: "runbook", icon: "🚰" },
    when: "21 h ago",
    picture: {
      of: "page",
      bits: [
        { kind: "callout", text: "Use this when: the queue is over 200 for five minutes." },
        { kind: "heading", text: "Look" },
        { kind: "code", text: "kubectl get pods -l app=orders-worker" },
        { kind: "code", text: "redis-cli -u $REDIS_URL LLEN orders" },
      ],
    },
  },
];
const rows: Sample[] = [
  { id: "retries", name: "Payment retries", item: { type: "page", icon: "💳" }, when: "yesterday" },
  { id: "shopping", name: "Things to ask the kitchen", item: { type: "pad" }, when: "12 h ago" },
  {
    id: "doors",
    name: "Kitchen shutter, safe and alarm",
    item: { type: "secret", secret: "code", icon: "i:door-closed:marigold" },
    when: "8 days ago",
  },
];

export default function Example() {
  const [picked, setPicked] = useState(["shopping"]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [renaming, setRenaming] = useState<string>();
  /** Command-click picks one more, a plain click opens and lets go of the others. */
  const open = (id: string) => (e: MouseEvent) =>
    setPicked((was) => {
      if (!e.metaKey && !e.ctrlKey) return [];
      return was.includes(id) ? was.filter((other) => other !== id) : [...was, id];
    });
  const view = ({ id, name, item, when }: Sample) => ({
    id,
    name: names[id] ?? name,
    item,
    when,
    picked: picked.includes(id),
    onOpen: open(id),
    renaming: renaming === id,
    onRename: (next?: string) => {
      setRenaming(undefined);
      if (next) setNames((was) => ({ ...was, [id]: next }));
    },
    menu: (
      <>
        <DropdownMenuItem icon={<Pencil size={15} />} onClick={() => setRenaming(id)}>
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem icon={<Star size={15} />}>Add to favourites</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<Trash2 size={15} />} variant="destructive">
          Move to trash
        </DropdownMenuItem>
      </>
    ),
  });
  return (
    <div className="col">
      <div className="cards">
        {cards.map((card) => (
          <ItemCard key={card.id} {...view(card)} picture={card.picture} />
        ))}
      </div>
      <div>
        <p className="cap">The same things as a list. One is picked</p>
        <ul className="list">
          {rows.map((row) => (
            <ItemRow key={row.id} {...view(row)} />
          ))}
        </ul>
      </div>
    </div>
  );
}
