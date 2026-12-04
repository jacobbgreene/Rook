// Interactive SVG evaluation advantage graph for ReportView.
// Shows the game's evaluation arc across every ply with critical-moment markers;
// clicking any point jumps the board straight to that move.
import { useMemo, useState, type MouseEvent } from "react";
import { evalToWhitePawns } from "../chessHelpers";
import {
  moveInfoAt,
  type CriticalMomentWithExplanation,
  type PositionEval,
} from "../gameAnalysis";

interface EvalGraphProps {
  evaluations: PositionEval[] | null;
  fens: string[];
  sanMoves: string[];
  moments: CriticalMomentWithExplanation[];
  currentMoveIndex: number;
  perspective: "white" | "black";
  onSelectPly: (historyIndex: number) => void;
}

const MOMENT_DOT_COLOR: Record<string, string> = {
  blunder: "#ff6b6b",
  mistake: "#ffb067",
  inaccuracy: "#e8d44d",
  turning_point: "#6bc5ff",
  great_move: "#4ade80",
  capitalized: "#4ade80",
  brilliant: "#fbbf24",
  trap: "#f472b6",
  golden_opportunity: "#f472b6",
  critical: "#22d3ee",
  opportunity: "#c4b5fd",
};

const WIDTH = 520;
const HEIGHT = 76;
const PAD_Y = 6;
const MID_Y = HEIGHT / 2;
const CAP_PAWNS = 8;

function pawnsToY(pawns: number): number {
  // Smooth soft-saturation curve so +-1.5 swings are clearly visible while
  // +-8+ positions clamp cleanly inside the chart bounds.
  const normalized = Math.tanh(pawns / 3.6);
  return MID_Y - normalized * (MID_Y - PAD_Y);
}

function formatEvalShort(ev: PositionEval | undefined, fen: string): string {
  if (!ev) return "0.0";
  const sideToMove = fen.split(" ")[1] === "b" ? "b" : "w";
  if (ev.scoreMate !== null) {
    const whiteMate = sideToMove === "b" ? -ev.scoreMate : ev.scoreMate;
    return whiteMate >= 0 ? `+M${Math.abs(whiteMate)}` : `-M${Math.abs(whiteMate)}`;
  }
  if (ev.scoreCp !== null) {
    const whitePawns = (sideToMove === "b" ? -ev.scoreCp : ev.scoreCp) / 100;
    return `${whitePawns >= 0 ? "+" : ""}${whitePawns.toFixed(1)}`;
  }
  return "0.0";
}

