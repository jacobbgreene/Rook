// Official Lichess default chess piece set ("cburnett" by Colin M.L. Burnett,
// sourced from lichess-org/lila, licensed under CC-BY-SA-3.0 / GPLv2+).
// Bundled locally via Vite asset imports so Rook works 100% offline in Tauri.
import type { CSSProperties } from "react";
import type { PieceRenderObject } from "react-chessboard";

import wP from "../assets/pieces/cburnett/wP.svg";
import wN from "../assets/pieces/cburnett/wN.svg";
import wB from "../assets/pieces/cburnett/wB.svg";
import wR from "../assets/pieces/cburnett/wR.svg";
import wQ from "../assets/pieces/cburnett/wQ.svg";
import wK from "../assets/pieces/cburnett/wK.svg";
import bP from "../assets/pieces/cburnett/bP.svg";
import bN from "../assets/pieces/cburnett/bN.svg";
import bB from "../assets/pieces/cburnett/bB.svg";
import bR from "../assets/pieces/cburnett/bR.svg";
import bQ from "../assets/pieces/cburnett/bQ.svg";
import bK from "../assets/pieces/cburnett/bK.svg";

export type PieceCode =
  | "wP"
  | "wN"
  | "wB"
  | "wR"
  | "wQ"
  | "wK"
  | "bP"
  | "bN"
  | "bB"
  | "bR"
  | "bQ"
  | "bK";

export const LICHESS_PIECE_URLS: Record<PieceCode, string> = {
  wP,
  wN,
  wB,
  wR,
  wQ,
  wK,
  bP,
  bN,
  bB,
  bR,
  bQ,
  bK,
};

function makePieceRenderer(src: string, label: string) {
  return (props?: { svgStyle?: CSSProperties }) => (
    <img
      src={src}
      alt={label}
      draggable={false}
      style={{
        width: "100%",
        height: "100%",
        display: "block",
        padding: "3%",
        pointerEvents: "none",
        userSelect: "none",
        ...props?.svgStyle,
      }}
    />
  );
}

export const LICHESS_PIECES: PieceRenderObject = {
  wP: makePieceRenderer(wP, "White Pawn"),
  wN: makePieceRenderer(wN, "White Knight"),
  wB: makePieceRenderer(wB, "White Bishop"),
  wR: makePieceRenderer(wR, "White Rook"),
  wQ: makePieceRenderer(wQ, "White Queen"),
  wK: makePieceRenderer(wK, "White King"),
  bP: makePieceRenderer(bP, "Black Pawn"),
  bN: makePieceRenderer(bN, "Black Knight"),
  bB: makePieceRenderer(bB, "Black Bishop"),
  bR: makePieceRenderer(bR, "Black Rook"),
  bQ: makePieceRenderer(bQ, "Black Queen"),
  bK: makePieceRenderer(bK, "Black King"),
};
