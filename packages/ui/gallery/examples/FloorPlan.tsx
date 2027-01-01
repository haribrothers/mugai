import { MoreHorizontal, Timer, Vote } from "lucide-react";
import { useState } from "react";
import {
  BarButton,
  CanvasBoard,
  CanvasHistory,
  type CanvasKit,
  CanvasOptions,
  type CanvasThing,
  type CanvasTool,
  CanvasTools,
  CanvasZoom,
  FloorBar,
  type FloorPart,
  FloorPlan,
  type FloorPlanData,
  FloorPlanWords,
  type FloorTool,
  FloorTools,
  FurnitureOnPlan,
  type OpeningKind,
  partBox,
  planBox,
} from "../../src";
import { flat, flatFurniture, house } from "../floors";

export const about = { group: "Canvas", order: 8, height: 1330, width: 960, floats: true } as const;

const nothing = () => {};
const kit: CanvasKit = {
  sticky: "yellow",
  shape: "round",
  pen: "ink",
  marker: "marigold",
  penSize: 3,
  stamp: "👍",
};
const frame = "overflow-hidden border border-border";
const bath = house.walls[4]?.id ?? "";

function Open() {
  const [plan, setPlan] = useState<FloorPlanData>(house);
  const [open, setOpen] = useState(true);
  const [part, setPart] = useState<FloorPart | null>({ kind: "wall", id: bath });
  const [tool, setTool] = useState<CanvasTool>("select");
  const [planTool, setPlanTool] = useState<FloorTool>("select");
  const [opening, setOpening] = useState<OpeningKind>("door");
  const [furniture, setFurniture] = useState(false);
  const box = planBox(plan);
  const at = part && partBox(plan, part);
  const parts = { plan, open, part, onPart: setPart, onChange: setPlan };
  const things: CanvasThing[] = [
    {
      id: "plan",
      type: "other",
      name: plan.title,
      layer: "under",
      x: box.x,
      y: box.y,
      draw: () => (
        <FloorPlan
          {...parts}
          onOpen={(on) => {
            setOpen(true);
            setPart(on ?? null);
          }}
        />
      ),
    },
    {
      id: "words",
      type: "other",
      name: plan.title,
      layer: "over",
      x: box.x,
      y: box.y,
      draw: () => <FloorPlanWords {...parts} />,
    },
  ];
  return (
    <div className={frame} style={{ height: 680, borderRadius: "var(--radius-card)" }}>
      <CanvasBoard
        label="The house"
        things={things}
        picked={open ? ["plan"] : []}
        onPick={(ids) => {
          setOpen(ids.includes("plan"));
          setPart(null);
        }}
        gap={18}
        barAt={at}
        bar={part && <FloorBar plan={plan} part={part} onPart={setPart} onChange={setPlan} />}
      >
        <CanvasTools
          can="edit"
          tool={tool}
          setTool={setTool}
          kit={kit}
          setKit={nothing}
          icons={false}
          onIcons={nothing}
          templates={[]}
          plans={[]}
          planOpen={open}
          onTemplate={nothing}
          onDraw={nothing}
          onImage={nothing}
          onItem={nothing}
        />
        <CanvasHistory />
        <CanvasOptions
          look="clean"
          onLook={nothing}
          onComments={nothing}
          onPresent={nothing}
          more={
            <BarButton side="bottom" label="Canvas options">
              <MoreHorizontal size={16} aria-hidden="true" />
            </BarButton>
          }
        >
          <BarButton side="bottom" label="Timer">
            <Timer size={16} aria-hidden="true" />
          </BarButton>
          <BarButton side="bottom" label="Vote">
            <Vote size={16} aria-hidden="true" />
          </BarButton>
        </CanvasOptions>
        <CanvasZoom onZoom={nothing} onMap={nothing} others onOthers={nothing} />
        {open && (
          <FloorTools
            plan={plan}
            onChange={setPlan}
            tool={planTool}
            onTool={setPlanTool}
            opening={opening}
            onOpening={setOpening}
            furniture={furniture}
            onFurniture={() => setFurniture(!furniture)}
            brief
            onList={nothing}
            onFloor={nothing}
            onTrace={nothing}
          />
        )}
      </CanvasBoard>
    </div>
  );
}
const furnished: CanvasThing[] = [
  {
    id: "plan",
    type: "other",
    name: flat.title,
    layer: "under",
    x: 0,
    y: 0,
    draw: () => <FloorPlan plan={flat} />,
  },
  ...flatFurniture.map(
    ([piece, x, y, w, d, turn], i): CanvasThing => ({
      id: `${piece}-${i}`,
      type: "other",
      name: piece,
      x,
      y,
      draw: () => <FurnitureOnPlan piece={piece} w={w} d={d} turn={turn} />,
    }),
  ),
  {
    id: "words",
    type: "other",
    name: flat.title,
    layer: "over",
    x: 0,
    y: 0,
    draw: () => <FloorPlanWords plan={flat} />,
  },
];
const Example = () => (
  <div className="col">
    <div>
      <p className="cap">Open, with a wall picked, in metres</p>
      <Open />
    </div>
    <div>
      <p className="cap">Furnished and at rest, in feet</p>
      <div className={frame} style={{ height: 540, borderRadius: "var(--radius-card)" }}>
        <CanvasBoard label="The apartment" things={furnished} />
      </div>
    </div>
  </div>
);
export default Example;
