// Live Stockfish Explorer pane: depth indicator, Prism-Chrome thinking icon,
// pause/arrows controls, MultiPV line cards, and Stockfish recovery state.
import { parseScore } from "../chessHelpers";
import type { EngineThought, LiveEngineState } from "../useLiveEngine";
import { ArrowOverlayIcon, PauseIcon, PlayIcon } from "../icons";
import {
  AgentThinkingIcon,
  AgentThinkingIndicator,
} from "./AgentThinking";

interface ExplorerPaneProps {
  sideToMove: "w" | "b";
  displayThoughts: EngineThought[];
  currentDepth: number;
  engineStatus: LiveEngineState;
  engineError: string | null;
  isPaused: boolean;
  showArrows: boolean;
  isGameOver: boolean;
  onTogglePause: () => void;
  onToggleArrows: () => void;
  onPlayLineToMove: (uciMoves: string[], targetIndex: number) => void;
  onRetryEngine: () => void;
}

export function ExplorerPane({
  sideToMove,
  displayThoughts,
  currentDepth,
  engineStatus,
  engineError,
  isPaused,
  showArrows,
  isGameOver,
  onTogglePause,
  onToggleArrows,
  onPlayLineToMove,
  onRetryEngine,
}: ExplorerPaneProps) {
  const bestLine = displayThoughts.find((t) => t.multipv === 1);
  const bestScore = bestLine ? parseScore(bestLine.score) : 0;
  const isActivelySearching =
    engineStatus === "searching" && !isPaused && !isGameOver;

  return (
    <div className="tab-pane">
      <div className="explorer-header">
        <div className="explorer-title-group">
          <h3 className="explorer-title">
            Best Lines · {sideToMove === "w" ? "White" : "Black"}
          </h3>
          {currentDepth > 0 && !isGameOver && (
            <span className="depth-badge" title="Current Stockfish search depth">
              <AgentThinkingIcon
                action="analyzing"
                palette="prism-chrome"
                size={14}
                paused={!isActivelySearching}
                decorative
              />
              d{currentDepth}
            </span>
          )}
        </div>

        <div className="explorer-controls">
          <button
            className={`explorer-toggle-btn${showArrows ? " is-active" : ""}`}
            onClick={onToggleArrows}
            title={showArrows ? "Hide best-move arrows" : "Show best-move arrows"}
            aria-pressed={showArrows}
          >
            <ArrowOverlayIcon />
            <span>Arrows</span>
          </button>
          <button
            className={`explorer-toggle-btn${isPaused ? " is-active" : ""}`}
            onClick={onTogglePause}
            disabled={engineStatus === "error"}
            title={isPaused ? "Resume Stockfish (Space)" : "Pause Stockfish (Space)"}
            aria-pressed={isPaused}
          >
            {isPaused ? <PlayIcon /> : <PauseIcon />}
            <span>{isPaused ? "Resume" : "Pause"}</span>
          </button>
        </div>
      </div>

      <div className="explorer-lines">
        {engineStatus === "error" ? (
          <div className="explorer-empty">
            <div>
              <strong>Stockfish not found</strong>
              <p style={{ margin: "6px 0 0", fontSize: "0.8rem" }}>
                {engineError ??
                  "Install Stockfish or set STOCKFISH_PATH to enable live evaluation."}
              </p>
            </div>
            <button
              className="action-button action-button-primary"
              onClick={onRetryEngine}
            >
              Retry Stockfish
            </button>
          </div>
        ) : isGameOver ? (
          <div className="explorer-empty">
            Game over — step back through the move list to inspect earlier positions.
          </div>
        ) : displayThoughts.length === 0 ? (
          <div className="explorer-empty">
            {isPaused ? (
              "Live analysis is paused. Click Resume to evaluate this position."
            ) : (
              <AgentThinkingIndicator
                action="analyzing"
                palette="prism-chrome"
                variant="card"
                className="rook-thinking-card"
                label="Analyzing position"
                detail="Evaluating top candidate lines with Stockfish"
              />
            )}
          </div>
        ) : (
          displayThoughts.map((thought) => {
            const lineScore = parseScore(thought.score);
            const isBlunder =
              thought.multipv !== 1 && bestScore > 1.0 && lineScore < 0;
            const rankClass = isBlunder
              ? "rank-blunder"
              : `rank-${Math.min(thought.multipv, 3)}`;

            return (
              <div
                key={thought.multipv}
                className={`engine-line-card ${rankClass}`}
              >
                <div className="engine-line-meta">
                  <span className="engine-line-rank">
                    Line #{thought.multipv}
                  </span>
                  <span className="engine-line-eval">
                    {thought.score.startsWith("-") ||
                    thought.score.startsWith("M")
                      ? thought.score
                      : `+${thought.score}`}
                  </span>
                </div>
                <div className="engine-line-moves">
                  {thought.moves.map((san, i) => {
                    if (!san) return null;
                    return (
                      <button
                        key={i}
                        className="move-chip"
                        onClick={() => onPlayLineToMove(thought.rawMoves, i)}
                      >
                        {san}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
