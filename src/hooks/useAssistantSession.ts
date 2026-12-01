import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "../data/louiseProfile";

export type VoiceConnectionState = "idle" | "connecting" | "live";
export type AssistantErrorAction = "auth" | null;

class AuthCookieError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthCookieError";
  }
}

async function parseApiJsonResponse<T>(res: Response, lang: Lang): Promise<T> {
  const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }

  const bodyPreview = await res.text().catch(() => "");
  const isAuthRedirect =
    res.redirected ||
    res.url.includes("__cookie_check") ||
    res.url.includes("accounts.google") ||
    bodyPreview.includes("__cookie_check") ||
    bodyPreview.includes("aistudio_auth_flow") ||
    res.status === 401 ||
    res.status === 403;

  if (isAuthRedirect) {
    throw new AuthCookieError(
      lang === "fr"
        ? "Votre session a expiré ou les cookies sont bloqués dans cet aperçu. Cliquez sur « Actualiser la session » ou ouvrez la page dans un nouvel onglet."
        : "Your preview session expired or cookies are blocked in this embedded frame. Click \"Refresh session\" or open this page in a new tab.",
    );
  }

  throw new Error(
    lang === "fr"
      ? `Le service a renvoyé une réponse inattendue (HTTP ${res.status}). Veuillez réessayer.`
      : `The service returned an unexpected response (HTTP ${res.status}). Please try again.`,
  );
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  via: "voice" | "text";
  timestamp: string;
}

interface LiveServerPayload {
  type: string;
  sessionId?: string;
  data?: string;
  text?: string;
  message?: string;
}

function downsampleFloat32(
  input: Float32Array,
  fromRate: number,
  toRate: number,
): Float32Array {
  if (fromRate === toRate || fromRate <= 0) {
    return input;
  }
  const ratio = fromRate / toRate;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    if (end <= start) {
      result[i] = input[Math.min(start, input.length - 1)] ?? 0;
    } else {
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += input[j];
      }
      result[i] = sum / (end - start);
    }
  }
  return result;
}

function concatFloat32(chunks: Float32Array[]): Float32Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function createAudioContext(preferredSampleRate: number): AudioContext {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) {
    throw new Error("Web Audio API is not supported in this browser.");
  }
  try {
    return new Ctx({ sampleRate: preferredSampleRate });
  } catch {
    return new Ctx();
  }
}

