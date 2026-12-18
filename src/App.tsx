import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Chess, type Square } from "chess.js";
import { invoke } from "@tauri-apps/api/core";
import {
  runFullAnalysis,
  GameAnalysisReport,
  AnalysisPhase,
  SavedReport,
  SavedReportMeta,
  computeGameHash,
  determineGameResult,
  ANALYSIS_CANCELLED,
  moveInfoAt,
  PositionEval,
} from "./gameAnalysis";
import {
  EMPTY_ARROWS,
  buildExportPgn,
  buildPgn,
  buildVariationEvals,
  computeBestMoveArrows,
  computeSquareStyles,
  getGameStatusBadge,
  isPromotionMove,
  positionEvalToThoughts,
  reconstructSansFromHistory,
  type BoardArrow,
} from "./chessHelpers";
import { useLiveEngine, type EngineThought } from "./useLiveEngine";
import { isTauriRuntime } from "./utils";
import { SetupWizard } from "./SetupWizard";
import { CoachIcon, EngineIcon } from "./icons";
import { AppSidebar } from "./components/AppSidebar";
import { BoardSection } from "./components/BoardSection";
import { ExplorerPane } from "./components/ExplorerPane";
import { CoachPane, type CoachMessage } from "./components/CoachPane";
import { MovesPanel } from "./components/MovesPanel";
import { ImportModal } from "./components/ImportModal";
import {
  SettingsModal,
  type ApiKeyStatus,
  type AppConfig,
  type ReportSettings,
} from "./components/SettingsModal";
import { ReportSetupModal } from "./components/ReportSetupModal";
import { SavedReportsModal } from "./components/SavedReportsModal";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { ReportView } from "./components/ReportView";
import type { PromotionPiece } from "./components/PromotionPicker";
import type { ClassifiedMomentPreview } from "./components/AnalysisProgressCard";
import "./App.css";

