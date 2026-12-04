/** Strip LaTeX $...$ delimiters that LLMs wrap around chess notation. */
export const stripLatex = (text: string) => text.replace(/\$([^$]+)\$/g, "$1");

/** True when running inside the Tauri desktop webview (false in Vite browser preview). */
export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}