function formatMicError(err: unknown, lang: Lang): string {
  const rawName = err instanceof Error ? err.name : "";
  const rawMessage = err instanceof Error ? err.message : "";
  const combined = `${rawName} ${rawMessage}`.toLowerCase();

  if (
    combined.includes("notallowed") ||
    combined.includes("permission denied") ||
    combined.includes("permissiondismissed")
  ) {
    return lang === "fr"
      ? "Accès au microphone refusé par le navigateur. Autorisez le micro via l'icône cadenas à gauche de la barre d'adresse (ou ouvrez la page dans un onglet dédié), puis réessayez — ou posez vos questions par écrit ci-dessous."
      : "Microphone access was denied by the browser. Allow microphone access in the address bar site settings (lock icon) or open in a dedicated tab and try again — or ask your questions by text below.";
  }

  if (combined.includes("notfound") || combined.includes("devicesnotfound")) {
    return lang === "fr"
      ? "Aucun microphone détecté sur cet appareil. Vous pouvez néanmoins poser vos questions par écrit ci-dessous."
      : "No microphone was detected on this device. You can still ask your questions by text below.";
  }

  if (combined.includes("notreadable") || combined.includes("trackstart")) {
    return lang === "fr"
      ? "Le microphone est déjà utilisé par une autre application. Fermez-la et réessayez."
      : "Your microphone is currently in use by another application. Please close it and retry.";
  }

  return (
    rawMessage ||
    (lang === "fr"
      ? "Impossible d'accéder au microphone."
      : "Unable to access the microphone.")
  );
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
  const [errorAction, setErrorAction] = useState<AssistantErrorAction>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const sseAbortRef = useRef<AbortController | null>(null);
  const sseSessionIdRef = useRef<string | null>(null);
  const sseBufferRef = useRef<Float32Array[]>([]);
  const sseSampleCountRef = useRef<number>(0);
  const sseFlushingRef = useRef<boolean>(false);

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
  const cancelledRef = useRef(false);

  useEffect(() => {
    langRef.current = lang;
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
    cancelledRef.current = true;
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

    if (sseAbortRef.current) {
      sseAbortRef.current.abort();
      sseAbortRef.current = null;
    }
    if (sseSessionIdRef.current) {
      const closingId = sseSessionIdRef.current;
      sseSessionIdRef.current = null;
      fetch("/api/live/close", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: closingId }),
      }).catch(() => {});
    }
    sseBufferRef.current = [];
    sseSampleCountRef.current = 0;
    sseFlushingRef.current = false;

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

  const flushSseAudioBuffer = useCallback(async () => {
    if (sseFlushingRef.current) return;
    const sessionId = sseSessionIdRef.current;
    if (!sessionId || sseBufferRef.current.length === 0) return;

    sseFlushingRef.current = true;
    try {
      while (sseBufferRef.current.length > 0 && sseSessionIdRef.current === sessionId) {
        const chunks = sseBufferRef.current.splice(0);
        sseSampleCountRef.current = 0;
        const merged = concatFloat32(chunks);
        const base64 = float32ToBase64Pcm16(merged);
        await fetch("/api/live/input", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, type: "audio", data: base64 }),
        });
      }
    } catch {
      // Ignore transient flush failure; stream handler manages close/errors
    } finally {
      sseFlushingRef.current = false;
    }
  }, []);

  const attachMicCapture = useCallback(
    (onPcm16kChunk: (pcm16k: Float32Array) => void) => {
      if (!inputCtxRef.current || !mediaStreamRef.current) return;
      const inputCtx = inputCtxRef.current;
      const source = inputCtx.createMediaStreamSource(mediaStreamRef.current);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      source.connect(processor);
      processor.connect(inputCtx.destination);

      sourceNodeRef.current = source;
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current || cancelledRef.current) {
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

        const pcm16k = downsampleFloat32(channel, inputCtx.sampleRate, 16000);
        onPcm16kChunk(pcm16k);
      };
    },
    [],
  );

  const handleServerPayload = useCallback(
    (
      msg: LiveServerPayload,
      transport: "ws" | "http",
      wsInstance?: WebSocket,
    ) => {
      if (msg.type === "ready") {
        if (transport === "http" && msg.sessionId) {
          sseSessionIdRef.current = msg.sessionId;
        }
        setVoiceState("live");
        attachMicCapture((pcm16k) => {
          if (transport === "ws" && wsInstance?.readyState === WebSocket.OPEN) {
            wsInstance.send(
              JSON.stringify({ type: "audio", data: float32ToBase64Pcm16(pcm16k) }),
            );
          } else if (transport === "http" && sseSessionIdRef.current) {
            sseBufferRef.current.push(pcm16k);
            sseSampleCountRef.current += pcm16k.length;
            // Send ~250ms batches (4000 samples @ 16kHz) over HTTP POST
            if (sseSampleCountRef.current >= 4000) {
              void flushSseAudioBuffer();
            }
          }
        });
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
    },
    [
      appendTranscript,
      attachMicCapture,
      cleanupAudioAndSocket,
      flushSseAudioBuffer,
      playPcm24kChunk,
      stopPlaybackQueue,
    ],
  );

  const startHttpLiveFallback = useCallback(
    async (voice: string, currentLang: Lang) => {
      if (cancelledRef.current) return;
      const controller = new AbortController();
      sseAbortRef.current = controller;

      try {
        const startRes = await fetch("/api/live/start", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ voice, lang: currentLang }),
          signal: controller.signal,
        });

        const startData = await parseApiJsonResponse<{
          sessionId?: string;
          error?: string;
        }>(startRes, langRef.current);

        if (!startRes.ok || !startData.sessionId) {
          throw new Error(
            startData.error ||
              (langRef.current === "fr"
                ? `Impossible de démarrer la session vocale (erreur ${startRes.status}).`
                : `Unable to start voice session (HTTP ${startRes.status}).`),
          );
        }

        const sessionId = startData.sessionId;
        handleServerPayload({ type: "ready", sessionId }, "http");

        while (!cancelledRef.current && sseSessionIdRef.current === sessionId) {
          const pollRes = await fetch(
            `/api/live/poll?sessionId=${encodeURIComponent(sessionId)}`,
            {
              method: "GET",
              credentials: "include",
              cache: "no-store",
              signal: controller.signal,
            },
          );
          const pollData = await parseApiJsonResponse<{
            events?: LiveServerPayload[];
            error?: string;
          }>(pollRes, langRef.current);

          if (!pollRes.ok) {
            throw new Error(
              pollData.error ||
                (langRef.current === "fr"
                  ? `La session vocale s'est interrompue (erreur ${pollRes.status}).`
                  : `Voice session disconnected (HTTP ${pollRes.status}).`),
            );
          }
          for (const evt of pollData.events ?? []) {
            if (cancelledRef.current) break;
            handleServerPayload(evt, "http");
          }
        }
      } catch (err: unknown) {
        if (cancelledRef.current || controller.signal.aborted) return;
        const isCorsAuthFailure =
          err instanceof TypeError &&
          navigator.onLine !== false &&
          window.self !== window.top;
        if (err instanceof AuthCookieError || isCorsAuthFailure) {
          setErrorAction("auth");
          setError(
            err instanceof AuthCookieError
              ? err.message
              : langRef.current === "fr"
                ? "Votre session a expiré ou les cookies sont bloqués dans cet aperçu. Cliquez sur « Actualiser la session » ou ouvrez la page dans un nouvel onglet."
                : "Your preview session expired or cookies are blocked in this embedded frame. Click \"Refresh session\" or open this page in a new tab.",
          );
        } else {
          setErrorAction(null);
          const msg =
            err instanceof Error && err.message
              ? err.message
              : langRef.current === "fr"
                ? "Impossible de joindre le service vocal en temps réel."
                : "Unable to connect to the live voice service.";
          setError(msg);
        }
        cleanupAudioAndSocket();
      }
    },
    [cleanupAudioAndSocket, handleServerPayload],
  );

  const startVoiceCall = useCallback(async () => {
    if (voiceStateRef.current !== "idle") return;
    cancelledRef.current = false;
    setError(null);
    setErrorAction(null);
    setVoiceState("connecting");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          langRef.current === "fr"
            ? "Le microphone n'est pas disponible sur ce navigateur (connexion sécurisée HTTPS requise)."
            : "Microphone capture is unavailable in this browser (HTTPS required).",
        );
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "OverconstrainedError") {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw err;
        }
      }

      if (cancelledRef.current) {
        for (const t of stream.getTracks()) t.stop();
        return;
      }
      mediaStreamRef.current = stream;

      const inputCtx = createAudioContext(16000);
      const outputCtx = createAudioContext(24000);
      await inputCtx.resume();
      await outputCtx.resume();

      if (cancelledRef.current) {
        inputCtx.close().catch(() => {});
        outputCtx.close().catch(() => {});
        return;
      }

      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const analyser = outputCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.connect(outputCtx.destination);
      outputAnalyserRef.current = analyser;

      const voice = selectedVoice;
      const currentLang = langRef.current;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/live?voice=${encodeURIComponent(
        voice,
      )}&lang=${currentLang}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      let wsReady = false;
      let switchedToFallback = false;

      const triggerFallback = () => {
        if (switchedToFallback || cancelledRef.current || wsReady) return;
        switchedToFallback = true;
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        try {
          ws.close();
        } catch {}
        void startHttpLiveFallback(voice, currentLang);
      };

      const connectTimeout = window.setTimeout(() => {
        if (!wsReady && !cancelledRef.current) {
          triggerFallback();
        }
      }, 4500);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as LiveServerPayload;
          if (msg.type === "ready") {
            wsReady = true;
            window.clearTimeout(connectTimeout);
          } else if (msg.type === "error" && !wsReady) {
            window.clearTimeout(connectTimeout);
          }
          handleServerPayload(msg, "ws", ws);
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        window.clearTimeout(connectTimeout);
        if (!wsReady) {
          triggerFallback();
          return;
        }
        setError(
          langRef.current === "fr"
            ? "La connexion vocale WebSocket a été interrompue."
            : "The live WebSocket connection was interrupted.",
        );
        cleanupAudioAndSocket();
      };

      ws.onclose = () => {
        window.clearTimeout(connectTimeout);
        if (!wsReady && !cancelledRef.current) {
          triggerFallback();
          return;
        }
        if (voiceStateRef.current !== "idle") {
          cleanupAudioAndSocket();
        }
      };
    } catch (err: unknown) {
      setError(formatMicError(err, langRef.current));
      cleanupAudioAndSocket();
    }
  }, [
    cleanupAudioAndSocket,
    handleServerPayload,
    selectedVoice,
    startHttpLiveFallback,
  ]);

  const stopVoiceCall = useCallback(() => {
    cleanupAudioAndSocket();
  }, [cleanupAudioAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setErrorAction(null);
  }, []);

  const recoverAuthSession = useCallback(async () => {
    if (typeof document !== "undefined" && typeof document.requestStorageAccess === "function") {
      try {
        await document.requestStorageAccess();
      } catch {
        // Ignore if denied or not required; reload still triggers cookie check flow
      }
    }
    window.location.reload();
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      setError(null);
      setErrorAction(null);

      // If a live voice session is active (WS or SSE), inject text directly into the Live session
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

      if (voiceStateRef.current === "live" && sseSessionIdRef.current) {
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
        await fetch("/api/live/input", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: sseSessionIdRef.current,
            type: "text",
            text,
          }),
        }).catch(() => {});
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
          credentials: "include",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lang: langRef.current,
            messages: historyForApi.map((m) => ({
              role: m.role,
              text: m.text,
            })),
          }),
        });

        const data = await parseApiJsonResponse<{
          reply?: string;
          error?: string;
        }>(res, langRef.current);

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
        if (err instanceof AuthCookieError) {
          setErrorAction("auth");
          setError(err.message);
        } else {
          setErrorAction(null);
          const msg =
            err instanceof Error
              ? err.message
              : langRef.current === "fr"
                ? "Erreur réseau."
                : "Network error.";
          setError(msg);
        }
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
    errorAction,
    clearError,
    recoverAuthSession,
    setError,
    inputLevelRef,
    outputLevelRef,
    startVoiceCall,
    stopVoiceCall,
    toggleMute,
    sendMessage,
  };
}
