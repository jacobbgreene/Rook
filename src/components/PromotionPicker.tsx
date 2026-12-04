// Pawn promotion piece picker overlay displayed directly over the board,
// using the same Lichess cburnett SVG pieces rendered on the board.
import { PopIn } from "../animate";
import { LICHESS_PIECE_URLS, type PieceCode } from "./lichessPieces";

export type PromotionPiece = "q" | "r" | "b" | "n";

interface PromotionPickerProps {
  side: "w" | "b";
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const CHOICES: { piece: PromotionPiece; label: string; suffix: "Q" | "R" | "B" | "N" }[] = [
  { piece: "q", label: "Queen", suffix: "Q" },
  { piece: "r", label: "Rook", suffix: "R" },
  { piece: "b", label: "Bishop", suffix: "B" },
  { piece: "n", label: "Knight", suffix: "N" },
];

export function PromotionPicker({ side, onSelect, onCancel }: PromotionPickerProps) {
  return (
    <div
      className="promotion-overlay"
      onClick={onCancel}
      role="dialog"
      aria-label="Choose promotion piece"
    >
      <div className="promotion-frame" onClick={(e) => e.stopPropagation()}>
        <PopIn className="promotion-card">
          <div className="promotion-title">// Promote pawn</div>
          <div className="promotion-choices">
            {CHOICES.map((c) => {
              const code = `${side}${c.suffix}` as PieceCode;
              return (
                <button
                  key={c.piece}
                  className="promotion-choice-btn"
                  onClick={() => onSelect(c.piece)}
                  autoFocus={c.piece === "q"}
                >
                  <img
                    src={LICHESS_PIECE_URLS[code]}
                    alt={c.label}
                    className="promotion-piece-img"
                    draggable={false}
                  />
                  <span className="promotion-label">{c.label}</span>
                </button>
              );
            })}
          </div>
        </PopIn>
      </div>
    </div>
  );
}
