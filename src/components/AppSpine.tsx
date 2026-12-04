// Vertical 56px Obsidian Blade chrome spine along the left edge of the app.
// Replaces the traditional top navbar to maximize vertical height for the board.
import {
  HelpIcon,
  LibraryIcon,
  RookMarkIcon,
  SettingsIcon,
} from "../icons";
import type { LiveEngineState } from "../useLiveEngine";

interface AppSpineProps {
  activeTab: "analysis" | "strategize" | "report";
  hasReport: boolean;
  canGenerateReport: boolean;
  engineStatus: LiveEngineState;
  isEnginePaused: boolean;
  currentDepth: number;
  onSelectTab: (tab: "analysis" | "strategize" | "report") => void;
  onOpenReportAction: () => void;
  onOpenLibrary: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
}

export function AppSpine({
  activeTab,
  hasReport,
  canGenerateReport,
  engineStatus,
  isEnginePaused,
  currentDepth,
  onSelectTab,
  onOpenReportAction,
  onOpenLibrary,
  onOpenHelp,
  onOpenSettings,
}: AppSpineProps) {
  const ledClass =
    engineStatus === "error"
      ? "is-error"
      : isEnginePaused
        ? "is-paused"
        : engineStatus === "searching" || engineStatus === "ready"
          ? "is-live"
          : "";

  const statusTooltip =
    engineStatus === "error"
      ? "Stockfish unavailable"
      : isEnginePaused
        ? "Stockfish paused"
        : engineStatus === "searching"
          ? currentDepth > 0
            ? `Stockfish analyzing · depth ${currentDepth}`
            : "Stockfish analyzing"
          : engineStatus === "ready"
            ? "Stockfish ready"
            : "Stockfish idle";

  return (
    <aside className="blade-spine" aria-label="Primary navigation">
      <div className="spine-prism-seam" aria-hidden="true" />

      <div className="spine-top">
        <div className="spine-brand-mark" title="Rook">
          <RookMarkIcon />
        </div>
        <span className="spine-wordmark" aria-hidden="true">
          ROOK
        </span>
      </div>

      <nav className="spine-modes" aria-label="Workspace modes">
        <button
          className={`spine-blade-btn${activeTab === "analysis" ? " is-active" : ""}`}
          onClick={() => onSelectTab("analysis")}
          title="Stockfish Explorer"
          aria-pressed={activeTab === "analysis"}
        >
          SF
        </button>
        <button
          className={`spine-blade-btn${activeTab === "strategize" ? " is-active" : ""}`}
          onClick={() => onSelectTab("strategize")}
          title="AI Coach"
          aria-pressed={activeTab === "strategize"}
        >
          AI
        </button>
        <button
          className={`spine-blade-btn${activeTab === "report" ? " is-active" : ""}`}
          onClick={() => {
            if (hasReport || activeTab === "report") {
              onSelectTab("report");
            } else {
              onOpenReportAction();
            }
          }}
          disabled={!hasReport && !canGenerateReport && activeTab !== "report"}
          title={
            hasReport
              ? "View Game Report"
              : canGenerateReport
                ? "Generate Game Report"
                : "Play or import moves to generate a report"
          }
          aria-pressed={activeTab === "report"}
        >
          RP
        </button>
      </nav>

      <div className="spine-bottom">
        <div
          className={`spine-engine-led ${ledClass}`}
          title={statusTooltip}
          aria-label={statusTooltip}
        >
          <span className="spine-led-dot" />
          {currentDepth > 0 && engineStatus === "searching" && !isEnginePaused && (
            <span className="spine-depth-tag">d{currentDepth}</span>
          )}
        </div>

        <button
          className="spine-icon-btn"
          onClick={onOpenLibrary}
          title="Saved Reports"
          aria-label="Saved Reports"
        >
          <LibraryIcon />
        </button>
        <button
          className="spine-icon-btn"
          onClick={onOpenHelp}
          title="Keyboard shortcuts"
          aria-label="Keyboard shortcuts"
        >
          <HelpIcon />
        </button>
        <button
          className="spine-icon-btn"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
        >
          <SettingsIcon />
        </button>
      </div>
    </aside>
  );
}
