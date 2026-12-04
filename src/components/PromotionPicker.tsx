// Pawn promotion piece picker overlay displayed directly over the board.
import { PopIn } from "../animate";

export type PromotionPiece = "q" | "r" | "b" | "n";

interface PromotionPickerProps {
  side: "w" | "b";
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const CHOICES: { piece: PromotionPiece; label: string; white: string; black: string }[] = [
  { piece: "q", label: "Queen", white: "♕", black: "♛" },
  { piece: "r", label: "Rook", white: "♖", black: "♜" },
  { piece: "b", label: "Bishop", white: "♗", black: "♝" },
  { piece: "n", label: "Knight", white: "♘", black: "♞" },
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
            {CHOICES.map((c) => (
              <button
                key={c.piece}
                className="promotion-choice-btn"
                onClick={() => onSelect(c.piece)}
                autoFocus={c.piece === "q"}
              >
                <span className="promotion-glyph" aria-hidden="true">
                  {side === "w" ? c.white : c.black}
                </span>
                <span className="promotion-label">{c.label}</span>
              </button>
            ))}
          </div>
        </PopIn>
      </div>
    </div>
  );
}
