import { FurniturePanel, FurniturePiece, furniture, pieceSize, useWords } from "../../src";

export const about = { group: "Canvas", order: 9, height: 760, width: 960 } as const;

const nothing = () => {};
export default function Example() {
  const { groups, pieces } = useWords().floor;
  return (
    <div className="grid items-start gap-8" style={{ gridTemplateColumns: "304px 1fr" }}>
      <div className="flex" style={{ height: 712 }}>
        <FurniturePanel unit="m" onAdd={nothing} onClose={nothing} className="h-full" />
      </div>
      <div
        className="grid gap-3.5 border border-border p-4"
        style={{ borderRadius: "var(--radius-card)", background: "var(--fl-floor)" }}
      >
        {furniture.map((group) => (
          <section key={group.id}>
            <p className="cap" style={{ marginBottom: 4 }}>
              {groups[group.id][0]}
            </p>
            <div className="flex h-16 items-center gap-3.5">
              {group.pieces.slice(0, 5).map((piece) => {
                const { w, d } = pieceSize(piece);
                return (
                  <svg
                    key={piece}
                    role="img"
                    aria-label={pieces[piece][0]}
                    viewBox={`-2 -2 ${w + 4} ${d + 4}`}
                    style={{ height: Math.min(64, 14 + d * 0.24), maxWidth: 104 }}
                  >
                    <FurniturePiece piece={piece} w={w} d={d} />
                  </svg>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
