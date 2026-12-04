// Interactive AI Coach pane: one-click Strategize, follow-up Q&A thread,
// clickable ChessMarkdown move chips, and Prism-Chrome thinking indicator.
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
  apiKeyStatus: ApiKeyStatus | null;
  onAskCoach: (question?: string) => void;
  onClearThread: () => void;
  onMoveClick: (san: string) => void;
  canNavigateMove: (san: string) => boolean;
  onOpenSettings: () => void;
}

const QUICK_PROMPTS = [
  "What's my best plan here?",
  "What is my opponent threatening?",
  "Why is the top engine move best?",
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
      <div className="coach-toolbar">
        {selectedModel && !hasKey ? (
          <button
            className="coach-model-pill missing-key"
            onClick={onOpenSettings}
            title={`Add a ${PROVIDER_LABELS[selectedModel.provider]} API key in Settings`}
          >
            {modelLabel} · Add key
          </button>
        ) : (
          <span
            className="coach-model-pill"
            title={`Active AI coach model: ${modelLabel}`}
          >
            {modelLabel}
          </span>
        )}

        <div style={{ display: "flex", gap: "6px" }}>
          {messages.length > 0 && !isLoading && (
            <button
              className="action-button action-button-ghost coach-strategize-btn"
              onClick={onClearThread}
              title="Clear coach thread for this position"
            >
              Clear
            </button>
          )}
          <button
            className="action-button action-button-primary coach-strategize-btn"
            onClick={() => onAskCoach()}
            disabled={isLoading || !canAsk}
          >
            {isLoading ? (
              <AgentThinkingIcon
                action="reasoning"
                palette="prism-chrome"
                size={16}
                decorative
              />
            ) : (
              <CoachIcon />
            )}
            <span>{isLoading ? "Thinking..." : "Strategize"}</span>
          </button>
        </div>
      </div>

      <div className="coach-thread" ref={threadRef}>
        {messages.length === 0 && !isLoading ? (
          <div className="coach-empty">
            <div>
              Ask the AI Coach for grounded guidance based strictly on
              Stockfish&apos;s candidate lines. Moves in replies are clickable.
            </div>
            <div className="coach-quick-prompts">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  className="coach-prompt-chip"
                  disabled={!canAsk}
                  onClick={() => onAskCoach(prompt)}
                >
                  {prompt}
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
          <AgentThinkingIndicator
            action="reasoning"
            palette="prism-chrome"
            variant="card"
            className="rook-thinking-card"
            label="Coach is reading the board"
            detail="Translating Stockfish lines into strategic advice"
            elapsedSeconds={elapsed}
          />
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
            canAsk
              ? "Ask a follow-up about this position..."
              : "Waiting for Stockfish evaluation..."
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
