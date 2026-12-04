import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import {
  applyCapitalization,
  computeGameHash,
  determineGameResult,
  filterCriticalMoments,
  moveInfoAt,
  uciToSan,
  type PositionEval,
} from "../gameAnalysis";

function evalFromWhiteCp(
  cpWhite: number,
  sideToMove: "w" | "b",
  bestUci = "e2e4",
): PositionEval {
  // PositionEval stores side-to-move centipawns (UCI convention)
  const cp = sideToMove === "w" ? cpWhite : -cpWhite;
  return {
    scoreCp: cp,
    scoreMate: null,
    topLines: [{ scoreCp: cp, scoreMate: null, pv: [bestUci] }],
  };
}

describe("gameAnalysis", () => {
  it("computes stable deterministic hashes for a game history", () => {
    const history = [
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
    ];
    expect(computeGameHash(history)).toBe(computeGameHash([...history]));
    expect(computeGameHash(history)).not.toBe(computeGameHash([history[0]]));
  });

  it("derives game result from board state and PGN headers", () => {
    const startFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const afterE4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

    // Single-position history (no moves) always reports unknown
    expect(determineGameResult([startFen], "white", "1-0")).toBe("unknown");

    // Ongoing game uses PGN result header (resignation / timeout)
    const played = [startFen, afterE4];
    expect(determineGameResult(played, "white", "1-0")).toBe("win");
    expect(determineGameResult(played, "black", "1-0")).toBe("loss");
    expect(determineGameResult(played, "white", "1/2-1/2")).toBe("draw");
    expect(determineGameResult(played, "white", undefined)).toBe("unknown");

    // Checkmate overrides without needing a PGN result header
    const foolsMate = [
      startFen,
      "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3",
    ];
    expect(determineGameResult(foolsMate, "black")).toBe("win");
    expect(determineGameResult(foolsMate, "white")).toBe("loss");
  });

  it("tracks move numbers and side from FENs", () => {
    const g = new Chess();
    const fens = [g.fen()];
    g.move("e4");
    fens.push(g.fen());
    g.move("e5");
    fens.push(g.fen());

    expect(moveInfoAt(fens, 0)).toEqual({ moveNumber: 1, side: "white" });
    expect(moveInfoAt(fens, 1)).toEqual({ moveNumber: 1, side: "black" });
  });

  it("converts UCI PV lines to SAN cleanly", () => {
    const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    expect(uciToSan(start, ["e2e4", "e7e5", "g1f3"])).toEqual([
      "e4",
      "e5",
      "Nf3",
    ]);
  });

  it("flags blunders and links opponent mistakes to capitalized replies", () => {
    const g = new Chess();
    const fens = [g.fen()];
    const sans = ["e4", "e5", "Nf3", "f6", "Nxe5"];
    for (const san of sans) {
      g.move(san);
      fens.push(g.fen());
    }

    // Move 1: e4 (equal)
    // Move 1...: e5 (equal)
    // Move 2: Nf3 (equal)
    // Move 2...: f6 (Black slips by +3.5 pawns for White -> opportunity!)
    // Move 3: Nxe5 (White maintains the +3.5 advantage -> capitalized!)
    const evals: PositionEval[] = [
      evalFromWhiteCp(20, "w", "e2e4"),
      evalFromWhiteCp(20, "b", "e7e5"),
      evalFromWhiteCp(25, "w", "g1f3"),
      evalFromWhiteCp(30, "b", "b8c6"),
      evalFromWhiteCp(380, "w", "f3e5"),
      evalFromWhiteCp(375, "b", "d8e7"),
    ];

    const { moments } = filterCriticalMoments(
      fens,
      sans,
      evals,
      true,
      true,
      true,
      "white",
    );
    const merged = applyCapitalization(
      moments,
      fens,
      sans,
      evals,
      "white",
      true,
    );

    const capitalized = merged.find((m) => m.category === "capitalized");
    expect(capitalized).toBeDefined();
    expect(capitalized?.moveSan).toBe("Nxe5");
    expect(capitalized?.side).toBe("white");
  });
});
