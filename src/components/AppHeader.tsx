// Top application header: Rook emblem, Stockfish health status pill, and quick actions.
import {
  HelpIcon,
  LibraryIcon,
  RookMarkIcon,
  SettingsIcon,
} from "../icons";
import type { LiveEngineState } from "../useLiveEngine";

interface AppHeaderProps {
  engineStatus: LiveEngineState;
  isEnginePaused: boolean;
  currentDepth: number;
  onOpenLibrary: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
}

export function AppHeader({
  engineStatus,
  isEnginePaused,
  currentDepth,
  onOpenLibrary,
  onOpenHelp,
  onOpenSettings,
}: AppHeaderProps) {
  const pillClass =
    engineStatus === "error"
      ? "is-error"
      : isEnginePaused
        ? "is-paused"
        : engineStatus === "searching" || engineStatus === "ready"
          ? "is-live"
          : "";

  const statusText =
    engineStatus === "error"
      ? "Stockfish unavailable"
      : isEnginePaused
        ? "Engine paused"
        : engineStatus === "searching"
          ? currentDepth > 0
            ? `Stockfish · d${currentDepth}`
            : "Stockfish analyzing"
          : engineStatus === "ready"
            ? "Stockfish ready"
            : "Stockfish idle";

  return (
    <header className="app-header">
      <div className="app-brand">
        <span className="app-brand-mark">
          <RookMarkIcon />
        </span>
        <h1 className="app-title">Rook</h1>
      </div>

      <div className="app-header-meta">
        <div
          className={`engine-status-pill ${pillClass}`}
          title="Live local Stockfish engine status"
        >
          <span className="engine-status-dot" />
          <span>{statusText}</span>
        </div>

        <div className="header-actions">
          <button
            className="header-icon-btn"
            onClick={onOpenLibrary}
            title="Saved Reports"
            aria-label="Saved Reports"
          >
            <LibraryIcon />
          </button>
          <button
            className="header-icon-btn"
            onClick={onOpenHelp}
            title="Keyboard shortcuts"
            aria-label="Keyboard shortcuts"
          >
            <HelpIcon />
          </button>
          <button
            className="header-icon-btn"
            onClick={onOpenSettings}
            title="Settings"
            aria-label="Settings"
          >
            <SettingsIcon />
          </button>
        </div>
      </div>
    </header>
  );
}