async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function App() {
  const [game, setGame] = useState(() => new Chess());
  const [gameHistory, setGameHistory] = useState<string[]>(() => [
    new Chess().fen(),
  ]);
  const [gameSanList, setGameSanList] = useState<string[]>([]);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [boardOrientation, setBoardOrientation] = useState<"white" | "black">(
    "white",
  );
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    side: "w" | "b";
  } | null>(null);
  const [showArrows, setShowArrows] = useState(true);
  const [engineBannerDismissed, setEngineBannerDismissed] = useState(false);

  const {
    engineThoughts,
    evaluation,
    currentDepth,
    engineStatus,
    engineError,
    isPaused,
    startAnalysis,
    stopAnalysis,
    togglePause,
    restartEngine,
    newGame: resetEngine,
    injectEval,
  } = useLiveEngine();

  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([]);
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "strategize" | "analysis" | "report"
  >("analysis");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("rook:sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("rook:sidebar-collapsed", String(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  // Modal visibility
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus | null>(null);

  // Post-game report state
  const [postGameReport, setPostGameReport] =
    useState<GameAnalysisReport | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportEvaluations, setReportEvaluationsState] = useState<
    PositionEval[] | null
  >(null);
  const [isPostGameLoading, setIsPostGameLoading] = useState(false);
  const [classifiedMoments, setClassifiedMoments] = useState<
    ClassifiedMomentPreview[]
  >([]);
  const [analysisProgress, setAnalysisProgress] =
    useState<AnalysisPhase | null>(null);
  const [showReportSetup, setShowReportSetup] = useState(false);
  const [reportPerspective, setReportPerspective] = useState<"white" | "black">(
    "white",
  );
  const [includeGreatMoves, setIncludeGreatMoves] = useState(false);
  const [analysisDepth, setAnalysisDepth] = useState<number>(12);
  const [mainLineHistory, setMainLineHistory] = useState<string[] | null>(null);
  const [useLc0, setUseLc0] = useState(false);
  const [detailedReport, setDetailedReport] = useState(true);
  const [includeOpportunities, setIncludeOpportunities] = useState(false);
  const [pgnResult, setPgnResult] = useState<string | undefined>(undefined);
  const [playerNames, setPlayerNames] = useState<{
    white?: string;
    black?: string;
  }>({});
  const [pgnTermination, setPgnTermination] = useState<string | undefined>(
    undefined,
  );

  // Refs synced eagerly before React re-renders to avoid stale closures in async gaps
  const reportEvalsRef = useRef<PositionEval[] | null>(null);
  const mainLineRef = useRef<string[] | null>(null);
  const mainLineSansRef = useRef<string[] | null>(null);
  const mainLineIndexRef = useRef<Map<string, number> | null>(null);
  const activeTabRef = useRef<string>("analysis");
  const lastInspectorTabRef = useRef<"analysis" | "strategize">("analysis");
  const variationEvalsRef = useRef(
    new Map<string, { score: string; thoughts: Record<number, EngineThought> }>(),
  );
  const variationReturnIdxRef = useRef<number | null>(null);
  const reportGenRef = useRef(0);
  const analysisCancelledRef = useRef(false);

  const setReportEvaluations = (v: PositionEval[] | null) => {
    reportEvalsRef.current = v;
    setReportEvaluationsState(v);
  };

  const setMainLineHistoryTracked = (
    v: string[] | null,
    sans?: string[] | null,
  ) => {
    mainLineRef.current = v;
    mainLineSansRef.current = sans ?? null;
    if (v) {
      const map = new Map<string, number>();
      for (let i = 0; i < v.length; i++) map.set(v[i], i);
      mainLineIndexRef.current = map;
    } else {
      mainLineIndexRef.current = null;
    }
    setMainLineHistory(v);
  };

  const setActiveTabTracked = (v: "strategize" | "analysis" | "report") => {
    if (v === "analysis" || v === "strategize") {
      lastInspectorTabRef.current = v;
    }
    activeTabRef.current = v;
    setActiveTab(v);
  };

  // App config & saved reports
  const [appConfig, setAppConfig] = useState<AppConfig | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [savedReportId, setSavedReportId] = useState<string | null>(null);
  const [savedReportMeta, setSavedReportMeta] =
    useState<SavedReportMeta | null>(null);
  const [showSavedReportsModal, setShowSavedReportsModal] = useState(false);
  const [savedReportsList, setSavedReportsList] = useState<SavedReportMeta[]>(
    [],
  );

  const loadApiKeys = async () => {
    try {
      const status = await invoke<ApiKeyStatus>("get_api_keys");
      setApiKeyStatus(status);
    } catch {
      // Outside Tauri runtime (e.g. Vite browser preview)
    }
  };

  const handleSaveKey = async (provider: string, key: string) => {
    try {
      await invoke("save_api_key", { provider, key });
      await loadApiKeys();
    } catch (e) {
      console.error("Failed to save key:", e);
    }
  };

  const handleRemoveKey = async (provider: string) => {
    try {
      await invoke("remove_api_key", { provider });
      await loadApiKeys();
    } catch (e) {
      console.error("Failed to remove key:", e);
    }
  };

  const handleSelectModel = async (model: string) => {
    try {
      await invoke("set_analysis_model", { model });
      await loadApiKeys();
    } catch (e) {
      console.error("Failed to set analysis model:", e);
    }
  };

  const handleToggleEngineMode = async () => {
    try {
      await invoke("set_engine_mode", {
        mode:
          appConfig?.engineMode === "hybrid" ? "stockfish_only" : "hybrid",
      });
      const config = await invoke<AppConfig>("get_app_config");
      setAppConfig(config);
    } catch (e) {
      console.error("Failed to switch engine mode:", e);
    }
  };

  const reportSettings: ReportSettings = {
    analysisDepth,
    includeGreatMoves,
    detailedReport,
    useLc0,
    includeOpportunities,
  };

  const updateReportSettings = (s: ReportSettings) => {
    setAnalysisDepth(s.analysisDepth);
    setIncludeGreatMoves(s.includeGreatMoves);
    setDetailedReport(s.detailedReport);
    setUseLc0(s.useLc0);
    setIncludeOpportunities(s.includeOpportunities);
    invoke("save_report_settings", {
      analysisDepth: s.analysisDepth,
      includeGreatMoves: s.includeGreatMoves,
      detailedReport: s.detailedReport,
      useLc0: s.useLc0,
      includeOpportunities: s.includeOpportunities,
    }).catch(() => {});
  };

  const refreshSavedReports = useCallback(async () => {
    try {
      const reports = await invoke<SavedReportMeta[]>("list_reports");
      setSavedReportsList(reports);
    } catch {
      setSavedReportsList([]);
    }
  }, []);

  useEffect(() => {
    loadApiKeys();
    refreshSavedReports();
    invoke<AppConfig>("get_app_config")
      .then((config) => {
        setAppConfig(config);
        setConfigLoaded(true);
        if (config.analysisDepth) setAnalysisDepth(config.analysisDepth);
        setIncludeGreatMoves(config.includeGreatMoves ?? false);
        setDetailedReport(config.detailedReport ?? true);
        setUseLc0(config.useLc0 ?? false);
        setIncludeOpportunities(config.includeOpportunities ?? false);
      })
      .catch(() => setConfigLoaded(true));
  }, [refreshSavedReports]);

  // Re-open the Stockfish banner if a fresh engine error occurs
  useEffect(() => {
    if (engineStatus === "error") {
      setEngineBannerDismissed(false);
    }
  }, [engineStatus]);

  // Auto-detect saved report for current game (backed by in-memory index in Rust)
  useEffect(() => {
    if (gameHistory.length <= 1) {
      setSavedReportMeta(null);
      return;
    }
    const hash = computeGameHash(gameHistory);
    invoke<SavedReportMeta | null>("check_report_exists", { gameHash: hash })
      .then((meta) => setSavedReportMeta(meta))
      .catch(() => setSavedReportMeta(null));
  }, [gameHistory]);

  const handlePositionChange = (fen: string, gameOver?: boolean) => {
    setCoachMessages([]);
    setSelectedSquare(null);
    setPendingPromotion(null);
    const isOver = gameOver ?? new Chess(fen).isGameOver();

    if (isOver) {
      stopAnalysis();
      return;
    }

    const evals = reportEvalsRef.current;
    const mainLineIndex = mainLineIndexRef.current;
    if (activeTabRef.current === "report" && evals && mainLineIndex) {
      const idx = mainLineIndex.get(fen) ?? -1;
      if (idx >= 0 && evals[idx]) {
        const ev = evals[idx];
        const score =
          ev.scoreMate !== null
            ? `M${ev.scoreMate}`
            : ev.scoreCp !== null
              ? (ev.scoreCp / 100).toFixed(2)
              : "";
        injectEval(score, positionEvalToThoughts(ev, fen, analysisDepth));
        return;
      }
    }

    const varEval = variationEvalsRef.current.get(fen);
    if (varEval) {
      injectEval(varEval.score, varEval.thoughts);
      return;
    }

    startAnalysis(fen);
  };

  // Start analyzing initial position on mount
  useEffect(() => {
    startAnalysis(new Chess().fen());
  }, []);

  const askCoach = async (question?: string) => {
    if (isCoachLoading) return;
    const trimmedQuestion = question?.trim() || undefined;
    const priorHistory = coachMessages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({ role: m.role, content: m.content }));

    if (trimmedQuestion) {
      setCoachMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", content: trimmedQuestion },
      ]);
    } else {
      // Fresh "Strategize" run replaces previous one-shot overview if empty
      setCoachMessages((prev) =>
        prev.filter((m) => m.role !== "error"),
      );
    }

    setIsCoachLoading(true);
    try {
      const top3Lines = Object.values(engineThoughts)
        .sort((a, b) => a.multipv - b.multipv)
        .slice(0, 3)
        .map(
          (t) => `Line #${t.multipv} (Eval ${t.score}): ${t.moves.join(" ")}`,
        )
        .join("\n");

      const recentMoves =
        gameSanList.length > 0
          ? buildPgn(
              gameSanList.slice(Math.max(0, currentMoveIndex - 12), currentMoveIndex),
              gameHistory[Math.max(0, currentMoveIndex - 12)],
            )
          : undefined;

      const response = await invoke<string>("explain_move", {
        fen: game.fen(),
        evaluation: evaluation || "0.00",
        topLines: top3Lines || "Engine still analyzing...",
        perspective: boardOrientation,
        recentMoves: recentMoves ?? null,
        question: trimmedQuestion ?? null,
        history: priorHistory.length > 0 ? priorHistory : null,
      });

      setCoachMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: response },
      ]);
    } catch (error) {
      setCoachMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "error",
          content: `Could not reach AI Coach: ${error}`,
          retryQuestion: trimmedQuestion,
        },
      ]);
    } finally {
      setIsCoachLoading(false);
    }
  };

  const cancelReportGeneration = () => {
    analysisCancelledRef.current = true;
    reportGenRef.current++;
    invoke("cancel_analysis").catch(() => {});
    setIsPostGameLoading(false);
    setAnalysisProgress(null);
    void resetBoard();
  };

  const requestPostGameReport = async (override?: {
    history: string[];
    sanList: string[];
    perspective: "white" | "black";
    pgnResult?: string;
    pgnTermination?: string;
  }) => {
    if (isPostGameLoading) return;
    const history = override?.history ?? mainLineRef.current ?? gameHistory;
    const sanList = override?.sanList ?? mainLineSansRef.current ?? gameSanList;
    const perspective = override?.perspective ?? reportPerspective;
    let pgnRes = override?.pgnResult ?? pgnResult;
    let termination = override?.pgnTermination ?? pgnTermination;

    if (!pgnRes || !termination) {
      const existingMeta = await invoke<SavedReportMeta | null>(
        "check_report_exists",
        { gameHash: computeGameHash(history) },
      ).catch(() => null);
      if (existingMeta) {
        const prev = await invoke<SavedReport>("load_report", {
          id: existingMeta.id,
        }).catch(() => null);
        if (prev?.pgnResult && !pgnRes) pgnRes = prev.pgnResult;
        if (prev?.termination && !termination) termination = prev.termination;
      }
    }

    const gen = ++reportGenRef.current;
    analysisCancelledRef.current = false;
    setClassifiedMoments([]);
    setIsPostGameLoading(true);
    setActiveTabTracked("report");
    setPostGameReport(null);
    setReportError(null);
    setReportEvaluations(null);
    setSavedReportId(null);
    setMainLineHistoryTracked([...history], [...sanList]);
    if (override) {
      setGameHistory(history);
      setGameSanList(sanList);
      setReportPerspective(perspective);
      setPgnResult(pgnRes);
    }
    setBoardOrientation(perspective);
    setAnalysisProgress({
      phase: "engine",
      current: 0,
      total: history.length,
    });

    try {
      const { report, evaluations } = await runFullAnalysis(
        history,
        perspective,
        (phase) => {
          if (gen === reportGenRef.current) setAnalysisProgress(phase);
        },
        analysisDepth,
        includeGreatMoves,
        useLc0,
        detailedReport,
        includeOpportunities,
        pgnRes,
        () => analysisCancelledRef.current,
        termination,
        (moments) => {
          if (gen !== reportGenRef.current) return;
          setClassifiedMoments(
            moments.map((m) => ({
              moveNumber: m.moveNumber,
              side: m.side,
              category: m.category,
              moveSan: m.moveSan,
              fen: m.fen,
            })),
          );
        },
      );
      if (gen !== reportGenRef.current) return;
      setPostGameReport(report);
      setReportEvaluations(evaluations);
      if (history.length > 1) {
        setCurrentMoveIndex(1);
        setGame(new Chess(history[1]));
        handlePositionChange(history[1]);
      }

      const gameHash = computeGameHash(history);
      const existing = await invoke<SavedReportMeta | null>(
        "check_report_exists",
        { gameHash },
      ).catch(() => null);
      if (existing) {
        await invoke("delete_report", { id: existing.id }).catch(() => {});
      }
      const openingMoves = buildPgn(
        sanList.slice(0, Math.min(sanList.length, 6)),
        history[0],
      );
      const result = determineGameResult(history, perspective, pgnRes);
      const id = `rpt_${Date.now()}`;
      const savedReport: SavedReport = {
        id,
        gameHash,
        createdAt: new Date().toISOString(),
        perspective,
        moveCount: sanList.length,
        openingMoves,
        result,
        whitePlayer: playerNames.white ?? null,
        blackPlayer: playerNames.black ?? null,
        pgnResult: pgnRes ?? null,
        termination: termination ?? null,
        report,
        gameHistory: [...history],
        evaluations,
        gameSanList: [...sanList],
      };
      try {
        await invoke("save_report", { report: savedReport });
        setSavedReportId(id);
        setSavedReportMeta({
          id,
          gameHash,
          createdAt: savedReport.createdAt,
          perspective,
          moveCount: sanList.length,
          openingMoves,
          criticalMomentCount: report.criticalMoments.length,
          result,
          whitePlayer: playerNames.white ?? null,
          blackPlayer: playerNames.black ?? null,
        });
        void refreshSavedReports();
      } catch (saveErr) {
        console.warn("Failed to persist report to disk:", saveErr);
      }
    } catch (error) {
      const cancelled =
        analysisCancelledRef.current ||
        String(error).includes(ANALYSIS_CANCELLED);
      if (!cancelled && gen === reportGenRef.current) {
        const message =
          error instanceof Error ? error.message : String(error);
        setReportError(message);
      }
    } finally {
      if (gen === reportGenRef.current) {
        setIsPostGameLoading(false);
        setAnalysisProgress(null);
      }
    }
  };

  function makeAMove(move: { from: string; to: string; promotion?: string }) {
    const gameCopy = new Chess(game.fen());
    try {
      const result = gameCopy.move(move);
      if (result) {
        const currentFen = game.fen();
        if (postGameReport && activeTab === "report") {
          const matchingMoment = postGameReport.criticalMoments.find(
            (m) =>
              m.fen === currentFen &&
              m.bestLine.length > 0 &&
              m.bestLine[0] === result.san,
          );
          if (matchingMoment) {
            playBestLine(currentFen, matchingMoment.bestLine, 0);
            return true;
          }
        }

        const newFen = gameCopy.fen();
        const isOver = gameCopy.isGameOver();
        setSelectedSquare(null);
        setPendingPromotion(null);
        setGame(gameCopy);
        const newHistory = [
          ...gameHistory.slice(0, currentMoveIndex + 1),
          newFen,
        ];
        setGameHistory(newHistory);
        setGameSanList([...gameSanList.slice(0, currentMoveIndex), result.san]);
        setCurrentMoveIndex(newHistory.length - 1);
        setTimeout(() => handlePositionChange(newFen, isOver), 0);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  function tryMoveOrPromote(from: string, to: string): boolean {
    if (isPromotionMove(game.fen(), from, to)) {
      setPendingPromotion({ from, to, side: game.turn() });
      setSelectedSquare(null);
      return false;
    }
    return makeAMove({ from, to });
  }

  function onDrop({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }) {
    if (!targetSquare || sourceSquare === targetSquare) return false;
    return tryMoveOrPromote(sourceSquare, targetSquare);
  }

  function onSquareClick({ square }: { square: string }) {
    if (isPostGameLoading) return;
    const chess = new Chess(game.fen());
    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }
      const legal = chess.moves({
        square: selectedSquare as Square,
        verbose: true,
      });
      if (legal.some((m) => m.to === square)) {
        tryMoveOrPromote(selectedSquare, square);
        return;
      }
    }
    const piece = chess.get(square as Square);
    if (piece && piece.color === chess.turn()) {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  }

  const handleSelectPromotion = (piece: PromotionPiece) => {
    if (!pendingPromotion) return;
    makeAMove({
      from: pendingPromotion.from,
      to: pendingPromotion.to,
      promotion: piece,
    });
  };

  // Stable callback identities so MemoChessboard never churns on 10 Hz engine flushes
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;
  const stableOnDrop = useCallback(
    (args: { sourceSquare: string; targetSquare: string | null }) =>
      onDropRef.current(args),
    [],
  );

  const onSquareClickRef = useRef(onSquareClick);
  onSquareClickRef.current = onSquareClick;
  const stableOnSquareClick = useCallback(
    (args: { square: string }) => onSquareClickRef.current(args),
    [],
  );

  const navigateToMove = (historyIndex: number) => {
    if (historyIndex < 0 || historyIndex >= gameHistory.length) return;
    handlePositionChange(gameHistory[historyIndex]);
    setCurrentMoveIndex(historyIndex);
    setGame(new Chess(gameHistory[historyIndex]));
  };

  const moveBack = () => {
    if (currentMoveIndex > 0) navigateToMove(currentMoveIndex - 1);
  };

  const moveForward = () => {
    if (currentMoveIndex < gameHistory.length - 1)
      navigateToMove(currentMoveIndex + 1);
  };

  const moveToStart = () => {
    if (currentMoveIndex > 0) navigateToMove(0);
  };

  const moveToEnd = () => {
    if (currentMoveIndex < gameHistory.length - 1)
      navigateToMove(gameHistory.length - 1);
  };

  const flipBoard = () => {
    setBoardOrientation((prev) => (prev === "white" ? "black" : "white"));
  };

  const resetBoard = async () => {
    const newGame = new Chess();
    setActiveTabTracked("analysis");
    setPostGameReport(null);
    setReportError(null);
    setMainLineHistoryTracked(null);
    setReportEvaluations(null);
    setShowReportSetup(false);
    setSavedReportId(null);
    setSavedReportMeta(null);
    setPlayerNames({});
    setPgnResult(undefined);
    setPgnTermination(undefined);
    variationEvalsRef.current.clear();
    variationReturnIdxRef.current = null;
    setSelectedSquare(null);
    setPendingPromotion(null);
    setGame(newGame);
    setGameHistory([newGame.fen()]);
    setGameSanList([]);
    setCurrentMoveIndex(0);
    setBoardOrientation("white");
    await resetEngine();
    handlePositionChange(newGame.fen());
  };

  const handleImportInput = async (
    input: string,
  ): Promise<{ ok: boolean; text: string } | null> => {
    const newGame = new Chess();
    const trimmed = input.trim();
    if (!trimmed) return null;

    let loaded = false;
    let isPgn = false;

    try {
      newGame.load(trimmed);
      loaded = true;
    } catch {
      // Not a valid FEN; try PGN next
    }

    if (!loaded) {
      try {
        newGame.loadPgn(trimmed);
        loaded = true;
        isPgn = true;
      } catch {
        // Not a valid PGN either
      }
    }

    if (!loaded) {
      return { ok: false, text: "Invalid FEN or PGN format" };
    }

    let feedbackText: string;
    if (isPgn) {
      const headers = newGame.header();
      setPgnResult(headers.Result || undefined);
      setPgnTermination(headers.Termination || undefined);
      setPlayerNames({
        white: headers.White ?? undefined,
        black: headers.Black ?? undefined,
      });

      const startFen =
        headers.SetUp === "1" && headers.FEN ? headers.FEN : undefined;
      const moves = newGame.history();
      const tempGame = startFen ? new Chess(startFen) : new Chess();
      const fens = [tempGame.fen()];

      for (const move of moves) {
        tempGame.move(move);
        fens.push(tempGame.fen());
      }

      setGameHistory(fens);
      setGameSanList(moves);
      setCurrentMoveIndex(fens.length - 1);
      feedbackText = `Game imported — ${moves.length} move${moves.length === 1 ? "" : "s"}`;
    } else {
      setPgnResult(undefined);
      setPgnTermination(undefined);
      setPlayerNames({});
      setGameHistory([newGame.fen()]);
      setGameSanList([]);
      setCurrentMoveIndex(0);
      feedbackText = `Position imported — ${newGame.turn() === "w" ? "White" : "Black"} to move`;
    }

    setActiveTabTracked("analysis");
    setPostGameReport(null);
    setReportError(null);
    setMainLineHistoryTracked(null);
    setReportEvaluations(null);
    setShowReportSetup(false);
    setSavedReportId(null);
    setSavedReportMeta(null);
    await resetEngine();
    handlePositionChange(newGame.fen());
    setGame(newGame);
    return { ok: true, text: feedbackText };
  };

  const playLineToMove = (uciMoves: string[], targetIndex: number) => {
    const gameCopy = new Chess();
    const currentFen = gameHistory[currentMoveIndex];
    const baseHistory = gameHistory.slice(0, currentMoveIndex + 1);
    const baseSans = gameSanList.slice(0, currentMoveIndex);
    try {
      gameCopy.load(currentFen);
    } catch {
      return;
    }

    const newHistory = [...baseHistory];
    const newSans = [...baseSans];

    for (let i = 0; i <= targetIndex; i++) {
      const rawMove = uciMoves[i];
      if (!rawMove || rawMove.length < 4) break;
      const from = rawMove.slice(0, 2);
      const to = rawMove.slice(2, 4);
      const promotion = rawMove.length >= 5 ? rawMove[4] : undefined;
      try {
        const result = gameCopy.move({ from, to, promotion });
        if (result) {
          newHistory.push(gameCopy.fen());
          newSans.push(result.san);
        } else {
          break;
        }
      } catch {
        break;
      }
    }

    if (newHistory.length > baseHistory.length) {
      handlePositionChange(gameCopy.fen(), gameCopy.isGameOver());
      setGame(gameCopy);
      setGameHistory(newHistory);
      setGameSanList(newSans);
      setCurrentMoveIndex(newHistory.length - 1);
    }
  };

  const isExploringVariation = useMemo(() => {
    if (activeTab !== "report" || mainLineHistory === null) return false;
    if (gameHistory === mainLineHistory) return false;
    if (gameHistory.length !== mainLineHistory.length) return true;
    for (let i = 0; i < gameHistory.length; i++) {
      if (gameHistory[i] !== mainLineHistory[i]) return true;
    }
    return false;
  }, [activeTab, mainLineHistory, gameHistory]);

  const playBestLine = (
    fen: string,
    sanMoves: string[],
    targetIndex: number,
  ) => {
    if (!isExploringVariation) {
      variationReturnIdxRef.current = currentMoveIndex;
    }

    const historyIndex = gameHistory.indexOf(fen);
    const baseHistory =
      historyIndex >= 0
        ? gameHistory.slice(0, historyIndex + 1)
        : [...gameHistory, fen];
    const baseSans = gameSanList.slice(
      0,
      historyIndex >= 0 ? historyIndex : gameSanList.length,
    );

    const fullGame = new Chess(fen);
    const newHistory = [...baseHistory];
    const newSans = [...baseSans];
    for (let i = 0; i < sanMoves.length; i++) {
      try {
        const result = fullGame.move(sanMoves[i]);
        if (result) {
          newHistory.push(fullGame.fen());
          newSans.push(result.san);
        } else {
          break;
        }
      } catch {
        break;
      }
    }

    variationEvalsRef.current = buildVariationEvals(
      fen,
      sanMoves,
      reportEvalsRef.current,
      mainLineIndexRef.current,
      analysisDepth,
    );

    if (newHistory.length > baseHistory.length) {
      const navIndex = baseHistory.length + targetIndex;
      const clampedIndex = Math.min(navIndex, newHistory.length - 1);
      const navGame = new Chess(newHistory[clampedIndex]);
      handlePositionChange(newHistory[clampedIndex], navGame.isGameOver());
      setGame(navGame);
      setGameHistory(newHistory);
      setGameSanList(newSans);
      setCurrentMoveIndex(clampedIndex);
    }
  };

  // Clickable move chips inside Coach replies: play if legal from current
  // board, or follow a matching Stockfish line!
  const normSan = (s: string) => s.replace(/[+#?!]+$/, "").replace(/0/g, "O");

  const displayThoughts = useMemo(
    () =>
      Object.values(engineThoughts)
        .sort((a, b) => a.multipv - b.multipv)
        .slice(0, 3),
    [engineThoughts],
  );

  const canNavigateCoachMove = useCallback(
    (san: string): boolean => {
      const target = normSan(san);
      const legal = game.moves();
      if (legal.some((m) => normSan(m) === target)) return true;
      return displayThoughts.some((t) =>
        t.moves.some((m) => normSan(m) === target),
      );
    },
    [game, displayThoughts],
  );

  const handleCoachMoveClick = useCallback(
    (san: string) => {
      const target = normSan(san);
      // 1. Check if it's a move in a live engine PV (plays full sequence up to it)
      for (const t of displayThoughts) {
        const idx = t.moves.findIndex((m) => normSan(m) === target);
        if (idx >= 0) {
          playLineToMove(t.rawMoves, idx);
          return;
        }
      }
      // 2. Otherwise check if it's a direct legal move on the current board
      const chess = new Chess(game.fen());
      const matched = chess.moves().find((m) => normSan(m) === target);
      if (matched) {
        const moved = chess.move(matched);
        if (moved) {
          makeAMove({
            from: moved.from,
            to: moved.to,
            promotion: moved.promotion,
          });
        }
      }
    },
    [displayThoughts, game],
  );

  // Content-stable arrows so MemoChessboard never re-renders unnecessarily
  const bestMoveArrows = useMemo(
    () => computeBestMoveArrows(engineThoughts),
    [engineThoughts],
  );
  const stableArrowsRef = useRef<{ sig: string; arrows: BoardArrow[] }>({
    sig: "",
    arrows: EMPTY_ARROWS,
  });
  const sig = bestMoveArrows
    .map((a) => `${a.startSquare}${a.endSquare}${a.color}`)
    .join("|");
  if (sig !== stableArrowsRef.current.sig) {
    stableArrowsRef.current = { sig, arrows: bestMoveArrows };
  }
  const stableBestMoveArrows = showArrows
    ? stableArrowsRef.current.arrows
    : EMPTY_ARROWS;

  const currentFen = useMemo(() => game.fen(), [game]);
  const sideToMove = useMemo(() => game.turn(), [game]);
  const isCheckmate = useMemo(() => game.isCheckmate(), [game]);
  const isGameOver = useMemo(() => game.isGameOver(), [game]);
  const statusBadge = useMemo(() => getGameStatusBadge(currentFen), [currentFen]);

  const mainLineSanMoves = useMemo(() => {
    if (!mainLineHistory) return null;
    if (
      mainLineSansRef.current &&
      mainLineSansRef.current.length === mainLineHistory.length - 1
    ) {
      return mainLineSansRef.current;
    }
    return reconstructSansFromHistory(mainLineHistory);
  }, [mainLineHistory]);

  const squareStyles = useMemo(
    () =>
      computeSquareStyles({
        currentMoveIndex,
        gameHistory,
        gameSanList,
        postGameReport,
        activeTab,
        selectedSquare,
        currentFen,
      }),
    [
      currentMoveIndex,
      gameHistory,
      gameSanList,
      postGameReport,
      activeTab,
      selectedSquare,
      currentFen,
    ],
  );

  const navigateToMainLineMove = (historyIndex: number) => {
    if (
      !mainLineHistory ||
      historyIndex < 0 ||
      historyIndex >= mainLineHistory.length
    )
      return;
    variationReturnIdxRef.current = null;
    variationEvalsRef.current.clear();
    setGameHistory(mainLineHistory);
    setGameSanList(mainLineSanMoves || []);
    setCurrentMoveIndex(historyIndex);
    setGame(new Chess(mainLineHistory[historyIndex]));
    handlePositionChange(mainLineHistory[historyIndex]);
  };

  const backToMainLine = () => {
    if (!mainLineHistory) return;
    const targetIndex =
      variationReturnIdxRef.current !== null
        ? Math.min(variationReturnIdxRef.current, mainLineHistory.length - 1)
        : Math.min(currentMoveIndex, mainLineHistory.length - 1);
    variationReturnIdxRef.current = null;
    variationEvalsRef.current.clear();
    setGameHistory(mainLineHistory);
    setGameSanList(mainLineSanMoves || []);
    setCurrentMoveIndex(targetIndex);
    setGame(new Chess(mainLineHistory[targetIndex]));
    handlePositionChange(mainLineHistory[targetIndex]);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingPromotion) {
          setPendingPromotion(null);
          return;
        }
        if (showReportSetup) {
          setShowReportSetup(false);
          return;
        }
        if (showSettingsModal) {
          setShowSettingsModal(false);
          return;
        }
        if (showSavedReportsModal) {
          setShowSavedReportsModal(false);
          return;
        }
        if (showHelpModal) {
          setShowHelpModal(false);
          return;
        }
        if (showImportModal) {
          setShowImportModal(false);
          return;
        }
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveBack();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        moveForward();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (
          postGameReport &&
          activeTab === "report" &&
          !isExploringVariation &&
          currentMoveIndex > 0
        ) {
          const i = currentMoveIndex - 1;
          const { moveNumber: moveNum, side } = moveInfoAt(gameHistory, i);
          const moment = postGameReport.criticalMoments.find(
            (m) =>
              m.moveNumber === moveNum &&
              m.side === side &&
              m.bestLine.length > 0,
          );
          if (moment) {
            playBestLine(moment.fen, moment.bestLine, 0);
            return;
          }
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (isExploringVariation) {
          backToMainLine();
          return;
        }
      } else if (e.key === ",") {
        e.preventDefault();
        moveToStart();
      } else if (e.key === ".") {
        e.preventDefault();
        moveToEnd();
      } else if ((e.key === "f" || e.key === "F") && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        flipBoard();
      } else if ((e.key === "b" || e.key === "B") && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toggleSidebar();
      } else if (e.key === " " && tag !== "BUTTON" && activeTab !== "report") {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentMoveIndex,
    gameHistory,
    postGameReport,
    activeTab,
    isExploringVariation,
    togglePause,
    toggleSidebar,
    pendingPromotion,
    showReportSetup,
    showSettingsModal,
    showSavedReportsModal,
    showHelpModal,
    showImportModal,
  ]);

  const loadSavedReport = async (id: string) => {
    try {
      const saved = await invoke<SavedReport>("load_report", { id });
      const sans =
        saved.gameSanList || reconstructSansFromHistory(saved.gameHistory);
      setGameHistory(saved.gameHistory);
      setGameSanList(sans);
      setPgnResult(saved.pgnResult ?? undefined);
      setPgnTermination(saved.termination ?? undefined);
      setPlayerNames({
        white: saved.whitePlayer ?? undefined,
        black: saved.blackPlayer ?? undefined,
      });
      setMainLineHistoryTracked(saved.gameHistory, sans);
      setReportPerspective(saved.perspective);
      setBoardOrientation(saved.perspective);
      setPostGameReport(saved.report);
      setReportError(null);
      setReportEvaluations(saved.evaluations || null);
      setSavedReportId(saved.id);
      setActiveTabTracked("report");
      setCurrentMoveIndex(0);
      setGame(new Chess(saved.gameHistory[0]));
      handlePositionChange(saved.gameHistory[0]);
      setShowSavedReportsModal(false);
    } catch (e) {
      console.error("Failed to load report:", e);
    }
  };

  const regenerateReport = async (id: string) => {
    try {
      const saved = await invoke<SavedReport>("load_report", { id });
      const sans =
        saved.gameSanList &&
        saved.gameSanList.length === saved.gameHistory.length - 1
          ? saved.gameSanList
          : reconstructSansFromHistory(saved.gameHistory);
      setShowSavedReportsModal(false);
      const inferredResult =
        saved.pgnResult ??
        (saved.result === "win"
          ? saved.perspective === "white"
            ? "1-0"
            : "0-1"
          : saved.result === "loss"
            ? saved.perspective === "white"
              ? "0-1"
              : "1-0"
            : saved.result === "draw"
              ? "1/2-1/2"
              : undefined);
      await requestPostGameReport({
        history: saved.gameHistory,
        sanList: sans,
        perspective: saved.perspective,
        pgnResult: inferredResult,
        pgnTermination: saved.termination ?? undefined,
      });
    } catch (e) {
      console.error("Failed to regenerate report:", e);
    }
  };

  const handleDeleteReport = async (id: string) => {
    try {
      await invoke("delete_report", { id });
      setSavedReportsList((prev) => prev.filter((r) => r.id !== id));
      if (savedReportId === id) setSavedReportId(null);
      if (savedReportMeta?.id === id) setSavedReportMeta(null);
    } catch (e) {
      console.error("Failed to delete report:", e);
    }
  };

  const handleRenameReport = async (id: string, name: string) => {
    try {
      await invoke("rename_report", { id, name });
      const newName = name.trim() || null;
      setSavedReportsList((prev) =>
        prev.map((r) => (r.id === id ? { ...r, name: newName } : r)),
      );
      if (savedReportMeta?.id === id) {
        setSavedReportMeta({ ...savedReportMeta, name: newName });
      }
    } catch (e) {
      console.error("Failed to rename report:", e);
    }
  };

  const openSavedReportsModal = async () => {
    await refreshSavedReports();
    setShowSavedReportsModal(true);
  };

  const exitReportToGame = () => {
    setActiveTabTracked(lastInspectorTabRef.current);
    window.scrollTo(0, 0);
    if (gameHistory.length > 0) {
      handlePositionChange(gameHistory[currentMoveIndex]);
    }
  };

  const closeReport = () => {
    reportGenRef.current++;
    setPostGameReport(null);
    setReportError(null);
    setIsPostGameLoading(false);
    setMainLineHistoryTracked(null);
    setReportEvaluations(null);
    setActiveTabTracked(lastInspectorTabRef.current);
  };

  const handleCopyFen = () => copyToClipboard(currentFen);
  const handleCopyPgn = () => {
    const sans = mainLineSanMoves ?? gameSanList;
    const startFen = (mainLineHistory ?? gameHistory)[0];
    return copyToClipboard(
      buildExportPgn(sans, startFen, {
        white: playerNames.white,
        black: playerNames.black,
        result: pgnResult,
      }),
    );
  };

  if (configLoaded && appConfig && !appConfig.setupComplete) {
    return (
      <SetupWizard
        onComplete={() => {
          invoke<AppConfig>("get_app_config").then(setAppConfig);
        }}
      />
    );
  }

  const reportMode = activeTab === "report";
  const reportWhite = playerNames.white ?? savedReportMeta?.whitePlayer;
  const reportBlack = playerNames.black ?? savedReportMeta?.blackPlayer;
  const reportTitle =
    reportWhite || reportBlack
      ? `${reportWhite ?? "White"} – ${reportBlack ?? "Black"}`
      : savedReportMeta?.openingMoves ||
        (gameSanList.length > 0
          ? buildPgn(gameSanList.slice(0, 6), gameHistory[0])
          : "Game report");

  // Stage telemetry readout (White-POV eval badge + windowed ply scrubber)
  const stageEval = (() => {
    if (isCheckmate) {
      return {
        label: sideToMove === "b" ? "1-0 #" : "0-1 #",
        isNegative: sideToMove === "w",
      };
    }
    if (evaluation && currentMoveIndex > 0) {
      if (evaluation.startsWith("M")) {
        const mateNum = parseInt(evaluation.slice(1), 10);
        const whiteMate = sideToMove === "b" ? -mateNum : mateNum;
        return {
          label: whiteMate >= 0 ? `+M${Math.abs(whiteMate)}` : `-M${Math.abs(whiteMate)}`,
          isNegative: whiteMate < 0,
        };
      }
      const raw = parseFloat(evaluation);
      if (!Number.isNaN(raw)) {
        const whitePawns = sideToMove === "b" ? -raw : raw;
        return {
          label: `${whitePawns >= 0 ? "+" : ""}${whitePawns.toFixed(2)}`,
          isNegative: whitePawns < -0.05,
        };
      }
    }
    return { label: "0.00", isNegative: false };
  })();

  const MAX_SCRUB_SEGMENTS = 18;
  const scrubStart = Math.max(
    0,
    Math.min(
      currentMoveIndex - Math.floor(MAX_SCRUB_SEGMENTS / 2),
      gameHistory.length - MAX_SCRUB_SEGMENTS,
    ),
  );
  const scrubEnd = Math.min(gameHistory.length, scrubStart + MAX_SCRUB_SEGMENTS);
  const scrubIndices: number[] = [];
  for (let i = scrubStart; i < scrubEnd; i++) scrubIndices.push(i);

  return (
    <main
      className={`blade-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}
    >
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        isReportMode={reportMode}
        hasReport={Boolean(postGameReport)}
        isReportLoading={isPostGameLoading}
        canGenerateReport={gameHistory.length > 1 && !isPostGameLoading}
        moveCount={gameSanList.length}
        activeReportId={savedReportId}
        savedReports={savedReportsList}
        engineStatus={engineStatus}
        isEnginePaused={isPaused}
        isDesktopRuntime={isTauriRuntime()}
        currentDepth={currentDepth}
        onSelectBoard={() => {
          if (reportMode) exitReportToGame();
        }}
        onSelectReport={() => {
          if (postGameReport || isPostGameLoading || reportMode) {
            setActiveTabTracked("report");
            if (gameHistory.length > 0 && !isPostGameLoading) {
              handlePositionChange(gameHistory[currentMoveIndex]);
            }
          } else {
            setReportPerspective(boardOrientation);
            setShowReportSetup(true);
          }
        }}
        onNewGame={() => void resetBoard()}
        onOpenImport={() => setShowImportModal(true)}
        onLoadReport={loadSavedReport}
        onOpenLibrary={openSavedReportsModal}
        onOpenHelp={() => setShowHelpModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      {reportMode ? (
        <ReportView
          fen={
            isPostGameLoading &&
            analysisProgress &&
            "fen" in analysisProgress &&
            analysisProgress.fen
              ? analysisProgress.fen
              : currentFen
          }
          boardOrientation={boardOrientation}
          arrows={isPostGameLoading ? EMPTY_ARROWS : stableBestMoveArrows}
          squareStyles={squareStyles}
          onPieceDrop={stableOnDrop}
          onSquareClick={stableOnSquareClick}
          pendingPromotion={pendingPromotion}
          onSelectPromotion={handleSelectPromotion}
          onCancelPromotion={() => setPendingPromotion(null)}
          statusBadge={statusBadge}
          evaluation={isPostGameLoading ? "" : evaluation}
          sideToMove={sideToMove}
          isCheckmate={isCheckmate}
          currentMoveIndex={currentMoveIndex}
          historyLength={gameHistory.length}
          onStart={moveToStart}
          onBack={moveBack}
          onForward={moveForward}
          onEnd={moveToEnd}
          onFlip={flipBoard}
          onCopyFen={handleCopyFen}
          onCopyPgn={handleCopyPgn}
          title={reportTitle}
          perspective={reportPerspective}
          result={savedReportMeta?.result}
          whitePlayer={reportWhite ?? null}
          blackPlayer={reportBlack ?? null}
          onExitToGame={exitReportToGame}
          onCloseReport={closeReport}
          onRegenerate={() => requestPostGameReport()}
          onCancelAnalysis={cancelReportGeneration}
          isLoading={isPostGameLoading}
          useLc0={useLc0}
          analysisProgress={analysisProgress}
          classifiedMoments={classifiedMoments}
          report={postGameReport}
          reportError={reportError}
          reportEvaluations={reportEvaluations}
          reportPerspective={reportPerspective}
          mainLineHistory={mainLineHistory}
          mainLineSanMoves={mainLineSanMoves}
          gameHistory={gameHistory}
          gameSanList={gameSanList}
          isExploringVariation={isExploringVariation}
          onNavigateToMainLineMove={navigateToMainLineMove}
          onPlayBestLine={playBestLine}
          onBackToMainLine={backToMainLine}
        />
      ) : (
        <>
          <section className="blade-stage">
            {engineStatus === "error" && !engineBannerDismissed && (
              <div className="engine-alert-banner" role="alert">
                <div className="engine-alert-copy">
                  <strong>Stockfish engine unavailable</strong>
                  <span>
                    {engineError ??
                      "Install Stockfish and ensure it is on PATH or set STOCKFISH_PATH."}
                  </span>
                </div>
                <div className="engine-alert-actions">
                  <button
                    className="action-button sri-btn"
                    onClick={restartEngine}
                  >
                    Retry
                  </button>
                  <button
                    className="api-key-modal-close"
                    onClick={() => setEngineBannerDismissed(true)}
                    aria-label="Dismiss Stockfish warning"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            <div className="stage-telemetry">
              <div className="telemetry-left">
                <span
                  className={`eval-blade-pill${stageEval.isNegative ? " is-negative" : ""}`}
                >
                  {stageEval.label}
                </span>
                <span className="telemetry-caption">
                  <strong>{sideToMove === "w" ? "White" : "Black"}</strong> to move
                  {currentMoveIndex > 0 && gameSanList[currentMoveIndex - 1] ? (
                    <>
                      {" · "}
                      <span className="telemetry-san">
                        {gameSanList[currentMoveIndex - 1]}
                      </span>
                    </>
                  ) : null}
                </span>
              </div>

              <div className="ply-scrubber" aria-label="Move timeline">
                {gameHistory.length > 1 ? (
                  scrubIndices.map((idx) => (
                    <button
                      key={idx}
                      className={`ply-seg${idx === currentMoveIndex ? " is-active" : ""}`}
                      onClick={() => navigateToMove(idx)}
                      title={
                        idx === 0
                          ? "Starting position"
                          : `Ply ${idx}: ${gameSanList[idx - 1] ?? ""}`
                      }
                      aria-label={
                        idx === 0
                          ? "Jump to starting position"
                          : `Jump to ply ${idx}`
                      }
                    />
                  ))
                ) : (
                  <span className="telemetry-caption">Starting position</span>
                )}
              </div>
            </div>

            <BoardSection
              fen={currentFen}
              boardOrientation={boardOrientation}
              arrows={
                currentMoveIndex === 0 ? EMPTY_ARROWS : stableBestMoveArrows
              }
              squareStyles={squareStyles}
              onPieceDrop={stableOnDrop}
              onSquareClick={stableOnSquareClick}
              pendingPromotion={pendingPromotion}
              onSelectPromotion={handleSelectPromotion}
              onCancelPromotion={() => setPendingPromotion(null)}
              statusBadge={statusBadge}
              evaluation={evaluation}
              sideToMove={sideToMove}
              isCheckmate={isCheckmate}
              hasGame={currentMoveIndex > 0}
              canNavigateBack={currentMoveIndex > 0}
              canNavigateForward={currentMoveIndex < gameHistory.length - 1}
              onStart={moveToStart}
              onBack={moveBack}
              onForward={moveForward}
              onEnd={moveToEnd}
              onFlip={flipBoard}
              onCopyFen={handleCopyFen}
              onCopyPgn={handleCopyPgn}
              hasMoves={gameSanList.length > 0}
            />
          </section>

          <aside className="blade-dock">
            <div
              className="dock-mode-tabs"
              role="tablist"
              aria-label="Analysis inspector"
            >
              <button
                role="tab"
                aria-selected={activeTab === "analysis"}
                className={`dock-mode-tab${activeTab === "analysis" ? " is-active" : ""}`}
                onClick={() => setActiveTabTracked("analysis")}
              >
                <EngineIcon />
                <span>Stockfish</span>
              </button>
              <button
                role="tab"
                aria-selected={activeTab === "strategize"}
                className={`dock-mode-tab${activeTab === "strategize" ? " is-active" : ""}`}
                onClick={() => setActiveTabTracked("strategize")}
              >
                <CoachIcon />
                <span>AI Coach</span>
                {(isCoachLoading || coachMessages.length > 0) && (
                  <span
                    className={`dock-tab-dot${isCoachLoading ? " is-pulsing" : ""}`}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            <div className="dock-main">
              {activeTab === "strategize" ? (
                <CoachPane
                  messages={coachMessages}
                  isLoading={isCoachLoading}
                  canAsk={Boolean(evaluation) || displayThoughts.length > 0}
                  isDesktopRuntime={isTauriRuntime()}
                  apiKeyStatus={apiKeyStatus}
                  onAskCoach={askCoach}
                  onClearThread={() => setCoachMessages([])}
                  onMoveClick={handleCoachMoveClick}
                  canNavigateMove={canNavigateCoachMove}
                  onOpenSettings={() => setShowSettingsModal(true)}
                />
              ) : (
                <ExplorerPane
                  sideToMove={sideToMove}
                  displayThoughts={displayThoughts}
                  currentDepth={currentDepth}
                  engineStatus={engineStatus}
                  engineError={engineError}
                  isDesktopRuntime={isTauriRuntime()}
                  isPaused={isPaused}
                  showArrows={showArrows}
                  isGameOver={isGameOver}
                  onTogglePause={togglePause}
                  onToggleArrows={() => setShowArrows((v) => !v)}
                  onPlayLineToMove={playLineToMove}
                  onRetryEngine={restartEngine}
                />
              )}
            </div>

            <div className="dock-footer">
              <div className="blade-section-divider">
                <span>
                  Moves{gameSanList.length > 0 ? ` · ${gameSanList.length} ${gameSanList.length === 1 ? "ply" : "plies"}` : ""}
                </span>
                <div className="blade-divider-line" />
              </div>

              <MovesPanel
                fens={gameHistory}
                sans={gameSanList}
                currentIndex={currentMoveIndex}
                onNavigate={navigateToMove}
              />

              {savedReportMeta && !postGameReport && (
                <div className="saved-report-notice">
                  <span>Saved report available</span>
                  <button
                    className="action-button sri-btn"
                    onClick={() => loadSavedReport(savedReportMeta.id)}
                  >
                    Open
                  </button>
                </div>
              )}
            </div>
          </aside>
        </>
      )}

      {showReportSetup && (
        <ReportSetupModal
          appConfig={appConfig}
          reportPerspective={reportPerspective}
          onPerspectiveChange={setReportPerspective}
          settings={reportSettings}
          onUpdateSettings={updateReportSettings}
          onAnalyze={() => {
            setShowReportSetup(false);
            requestPostGameReport();
          }}
          onClose={() => setShowReportSetup(false)}
        />
      )}

      {showSavedReportsModal && (
        <SavedReportsModal
          reports={savedReportsList}
          busy={isPostGameLoading}
          onLoad={loadSavedReport}
          onRegenerate={regenerateReport}
          onDelete={handleDeleteReport}
          onRename={handleRenameReport}
          onClose={() => setShowSavedReportsModal(false)}
        />
      )}

      {showImportModal && (
        <ImportModal
          onImport={handleImportInput}
          onClose={() => setShowImportModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          apiKeyStatus={apiKeyStatus}
          onSaveKey={handleSaveKey}
          onRemoveKey={handleRemoveKey}
          onSelectModel={handleSelectModel}
          appConfig={appConfig}
          onToggleEngineMode={handleToggleEngineMode}
          reportSettings={reportSettings}
          onUpdateReportSettings={updateReportSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showHelpModal && (
        <ShortcutsModal onClose={() => setShowHelpModal(false)} />
      )}
    </main>
  );
}

export default App;
