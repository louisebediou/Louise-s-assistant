import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Send,
  AlertCircle,
  X,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import {
  UI_COPY,
  type Lang,
} from "../data/louiseProfile";
import type {
  AssistantErrorAction,
  ConversationMessage,
  VoiceConnectionState,
} from "../hooks/useAssistantSession";
import { VoiceVisualizer } from "./VoiceVisualizer";

interface AssistantStudioProps {
  lang: Lang;
  voiceState: VoiceConnectionState;
  isMuted: boolean;
  messages: ConversationMessage[];
  isTyping: boolean;
  error: string | null;
  errorAction?: AssistantErrorAction;
  onRecoverSession?: () => void;
  onDismissError: () => void;
  inputLevelRef: React.RefObject<number>;
  outputLevelRef: React.RefObject<number>;
  onStartVoice: () => void;
  onStopVoice: () => void;
  onToggleMute: () => void;
  onSendMessage: (text: string) => void;
}

export function AssistantStudio({
  lang,
  voiceState,
  isMuted,
  messages,
  isTyping,
  error,
  errorAction = null,
  onRecoverSession,
  onDismissError,
  inputLevelRef,
  outputLevelRef,
  onStartVoice,
  onStopVoice,
  onToggleMute,
  onSendMessage,
}: AssistantStudioProps) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const copy = UI_COPY[lang];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isTyping) return;
    onSendMessage(draft);
    setDraft("");
  };

  return (
    <div className="flex h-full min-h-[520px] flex-col rounded-2xl border border-[#E5E2DC] bg-white p-5 sm:p-6">
      {/* Studio Header */}
      <div className="flex flex-col gap-3 border-b border-[#E5E2DC] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-serif text-base sm:text-lg font-medium leading-snug tracking-tight text-[#141517]">
            {copy.consoleTitle}
          </h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#5B5955]">
            {voiceState === "live" ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#8E5D6E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8E5D6E]" />
                {copy.statusLive}
              </span>
            ) : voiceState === "connecting" ? (
              <span className="font-medium text-[#5B5955]">
                {copy.statusConnecting}
              </span>
            ) : (
              <span>{copy.statusStandby}</span>
            )}
          </div>
        </div>

        {/* Voice Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {voiceState === "idle" ? (
            <button
              type="button"
              onClick={onStartVoice}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#8E5D6E] px-3.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#744757] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8E5D6E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.startVoice}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                disabled={voiceState === "connecting"}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                  isMuted
                    ? "border-[#D97706]/40 bg-[#FEF3C7]/50 text-[#92400E]"
                    : "border-[#E5E2DC] bg-[#FAF9F6] text-[#141517] hover:bg-[#F2F0EC]"
                }`}
              >
                {isMuted ? (
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isMuted ? copy.unmuteMic : copy.muteMic}
              </button>
              <button
                type="button"
                onClick={onStopVoice}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#991B1B] px-3 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#7F1D1D] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.endVoice}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Audio Visualizer & Guidance */}
      <div className="mt-4 space-y-2.5">
        <VoiceVisualizer
          voiceState={voiceState}
          inputLevelRef={inputLevelRef}
          outputLevelRef={outputLevelRef}
        />
        <p className="text-xs leading-relaxed text-[#5B5955]">
          {voiceState === "live" ? copy.consoleLiveHint : copy.consoleIdleHint}
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="mt-3 flex flex-col gap-2.5 rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss error"
              className="text-[#991B1B]/70 hover:text-[#991B1B] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {errorAction === "auth" && (
            <div className="flex flex-wrap items-center gap-2 pl-5">
              {onRecoverSession && (
                <button
                  type="button"
                  onClick={onRecoverSession}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#991B1B]/30 bg-white px-2.5 py-1 text-[11px] font-medium text-[#991B1B] transition-colors hover:bg-[#FEE2E2] cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  {lang === "fr" ? "Actualiser la session" : "Refresh session"}
                </button>
              )}
              <a
                href={typeof window !== "undefined" ? window.location.href : "/"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#991B1B] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#7F1D1D]"
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                {lang === "fr" ? "Ouvrir dans un nouvel onglet" : "Open in new tab"}
              </a>
            </div>
          )}
        </div>
      )}

      {/* Transcript & Chat Feed */}
      <div
        ref={scrollRef}
        className="mt-4 flex-1 space-y-4 overflow-y-auto border-y border-[#E5E2DC] py-4 pr-1 max-h-[290px]"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#6E6B64]">
                <span className="font-medium text-[#141517]">
                  {isUser ? copy.youLabel : copy.assistantLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{msg.timestamp}</span>
              </div>
              <div
                className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? "bg-[#8E5D6E] text-white"
                    : "bg-[#F2F0EC] text-[#141517]"
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex flex-col items-start">
            <div className="mb-1 text-[11px] font-medium text-[#141517]">
              {copy.assistantLabel}
            </div>
            <div className="rounded-xl bg-[#F2F0EC] px-3.5 py-2.5 text-sm text-[#5B5955]">
              {lang === "fr" ? "Rédaction en cours…" : "Drafting response…"}
            </div>
          </div>
        )}
      </div>

      {/* Text Input Bar */}
      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={copy.inputPlaceholder}
          className="h-10 flex-1 rounded-lg border border-[#E5E2DC] bg-[#FAF9F6] px-3.5 text-sm text-[#141517] placeholder:text-[#78746C] focus:border-[#8E5D6E] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isTyping}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#141517] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#2A2C30] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.send}
        </button>
      </form>
    </div>
  );
}
