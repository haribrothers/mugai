// Two questions for a real iPad and a real phone: does ink follow the pen, and is typing quick in a page
// of 200 blocks? What is measured is the way from the event to the next drawn frame. The screen adds its
// own time, which only a camera sees.
const at = (id) => document.getElementById(id);
const result = at("result");
const sheet = at("sheet");
const page = at("page");

let times = [];
let extra = { events: 0, points: 0, pressures: new Set(), tilted: false, kinds: new Set() };
const show = () => {
  if (!times.length) return;
  const sorted = times.toSorted((a, b) => a - b);
  const part = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))].toFixed(1);
  const pen = extra.points
    ? ` · ${[...extra.kinds].join(", ")} · ${(extra.points / extra.events).toFixed(1)} points an event · ${extra.pressures.size} pressures · ${extra.tilted ? "tilt" : "no tilt"}`
    : "";
  result.textContent = `${times.length} measured · half within ${part(0.5)} ms · 95% within ${part(0.95)} ms · most ${part(1)} ms${pen}`;
};
const measure = (event) =>
  requestAnimationFrame(() => {
    // After the frame that holds the change was handed over.
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      times.push(performance.now() - event.timeStamp);
      if (times.length % 20 === 0) show();
    };
    port2.postMessage(null);
  });

const ink = sheet.getContext("2d", { desynchronized: true });
function size() {
  const { width, height } = sheet.getBoundingClientRect();
  sheet.width = width * devicePixelRatio;
  sheet.height = height * devicePixelRatio;
  ink.scale(devicePixelRatio, devicePixelRatio);
  ink.lineCap = "round";
  ink.strokeStyle = "#174b3a";
}
let last;
sheet.addEventListener("pointerdown", (e) => {
  sheet.setPointerCapture(e.pointerId);
  last = [e.offsetX, e.offsetY];
});
sheet.addEventListener("pointermove", (e) => {
  if (!last) return;
  const points = e.getCoalescedEvents?.() ?? [];
  if (!points.length) points.push(e);
  extra.events++;
  extra.points += points.length;
  extra.kinds.add(e.pointerType);
  for (const p of points) {
    extra.pressures.add(p.pressure);
    extra.tilted ||= Boolean(p.tiltX || p.tiltY);
    ink.beginPath();
    ink.lineWidth = 1 + 4 * p.pressure;
    ink.moveTo(...last);
    last = [p.offsetX, p.offsetY];
    ink.lineTo(...last);
    ink.stroke();
  }
  measure(e);
});
for (const end of ["pointerup", "pointercancel"]) {
  sheet.addEventListener(end, () => {
    last = undefined;
    show();
  });
}

function fill() {
  page.replaceChildren(
    ...Array.from({ length: 200 }, (_, i) => {
      const p = document.createElement("p");
      p.textContent = `Block ${i + 1}. A sentence of about the length that people write in their notes, with a few more words behind it.`;
      return p;
    }),
  );
  page.contentEditable = "true";
}
page.addEventListener("beforeinput", measure);

function open(what) {
  times = [];
  extra = { events: 0, points: 0, pressures: new Set(), tilted: false, kinds: new Set() };
  sheet.hidden = what !== "ink";
  page.hidden = what !== "words";
  if (what === "ink") size();
  else fill();
}
let now = "ink";
for (const what of ["ink", "words"]) {
  at(what).addEventListener("click", () => {
    now = what;
    open(now);
  });
}
at("clear").addEventListener("click", () => open(now));
open(now);
