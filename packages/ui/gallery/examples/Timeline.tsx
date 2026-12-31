import { useState } from "react";
import {
  Glyph,
  HealthPill,
  SegmentedControl,
  Timeline,
  type TimelineLane,
  type TimelineZoom,
} from "../../src";
import { isoDay } from "../../src/lib/days";

export const about = { group: "Issues", order: 8, height: 470, width: 1040 } as const;
export const css = `
.lanes-top { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.lanes-top .cap { flex: 1; margin: 0; }
.lanes { height: 370px; }
`;
const start: TimelineLane[] = [
  {
    id: "active",
    name: "In progress",
    bars: [
      {
        id: "ordering",
        name: "Ordering app",
        start: isoDay(-24),
        end: isoDay(20),
        tone: "green",
        share: 0.62,
        mark: <Glyph icon="🍱" size={18} />,
        note: "On track, yesterday",
        stops: [
          { id: "a", name: "Riders can use it", day: isoDay(-6), done: true },
          { id: "b", name: "Load test", day: isoDay(9) },
        ],
      },
      {
        id: "kitchen",
        name: "Kitchen screens",
        start: isoDay(-10),
        end: isoDay(6),
        tone: "marigold",
        share: 0.35,
        mark: <Glyph icon="🧑‍🍳" size={18} />,
        note: "At risk, 2 days ago",
      },
    ],
  },
  {
    id: "planned",
    name: "Planned",
    bars: [
      {
        id: "festival",
        name: "Festival launch",
        start: isoDay(8),
        end: isoDay(34),
        tone: "grey",
        mark: <Glyph icon="🎉" size={18} />,
        note: "No update yet",
      },
      {
        id: "riders",
        name: "Riders' app",
        tone: "grey",
        mark: <Glyph icon="🛵" size={18} />,
        note: "No end date",
      },
    ],
  },
];
export default function Example() {
  const [zoom, setZoom] = useState<TimelineZoom>("months");
  const [lanes, setLanes] = useState(start);
  const move = (id: string, from: string, to: string) =>
    setLanes(
      lanes.map((lane) => ({
        ...lane,
        bars: lane.bars.map((bar) => (bar.id === id ? { ...bar, start: from, end: to } : bar)),
      })),
    );
  return (
    <div>
      <div className="lanes-top">
        <p className="cap">Drag a bar, or one of its ends. The arrow keys do the same.</p>
        <HealthPill health="good" />
        <HealthPill health="risk" />
        <HealthPill health="off" />
        <SegmentedControl
          aria-label="How much time to show"
          size="sm"
          value={zoom}
          onValueChange={(next) => setZoom(next as TimelineZoom)}
          options={[
            { value: "weeks", label: "Weeks" },
            { value: "months", label: "Months" },
            { value: "quarters", label: "Quarters" },
          ]}
        />
      </div>
      <div className="lanes">
        <Timeline label="Projects on a timeline" lanes={lanes} zoom={zoom} tall={60} onMove={move} />
      </div>
    </div>
  );
}
