// Obsidian Blade AI Coach console: prismatic focal bay, grounded strategic
// briefing thread, clickable move chips, and slashed quick prompts.
import { useEffect, useRef, useState } from "react";
import { stripLatex } from "../utils";
import { ChessMarkdown } from "./ChessMarkdown";
import {
  ANALYSIS_MODELS,
  PROVIDER_LABELS,
  type ApiKeyStatus,
} from "./SettingsModal";
import { CoachIcon, SendIcon } from "../icons";
import {
  AgentThinkingIcon,
  AgentThinkingIndicator,
} from "./AgentThinking";

export interface CoachMessage {
  id: string;
  role: "user" | "assistant" | "error";
  content: string;
  retryQuestion?: string;
}

interface CoachPaneProps {
  messages: CoachMessage[];
  isLoading: boolean;
  canAsk: boolean;
  isDesktopRuntime: boolean;
  apiKeyStatus: ApiKeyStatus | null;
  onAskCoach: (question?: string) => void;
  onClearThread: () => void;
  onMoveClick: (san: string) => void;
  canNavigateMove: (san: string) => boolean;
  onOpenSettings: () => void;
}

const QUICK_PROMPTS: { tag: string; prompt: string }[] = [
  { tag: "/ BEST PLAN", prompt: "What's my best plan here?" },
  { tag: "/ THREATS", prompt: "What is my opponent threatening?" },
  { tag: "/ TOP MOVE", prompt: "Why is the top engine move best?" },
];

function providerHasKey(
  status: ApiKeyStatus | null,
  provider: "anthropic" | "gemini" | "openai",
): boolean {
  if (!status) return false;
  if (provider === "anthropic") return status.anthropic_set;
  if (provider === "gemini") return status.gemini_set;
  return status.openai_set;
}

export function CoachPane({
  messages,
  isLoading,
  canAsk,
  isDesktopRuntime,
  apiKeyStatus,
  onAskCoach,
  onClearThread,
  onMoveClick,
  canNavigateMove,
  onOpenSettings,
}: CoachPaneProps) {
  const [question, setQuestion] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const threadRef = useRef<HTMLDivElement>(null);

  // Live elapsed timer while Coach is reasoning
  useEffect(() => {
    if (!isLoading) {
      setElapsed(0);
      return;
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      setElapsed((Date.now() - start) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [isLoading]);

  // Keep newest coach message scrolled into view
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isLoading]);

  const selectedModel = ANALYSIS_MODELS.find(
    (m) => m.id === apiKeyStatus?.analysis_model,
  );
  const hasKey = selectedModel
    ? providerHasKey(apiKeyStatus, selectedModel.provider)
    : false;
  const modelLabel = selectedModel
    ? selectedModel.label.split(" — ")[0]
    : apiKeyStatus?.analysis_model || "Default model";

  const submitQuestion = () => {
    const trimmed = question.trim();
    if (!trimmed || isLoading || !canAsk) return;
    setQuestion("");
    onAskCoach(trimmed);
  };

  return (
    <div className="coach-pane">
      <div className="blade-focal-frame">
        <div className="blade-focal-inner">
          <div className="blade-focal-left">
            <div className="blade-focal-well" aria-hidden="true">
              <AgentThinkingIcon
                action="reasoning"
                palette="prism-chrome"
                size={26}
                paused={!isLoading}
                decorative
              />
            </div>
            <div className="blade-focal-copy">
              <span className="blade-focal-title">
                {isLoading
                  ? `REASONING · ${elapsed.toFixed(1)}S`
                  : "AI COACH CONSOLE"}
              </span>
              {selectedModel && !hasKey ? (
                <button
                  className="coach-model-pill missing-key"
                  onClick={onOpenSettings}
                  title={`Add a ${PROVIDER_LABELS[selectedModel.provider]} API key in Settings`}
                >
                  {modelLabel} · ADD KEY
                </button>
              ) : (
                <span
                  className="coach-model-pill"
                  title={`Active AI coach model: ${modelLabel}`}
                >
                  {modelLabel}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
            {messages.length > 0 && !isLoading && (
              <button
                className="blade-slash-btn"
                onClick={onClearThread}
                title="Clear coach thread for this position"
              >
                / CLR
              </button>
            )}
            <button
              className="action-button action-button-primary coach-strategize-btn"
              onClick={() => onAskCoach()}
              disabled={isLoading || !canAsk}
            >
              <CoachIcon />
              <span>{isLoading ? "THINKING" : "STRATEGIZE"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="blade-section-divider">
        <span>// COACH BRIEFING</span>
        <div className="blade-divider-line" />
      </div>

      <div className="coach-thread" ref={threadRef}>
        {messages.length === 0 && !isLoading ? (
          <div className="coach-empty">
            <div>
              Grounded tactical guidance anchored strictly to Stockfish&apos;s
              verified candidate lines. Click any SAN move inside replies to
              play it on the board.
            </div>
            <div className="coach-quick-prompts">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.tag}
                  className="coach-prompt-chip"
                  disabled={!canAsk}
                  onClick={() => onAskCoach(item.prompt)}
                  title={item.prompt}
                >
                  {item.tag}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) =>
            msg.role === "user" ? (
              <div key={msg.id} className="coach-bubble coach-bubble-user">
                {msg.content}
              </div>
            ) : msg.role === "error" ? (
              <div key={msg.id} className="coach-bubble coach-bubble-error">
                <span>{msg.content}</span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    className="action-button sri-btn"
                    onClick={() => onAskCoach(msg.retryQuestion)}
                    disabled={isLoading || !canAsk}
                  >
                    Retry
                  </button>
                  <button
                    className="action-button sri-btn"
                    onClick={onOpenSettings}
                  >
                    Settings
                  </button>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="coach-bubble coach-bubble-assistant">
                <ChessMarkdown
                  onMoveClick={onMoveClick}
                  canNavigate={canNavigateMove}
                >
                  {stripLatex(msg.content)}
                </ChessMarkdown>
              </div>
            ),
          )
        )}

        {isLoading && (
          <div className="blade-focal-frame">
            <div className="blade-focal-inner">
              <AgentThinkingIndicator
                action="reasoning"
                palette="prism-chrome"
                variant="inline"
                className="blade-thinking"
                label="Coach is reading the board"
                detail="Translating Stockfish lines into strategic advice"
                elapsedSeconds={elapsed}
              />
            </div>
          </div>
        )}
      </div>

      <div className="coach-input-row">
        <input
          type="text"
          className="coach-input"
          value={question}
          disabled={isLoading || !canAsk}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submitQuestion();
            }
          }}
          placeholder={
            !isDesktopRuntime
              ? "// launch `npm run tauri dev` for ai coach..."
              : canAsk
                ? "// ask coach about this position..."
                : "// waiting for stockfish evaluation..."
          }
        />
        <button
          className="action-button action-button-primary coach-send-btn"
          onClick={submitQuestion}
          disabled={isLoading || !canAsk || !question.trim()}
          title="Send question"
          aria-label="Send question"
        >
          <SendIcon />
        </button>
      </div>
    </div>
  );
}
