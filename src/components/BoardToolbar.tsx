// Obsidian Blade board toolbar: chamfered navigation blades on the left,
// slashed monospace instrument actions on the right.
import { useState } from "react";
import {
  SkipBackIcon,
  BackIcon,
  ForwardIcon,
  SkipForwardIcon,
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
  /** Optional — omit in contexts where they don't apply (e.g. report mode). */
  onReset?: () => void;
  onImport?: () => void;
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
  onReset,
  onImport,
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
      <div className="toolbar-cluster">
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
          <span>PREV</span>
        </button>
        <button
          className="blade-step-btn"
          onClick={onForward}
          disabled={!canNavigateForward}
          title="Next move (→)"
          aria-label="Next move"
        >
          <span>NEXT</span>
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
          / FLIP
        </button>
        {onCopyFen && (
          <button
            className={`blade-slash-btn${copied === "fen" ? " is-copied" : ""}`}
            onClick={() => handleCopy("fen")}
            title="Copy current FEN"
          >
            {copied === "fen" ? (
              <>
                <span>/ COPIED</span>
                <CheckIcon />
              </>
            ) : (
              <span>/ FEN</span>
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
                <span>/ COPIED</span>
                <CheckIcon />
              </>
            ) : (
              <span>/ PGN</span>
            )}
          </button>
        )}
        {onImport && (
          <button
            className="blade-slash-btn"
            onClick={onImport}
            title="Import FEN or PGN"
            aria-label="Import FEN or PGN"
          >
            / IMPORT
          </button>
        )}
        {onReset && (
          <button
            className="blade-slash-btn"
            onClick={onReset}
            title="Reset board"
            aria-label="Reset board"
          >
            / RESET
          </button>
        )}
      </div>
    </div>
  );
}
