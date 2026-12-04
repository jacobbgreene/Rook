// Compact icon toolbar under the board: navigation cluster on the left,
// copy & board actions on the right.
import { useState } from "react";
import {
  SkipBackIcon,
  BackIcon,
  ForwardIcon,
  SkipForwardIcon,
  FlipIcon,
  ResetIcon,
  ImportIcon,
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
          className="action-button icon-btn"
          onClick={onStart}
          disabled={!canNavigateBack}
          title="First position (,)"
          aria-label="First position"
        >
          <SkipBackIcon />
        </button>
        <button
          className="action-button icon-btn"
          onClick={onBack}
          disabled={!canNavigateBack}
          title="Previous move (←)"
          aria-label="Previous move"
        >
          <BackIcon />
        </button>
        <button
          className="action-button icon-btn"
          onClick={onForward}
          disabled={!canNavigateForward}
          title="Next move (→)"
          aria-label="Next move"
        >
          <ForwardIcon />
        </button>
        <button
          className="action-button icon-btn"
          onClick={onEnd}
          disabled={!canNavigateForward}
          title="Last position (.)"
          aria-label="Last position"
        >
          <SkipForwardIcon />
        </button>
      </div>

      <div className="toolbar-cluster">
        {onCopyFen && (
          <button
            className={`toolbar-copy-btn${copied === "fen" ? " is-copied" : ""}`}
            onClick={() => handleCopy("fen")}
            title="Copy current FEN"
          >
            {copied === "fen" ? <CheckIcon /> : <CopyIcon />}
            <span>{copied === "fen" ? "Copied" : "FEN"}</span>
          </button>
        )}
        {onCopyPgn && (
          <button
            className={`toolbar-copy-btn${copied === "pgn" ? " is-copied" : ""}`}
            onClick={() => handleCopy("pgn")}
            disabled={!hasMoves}
            title="Copy game PGN"
          >
            {copied === "pgn" ? <CheckIcon /> : <CopyIcon />}
            <span>{copied === "pgn" ? "Copied" : "PGN"}</span>
          </button>
        )}
        {(onCopyFen || onCopyPgn) && <div className="toolbar-divider" />}
        <button
          className="action-button icon-btn"
          onClick={onFlip}
          title="Flip board (f)"
          aria-label="Flip board"
        >
          <FlipIcon />
        </button>
        {onImport && (
          <button
            className="action-button icon-btn"
            onClick={onImport}
            title="Import FEN or PGN"
            aria-label="Import FEN or PGN"
          >
            <ImportIcon />
          </button>
        )}
        {onReset && (
          <button
            className="action-button icon-btn"
            onClick={onReset}
            title="Reset board"
            aria-label="Reset board"
          >
            <ResetIcon />
          </button>
        )}
      </div>
    </div>
  );
}
