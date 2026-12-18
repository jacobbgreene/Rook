// Keyboard shortcut reference modal.
import { PopIn } from "../animate";

const SHORTCUTS: [string, string][] = [
  ["←", "Previous move"],
  ["→", "Next move"],
  [",", "Jump to start"],
  [".", "Jump to end"],
  ["↓", "Enter suggested best line (report, main line)"],
  ["↑", "Return to main line (report, in variation)"],
  ["f", "Flip board orientation"],
  ["Space", "Pause / resume live Stockfish analysis"],
  ["Ctrl+B", "Collapse / expand navigation sidebar"],
];

export function ShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="api-key-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
    >
      <PopIn
        className="api-key-modal"
        style={{ maxWidth: "440px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>
          <span>Keyboard Shortcuts</span>
          <button
            className="api-key-modal-close"
            onClick={onClose}
            aria-label="Close shortcuts"
          >
            ✕
          </button>
        </h2>
        <table className="shortcuts-table">
          <tbody>
            {SHORTCUTS.map(([key, desc]) => (
              <tr key={key}>
                <td>
                  <kbd>{key}</kbd>
                </td>
                <td>{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </PopIn>
    </div>
  );
}
