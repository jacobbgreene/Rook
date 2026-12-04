// Pure chess & board helper functions extracted from App.tsx so they can be
// shared cleanly across components and unit-tested in isolation.
import { Chess, type Square } from "chess.js";
import {
  moveInfoAt,
  uciToSan,
  type GameAnalysisReport,
  type PositionEval,
} from "./gameAnalysis";
import type { EngineThought } from "./useLiveEngine";

export interface BoardArrow {
  startSquare: string;
  endSquare: string;
  color: string;
}

export const EMPTY_ARROWS: BoardArrow[] = [];

/** Reconstruct SAN moves from a FEN history (used for on-demand operations). */
export function reconstructSansFromHistory(
  fens: string[],
  endIndex?: number,
): string[] {
  const limit = endIndex ?? fens.length - 1;
  const sanMoves: string[] = [];
  for (let i = 0; i < limit; i++) {
    const tempGame = new Chess(fens[i]);
    const toFen = fens[i + 1];
    for (const san of tempGame.moves()) {
      tempGame.move(san);
      if (tempGame.fen() === toFen) {
        sanMoves.push(san);
        break;
      }
      tempGame.undo();
    }
  }
  return sanMoves;
}

/** Format a SAN move list into readable PGN move text respecting custom start FENs. */
export function buildPgn(sanMoves: string[], startFen?: string): string {
  let startMove = 1;
  let blackFirst = false;
  if (startFen) {
    const parts = startFen.split(" ");
    startMove = parseInt(parts[5], 10) || 1;
    blackFirst = parts[1] === "b";
  }
  let pgn = "";
  for (let i = 0; i < sanMoves.length; i++) {
    const plyOffset = blackFirst ? i + 1 : i;
    if (plyOffset % 2 === 0) {
      pgn += `${startMove + Math.floor(plyOffset / 2)}. `;
    } else if (i === 0) {
      pgn += `${startMove}... `;
    }
    pgn += sanMoves[i] + " ";
  }
  return pgn.trim();
}

/** Build exportable PGN with optional player & result headers. */
export function buildExportPgn(
  sanMoves: string[],
  startFen?: string,
  meta?: { white?: string; black?: string; result?: string },
): string {
  const headers: string[] = [];
  if (meta?.white) headers.push(`[White "${meta.white}"]`);
  if (meta?.black) headers.push(`[Black "${meta.black}"]`);
  if (meta?.result) headers.push(`[Result "${meta.result}"]`);
  const standardStart =
    "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  if (startFen && startFen !== standardStart) {
    headers.push(`[SetUp "1"]`);
    headers.push(`[FEN "${startFen}"]`);
  }
  const movetext = buildPgn(sanMoves, startFen);
  const body = meta?.result
    ? `${movetext}${movetext ? " " : ""}${meta.result}`
    : movetext;
  return headers.length > 0 ? `${headers.join("\n")}\n\n${body}` : body;
}

/** Parse a formatted engine score string ("+0.42", "-1.20", "M3", "-M2") into pawns. */
export function parseScore(s: string): number {
  if (s.startsWith("M")) {
    const n = parseInt(s.slice(1), 10);
    return n < 0 ? -100 : 100;
  }
  if (s.startsWith("-M")) {
    return -100;
  }
  return parseFloat(s) || 0;
}

/** Convert a stored PositionEval into white-perspective pawns (capped for graphing). */
export function evalToWhitePawns(
  ev: PositionEval | undefined,
  fen: string,
  cap = 8,
): number {
  if (!ev) return 0;
  const sideToMove = fen.split(" ")[1] === "b" ? "b" : "w";
  let whitePawns: number;
  if (ev.scoreMate !== null) {
    const sign = ev.scoreMate >= 0 ? 1 : -1;
    const whiteSign = sideToMove === "b" ? -sign : sign;
    whitePawns = whiteSign * cap;
  } else if (ev.scoreCp !== null) {
    const raw = ev.scoreCp / 100;
    whitePawns = sideToMove === "b" ? -raw : raw;
  } else {
    return 0;
  }
  return Math.max(-cap, Math.min(cap, whitePawns));
}

/** Convert a stored PositionEval + FEN into display-ready EngineThought records. */
export function positionEvalToThoughts(
  ev: PositionEval,
  fen: string,
  nominalDepth: number,
): Record<number, EngineThought> {
  const thoughts: Record<number, EngineThought> = {};
  const formatSc = (line: {
    scoreCp: number | null;
    scoreMate: number | null;
  }) =>
    line.scoreMate !== null
      ? `M${line.scoreMate}`
      : line.scoreCp !== null
        ? (line.scoreCp / 100).toFixed(2)
        : "";

  for (let i = 0; i < ev.topLines.length; i++) {
    const line = ev.topLines[i];
    thoughts[i + 1] = {
      multipv: i + 1,
      depth: nominalDepth,
      score: formatSc(line),
      moves: uciToSan(fen, line.pv),
      rawMoves: line.pv,
      rawFirstMove: line.pv[0] || "",
    };
  }
  return thoughts;
}

