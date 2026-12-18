// Obsidian Blade Stockfish Explorer pane: prismatic chamfered focal bay with
// Prism-Chrome ferrofluid, slashed section divider, and chamfered MultiPV lines.
import { parseScore } from "../chessHelpers";
import type { EngineThought, LiveEngineState } from "../useLiveEngine";
import { ArrowOverlayIcon, PauseIcon, PlayIcon } from "../icons";
import { AgentThinkingIcon } from "./AgentThinking";

interface ExplorerPaneProps {
  sideToMove: "w" | "b";
  displayThoughts: EngineThought[];
  currentDepth: number;
  engineStatus: LiveEngineState;
  engineError: string | null;
  isDesktopRuntime: boolean;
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
  isDesktopRuntime,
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
  const shouldAnimateOrb =
    !isPaused &&
    !isGameOver &&
    engineStatus !== "error" &&
    (isActivelySearching || displayThoughts.length === 0);

  const focalTitle = !isDesktopRuntime
    ? "Browser preview"
    : engineStatus === "error"
      ? "Stockfish offline"
      : isGameOver
        ? "Game over"
        : isPaused
          ? "Engine paused"
          : isActivelySearching
            ? "Analyzing"
            : displayThoughts.length > 0
              ? "Stockfish ready"
              : "Analyzing";

  const focalSub = !isDesktopRuntime
    ? "Desktop app required"
    : engineStatus === "error"
      ? "Check Stockfish path"
      : isGameOver
        ? "Step back to inspect"
        : isPaused
          ? "Press Space to resume"
          : currentDepth > 0
            ? `Depth ${currentDepth} · ${Math.max(1, displayThoughts.length)} lines`
            : "Live evaluation";

  return (
    <div className="explorer-pane">
      <div className="blade-focal-frame">
        <div className="blade-focal-inner">
          <div className="blade-focal-left">
            <div className="blade-focal-well" aria-hidden="true">
              <AgentThinkingIcon
                action="analyzing"
                palette="prism-chrome"
                size={26}
                paused={!shouldAnimateOrb}
                decorative
              />
            </div>
            <div className="blade-focal-copy">
              <span className="blade-focal-title">{focalTitle}</span>
              <span className="blade-focal-sub">{focalSub}</span>
            </div>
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
      </div>

      <div className="blade-section-divider">
        <span>
          Engine lines · {sideToMove === "w" ? "White to move" : "Black to move"}
        </span>
        <div className="blade-divider-line" />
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
          !isDesktopRuntime ? (
            <div className="explorer-waiting-panel">
              <span className="explorer-waiting-tag">Desktop backend not connected</span>
              <p className="explorer-waiting-copy">
                You&apos;re viewing the Vite web preview. Launch the Tauri desktop app
                with <code>npm run tauri dev</code> to run live Stockfish lines, AI Coach,
                and full game reports.
              </p>
            </div>
          ) : isPaused ? (
            <div className="explorer-waiting-panel">
              <span className="explorer-waiting-tag">Analysis paused</span>
              <p className="explorer-waiting-copy">
                Live analysis is paused. Press Space or click Resume to continue
                Stockfish evaluation.
              </p>
            </div>
          ) : (
            <div className="explorer-waiting-panel">
              <span className="explorer-waiting-tag">Evaluating position</span>
              <p className="explorer-waiting-copy">
                Computing top candidate continuations. Make a move on the board
                or import a PGN/FEN to inspect variations.
              </p>
            </div>
          )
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
                    #{thought.multipv}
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
