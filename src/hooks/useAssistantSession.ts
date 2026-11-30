import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "../data/louiseProfile";

export type VoiceConnectionState = "idle" | "connecting" | "live";

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  via: "voice" | "text";
  timestamp: string;
}

function float32ToBase64Pcm16(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(len / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useAssistantSession(lang: Lang) {
  const [voiceState, setVoiceState] = useState<VoiceConnectionState>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<string>("Zephyr");
  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      via: "text",
      timestamp: formatTime(),
      text:
        lang === "fr"
          ? "Bonjour ! Je suis l'assistante bilingue de Louise Bediou. Vous pouvez démarrer un appel vocal en direct ou me poser vos questions par écrit en français ou en anglais."
          : "Hello! I am Louise Bediou's bilingual assistant. You can start a live voice conversation or ask me any question in English or French below.",
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);

  const isMutedRef = useRef(false);
  const voiceStateRef = useRef<VoiceConnectionState>("idle");
  const inputLevelRef = useRef(0);
  const outputLevelRef = useRef(0);
  const currentUserTurnIdRef = useRef<string | null>(null);
  const currentAssistantTurnIdRef = useRef<string | null>(null);
  const langRef = useRef<Lang>(lang);

  useEffect(() => {
    langRef.current = lang;
    // Update initial welcome message if it is still the sole message
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === "welcome") {
        return [
          {
            ...prev[0],
            text:
              lang === "fr"
                ? "Bonjour ! Je suis l'assistante bilingue de Louise Bediou. Vous pouvez démarrer un appel vocal en direct ou me poser vos questions par écrit en français ou en anglais."
                : "Hello! I am Louise Bediou's bilingual assistant. You can start a live voice conversation or ask me any question in English or French below.",
          },
        ];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  // Sample output analyser at 60fps while voice is live
  useEffect(() => {
    if (voiceState !== "live") {
      outputLevelRef.current = 0;
      inputLevelRef.current = 0;
      return;
    }
    let rafId = 0;
    const freqData = new Uint8Array(64);
    const tick = () => {
      if (outputAnalyserRef.current && activeSourcesRef.current.size > 0) {
        outputAnalyserRef.current.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < freqData.length; i++) {
          sum += freqData[i];
        }
        outputLevelRef.current = Math.min(1, sum / (freqData.length * 140));
      } else {
        outputLevelRef.current *= 0.85;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [voiceState]);

  const stopPlaybackQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const cleanupAudioAndSocket = useCallback(() => {
    stopPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {}
      processorRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {}
      sourceNodeRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    outputAnalyserRef.current = null;

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }

    currentUserTurnIdRef.current = null;
    currentAssistantTurnIdRef.current = null;
    inputLevelRef.current = 0;
    outputLevelRef.current = 0;
    setVoiceState("idle");
    setIsMuted(false);
  }, [stopPlaybackQueue]);

  useEffect(() => {
    return () => {
      cleanupAudioAndSocket();
    };
  }, [cleanupAudioAndSocket]);

  const appendTranscript = useCallback(
    (role: "user" | "assistant", chunk: string) => {
      if (!chunk) return;
      const turnRef =
        role === "user" ? currentUserTurnIdRef : currentAssistantTurnIdRef;
      if (role === "assistant") {
        currentUserTurnIdRef.current = null;
      } else {
        currentAssistantTurnIdRef.current = null;
      }

      setMessages((prev) => {
        if (turnRef.current) {
          const idx = prev.findIndex((m) => m.id === turnRef.current);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = {
              ...updated[idx],
              text: updated[idx].text + chunk,
            };
            return updated;
          }
        }
        const id = makeId();
        turnRef.current = id;
        return [
          ...prev,
          {
            id,
            role,
            via: "voice",
            timestamp: formatTime(),
            text: chunk.trimStart(),
          },
        ];
      });
    },
    [],
  );

  const playPcm24kChunk = useCallback((base64Data: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const float32 = base64Pcm16ToFloat32(base64Data);
    if (float32.length === 0) return;

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    if (outputAnalyserRef.current) {
      source.connect(outputAnalyserRef.current);
    } else {
      source.connect(ctx.destination);
    }

    const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  }, []);

  const startVoiceCall = useCallback(async () => {
    if (voiceStateRef.current !== "idle") return;
    setError(null);
    setVoiceState("connecting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      await inputCtx.resume();
      await outputCtx.resume();

      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const analyser = outputCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.connect(outputCtx.destination);
      outputAnalyserRef.current = analyser;

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/live?voice=${encodeURIComponent(
        selectedVoice,
      )}&lang=${langRef.current}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type: string;
            data?: string;
            text?: string;
            message?: string;
          };

          if (msg.type === "ready") {
            setVoiceState("live");
            // Connect mic stream once Gemini Live session is ready
            if (inputCtxRef.current && mediaStreamRef.current) {
              const source = inputCtxRef.current.createMediaStreamSource(
                mediaStreamRef.current,
              );
              const processor = inputCtxRef.current.createScriptProcessor(
                4096,
                1,
                1,
              );
              source.connect(processor);
              processor.connect(inputCtxRef.current.destination);

              sourceNodeRef.current = source;
              processorRef.current = processor;

              processor.onaudioprocess = (e) => {
                if (
                  isMutedRef.current ||
                  ws.readyState !== WebSocket.OPEN
                ) {
                  inputLevelRef.current = 0;
                  return;
                }
                const channel = e.inputBuffer.getChannelData(0);
                let sumSq = 0;
                for (let i = 0; i < channel.length; i++) {
                  sumSq += channel[i] * channel[i];
                }
                const rms = Math.sqrt(sumSq / channel.length);
                inputLevelRef.current = Math.min(1, rms * 6);

                const base64 = float32ToBase64Pcm16(channel);
                ws.send(JSON.stringify({ type: "audio", data: base64 }));
              };
            }
          } else if (msg.type === "audio" && msg.data) {
            playPcm24kChunk(msg.data);
          } else if (msg.type === "input_transcript" && msg.text) {
            appendTranscript("user", msg.text);
          } else if (msg.type === "output_transcript" && msg.text) {
            appendTranscript("assistant", msg.text);
          } else if (msg.type === "interrupted") {
            stopPlaybackQueue();
            currentAssistantTurnIdRef.current = null;
          } else if (msg.type === "turn_complete") {
            currentUserTurnIdRef.current = null;
            currentAssistantTurnIdRef.current = null;
          } else if (msg.type === "error") {
            setError(
              msg.message ||
                (langRef.current === "fr"
                  ? "La connexion vocale a rencontré une erreur."
                  : "Voice connection encountered an error."),
            );
            cleanupAudioAndSocket();
          } else if (msg.type === "closed") {
            cleanupAudioAndSocket();
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        setError(
          langRef.current === "fr"
            ? "Impossible de joindre le service vocal en temps réel."
            : "Unable to connect to the live voice service.",
        );
        cleanupAudioAndSocket();
      };

      ws.onclose = (event) => {
        if (voiceStateRef.current === "connecting" && event.code !== 1000) {
          setError(
            langRef.current === "fr"
              ? "Impossible de joindre le service vocal en temps réel."
              : "Unable to connect to the live voice service.",
          );
        }
        if (voiceStateRef.current !== "idle") {
          cleanupAudioAndSocket();
        }
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : langRef.current === "fr"
            ? "Accès au microphone refusé ou indisponible."
            : "Microphone access was denied or is unavailable.";
      setError(msg);
      cleanupAudioAndSocket();
    }
  }, [
    appendTranscript,
    cleanupAudioAndSocket,
    playPcm24kChunk,
    selectedVoice,
    stopPlaybackQueue,
  ]);

  const stopVoiceCall = useCallback(() => {
    cleanupAudioAndSocket();
  }, [cleanupAudioAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      setError(null);

      // If a live voice session is active, inject text directly into the Live session
      if (
        voiceStateRef.current === "live" &&
        wsRef.current?.readyState === WebSocket.OPEN
      ) {
        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: "user",
            via: "text",
            timestamp: formatTime(),
            text,
          },
        ]);
        currentAssistantTurnIdRef.current = null;
        wsRef.current.send(JSON.stringify({ type: "text", text }));
        return;
      }

      // Otherwise use the standard text endpoint (/api/chat -> gemini-4-hydrogen)
      const userMsg: ConversationMessage = {
        id: makeId(),
        role: "user",
        via: "text",
        timestamp: formatTime(),
        text,
      };
      const historyForApi = [...messages, userMsg].filter(
        (m) => m.id !== "welcome",
      );

      setMessages((prev) => [...prev, userMsg]);
      setIsTyping(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lang: langRef.current,
            messages: historyForApi.map((m) => ({
              role: m.role,
              text: m.text,
            })),
          }),
        });

        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok) {
          throw new Error(
            data.error ||
              (langRef.current === "fr"
                ? "Erreur lors de la génération de la réponse."
                : "Failed to generate a response."),
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: "assistant",
            via: "text",
            timestamp: formatTime(),
            text: data.reply || "",
          },
        ]);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : langRef.current === "fr"
              ? "Erreur réseau."
              : "Network error.";
        setError(msg);
      } finally {
        setIsTyping(false);
      }
    },
    [messages],
  );

  return {
    voiceState,
    isMuted,
    selectedVoice,
    setSelectedVoice,
    messages,
    isTyping,
    error,
    setError,
    inputLevelRef,
    outputLevelRef,
    startVoiceCall,
    stopVoiceCall,
    toggleMute,
    sendMessage,
  };
}
