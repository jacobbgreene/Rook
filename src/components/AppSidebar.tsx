// Collapsible Obsidian Blade workspace sidebar (228px expanded <-> 56px rail).
// Owns game-level actions (New Game, Import), top-level workspace views
// (Analysis Board, Game Report), live Saved Reports navigation, and app utilities.
import { useMemo, useState } from "react";
import type { SavedReportMeta } from "../gameAnalysis";
import type { LiveEngineState } from "../useLiveEngine";
import { formatReportTitle } from "../utils";
import {
  BoardIcon,
  HelpIcon,
  ImportIcon,
  LibraryIcon,
  PlusIcon,
  ReportIcon,
  RookMarkIcon,
  SearchIcon,
  SettingsIcon,
  SidebarCollapseIcon,
  SidebarExpandIcon,
} from "../icons";

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  isReportMode: boolean;
  hasReport: boolean;
  isReportLoading: boolean;
  canGenerateReport: boolean;
  moveCount: number;
  activeReportId: string | null;
  savedReports: SavedReportMeta[];
  engineStatus: LiveEngineState;
  isEnginePaused: boolean;
  isDesktopRuntime: boolean;
  currentDepth: number;
  onSelectBoard: () => void;
  onSelectReport: () => void;
  onNewGame: () => void;
  onOpenImport: () => void;
  onLoadReport: (id: string) => void;
  onOpenLibrary: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function AppSidebar({
  collapsed,
  onToggleCollapse,
  isReportMode,
  hasReport,
  isReportLoading,
  canGenerateReport,
  moveCount,
  activeReportId,
  savedReports,
  engineStatus,
  isEnginePaused,
  isDesktopRuntime,
  currentDepth,
  onSelectBoard,
  onSelectReport,
  onNewGame,
  onOpenImport,
  onLoadReport,
  onOpenLibrary,
  onOpenHelp,
  onOpenSettings,
}: AppSidebarProps) {
  const [filter, setFilter] = useState("");

  const filteredReports = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return savedReports;
    return savedReports.filter((r) =>
      [r.name, r.whitePlayer, r.blackPlayer, r.openingMoves, r.perspective, r.result]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [savedReports, filter]);

  const ledClass = !isDesktopRuntime
    ? ""
    : engineStatus === "error"
      ? "is-error"
      : isEnginePaused
        ? "is-paused"
        : engineStatus === "searching" || engineStatus === "ready"
          ? "is-live"
          : "";

  const statusLabel = !isDesktopRuntime
    ? "Preview mode"
    : engineStatus === "error"
      ? "Stockfish offline"
      : isEnginePaused
        ? "Stockfish paused"
        : engineStatus === "searching"
          ? currentDepth > 0
            ? `Stockfish · d${currentDepth}`
            : "Stockfish live"
          : engineStatus === "ready"
            ? "Stockfish ready"
            : "Stockfish idle";

  const reportDisabled = !hasReport && !isReportLoading && !canGenerateReport && !isReportMode;

  const reportTooltip = isReportLoading
    ? "Report analysis in progress"
    : hasReport
      ? "View Game Report"
      : canGenerateReport
        ? "Generate Game Report"
        : "Play or import moves to generate a report";

  const reportBadge = isReportLoading
    ? "Running"
    : hasReport
      ? "Open"
      : canGenerateReport
        ? "Generate"
        : null;

  return (
    <aside
      className={`blade-sidebar${collapsed ? " is-collapsed" : ""}`}
      aria-label="Primary navigation"
    >
      <div className="sidebar-header">
        <div className="sidebar-brand" title="Rook">
          <div className="spine-brand-mark">
            <RookMarkIcon />
          </div>
          {!collapsed && <span className="sidebar-wordmark">Rook</span>}
        </div>
        <button
          className="sidebar-toggle-btn"
          onClick={onToggleCollapse}
          title={collapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
        >
          {collapsed ? <SidebarExpandIcon /> : <SidebarCollapseIcon />}
        </button>
      </div>

      <div className="sidebar-actions">
        <button
          className="sidebar-action-btn"
          onClick={onNewGame}
          disabled={isReportLoading}
          title={isReportLoading ? "Cancel active report analysis first" : "Start a new game"}
          aria-label="New game"
        >
          <PlusIcon />
          {!collapsed && <span>New</span>}
        </button>
        <button
          className="sidebar-action-btn"
          onClick={onOpenImport}
          disabled={isReportLoading}
          title={isReportLoading ? "Cancel active report analysis first" : "Import PGN or FEN"}
          aria-label="Import PGN or FEN"
        >
          <ImportIcon />
          {!collapsed && <span>Import</span>}
        </button>
      </div>

      <nav className="sidebar-section" aria-label="Workspace views">
        {!collapsed && (
          <div className="sidebar-section-label">
            <span>Workspace</span>
          </div>
        )}
        <button
          className={`sidebar-nav-item${!isReportMode ? " is-active" : ""}`}
          onClick={onSelectBoard}
          title="Analysis Board"
          aria-current={!isReportMode ? "page" : undefined}
        >
          <span className="sidebar-nav-icon">
            <BoardIcon />
          </span>
          {!collapsed && (
            <>
              <span className="sidebar-nav-label">Analysis Board</span>
              {moveCount > 0 && (
                <span className="sidebar-nav-badge">
                  {Math.ceil(moveCount / 2)} mv
                </span>
              )}
            </>
          )}
        </button>

        <button
          className={`sidebar-nav-item${isReportMode ? " is-active" : ""}`}
          onClick={onSelectReport}
          disabled={reportDisabled}
          title={reportTooltip}
          aria-current={isReportMode ? "page" : undefined}
        >
          <span className="sidebar-nav-icon">
            <ReportIcon />
          </span>
          {!collapsed && (
            <>
              <span className="sidebar-nav-label">Game Report</span>
              {reportBadge && (
                <span
                  className={`sidebar-nav-badge${isReportLoading ? " is-pulsing" : ""}`}
                >
                  {reportBadge}
                </span>
              )}
            </>
          )}
          {collapsed && (hasReport || isReportLoading) && (
            <span className="sidebar-rail-dot" aria-hidden="true" />
          )}
        </button>
      </nav>

      {collapsed ? (
        <div className="sidebar-collapsed-library">
          <button
            className="sidebar-nav-item"
            onClick={onOpenLibrary}
            title={
              savedReports.length > 0
                ? `Saved Reports (${savedReports.length})`
                : "Saved Reports"
            }
            aria-label="Saved Reports"
          >
            <span className="sidebar-nav-icon">
              <LibraryIcon />
            </span>
          </button>
        </div>
      ) : (
        <div className="sidebar-library">
          <div className="sidebar-section-label">
            <span>
              Saved Reports{savedReports.length > 0 ? ` (${savedReports.length})` : ""}
            </span>
            <button
              className="sidebar-manage-btn"
              onClick={onOpenLibrary}
              title="Search, sort, rename, or delete saved reports"
            >
              Manage
            </button>
          </div>

          {savedReports.length >= 4 && (
            <div className="sidebar-search-wrap">
              <SearchIcon />
              <input
                type="text"
                className="sidebar-search-input"
                placeholder="Filter games..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter saved reports"
              />
            </div>
          )}

          <div className="sidebar-reports-list">
            {savedReports.length === 0 ? (
              <div className="sidebar-reports-empty">
                No saved reports yet. Analyze a game to build your library.
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="sidebar-reports-empty">
                No matches for &ldquo;{filter}&rdquo;.
              </div>
            ) : (
              filteredReports.map((report) => {
                const title = formatReportTitle(report);
                const isActive = isReportMode && activeReportId === report.id;
                return (
                  <button
                    key={report.id}
                    className={`sidebar-report-item${isActive ? " is-active" : ""}`}
                    onClick={() => onLoadReport(report.id)}
                    disabled={isReportLoading}
                    title={`${title}${report.openingMoves ? ` · ${report.openingMoves}` : ""}`}
                  >
                    <div className="sidebar-report-top">
                      <span className="sidebar-report-title">{title}</span>
                      {report.result && report.result !== "unknown" && (
                        <span
                          className={`result-badge sidebar-result-badge result-${report.result}`}
                        >
                          {report.result === "win"
                            ? "W"
                            : report.result === "loss"
                              ? "L"
                              : "D"}
                        </span>
                      )}
                    </div>
                    <div className="sidebar-report-meta">
                      <span>{report.perspective === "white" ? "White" : "Black"}</span>
                      <span>·</span>
                      <span>
                        {Math.ceil(report.moveCount / 2)}{" "}
                        {Math.ceil(report.moveCount / 2) === 1 ? "move" : "moves"}
                      </span>
                      {formatShortDate(report.createdAt) && (
                        <>
                          <span>·</span>
                          <span>{formatShortDate(report.createdAt)}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      <div className="sidebar-footer">
        <div
          className={`sidebar-engine-status ${ledClass}`}
          title={statusLabel}
          aria-label={statusLabel}
        >
          <span className="spine-led-dot" />
          {!collapsed ? (
            <span className="sidebar-engine-label">{statusLabel}</span>
          ) : (
            currentDepth > 0 &&
            engineStatus === "searching" &&
            !isEnginePaused && (
              <span className="spine-depth-tag">d{currentDepth}</span>
            )
          )}
        </div>

        <div className="sidebar-utilities">
          {!collapsed && (
            <button
              className="sidebar-util-btn sidebar-mobile-library"
              onClick={onOpenLibrary}
              title="Saved Reports"
              aria-label="Saved Reports"
            >
              <LibraryIcon />
              <span>Saved</span>
            </button>
          )}
          <button
            className="sidebar-util-btn"
            onClick={onOpenHelp}
            title="Keyboard shortcuts"
            aria-label="Keyboard shortcuts"
          >
            <HelpIcon />
            {!collapsed && <span>Shortcuts</span>}
          </button>
          <button
            className="sidebar-util-btn"
            onClick={onOpenSettings}
            title="Settings"
            aria-label="Settings"
          >
            <SettingsIcon />
            {!collapsed && <span>Settings</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
