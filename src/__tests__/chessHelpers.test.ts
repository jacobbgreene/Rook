import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import {
  buildExportPgn,
  buildPgn,
  computeBestMoveArrows,
  computeSquareStyles,
  evalToWhitePawns,
  getGameStatusBadge,
  isPromotionMove,
  parseScore,
  reconstructSansFromHistory,
} from "../chessHelpers";
import { formatReportTitle } from "../utils";

describe("chessHelpers", () => {
  it("builds PGN from standard start and custom black-to-move FEN", () => {
    expect(buildPgn(["e4", "e5", "Nf3", "Nc6"])).toBe("1. e4 e5 2. Nf3 Nc6");

    const blackToMoveFen =
      "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 5";
    expect(buildPgn(["e5", "Nf3", "Nc6"], blackToMoveFen)).toBe(
      "5... e5 6. Nf3 Nc6",
    );
  });

  it("formats export PGN with headers when present", () => {
    const pgn = buildExportPgn(["e4", "e5"], undefined, {
      white: "Alice",
      black: "Bob",
      result: "1-0",
    });
    expect(pgn).toContain('[White "Alice"]');
    expect(pgn).toContain('[Black "Bob"]');
    expect(pgn).toContain('[Result "1-0"]');
    expect(pgn).toContain("1. e4 e5 1-0");
  });

  it("reconstructs SAN moves accurately from FEN history", () => {
    const g = new Chess();
    const fens = [g.fen()];
    for (const san of ["e4", "c5", "Nf3", "d6", "d4", "cxd4"]) {
      g.move(san);
      fens.push(g.fen());
    }
    expect(reconstructSansFromHistory(fens)).toEqual([
      "e4",
      "c5",
      "Nf3",
      "d6",
      "d4",
      "cxd4",
    ]);
  });

  it("detects legal pawn promotions and rejects non-promotions", () => {
    const whitePromo = "8/4P3/8/8/8/8/k7/4K3 w - - 0 1";
    expect(isPromotionMove(whitePromo, "e7", "e8")).toBe(true);
    expect(isPromotionMove(whitePromo, "e1", "d1")).toBe(false);

    // Blocked square e8 is not a legal promotion
    const blockedPromo = "4n3/4P3/8/8/8/8/k7/4K3 w - - 0 1";
    expect(isPromotionMove(blockedPromo, "e7", "e8")).toBe(false);
    // Diagonal capture onto d8 IS a legal promotion
    const capturePromo = "3n4/4P3/8/8/8/8/k7/4K3 w - - 0 1";
    expect(isPromotionMove(capturePromo, "e7", "d8")).toBe(true);
  });

  it("normalizes engine evals to white-perspective pawns with capping", () => {
    const whiteTurn = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const blackTurn = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

    expect(
      evalToWhitePawns({ scoreCp: 150, scoreMate: null, topLines: [] }, whiteTurn),
    ).toBe(1.5);
    expect(
      evalToWhitePawns({ scoreCp: 150, scoreMate: null, topLines: [] }, blackTurn),
    ).toBe(-1.5);
    // Clamps extreme scores
    expect(
      evalToWhitePawns({ scoreCp: 2000, scoreMate: null, topLines: [] }, whiteTurn, 8),
    ).toBe(8);
    // Mate from Black's turn flips to White perspective
    expect(
      evalToWhitePawns({ scoreCp: null, scoreMate: 3, topLines: [] }, blackTurn, 8),
    ).toBe(-8);
  });

  it("parses mate and centipawn scores", () => {
    expect(parseScore("1.45")).toBeCloseTo(1.45);
    expect(parseScore("-0.80")).toBeCloseTo(-0.8);
    expect(parseScore("M3")).toBe(100);
    expect(parseScore("M-2")).toBe(-100);
  });

  it("flags blunder arrows when best line is winning and alternative loses", () => {
    const arrows = computeBestMoveArrows({
      1: {
        multipv: 1,
        depth: 12,
        score: "2.50",
        moves: ["Qh5+"],
        rawMoves: ["d1h5"],
        rawFirstMove: "d1h5",
      },
      2: {
        multipv: 2,
        depth: 12,
        score: "-1.20",
        moves: ["Nf3"],
        rawMoves: ["g1f3"],
        rawFirstMove: "g1f3",
      },
    });
    const blunderArrow = arrows.find((a) => a.startSquare === "g1");
    expect(blunderArrow?.color).toContain("255, 85, 85");
  });

  it("reports checkmate, stalemate, check, and normal status badges", () => {
    const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    expect(getGameStatusBadge(start)).toBeNull();

    // Fool's mate (White checkmated)
    const foolsMate =
      "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
    expect(getGameStatusBadge(foolsMate)).toEqual({
      text: "Checkmate · Black wins",
      isCheckmate: true,
    });

    // Stalemate
    const stalemate = "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1";
    expect(getGameStatusBadge(stalemate)).toEqual({
      text: "Draw · Stalemate",
      isCheckmate: false,
    });
  });

  it("computes legal destination indicators when a square is selected", () => {
    const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const styles = computeSquareStyles({
      currentMoveIndex: 0,
      gameHistory: [start],
      gameSanList: [],
      postGameReport: null,
      activeTab: "analysis",
      selectedSquare: "e2",
      currentFen: start,
    });
    expect(styles.e2?.backgroundColor).toBeDefined();
    expect(styles.e3?.backgroundImage).toContain("radial-gradient");
    expect(styles.e4?.backgroundImage).toContain("radial-gradient");
  });

  it("formats report titles from custom name, player names, or opening moves", () => {
    expect(
      formatReportTitle({
        name: "Club Championship Rd 3",
        whitePlayer: "Alice",
        blackPlayer: "Bob",
        openingMoves: "1. e4 c5",
      }),
    ).toBe("Club Championship Rd 3");
    expect(
      formatReportTitle({
        whitePlayer: "Alice",
        blackPlayer: "Bob",
        openingMoves: "1. e4 c5",
      }),
    ).toBe("Alice – Bob");
    expect(formatReportTitle({ whitePlayer: "Alice" })).toBe("Alice – Black");
    expect(formatReportTitle({ openingMoves: "1. d4 d5 2. c4" })).toBe(
      "1. d4 d5 2. c4",
    );
    expect(formatReportTitle({})).toBe("Untitled game");
  });
});
