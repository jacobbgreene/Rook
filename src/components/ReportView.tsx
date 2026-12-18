// Dedicated report mode: board + eval bar + toolbar + interactive EvalGraph
// on the left; moment summary/filters, collapsible Coach Summary, and
// annotated move browser with inline critical-moment cards on the right.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ChessMarkdown } from "./ChessMarkdown";
import { animate, stagger } from "animejs";
import {
  moveInfoAt,
  type AnalysisPhase,
  type CriticalMomentWithExplanation,
  type GameAnalysisReport,
  type PositionEval,
} from "../gameAnalysis";
import { stripLatex } from "../utils";
import { bouncy, PopIn } from "../animate";
import { BoardSection } from "./BoardSection";
import { EvalGraph } from "./EvalGraph";
import {
  AnalysisProgressCard,
  type ClassifiedMomentPreview,
} from "./AnalysisProgressCard";
import type { BoardArrow } from "../chessHelpers";
import type { PromotionPiece } from "./PromotionPicker";
import { ChevronDownIcon } from "../icons";

type Moment = CriticalMomentWithExplanation;

const CATEGORY_LABEL: Record<string, string> = {
  turning_point: "Turning Point",
  great_move: "Great Move",
  brilliant: "Brilliant!",
  trap: "Trap!",
  capitalized: "Capitalized!",
  critical: "Critical",
  golden_opportunity: "Golden Opportunity",
  opportunity: "Opportunity",
  blunder: "Blunder",
  mistake: "Mistake",
  inaccuracy: "Inaccuracy",
};

const CATEGORY_ORDER = [
  "brilliant",
  "trap",
  "critical",
  "capitalized",
  "great_move",
  "opportunity",
  "golden_opportunity",
  "turning_point",
  "inaccuracy",
  "mistake",
  "blunder",
];

function categoryLabel(category: string): string {
  return (
    CATEGORY_LABEL[category] ??
    category.charAt(0).toUpperCase() + category.slice(1)
  );
}

function chipStyle(category: string): {
  chipBg: string;
  chipColor: string;
  chipBorder: string;
} {
  switch (category) {
    case "blunder":
      return {
        chipBg: "rgba(255, 80, 80, 0.15)",
        chipColor: "#ff6b6b",
        chipBorder: "1px solid rgba(255, 80, 80, 0.3)",
      };
    case "mistake":
      return {
        chipBg: "rgba(255, 165, 0, 0.12)",
        chipColor: "#ffb067",
        chipBorder: "1px solid rgba(255, 165, 0, 0.3)",
      };
    case "inaccuracy":
      return {
        chipBg: "rgba(255, 220, 80, 0.1)",
        chipColor: "#e8d44d",
        chipBorder: "1px solid rgba(255, 220, 80, 0.25)",
      };
    case "turning_point":
      return {
        chipBg: "rgba(80, 180, 255, 0.12)",
        chipColor: "#6bc5ff",
        chipBorder: "1px solid rgba(80, 180, 255, 0.3)",
      };
    case "great_move":
    case "capitalized":
      return {
        chipBg: "rgba(74, 222, 128, 0.15)",
        chipColor: "#4ade80",
        chipBorder: "1px solid rgba(74, 222, 128, 0.3)",
      };
    case "brilliant":
      return {
        chipBg: "rgba(251, 191, 36, 0.15)",
        chipColor: "#fbbf24",
        chipBorder: "1px solid rgba(251, 191, 36, 0.3)",
      };
    case "trap":
    case "golden_opportunity":
      return {
        chipBg: "rgba(244, 114, 182, 0.15)",
        chipColor: "#f472b6",
        chipBorder: "1px solid rgba(244, 114, 182, 0.3)",
      };
    case "critical":
      return {
        chipBg: "rgba(34, 211, 238, 0.15)",
        chipColor: "#22d3ee",
        chipBorder: "1px solid rgba(34, 211, 238, 0.3)",
      };
    case "opportunity":
      return {
        chipBg: "rgba(196, 181, 253, 0.15)",
        chipColor: "#c4b5fd",
        chipBorder: "1px solid rgba(196, 181, 253, 0.35)",
      };
    default:
      return { chipBg: "transparent", chipColor: "#ddd", chipBorder: "none" };
  }
}