/** Compute board arrows from live engine MultiPV lines. */
export function computeBestMoveArrows(
  engineThoughts: Record<number, EngineThought>,
): BoardArrow[] {
  const all = Object.values(engineThoughts);
  const bestLine = all.find((t) => t.multipv === 1);
  const bestScore = bestLine ? parseScore(bestLine.score) : 0;

  return all
    .sort((a, b) => a.multipv - b.multipv)
    .slice(0, 5)
    .reduce<BoardArrow[]>((arrows, thought) => {
      const move = thought.rawFirstMove;
      if (!move || move.length < 4) return arrows;
      const startSquare = move.slice(0, 2);
      const endSquare = move.slice(2, 4);
      if (
        arrows.some(
          (a) => a.startSquare === startSquare && a.endSquare === endSquare,
        )
      ) {
        return arrows;
      }
      const lineScore = parseScore(thought.score);
      const isBlunder =
        thought.multipv !== 1 && bestScore > 1.0 && lineScore < 0;
      let color = "rgba(148, 163, 184, 0.35)";
      if (isBlunder) color = "rgba(255, 85, 85, 0.72)";
      else if (thought.multipv === 1) color = "rgba(134, 239, 172, 0.76)";
      else if (thought.multipv === 2) color = "rgba(186, 214, 255, 0.56)";
      else if (thought.multipv === 3) color = "rgba(244, 211, 138, 0.5)";
      arrows.push({ startSquare, endSquare, color });
      return arrows;
    }, [])
    .reverse();
}

/** Check whether moving from `sourceSquare` to `targetSquare` is a legal pawn promotion. */
export function isPromotionMove(
  fen: string,
  sourceSquare: string,
  targetSquare: string,
): boolean {
  try {
    const chess = new Chess(fen);
    const piece = chess.get(sourceSquare as Square);
    if (!piece || piece.type !== "p") return false;
    const rank = targetSquare[1];
    if ((piece.color === "w" && rank !== "8") || (piece.color === "b" && rank !== "1")) {
      return false;
    }
    const moves = chess.moves({ square: sourceSquare as Square, verbose: true });
    return moves.some((m) => m.to === targetSquare && Boolean(m.promotion));
  } catch {
    return false;
  }
}

/** Compute square highlights for last move + optional selected piece legal moves. */
export function computeSquareStyles(params: {
  currentMoveIndex: number;
  gameHistory: string[];
  gameSanList: string[];
  postGameReport: GameAnalysisReport | null;
  activeTab: string;
  selectedSquare: string | null;
  currentFen: string;
}): Record<string, React.CSSProperties> {
  const styles: Record<string, React.CSSProperties> = {};
  const {
    currentMoveIndex,
    gameHistory,
    gameSanList,
    postGameReport,
    activeTab,
    selectedSquare,
    currentFen,
  } = params;

  // Last-move highlight
  if (currentMoveIndex > 0) {
    const prevFen = gameHistory[currentMoveIndex - 1];
    const san = gameSanList[currentMoveIndex - 1];
    if (prevFen && san) {
      try {
        const g = new Chess(prevFen);
        const move = g.move(san);
        if (move) {
          let bg = "rgba(165, 209, 255, 0.22)";
          let frame = "inset 0 0 0 1.5px rgba(180, 214, 255, 0.72)";
          if (postGameReport && activeTab === "report") {
            const { moveNumber: moveNum, side } = moveInfoAt(
              gameHistory,
              currentMoveIndex - 1,
            );
            const moment = postGameReport.criticalMoments.find(
              (m) => m.moveNumber === moveNum && m.side === side,
            );
            if (moment) {
              switch (moment.category) {
                case "blunder":
                  bg = "rgba(255, 80, 80, 0.36)";
                  frame = "inset 0 0 0 2px rgba(255, 107, 107, 0.9)";
                  break;
                case "mistake":
                  bg = "rgba(255, 165, 0, 0.32)";
                  frame = "inset 0 0 0 2px rgba(255, 176, 103, 0.85)";
                  break;
                case "inaccuracy":
                  bg = "rgba(240, 180, 50, 0.3)";
                  frame = "inset 0 0 0 2px rgba(232, 212, 77, 0.85)";
                  break;
                case "turning_point":
                  bg = "rgba(80, 180, 255, 0.32)";
                  frame = "inset 0 0 0 2px rgba(107, 197, 255, 0.85)";
                  break;
                case "great_move":
                case "capitalized":
                  bg = "rgba(74, 222, 128, 0.34)";
                  frame = "inset 0 0 0 2px rgba(94, 226, 154, 0.9)";
                  break;
                case "brilliant":
                  bg = "rgba(251, 191, 36, 0.34)";
                  frame = "inset 0 0 0 2px rgba(251, 191, 36, 0.9)";
                  break;
                case "trap":
                case "golden_opportunity":
                  bg = "rgba(244, 114, 182, 0.34)";
                  frame = "inset 0 0 0 2px rgba(244, 114, 182, 0.9)";
                  break;
                case "critical":
                  bg = "rgba(34, 211, 238, 0.34)";
                  frame = "inset 0 0 0 2px rgba(103, 232, 249, 0.9)";
                  break;
                case "opportunity":
                  bg = "rgba(196, 181, 253, 0.32)";
                  frame = "inset 0 0 0 2px rgba(196, 181, 253, 0.85)";
                  break;
              }
            }
          }
          styles[move.from] = { backgroundColor: bg, boxShadow: frame };
          styles[move.to] = { backgroundColor: bg, boxShadow: frame };
        }
      } catch {
        // Ignore malformed history entries
      }
    }
  }

  // Click-to-move selection & sharp geometric legal-move targets
  if (selectedSquare) {
    try {
      const chess = new Chess(currentFen);
      const legal = chess.moves({
        square: selectedSquare as Square,
        verbose: true,
      });
      styles[selectedSquare] = {
        ...styles[selectedSquare],
        backgroundColor: "rgba(165, 209, 255, 0.28)",
        boxShadow: "inset 0 0 0 2px rgba(237, 237, 240, 0.92)",
      };
      for (const m of legal) {
        const isCapture = Boolean(m.captured);
        styles[m.to] = {
          ...styles[m.to],
          backgroundImage: isCapture
            ? "radial-gradient(circle, transparent 58%, rgba(237, 237, 240, 0.72) 60%, rgba(237, 237, 240, 0.72) 72%, transparent 74%)"
            : "radial-gradient(circle, rgba(237, 237, 240, 0.78) 16%, rgba(165, 209, 255, 0.35) 20%, transparent 23%)",
        };
      }
    } catch {
      // Ignore
    }
  }

  return styles;
}

