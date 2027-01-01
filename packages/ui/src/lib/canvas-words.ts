import type {
  CanvasColor,
  CanvasLook,
  CanvasShapeKind,
  ShapeGroup,
  StickyColor,
  WordFormat,
} from "#lib/canvas";

/** The words that the parts of a canvas say by themselves. */
export interface CanvasWords {
  /** Joins a name and its value: "Fill: blue". */
  named: (name: string, value: string) => string;
  colours: Record<CanvasColor | StickyColor, string>;
  shapes: Record<CanvasShapeKind, string>;
  shapeGroups: Record<ShapeGroup, string>;
  name: string;
  text: string;
  note: string;
  addNote: string;
  shapeText: string;
  frame: string;
  frameName: string;
  iconName: string;
  idea: string;
  code: string;
  writeCode: string;
  noCode: string;
  trashed: string;
  openBeside: (title: string) => string;
  boardName: string;
  columnName: string;
  newColumn: string;
  addColumn: string;
  removeColumn: string;
  addRow: string;
  removeRow: string;
  cell: (row: number, column: number) => string;
  card: string;
  newCard: string;
  moveCard: string;
  enterAdds: string;
  makeIssue: string;
  issueFrom: (card: string) => string;
  removeThis: (name: string) => string;
  textSize: string;
  exactSize: string;
  smaller: string;
  larger: string;
  mixed: string;
  fitPaper: string;
  style: string;
  looks: Record<CanvasLook, string>;
  sameLook: string;
  lines: (count: number) => string;
  lineFrom: (from: string, to: string) => string;
  lineLabel: string;
  lineColour: string;
  lineStart: string;
  lineEnd: string;
  sideHint: string;
  bend: string;
  bendHint: string;
  unbend: string;
  path: string;
  routes: Record<"curve" | "elbow" | "straight", string>;
  thickness: string;
  weights: Record<1 | 2 | 4, string>;
  dashed: string;
  start: string;
  end: string;
  ends: Record<"none" | "arrow" | "dot", string>;
  flow: string;
  stopFlow: string;
  delete: string;
  selection: string;
  unlock: string;
  paper: string;
  changeShape: string;
  fill: string;
  outline: string;
  colour: string;
  background: string;
  presentHere: string;
  turn: string;
  mirror: string;
  language: string;
  tidy: string;
  arrange: string;
  group: string;
  ungroup: string;
  themes: string;
  makeIssues: string;
  connect: string;
  disconnect: string;
  more: string;
  lineUp: string;
  textColour: string;
  alignment: string;
  textStyle: string;
  plain: string;
  changeIcon: string;
  change: string;
  copy: string;
  duplicate: string;
  frameAround: string;
  order: string;
  toFront: string;
  toBack: string;
  size: string;
  width: string;
  height: string;
  lock: string;
  thread: string;
  deleted: string;
  deleteAnswer: string;
  reply: string;
  sayHere: string;
  openAgain: string;
  settle: string;
  comments: string;
  commentOnSpot: string;
  wholeCanvas: string;
  noneSettled: string;
  noneOpen: string;
  nothingOpen: string;
  commentAll: string;
  whichComments: string;
  open: string;
  settled: string;
  canvasTools: string;
  pasteLines: string;
  shapeKeys: string;
  icons: string;
  floorPlan: string;
  drawText: string;
  templates: string;
  moreToAdd: string;
  image: string;
  fromApp: string;
  drawExample: string;
  drawHint: string;
  diagramText: string;
  drawHere: string;
  addDiagram: string;
  history: string;
  undo: string;
  redo: string;
  options: string;
  drawingStyle: string;
  present: string;
  zoom: string;
  hideMap: string;
  showMap: string;
  hideOthers: string;
  showOthers: string;
  zoomOut: string;
  zoomIn: string;
  realSize: string;
  showAll: string;
  fit: string;
  hideLabels: (count: number) => string;
  showLabels: (count: number) => string;
  edges: Record<"left" | "center" | "right" | "top" | "middle" | "bottom" | "across" | "down", string>;
  formats: Record<WordFormat, string>;
  sides: Record<"left" | "center" | "right", string>;
  commentBy: (who: string, count: number, settled: boolean) => string;
  goTo: (text: string) => string;
  replies: (count: number, last: string) => string;
  tools: Record<
    | "select"
    | "hand"
    | "sticky"
    | "shape"
    | "text"
    | "link"
    | "pen"
    | "marker"
    | "eraser"
    | "frame"
    | "stamp"
    | "pin"
    | "mind"
    | "kanban"
    | "grid"
    | "code",
    string
  >;
  graph: string;
  penWidth: (size: number) => string;
}
