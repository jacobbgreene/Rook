/** Strip LaTeX $...$ delimiters that LLMs wrap around chess notation. */
export const stripLatex = (text: string) => text.replace(/\$([^$]+)\$/g, "$1");

/** True when running inside the Tauri desktop webview (false in Vite browser preview). */
export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Human-readable display title for a saved report or game header. */
export function formatReportTitle(meta: {
  name?: string | null;
  whitePlayer?: string | null;
  blackPlayer?: string | null;
  openingMoves?: string;
}): string {
  const customName = meta.name?.trim();
  if (customName) return customName;
  if (meta.whitePlayer || meta.blackPlayer) {
    return `${meta.whitePlayer ?? "White"} – ${meta.blackPlayer ?? "Black"}`;
  }
  return meta.openingMoves || "Untitled game";
}