function evalChipColor(m: Moment): string | undefined {
  switch (m.category) {
    case "great_move":
    case "capitalized":
      return "#4ade80";
    case "brilliant":
      return "#fbbf24";
    case "trap":
    case "golden_opportunity":
      return "#f472b6";
    case "critical":
      return "#22d3ee";
    case "opportunity":
      return "#c4b5fd";
    default:
      return undefined;
  }
}

function evalChipText(m: Moment): string {
  if (m.category === "brilliant") return "!!";
  if (m.category === "trap") {
    return (m.refutationEval ?? 0) >= 50
      ? "mate"
      : `+${((m.refutationEval ?? 0) - (m.side === "white" ? m.evalAfter : -m.evalAfter)).toFixed(1)}`;
  }
  if (m.category === "critical") return "!";
  if (m.category === "capitalized") return `+${m.evalDrop.toFixed(1)}`;
  if (m.category === "great_move") return `+${(-m.evalDrop).toFixed(1)}`;
  if (m.category === "opportunity" || m.category === "golden_opportunity")
    return `+${m.evalDrop.toFixed(1)}`;
  return `-${m.evalDrop.toFixed(1)}`;
}

interface ReportViewProps {
  // Board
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
  // Eval bar
  evaluation: string;
  sideToMove: "w" | "b";
  isCheckmate: boolean;
  // Navigation
  currentMoveIndex: number;
  historyLength: number;
  onStart: () => void;
  onBack: () => void;
  onForward: () => void;
  onEnd: () => void;
  onFlip: () => void;
  onCopyFen?: () => Promise<boolean> | boolean;
  onCopyPgn?: () => Promise<boolean> | boolean;
  // Header
  title: string;
  perspective: "white" | "black";
  result?: string;
  whitePlayer?: string | null;
  blackPlayer?: string | null;
  onExitToGame: () => void;
  onCloseReport: () => void;
  onRegenerate: () => void;
  onCancelAnalysis: () => void;
  // Report data
  isLoading: boolean;
  useLc0: boolean;
  analysisProgress: AnalysisPhase | null;
  classifiedMoments: ClassifiedMomentPreview[];
  report: GameAnalysisReport | null;
  reportError?: string | null;
  reportEvaluations: PositionEval[] | null;
  reportPerspective: "white" | "black";
  // Move list interaction
  mainLineHistory: string[] | null;
  mainLineSanMoves: string[] | null;
  gameHistory: string[];
  gameSanList: string[];
  isExploringVariation: boolean;
  onNavigateToMainLineMove: (historyIndex: number) => void;
  onPlayBestLine: (fen: string, sanMoves: string[], targetIndex: number) => void;
  onBackToMainLine: () => void;
}

