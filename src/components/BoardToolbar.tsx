// Board toolbar: clean move-navigation steppers on the left,
// board orientation & copy controls on the right.
import { useState } from "react";
import {
  SkipBackIcon,
  BackIcon,
  ForwardIcon,
  SkipForwardIcon,
  FlipIcon,
  CopyIcon,
  CheckIcon,
} from "../icons";

interface BoardToolbarProps {
  canNavigateBack: boolean;
  canNavigateForward: boolean;
  onStart: () => void;
  onBack: () => void;
  onForward: () => void;
  onEnd: () => void;
  onFlip: () => void;
  onCopyFen?: () => Promise<boolean> | boolean;
  onCopyPgn?: () => Promise<boolean> | boolean;
  hasMoves?: boolean;
}

export function BoardToolbar({
  canNavigateBack,
  canNavigateForward,
  onStart,
  onBack,
  onForward,
  onEnd,
  onFlip,
  onCopyFen,
  onCopyPgn,
  hasMoves = false,
}: BoardToolbarProps) {
  const [copied, setCopied] = useState<"fen" | "pgn" | null>(null);

  const handleCopy = async (kind: "fen" | "pgn") => {
    const fn = kind === "fen" ? onCopyFen : onCopyPgn;
    if (!fn) return;
    const ok = await fn();
    if (ok) {
      setCopied(kind);
      setTimeout(() => setCopied((prev) => (prev === kind ? null : prev)), 1500);
    }
  };

  return (
    <div className="board-toolbar">
      <div className="toolbar-cluster toolbar-stepper-group">
        <button
          className="blade-step-btn"
          onClick={onStart}
          disabled={!canNavigateBack}
          title="First position (,)"
          aria-label="First position"
        >
          <SkipBackIcon />
        </button>
        <button
          className="blade-step-btn"
          onClick={onBack}
          disabled={!canNavigateBack}
          title="Previous move (←)"
          aria-label="Previous move"
        >
          <BackIcon />
        </button>
        <button
          className="blade-step-btn"
          onClick={onForward}
          disabled={!canNavigateForward}
          title="Next move (→)"
          aria-label="Next move"
        >
          <ForwardIcon />
        </button>
        <button
          className="blade-step-btn"
          onClick={onEnd}
          disabled={!canNavigateForward}
          title="Last position (.)"
          aria-label="Last position"
        >
          <SkipForwardIcon />
        </button>
      </div>

      <div className="toolbar-cluster">
        <button
          className="blade-slash-btn"
          onClick={onFlip}
          title="Flip board (f)"
          aria-label="Flip board"
        >
          <FlipIcon />
          <span>Flip</span>
        </button>
        {onCopyFen && (
          <button
            className={`blade-slash-btn${copied === "fen" ? " is-copied" : ""}`}
            onClick={() => handleCopy("fen")}
            title="Copy current FEN"
          >
            {copied === "fen" ? (
              <>
                <CheckIcon />
                <span>Copied</span>
              </>
            ) : (
              <>
                <CopyIcon />
                <span>FEN</span>
              </>
            )}
          </button>
        )}
        {onCopyPgn && (
          <button
            className={`blade-slash-btn${copied === "pgn" ? " is-copied" : ""}`}
            onClick={() => handleCopy("pgn")}
            disabled={!hasMoves}
            title="Copy game PGN"
          >
            {copied === "pgn" ? (
              <>
                <CheckIcon />
                <span>Copied</span>
              </>
            ) : (
              <>
                <CopyIcon />
                <span>PGN</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
