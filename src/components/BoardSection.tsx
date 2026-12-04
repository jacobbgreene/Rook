// The board column shared by play view and report view:
// vertical eval bar pinned to the board's exact height, board (with click-to-move
// & promotion picker), and toolbar.
import { memo, useMemo, type CSSProperties, type ReactNode } from "react";
import { Chessboard } from "react-chessboard";
import { EvalBar } from "./EvalBar";
import { BoardToolbar } from "./BoardToolbar";
import { PromotionPicker, type PromotionPiece } from "./PromotionPicker";
import { LICHESS_PIECES } from "./lichessPieces";
import type { BoardArrow } from "../chessHelpers";

// Memoized so engine-eval updates (which only affect EvalBar) don't
// re-render the board — react-chessboard v5 re-renders all 64 squares on
// every render, which causes jank mid-drag.
const MemoChessboard = memo(Chessboard);

interface BoardSectionProps {
  fen: string;
  boardOrientation: "white" | "black";
  arrows: BoardArrow[];
  squareStyles: Record<string, CSSProperties>;
  onPieceDrop: (args: {
    sourceSquare: string;
    targetSquare: string | null;
  }) => boolean;
  onSquareClick?: (args: { square: string }) => void;
  pendingPromotion?: {
    from: string;
    to: string;
    side: "w" | "b";
  } | null;
  onSelectPromotion?: (piece: PromotionPiece) => void;
  onCancelPromotion?: () => void;
  statusBadge?: { text: string; isCheckmate: boolean } | null;
  evaluation: string;
  sideToMove: "w" | "b";
  isCheckmate: boolean;
  hasGame: boolean;
  canNavigateBack: boolean;
  canNavigateForward: boolean;
  onStart: () => void;
  onBack: () => void;
  onForward: () => void;
  onEnd: () => void;
  onFlip: () => void;
  onImport?: () => void;
  onReset?: () => void;
  onCopyFen?: () => Promise<boolean> | boolean;
  onCopyPgn?: () => Promise<boolean> | boolean;
  hasMoves?: boolean;
  /** Rendered under the toolbar (e.g. eval graph or back-to-main-line button). */
  children?: ReactNode;
}

export function BoardSection({
  fen,
  boardOrientation,
  arrows,
  squareStyles,
  onPieceDrop,
  onSquareClick,
  pendingPromotion,
  onSelectPromotion,
  onCancelPromotion,
  statusBadge,
  evaluation,
  sideToMove,
  isCheckmate,
  hasGame,
  canNavigateBack,
  canNavigateForward,
  onStart,
  onBack,
  onForward,
  onEnd,
  onFlip,
  onImport,
  onReset,
  onCopyFen,
  onCopyPgn,
  hasMoves,
  children,
}: BoardSectionProps) {
  const options = useMemo(
    () => ({
      position: fen,
      pieces: LICHESS_PIECES,
      onPieceDrop,
      onSquareClick,
      arrows,
      boardOrientation,
      animationDurationInMs: 120,
      squareStyles,
      darkSquareStyle: { backgroundColor: "#565d6e" },
      lightSquareStyle: { backgroundColor: "#cfd4de" },
      darkSquareNotationStyle: {
        color: "rgba(241, 242, 246, 0.52)",
        fontSize: "10.5px",
        fontWeight: 600,
      },
      lightSquareNotationStyle: {
        color: "rgba(10, 11, 16, 0.52)",
        fontSize: "10.5px",
        fontWeight: 600,
      },
      dropSquareStyle: {
        boxShadow: "inset 0 0 0 2px rgba(180, 214, 255, 0.85)",
      },
    }),
    [fen, onPieceDrop, onSquareClick, arrows, boardOrientation, squareStyles],
  );

  return (
    <div className="board-col">
      <div className="board-row">
        <EvalBar
          evaluation={evaluation}
          sideToMove={sideToMove}
          isCheckmate={isCheckmate}
          boardOrientation={boardOrientation}
          hasGame={hasGame}
        />
        <div className="board-bezel">
          <div className="board-bezel-mat">
            <div className="board-wrap">
              <MemoChessboard options={options} />
              {statusBadge && (
                <div
                  className={`board-status-badge${statusBadge.isCheckmate ? " is-checkmate" : ""}`}
                  role="status"
                >
                  {statusBadge.text}
                </div>
              )}
              {pendingPromotion && onSelectPromotion && onCancelPromotion && (
                <PromotionPicker
                  side={pendingPromotion.side}
                  onSelect={onSelectPromotion}
                  onCancel={onCancelPromotion}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      <BoardToolbar
        canNavigateBack={canNavigateBack}
        canNavigateForward={canNavigateForward}
        onStart={onStart}
        onBack={onBack}
        onForward={onForward}
        onEnd={onEnd}
        onFlip={onFlip}
        onImport={onImport}
        onReset={onReset}
        onCopyFen={onCopyFen}
        onCopyPgn={onCopyPgn}
        hasMoves={hasMoves}
      />
      {children}
    </div>
  );
}