export function ReportView(props: ReportViewProps) {
  const {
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
    currentMoveIndex,
    historyLength,
    onStart,
    onBack,
    onForward,
    onEnd,
    onFlip,
    onCopyFen,
    onCopyPgn,
    title,
    perspective,
    result,
    whitePlayer,
    blackPlayer,
    onExitToGame,
    onCloseReport,
    onRegenerate,
    onCancelAnalysis,
    isLoading,
    useLc0,
    analysisProgress,
    classifiedMoments,
    report,
    reportError,
    reportEvaluations,
    reportPerspective,
    mainLineHistory,
    mainLineSanMoves,
    gameHistory,
    gameSanList,
    isExploringVariation,
    onNavigateToMainLineMove,
    onPlayBestLine,
    onBackToMainLine,
  } = props;

  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [summaryCollapsed, setSummaryCollapsed] = useState(false);

  // Reset filter when loading a new report
  useEffect(() => {
    setCategoryFilter(null);
    setSummaryCollapsed(false);
  }, [report]);

  // Keep the active move scrolled into view while navigating.
  useEffect(() => {
    const el = document.querySelector('[data-current-move="true"]');
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [currentMoveIndex]);

  // Bouncy entrance: summary card first, then moment cards stagger in.
  useLayoutEffect(() => {
    if (!report) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animate(".report-summary-card", {
      opacity: [0, 1],
      y: [10, 0],
      ease: bouncy(),
    });
    animate(".cm-inline", {
      opacity: [0, 1],
      y: [10, 0],
      scale: [0.985, 1],
      ease: bouncy(0.25, 450),
      delay: stagger(50),
    });
  }, [report]);

  const navigateRef = useRef(onNavigateToMainLineMove);
  navigateRef.current = onNavigateToMainLineMove;

  const playBestLineRef = useRef(onPlayBestLine);
  playBestLineRef.current = onPlayBestLine;

  const sanMovesRef = useRef<string[]>([]);
  sanMovesRef.current = mainLineSanMoves || gameSanList;

  const normSan = (s: string) => s.replace(/[+#?!]+$/, "").replace(/0/g, "O");

  const findMomentForSan = (san: string) => {
    const target = normSan(san);
    return report?.criticalMoments.find(
      (m) =>
        (m.bestMoveSan && normSan(m.bestMoveSan) === target) ||
        (m.baitMoveSan && normSan(m.baitMoveSan) === target) ||
        m.bestLine?.some((s) => normSan(s) === target) ||
        m.refutationLine?.some((s) => normSan(s) === target),
    );
  };

  const navigateToSan = (san: string) => {
    const target = normSan(san);
    const idx = sanMovesRef.current.findIndex((s) => normSan(s) === target);
    if (idx >= 0) {
      navigateRef.current(idx + 1);
      return;
    }
    const moment = findMomentForSan(san);
    if (moment) {
      const lineIdx =
        moment.bestLine?.findIndex((s) => normSan(s) === target) ?? -1;
      if (lineIdx >= 0) {
        playBestLineRef.current(moment.fen, moment.bestLine, lineIdx);
        return;
      }
      const fi = gameHistory.indexOf(moment.fen);
      if (fi >= 0) navigateRef.current(fi);
    }
  };

  const canNavigateSan = (san: string) => {
    const target = normSan(san);
    return (
      sanMovesRef.current.some((s) => normSan(s) === target) ||
      !!findMomentForSan(san)
    );
  };

  // Player-visible moments + category counts + ply index lookup for Prev/Next jump
  const { visibleMoments, categoryCounts, navigableMomentPlies } = useMemo(() => {
    if (!report) {
      return {
        visibleMoments: [] as Moment[],
        categoryCounts: [] as { category: string; count: number }[],
        navigableMomentPlies: [] as number[],
      };
    }

    const relevant = report.criticalMoments.filter(
      (m) =>
        m.side === reportPerspective ||
        m.category === "opportunity" ||
        m.category === "golden_opportunity",
    );

    const countsMap = new Map<string, number>();
    for (const m of relevant) {
      countsMap.set(m.category, (countsMap.get(m.category) ?? 0) + 1);
    }
    const orderedCounts = Array.from(countsMap.entries())
      .sort(
        (a, b) =>
          (CATEGORY_ORDER.indexOf(a[0]) === -1 ? 99 : CATEGORY_ORDER.indexOf(a[0])) -
          (CATEGORY_ORDER.indexOf(b[0]) === -1 ? 99 : CATEGORY_ORDER.indexOf(b[0])),
      )
      .map(([category, count]) => ({ category, count }));

    const fens = mainLineHistory || gameHistory;
    const sans = mainLineSanMoves || gameSanList;
    const filtered = categoryFilter
      ? relevant.filter((m) => m.category === categoryFilter)
      : relevant;

    const plies: number[] = [];
    for (let i = 0; i < sans.length; i++) {
      const info = moveInfoAt(fens, i);
      if (
        filtered.some(
          (m) => m.moveNumber === info.moveNumber && m.side === info.side,
        )
      ) {
        plies.push(i + 1);
      }
    }

    return {
      visibleMoments: relevant,
      categoryCounts: orderedCounts,
      navigableMomentPlies: plies,
    };
  }, [
    report,
    reportPerspective,
    categoryFilter,
    mainLineHistory,
    gameHistory,
    mainLineSanMoves,
    gameSanList,
  ]);

  const jumpToMoment = (direction: "prev" | "next") => {
    if (navigableMomentPlies.length === 0) return;
    if (direction === "next") {
      const next =
        navigableMomentPlies.find((p) => p > currentMoveIndex) ??
        navigableMomentPlies[0];
      onNavigateToMainLineMove(next);
    } else {
      const prev =
        [...navigableMomentPlies].reverse().find((p) => p < currentMoveIndex) ??
        navigableMomentPlies[navigableMomentPlies.length - 1];
      onNavigateToMainLineMove(prev);
    }
  };

  // Moment toasts while Coach explains each moment
  const llmFen =
    isLoading && analysisProgress?.phase === "llm"
      ? analysisProgress.fen
      : undefined;
  const activeToast = llmFen
    ? classifiedMoments.find((m) => m.fen === llmFen)
    : null;

  const movesContent = useMemo(() => {
    if (!report) return null;
    const sanMoves = mainLineSanMoves || gameSanList;
    if (sanMoves.length === 0) return null;

    const momentMap = new Map<string, Moment>();
    for (const m of report.criticalMoments) {
      momentMap.set(`${m.moveNumber}-${m.side}`, m);
    }
    const fens = mainLineHistory || gameHistory;
    const fenIndex = new Map<string, number>();
    gameHistory.forEach((f, idx) => fenIndex.set(f, idx));

    const elements: React.ReactNode[] = [];
    let currentRow: React.ReactNode[] = [];
    let movesInRow = 0;
    let needsContinuation = false;

    const flushRow = (key: string) => {
      if (currentRow.length > 0) {
        elements.push(
          <div key={key} className="report-move-row">
            {currentRow}
          </div>,
        );
        currentRow = [];
        movesInRow = 0;
      }
    };

    for (let i = 0; i < sanMoves.length; i++) {
      const { moveNumber, side } = moveInfoAt(fens, i);
      const isWhite = side === "white";
      const historyIndex = i + 1;
      const moment = momentMap.get(`${moveNumber}-${side}`);
      const isPlayerMoment = moment && moment.side === reportPerspective;
      const isOpportunity =
        moment &&
        moment.side !== reportPerspective &&
        (moment.category === "opportunity" ||
          moment.category === "golden_opportunity");
      const matchesFilter =
        !categoryFilter || (moment && moment.category === categoryFilter);
      const isCurrentMove =
        !isExploringVariation && currentMoveIndex === historyIndex;

      if (isWhite && movesInRow >= 3) {
        flushRow(`row-before-${i}`);
      }

      if (isWhite) {
        currentRow.push(
          <span key={`num-${i}`} className="moves-panel-num">
            {moveNumber}.
          </span>,
        );
      } else if (i === 0) {
        currentRow.push(
          <span key={`num-${i}`} className="moves-panel-num">
            {moveNumber}...
          </span>,
        );
      } else if (needsContinuation) {
        currentRow.push(
          <span key={`cont-${i}`} className="moves-panel-num">
            {moveNumber}...
          </span>,
        );
        needsContinuation = false;
      }

      let chipBg = "transparent";
      let chipColor = "#d8deea";
      let chipBorder = "1px solid transparent";
      if (!isCurrentMove && (isPlayerMoment || isOpportunity) && moment) {
        ({ chipBg, chipColor, chipBorder } = chipStyle(moment.category));
      }

      currentRow.push(
        <button
          key={`move-${i}`}
          className={`report-move-chip${isCurrentMove ? " is-current" : ""}`}
          onClick={() => navigateRef.current(historyIndex)}
          data-current-move={isCurrentMove ? "true" : undefined}
          style={
            isCurrentMove
              ? undefined
              : {
                  backgroundColor: chipBg,
                  color: chipColor,
                  border: chipBorder,
                }
          }
        >
          {sanMoves[i]}
        </button>,
      );

      if (!isWhite) movesInRow++;

      if ((isPlayerMoment || isOpportunity) && moment && matchesFilter) {
        flushRow(`row-before-card-${i}`);
        const fenIdx = fenIndex.get(moment.fen) ?? -1;
        const activeBestLineIdx =
          fenIdx >= 0 && isExploringVariation
            ? currentMoveIndex - fenIdx - 1
            : -1;
        elements.push(
          <div
            key={`card-${i}`}
            className="critical-moment-card cm-inline"
            onClick={() => navigateRef.current(historyIndex)}
          >
            <div className="cm-header">
              <span className={`category-badge badge-${moment.category}`}>
                {categoryLabel(moment.category)}
              </span>
              <span className="cm-move-info">
                Move {moment.moveNumber}: <strong>{moment.moveSan}</strong>
              </span>
              <span
                className="cm-eval-drop"
                style={
                  evalChipColor(moment)
                    ? { color: evalChipColor(moment) }
                    : undefined
                }
              >
                {evalChipText(moment)}
              </span>
            </div>
            {moment.category !== "great_move" &&
              moment.category !== "critical" &&
              moment.category !== "brilliant" &&
              moment.bestLine.length > 0 &&
              (moment.category === "opportunity" ||
                moment.category === "golden_opportunity" ||
                moment.category === "trap" ||
                moment.category === "capitalized" ||
                moment.side === reportPerspective) && (
                <div
                  className="cm-best-line"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span>
                    {moment.baitMoveSan ? (
                      <>
                        If <strong>{moment.baitMoveSan}</strong>??
                      </>
                    ) : moment.category === "opportunity" ||
                      moment.category === "golden_opportunity" ? (
                      "Best response:"
                    ) : moment.category === "capitalized" ? (
                      "Punishment:"
                    ) : (
                      "Best:"
                    )}
                  </span>
                  {moment.bestLine.map((san, idx) => (
                    <span key={idx} style={{ display: "contents" }}>
                      {idx > 0 && <span className="best-line-arrow">→</span>}
                      <button
                        className={`best-line-move${idx === activeBestLineIdx ? " best-line-active" : ""}`}
                        onClick={() =>
                          playBestLineRef.current(
                            moment.fen,
                            moment.bestLine,
                            idx,
                          )
                        }
                      >
                        {san}
                      </button>
                    </span>
                  ))}
                </div>
              )}
            <div className="cm-explanation">
              <ChessMarkdown
                onMoveClick={navigateToSan}
                canNavigate={canNavigateSan}
              >
                {stripLatex(moment.llmExplanation)}
              </ChessMarkdown>
            </div>
          </div>,
        );
        needsContinuation = isWhite;
      }
    }

    flushRow("row-final");

    return <div className="report-moves-container">{elements}</div>;
  }, [
    report,
    mainLineSanMoves,
    gameSanList,
    mainLineHistory,
    gameHistory,
    currentMoveIndex,
    isExploringVariation,
    reportPerspective,
    categoryFilter,
  ]);

  return (
    <>
      <section className="blade-stage is-report-mode">
        <PopIn className="report-stage-bar">
          <button className="blade-step-btn report-back-btn" onClick={onExitToGame}>
            ← Board
          </button>
          <div className="report-header-title" title={title}>
            {whitePlayer || blackPlayer ? (
              <>
                <span
                  className={
                    perspective === "white" ? "report-player-you" : undefined
                  }
                >
                  {whitePlayer ?? "White"}
                </span>
                <span className="report-player-dash"> – </span>
                <span
                  className={
                    perspective === "black" ? "report-player-you" : undefined
                  }
                >
                  {blackPlayer ?? "Black"}
                </span>
              </>
            ) : (
              title
            )}
          </div>
          <span className={`perspective-badge perspective-${perspective}`}>
            {perspective}
          </span>
          {result && result !== "unknown" && (
            <span className={`result-badge result-${result}`}>
              {result === "win" ? "W" : result === "loss" ? "L" : "D"}
            </span>
          )}
          <button
            className="blade-slash-btn"
            onClick={onRegenerate}
            disabled={isLoading}
            title="Re-run analysis with current settings"
          >
            Regenerate
          </button>
          <button
            className="api-key-modal-close"
            onClick={onCloseReport}
            title="Close report"
            aria-label="Close report"
          >
            ✕
          </button>
        </PopIn>

        <div className="board-toast-wrap">
          {activeToast && (
            <div key={activeToast.fen} className="moment-toast">
              <span className={`category-badge badge-${activeToast.category}`}>
                {categoryLabel(activeToast.category)}
              </span>
              <span className="moment-toast-move">
                {activeToast.moveNumber}. {activeToast.moveSan}
              </span>
            </div>
          )}

          <BoardSection
            fen={fen}
            boardOrientation={boardOrientation}
            arrows={currentMoveIndex === 0 ? [] : arrows}
            squareStyles={squareStyles}
            onPieceDrop={onPieceDrop}
            onSquareClick={onSquareClick}
            pendingPromotion={pendingPromotion}
            onSelectPromotion={onSelectPromotion}
            onCancelPromotion={onCancelPromotion}
            statusBadge={isLoading ? null : statusBadge}
            evaluation={evaluation}
            sideToMove={sideToMove}
            isCheckmate={isCheckmate}
            hasGame={currentMoveIndex > 0}
            canNavigateBack={currentMoveIndex > 0}
            canNavigateForward={currentMoveIndex < historyLength - 1}
            onStart={onStart}
            onBack={onBack}
            onForward={onForward}
            onEnd={onEnd}
            onFlip={onFlip}
            onCopyFen={onCopyFen}
            onCopyPgn={onCopyPgn}
            hasMoves={(mainLineSanMoves || gameSanList).length > 0}
          >
            {isExploringVariation && (
              <PopIn className="back-to-main-btn" onClick={onBackToMainLine}>
                ← Back to main line
              </PopIn>
            )}
            {!isLoading && report && reportEvaluations && (
              <EvalGraph
                evaluations={reportEvaluations}
                fens={mainLineHistory || gameHistory}
                sanMoves={mainLineSanMoves || gameSanList}
                moments={visibleMoments}
                currentMoveIndex={currentMoveIndex}
                perspective={reportPerspective}
                onSelectPly={onNavigateToMainLineMove}
              />
            )}
          </BoardSection>
        </div>
      </section>

      <aside className="blade-dock">
        <div className="blade-section-divider">
          <span>
            {isLoading
              ? "Analysis progress"
              : reportError
                ? "Analysis status"
                : "Critical moments"}
          </span>
          <div className="blade-divider-line" />
        </div>

        {isLoading && analysisProgress ? (
          <AnalysisProgressCard
            progress={analysisProgress}
            useLc0={useLc0}
            classifiedMoments={classifiedMoments}
            onCancel={onCancelAnalysis}
          />
        ) : reportError ? (
          <div className="report-error-card" role="alert">
            <span className="report-error-title">Analysis failed</span>
            <p className="report-error-message">{reportError}</p>
            <div className="report-error-actions">
              <button
                className="action-button action-button-primary"
                onClick={onRegenerate}
              >
                Retry
              </button>
              <button className="action-button" onClick={onExitToGame}>
                ← Back to game
              </button>
            </div>
          </div>
        ) : report ? (
          <>
            <div className="moment-summary-bar">
              <div className="moment-filter-pills">
                <button
                  className={`moment-filter-pill${categoryFilter === null ? " is-active" : ""}`}
                  onClick={() => setCategoryFilter(null)}
                >
                  <span>All</span>
                  <span className="moment-filter-count">
                    {visibleMoments.length}
                  </span>
                </button>
                {categoryCounts.map(({ category, count }) => (
                  <button
                    key={category}
                    className={`moment-filter-pill${categoryFilter === category ? " is-active" : ""}`}
                    onClick={() =>
                      setCategoryFilter((prev) =>
                        prev === category ? null : category,
                      )
                    }
                  >
                    <span>{categoryLabel(category)}</span>
                    <span className="moment-filter-count">{count}</span>
                  </button>
                ))}
              </div>

              {navigableMomentPlies.length > 0 && (
                <div className="moment-nav-btns">
                  <button
                    className="moment-nav-btn"
                    onClick={() => jumpToMoment("prev")}
                    title="Previous critical moment"
                  >
                    ◀
                  </button>
                  <button
                    className="moment-nav-btn"
                    onClick={() => jumpToMoment("next")}
                    title="Next critical moment"
                  >
                    ▶
                  </button>
                </div>
              )}
            </div>

            <div className="report-scroll-pane">
              {report.thematicSummary && (
                <div className="report-summary-card">
                  <button
                    className={`summary-pane-toggle${summaryCollapsed ? " is-collapsed" : ""}`}
                    onClick={() => setSummaryCollapsed((c) => !c)}
                    aria-expanded={!summaryCollapsed}
                  >
                    <span>Coach summary</span>
                    <span
                      className={`summary-chevron${summaryCollapsed ? " is-collapsed" : ""}`}
                    >
                      <ChevronDownIcon />
                    </span>
                  </button>
                  {!summaryCollapsed && (
                    <ChessMarkdown
                      onMoveClick={navigateToSan}
                      canNavigate={canNavigateSan}
                    >
                      {stripLatex(report.thematicSummary)}
                    </ChessMarkdown>
                  )}
                </div>
              )}

              {movesContent}

              {visibleMoments.length === 0 && (
                <div className="report-empty-note">
                  No critical moments detected for your play — solid game!
                </div>
              )}
            </div>
          </>
        ) : null}
      </aside>
    </>
  );
}