/** Human-readable game status badge (Checkmate / Stalemate / Draw / Check). */
export function getGameStatusBadge(
  fen: string,
): { text: string; isCheckmate: boolean } | null {
  try {
    const chess = new Chess(fen);
    if (chess.isCheckmate()) {
      const winner = chess.turn() === "w" ? "Black" : "White";
      return { text: `Checkmate · ${winner} wins`, isCheckmate: true };
    }
    if (chess.isStalemate()) {
      return { text: "Draw · Stalemate", isCheckmate: false };
    }
    if (chess.isInsufficientMaterial()) {
      return { text: "Draw · Insufficient material", isCheckmate: false };
    }
    if (chess.isThreefoldRepetition()) {
      return { text: "Draw · Threefold repetition", isCheckmate: false };
    }
    if (chess.isDraw()) {
      return { text: "Draw · 50-move rule", isCheckmate: false };
    }
    if (chess.inCheck()) {
      const side = chess.turn() === "w" ? "White" : "Black";
      return { text: `${side} in check`, isCheckmate: false };
    }
    return null;
  } catch {
    return null;
  }
}

/** Build precomputed variation evals when exploring an engine PV line. */
export function buildVariationEvals(
  fen: string,
  sanMoves: string[],
  srcEvals: PositionEval[] | null,
  srcIndex: Map<string, number> | null,
  nominalDepth: number,
): Map<string, { score: string; thoughts: Record<number, EngineThought> }> {
  const result = new Map<
    string,
    { score: string; thoughts: Record<number, EngineThought> }
  >();
  if (!srcEvals || !srcIndex) return result;

  const srcIdx = srcIndex.get(fen) ?? -1;
  if (srcIdx < 0 || !srcEvals[srcIdx]) return result;

  const topLine = srcEvals[srcIdx].topLines[0];
  const lineFollowsPv =
    !!topLine?.pv.length && uciToSan(fen, [topLine.pv[0]])[0] === sanMoves[0];
  if (!topLine || !lineFollowsPv) return result;

  const walker = new Chess(fen);
  for (let d = 0; d < sanMoves.length; d++) {
    try {
      walker.move(sanMoves[d]);
    } catch {
      break;
    }
    const posFen = walker.fen();
    const p = d + 1;
    const signedCp =
      topLine.scoreCp !== null
        ? p % 2 === 1
          ? -topLine.scoreCp
          : topLine.scoreCp
        : null;
    const signedMate =
      topLine.scoreMate !== null
        ? (() => {
            const n = topLine.scoreMate!;
            const mag = Math.max(1, Math.floor((2 * Math.abs(n) - p) / 2));
            const signed = Math.sign(n) * mag;
            return p % 2 === 1 ? -signed : signed;
          })()
        : null;
    const score =
      signedMate !== null
        ? `M${signedMate}`
        : signedCp !== null
          ? (signedCp / 100).toFixed(2)
          : "";
    const remainingPv = topLine.pv.slice(d + 1);
    const pvWalker = new Chess(posFen);
    const pvSan: string[] = [];
    const pvUci: string[] = [];
    for (const uci of remainingPv) {
      if (uci.length < 4) break;
      try {
        const r = pvWalker.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci.length >= 5 ? uci[4] : undefined,
        });
        if (r) {
          pvSan.push(r.san);
          pvUci.push(uci);
        } else break;
      } catch {
        break;
      }
    }
    result.set(posFen, {
      score,
      thoughts: {
        1: {
          multipv: 1,
          depth: nominalDepth,
          score,
          moves: pvSan,
          rawMoves: pvUci,
          rawFirstMove: pvUci[0] || "",
        },
      },
    });
  }
  return result;
}
