import { MoreHorizontal, Timer, Vote } from "lucide-react";
import { useState } from "react";
import {
  BarButton,
  CanvasBoard,
  CanvasHistory,
  type CanvasKit,
  type CanvasLine,
  type CanvasLook,
  CanvasOptions,
  type CanvasTemplate,
  type CanvasThing,
  type CanvasTool,
  CanvasTools,
  CanvasZoom,
  type ToolPanel,
} from "../../src";

export const about = { group: "Canvas", order: 4, height: 1080, width: 960, floats: true } as const;

const nothing = () => {};
const small = (id: string, name: string, things: CanvasThing[]): CanvasTemplate => ({
  id,
  name,
  picture: <CanvasBoard label={name} things={things} picture />,
});
const templates = [
  small("brainstorm", "Brainstorm", [
    { id: "a", type: "sticky", x: 0, y: 0, text: "", color: "yellow" },
    { id: "b", type: "sticky", x: 176, y: 0, text: "", color: "blue" },
    { id: "c", type: "sticky", x: 352, y: 0, text: "", color: "pink" },
  ]),
  small("steps", "Flowchart", [
    { id: "a", type: "shape", shape: "round", x: 0, y: 0, text: "Start", fill: "green" },
    { id: "b", type: "shape", shape: "diamond", x: 220, y: 0, text: "Paid?", fill: "marigold" },
  ]),
];
const start: CanvasKit = {
  sticky: "yellow",
  shape: "round",
  pen: "ink",
  marker: "marigold",
  penSize: 3,
  stamp: "👍",
};
interface Sheet {
  label: string;
  height: number;
  can: "comment" | "edit";
  things: CanvasThing[];
  lines: CanvasLine[];
  open?: ToolPanel;
}
function Sheet({ label, height, can, things, lines, open }: Sheet) {
  const [tool, setTool] = useState<CanvasTool>("select");
  const [kit, setKit] = useState(start);
  const [look, setLook] = useState<CanvasLook>("clean");
  const [zoom, setZoom] = useState<"fit" | number>("fit");
  const [others, setOthers] = useState(true);
  const edit = can === "edit";
  return (
    <div
      className="flex flex-col overflow-hidden border border-border"
      style={{ height, borderRadius: "var(--radius-card)" }}
    >
      {!edit && (
        <p className="border-b border-border px-5 pb-2.5 text-meta text-muted-foreground">
          You can read and comment, but not change it.
        </p>
      )}
      <CanvasBoard
        label={label}
        things={things}
        lines={lines}
        look={look}
        zoom={zoom}
        className="min-h-0 flex-1"
      >
        <CanvasTools
          can={can}
          tool={tool}
          setTool={setTool}
          kit={kit}
          setKit={(change) => setKit((was) => ({ ...was, ...change }))}
          icons={false}
          onIcons={nothing}
          templates={templates}
          plans={[]}
          onTemplate={nothing}
          onDraw={nothing}
          onImage={nothing}
          onItem={nothing}
          defaultOpen={open}
        />
        <CanvasHistory />
        <CanvasOptions
          look={look}
          onLook={edit ? setLook : undefined}
          onComments={nothing}
          onPresent={nothing}
          more={
            <BarButton side="bottom" label="Canvas options">
              <MoreHorizontal size={16} aria-hidden="true" />
            </BarButton>
          }
        >
          {edit && (
            <>
              <BarButton side="bottom" label="Timer">
                <Timer size={16} aria-hidden="true" />
              </BarButton>
              <BarButton side="bottom" label="Vote">
                <Vote size={16} aria-hidden="true" />
              </BarButton>
            </>
          )}
        </CanvasOptions>
        <CanvasZoom
          onZoom={(how) =>
            setZoom((now) =>
              how === "fit"
                ? "fit"
                : how === "one"
                  ? 1
                  : (now === "fit" ? 1 : now) * (how === "in" ? 1.2 : 1 / 1.2),
            )
          }
          onMap={nothing}
          others={others}
          onOthers={() => setOthers(!others)}
        />
      </CanvasBoard>
    </div>
  );
}
const page: CanvasThing = {
  id: "page",
  type: "shape",
  shape: "round",
  x: 0,
  y: 0,
  text: "Order page",
  fill: "green",
};
const Example = () => (
  <div className="col">
    <Sheet
      label="How an order is kept"
      height={680}
      can="edit"
      open="shape"
      things={[
        page,
        { id: "place", type: "icon", x: 28, y: 150, icon: "i:zap:marigold", label: "Place order" },
        {
          id: "store",
          type: "shape",
          shape: "cylinder",
          x: 8,
          y: 340,
          w: 144,
          h: 92,
          text: "Orders",
          fill: "blue",
        },
      ]}
      lines={[
        { id: "a", from: "page", to: "place", text: "order" },
        { id: "b", from: "place", to: "store", text: "write" },
      ]}
    />
    <div>
      <p className="cap">Somebody who may only comment</p>
      <Sheet
        label="How an order is kept, to read"
        height={300}
        can="comment"
        things={[
          page,
          {
            id: "store",
            type: "shape",
            shape: "cylinder",
            x: 280,
            y: 0,
            w: 160,
            h: 92,
            text: "Orders",
            fill: "blue",
          },
        ]}
        lines={[{ id: "a", from: "page", to: "store", text: "order" }]}
      />
    </div>
  </div>
);
export default Example;
