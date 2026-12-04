// Multi-stage post-game report progress view powered by Prism-Chrome
// AgentThinkingIndicator, a live stage stepper, and discovered-moment chips.
import { useEffect, useState } from "react";
import type { AnalysisPhase } from "../gameAnalysis";
import { AgentThinkingIndicator, type AgentAction } from "./AgentThinking";

export interface ClassifiedMomentPreview {
  moveNumber: number;
  side: string;
  category: string;
  moveSan: string;
  fen: string;
}

interface AnalysisProgressCardProps {
  progress: AnalysisPhase;
  useLc0: boolean;
  classifiedMoments: ClassifiedMomentPreview[];
  onCancel: () => void;
}

interface StageMeta {
  id: "engine" | "probing" | "lc0" | "llm" | "summary";
  shortLabel: string;
  action: AgentAction;
  label: string;
}

const ALL_STAGES: StageMeta[] = [
  {
    id: "engine",
    shortLabel: "Stockfish",
    action: "executing",
    label: "Evaluating game with Stockfish",
  },
  {
    id: "probing",
    shortLabel: "Traps",
    action: "researching",
    label: "Probing hidden traps & tactics",
  },
  {
    id: "lc0",
    shortLabel: "Leela",
    action: "analyzing",
    label: "Running Leela neural analysis",
  },
  {
    id: "llm",
    shortLabel: "Coach",
    action: "reasoning",
    label: "Explaining critical moments",
  },
  {
    id: "summary",
    shortLabel: "Summary",
    action: "writing",
    label: "Writing thematic coach summary",
  },
];

export function AnalysisProgressCard({
  progress,
  useLc0,
  classifiedMoments,
  onCancel,
}: AnalysisProgressCardProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSeconds((Date.now() - started) / 1000);
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  const stages = useLc0 || progress.phase === "lc0"
    ? ALL_STAGES
    : ALL_STAGES.filter((s) => s.id !== "lc0");

  const activeStageIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === progress.phase),
  );
  const currentMeta = stages[activeStageIndex] ?? ALL_STAGES[0];

  const hasDeterminateProgress =
    (progress.phase === "engine" ||
      progress.phase === "probing" ||
      progress.phase === "lc0" ||
      progress.phase === "llm") &&
    progress.total > 0;

  const pct = hasDeterminateProgress
    ? Math.min(100, Math.round((progress.current / progress.total) * 100))
    : 0;

  const detail = (() => {
    switch (progress.phase) {
      case "engine":
        return `${progress.current} of ${progress.total} positions evaluated`;
      case "probing":
        return `${progress.current} of ${progress.total} tactical candidates checked`;
      case "lc0":
        return progress.backend === "policy"
          ? `Probing human-like replies (${progress.total} candidates)`
          : `${progress.current} of ${progress.total} positions${progress.backend ? ` · ${progress.backend}` : ""}`;
      case "llm":
        return progress.moveSan
          ? `Move ${progress.moveNumber}. ${progress.moveSan} (${progress.current} of ${progress.total})`
          : `Explaining moment ${progress.current} of ${progress.total}`;
      case "summary":
        return "Synthesizing recurring patterns and key takeaways";
      default:
        return undefined;
    }
  })();

  const activeLlmFen = progress.phase === "llm" ? progress.fen : undefined;
  const lc0CpuFallback =
    progress.phase === "lc0" &&
    progress.backend &&
    ["eigen", "trivial", "random"].includes(progress.backend);

  return (
    <div className="analysis-progress-panel">
      <div className="pipeline-stepper" aria-label="Report analysis stages">
        {stages.map((stage, idx) => {
          const stateClass =
            idx < activeStageIndex
              ? "is-done"
              : idx === activeStageIndex
                ? "is-active"
                : "";
          return (
            <span key={stage.id} className={`pipeline-step ${stateClass}`}>
              <span className="pipeline-step-dot" />
              <span>{stage.shortLabel}</span>
            </span>
          );
        })}
      </div>

      <div className="blade-focal-frame">
        <div className="blade-focal-inner">
          <AgentThinkingIndicator
            action={currentMeta.action}
            palette="prism-chrome"
            variant="inline"
            className="blade-thinking"
            label={currentMeta.label}
            detail={detail}
            elapsedSeconds={elapsedSeconds}
          />
        </div>
      </div>

      {lc0CpuFallback && (
        <div className="lc0-cpu-warning">
          CPU fallback ({progress.backend}) — install Lc0 with OpenCL/CUDA for GPU acceleration.
        </div>
      )}

      <div className="progress-bar-wrap">
        <div className="progress-bar-track">
          <div
            className={`progress-bar-fill${progress.phase === "lc0" ? " lc0-fill" : ""}${!hasDeterminateProgress ? " is-indeterminate" : ""}`}
            style={hasDeterminateProgress ? { width: `${pct}%` } : undefined}
          />
        </div>
        <div className="progress-meta-row">
          <span className="progress-count">
            {hasDeterminateProgress ? `${pct}%` : "Working…"}
          </span>
          {progress.phase === "lc0" && progress.backend && (
            <span
              className="lc0-backend-badge"
              data-gpu={
                !["eigen", "trivial", "random", "unknown", "policy"].includes(
                  progress.backend,
                )
              }
            >
              {progress.backend}
            </span>
          )}
        </div>
      </div>

      {classifiedMoments.length > 0 && (
        <div className="discovered-moments-strip">
          <div className="discovered-moments-title">
            Key moments detected ({classifiedMoments.length})
          </div>
          <div className="discovered-moments-list">
            {classifiedMoments.map((m, idx) => (
              <span
                key={`${m.moveNumber}-${m.side}-${idx}`}
                className={`discovered-chip${activeLlmFen === m.fen ? " is-current" : ""}`}
              >
                <span className={`category-badge badge-${m.category}`}>
                  {m.category.replace("_", " ")}
                </span>
                <span>
                  {m.moveNumber}. {m.moveSan}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        className="action-button progress-cancel-btn"
        onClick={onCancel}
      >
        Cancel analysis
      </button>
    </div>
  );
}