export function EvalGraph({
  evaluations,
  fens,
  sanMoves,
  moments,
  currentMoveIndex,
  perspective,
  onSelectPly,
}: EvalGraphProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const count = evaluations?.length ?? 0;

  const { linePath, whiteAreaPath, blackAreaPath, points, momentByPly } =
    useMemo(() => {
      if (!evaluations || evaluations.length < 2) {
        return {
          linePath: "",
          whiteAreaPath: "",
          blackAreaPath: "",
          points: [] as { x: number; y: number; pawns: number }[],
          momentByPly: new Map<number, CriticalMomentWithExplanation>(),
        };
      }

      const n = evaluations.length;
      const pts = evaluations.map((ev, idx) => {
        const fen = fens[idx] ?? fens[fens.length - 1] ?? "";
        const whitePawns = evalToWhitePawns(ev, fen, CAP_PAWNS);
        // Flip vertically when viewing from Black's perspective so "up = good for you"
        const oriented = perspective === "black" ? -whitePawns : whitePawns;
        const x = (idx / (n - 1)) * WIDTH;
        const y = pawnsToY(oriented);
        return { x, y, pawns: whitePawns };
      });

      const line = pts
        .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(" ");

      const areaBase = `${line} L${WIDTH},${MID_Y} L0,${MID_Y} Z`;

      // Map moment to ply index in `fens` (move index i -> ply i + 1)
      const map = new Map<number, CriticalMomentWithExplanation>();
      for (const m of moments) {
        for (let i = 0; i < sanMoves.length; i++) {
          const info = moveInfoAt(fens, i);
          if (info.moveNumber === m.moveNumber && info.side === m.side) {
            map.set(i + 1, m);
            break;
          }
        }
      }

      return {
        linePath: line,
        whiteAreaPath: areaBase,
        blackAreaPath: areaBase,
        points: pts,
        momentByPly: map,
      };
    }, [evaluations, fens, sanMoves, moments, perspective]);

  if (!evaluations || count < 2) return null;

  const activeIdx = Math.max(0, Math.min(currentMoveIndex, count - 1));
  const inspectedIdx = hoverIdx ?? activeIdx;
  const inspectedMove =
    inspectedIdx > 0 && sanMoves[inspectedIdx - 1]
      ? (() => {
          const info = moveInfoAt(fens, inspectedIdx - 1);
          const dots = info.side === "white" ? "." : "...";
          return `${info.moveNumber}${dots} ${sanMoves[inspectedIdx - 1]}`;
        })()
      : "Start";
  const inspectedEval = formatEvalShort(
    evaluations[inspectedIdx],
    fens[inspectedIdx] ?? "",
  );
  const inspectedMoment = momentByPly.get(inspectedIdx);

  const indexFromMouse = (e: MouseEvent<SVGSVGElement>): number => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return activeIdx;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    return Math.round(ratio * (count - 1));
  };

  const activePoint = points[activeIdx];
  const hoverPoint = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="eval-graph-card">
      <div className="eval-graph-header">
        <span className="eval-graph-title">
          Advantage ({perspective === "white" ? "White up" : "Black up"})
        </span>
        <span className="eval-graph-readout">
          {inspectedMove} · {inspectedEval}
          {inspectedMoment ? ` · ${inspectedMoment.category.replace("_", " ")}` : ""}
        </span>
      </div>

      <svg
        className="eval-graph-svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Game evaluation advantage chart"
        onMouseMove={(e) => setHoverIdx(indexFromMouse(e))}
        onMouseLeave={() => setHoverIdx(null)}
        onClick={(e) => onSelectPly(indexFromMouse(e))}
      >
        <defs>
          <clipPath id="rook-eval-above">
            <rect x="0" y="0" width={WIDTH} height={MID_Y} />
          </clipPath>
          <clipPath id="rook-eval-below">
            <rect x="0" y={MID_Y} width={WIDTH} height={HEIGHT - MID_Y} />
          </clipPath>
        </defs>

        {/* Background bands */}
        <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="#11141c" rx="4" />

        {/* Subtle reference lines */}
        <line
          x1="0"
          y1={MID_Y}
          x2={WIDTH}
          y2={MID_Y}
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Advantage fill above and below midline */}
        <path
          d={whiteAreaPath}
          clipPath="url(#rook-eval-above)"
          fill={
            perspective === "white"
              ? "rgba(232, 238, 248, 0.28)"
              : "rgba(122, 179, 255, 0.28)"
          }
        />
        <path
          d={blackAreaPath}
          clipPath="url(#rook-eval-below)"
          fill="rgba(255, 107, 107, 0.2)"
        />

        {/* Evaluation curve */}
        <path
          d={linePath}
          fill="none"
          stroke="rgba(226, 234, 248, 0.85)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />

        {/* Critical moment markers */}
        {Array.from(momentByPly.entries()).map(([ply, m]) => {
          const pt = points[ply];
          if (!pt) return null;
          const color = MOMENT_DOT_COLOR[m.category] ?? "#7ab3ff";
          const isCurrent = ply === activeIdx;
          return (
            <circle
              key={`${ply}-${m.category}`}
              cx={pt.x}
              cy={pt.y}
              r={isCurrent ? 4.4 : 3.2}
              fill={color}
              stroke="#0f1117"
              strokeWidth="1.2"
            />
          );
        })}

        {/* Hover cursor */}
        {hoverPoint && hoverIdx !== activeIdx && (
          <line
            x1={hoverPoint.x}
            y1={2}
            x2={hoverPoint.x}
            y2={HEIGHT - 2}
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="1"
          />
        )}

        {/* Active move cursor */}
        {activePoint && (
          <>
            <line
              x1={activePoint.x}
              y1={2}
              x2={activePoint.x}
              y2={HEIGHT - 2}
              stroke="#7ab3ff"
              strokeWidth="1.5"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="3.8"
              fill="#7ab3ff"
              stroke="#0f1117"
              strokeWidth="1.4"
            />
          </>
        )}
      </svg>
    </div>
  );
}
