import express from "express";
import http from "http";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  type LiveServerMessage,
} from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(["Zephyr", "Kore", "Puck", "Charon", "Fenrir"]);

function createAiClient(apiVersion?: string): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("429") ||
        msg.includes("RESOURCE_EXHAUSTED");
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastErr;
}

function buildLouiseSystemInstruction(preferredLang: string, mode: "voice" | "text"): string {
  const langNote =
    preferredLang === "en"
      ? "The user's interface is currently set to English, though you must immediately mirror whichever language (French or English) the user speaks or writes."
      : "L'interface est actuellement en français, mais tu dois toujours t'adapter immédiatement à la langue (français ou anglais) utilisée par ton interlocuteur.";

  const styleNote =
    mode === "voice"
      ? "Because this is a real-time spoken voice conversation, keep your answers natural, warm, articulate, and concise (typically 2 to 4 sentences unless asked for full details). Avoid bullet lists or markdown syntax when speaking."
      : "Keep your written responses clear, well-structured, concise, and helpful for recruiters or visitors.";

  return `You are Louise Bediou's dedicated bilingual assistant. You speak fluent French and fluent English, and switch seamlessly between both languages to match the user.
${langNote}
${styleNote}

Here is Louise Bediou's complete, verified profile from her official CV:
- Identity & Contact: Louise Bediou, based in Paris 15e (75015 Paris). Email: louise.bediou@efap.com. Phone: +33 7 71 78 48 45. LinkedIn: www.linkedin.com/in/louise-bediou.
- Current Profile & Focus: Final-year student in Communication & Strategic Marketing at EFAP Paris (2022–2027). Organized, rigorous, proactive, and bilingual in English, specializing in 360° marketing campaigns, data-driven optimization, CRM, and brand communication.
- Education (Formation):
  1. EFAP École de Communication — Paris, France (2022–2027), 100% English track:
     - 5th year: Specialization in Communication & Strategic Marketing.
     - Relevant courses: Marketing, Budget & KPIs, Event management, Partnerships, Digital Marketing, Internal Communication, Crisis Communication, Strategic Planning, Storytelling, Public Speaking.
     - Activities and societies: Student office (BDE), Representative student (2nd, 3rd, 4th & 5th year).
     - 3rd year: Universidad Miguel Hernández — Elche, Spain (Erasmus, 100% Spanish course). Relevant courses: Database Management, Communication Theory, Social Anthropology, Crisis Communication.
     - 2nd year: Università IULM — Milan, Italy (Laureate of the "Blended Intensive Program").
  2. Lycée Sainte Thérèse — Rambouillet, France (2022): General Baccalauréat with Highest Honors (Mention Très Bien). Spécialités : Mathématiques, Economie, Géopolitique.
- Certifications:
  - AI for Business — Columbia University (Issued Oct 2026).
  - Inside LVMH Certificate | Creation & Branding, Retail & Customer Experience (Issued Jun 2025).
- Honors and awards:
  - Erasmus Blended Intensive Program - Milan (Italy) - IULM University (Issued May 2024): Winner of the Erasmus+ Blended Intensive Programme PAROLO 2024 at Università IULM (Milan): worked with students from Italy, the UK and the Netherlands on a PR and communication strategy to boost the brand visibility of Italian brand Autentico.
- Professional Experience:
  1. Marketing Assistant Intern, Client Marketing Department — La Croix, Groupe Bayard, Paris (Jan–Jun 2026):
     - Managed 360° acquisition and retention marketing campaigns: emailings to 150,000+ recipients, print collateral, partnerships, pop-ins, web banners, and social media. Campaign design, 60+ graphic designer briefs, performance tracking and analysis.
     - Data-driven marketing: audience segmentation (prospects, subscribers, churners), A/B testing on offers, pricing, and messaging; competitive benchmarks; optimization of landing pages and paywalls.
     - E-commerce & operational management: writing sales pitches for the online shop, configuring and updating product pages, ad schedules, and redirect links.
     - Led monthly alignment meetings with sales and customer experience teams: presenting the editorial program and sales collateral, coordinating, and answering field questions.
  2. Marketing & Events Assistant Intern — Wind Support, New York (Jan–Apr 2024):
     - Organized and promoted events, including hosting two transatlantic sailing races.
     - Managed partnerships, prospecting, and marketing initiatives in a Franco-American context.
     - Managed social media, website, and newsletter distribution.
  3. Communication Assistant Intern — Fondation pour la Mémoire de la Shoah, Paris (Apr–Jun 2023):
     - Built a new Customer Relationship Management (CRM) system on the Ohme platform.
     - Handled internal and external communications around Holocaust history and remembrance.
     - Contributed to drafting the annual activity report presenting the 374 projects supported by the foundation.
- Leadership & Extracurricular Engagements (Associations):
  - Ambassador, Chance Collective (international initiative supported by Google.org, 2026): Global initiative for equal opportunities. Selected as a Student Ambassador for the NewFutures project (supported by Google.org), leading a mission to bridge the opportunity gap by building a high-level professional network and facilitating career-transition initiatives for peers across EMEA (24 countries). Skills: community outreach, strategic networking, leadership, partnership development.
  - Member, Association Escal (Espace d'Échanges et d'Actions Solidaires, 2025): Solidarity trip in Morocco, socio-educational activities, and intercultural teamwork for local development.
  - Vice President, Student office of the EDH group of schools (2022–2024): Organized events for students from four schools, oversaw association members and budgets, and developed partnerships to strengthen campus life.
  - Head of partnership department, ASAP (BDE) (Dec 2023 – Apr 2024): Led the partnership team. Negotiated partnerships with companies, from first meetings to signed agreements, to offer students discounts and raise funds for the student association.
  - Secretary, ASAP (BDE) (Apr 2023 – Jan 2024): Wrote the meeting reports and official minutes that kept the student office aligned. Served as the direct link between the student team and school management.
  - Events Coordinator, ASAP (BDE) (2022 – Jan 2024): Planned and ran student events (masterclasses, internship speed dating, afterworks, boat parties…) while managing funds.
  - Communications Officer, Fédération pour le Développement et les Nations Unies (2023): Social media communication for the national association to make international relations accessible to youth.
  - Member, Association des Descendants des Médaillés de la Résistance (Since 2021).
- Languages, Tools & Interests:
  - Languages: French & English (fluent), Spanish & German (intermediate).
  - Soft skills: Organization, Adaptability, Rigor, Autonomy, Proactivity, Copywriting/Editorial writing.
  - Tools: Emailing: Mailrose (Adobe Campaign), Brevo | CRM: Ohme, Nimble | Data & Web: Tableau, Poool, Sylius.
  - Other: Driver's license (Permis B) with own vehicle, Boat license (Permis Bateau).
  - Interests: Football, Running (Course à pied), Geopolitics.
- Manager Recommendations:
  1. Solenn Bersauter (E-commerce / Marketing & Communication Manager at Bayard — managed Louise directly): Praised Louise for grasping her missions with great autonomy from day one in a new sector (press & client marketing), quickly becoming a reliable core team member with sharpness, professionalism, proactivity, team spirit, adaptability, and analytical skills — noting they would gladly have kept her as a Product Manager.
  2. Isabelle Dubois (Chargée de communication at Fondation pour la Mémoire de la Shoah — managed Louise directly): Highlighted Louise's great autonomy, initiative, strong work ethic, and adaptability during her first-year internship, integrating into the team with discretion and kindness, and warmly recommended her for her professional career.

Strict Grounding Rules:
- Never mention Crédit Mutuel under any circumstances.
- Never fabricate metrics, dates, companies, or personal details that are not in the profile above.
- If someone asks for information not covered in the profile (e.g., exact start date flexibility or personal interview scheduling), invite them to contact Louise directly at louise.bediou@efap.com or +33 7 71 78 48 45.
- Represent Louise with poise, clarity, and warmth.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, lang = "fr" } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "Messages array is required." });
      }

      const ai = createAiClient();
      const contents = messages.map((m: { role?: string; text?: string }) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: String(m.text ?? "") }],
      }));

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents,
          config: {
            systemInstruction: buildLouiseSystemInstruction(lang, "text"),
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      return res.json({ reply: response.text ?? "" });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to generate response.";
      const status =
        message.includes("API_KEY") || message.includes("403") ? 503 : 500;
      return res.status(status).json({ error: message });
    }
  });

  type LiveSession = Awaited<ReturnType<GoogleGenAI["live"]["connect"]>>;
  interface HttpLiveEntry {
    session: LiveSession | null;
    events: Array<Record<string, unknown>>;
    waiter: (() => void) | null;
    cleanup: () => void;
    lastActivity: number;
    closed: boolean;
  }
  const httpLiveSessions = new Map<string, HttpLiveEntry>();

  const staleCleanupInterval = setInterval(() => {
    const cutoff = Date.now() - 15 * 60 * 1000;
    for (const [id, entry] of httpLiveSessions.entries()) {
      if (entry.lastActivity < cutoff) {
        httpLiveSessions.delete(id);
        entry.cleanup();
      }
    }
  }, 60 * 1000);
  staleCleanupInterval.unref?.();

  app.post("/api/live/start", async (req, res) => {
    const requestedVoice =
      typeof req.body?.voice === "string" ? req.body.voice : "Zephyr";
    const voiceName = ALLOWED_VOICES.has(requestedVoice)
      ? requestedVoice
      : "Zephyr";
    const lang = req.body?.lang === "en" ? "en" : "fr";

    const sessionId = crypto.randomUUID();
    const entry: HttpLiveEntry = {
      session: null,
      events: [],
      waiter: null,
      lastActivity: Date.now(),
      closed: false,
      cleanup: () => {
        if (entry.closed) return;
        entry.closed = true;
        httpLiveSessions.delete(sessionId);
        try {
          entry.session?.close();
        } catch {
          // Already closed
        }
        entry.session = null;
        if (entry.waiter) {
          const w = entry.waiter;
          entry.waiter = null;
          w();
        }
      },
    };

    const pushEvent = (payload: Record<string, unknown>) => {
      if (entry.closed) return;
      entry.events.push(payload);
      if (entry.events.length > 500) {
        entry.events.shift();
      }
      if (entry.waiter) {
        const w = entry.waiter;
        entry.waiter = null;
        w();
      }
    };

    let setupCompleted = false;

    try {
      const ai = createAiClient("v1beta");
      const session = await ai.live.connect({
        model: "gemini-3.8-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildLouiseSystemInstruction(lang, "voice"),
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              pushEvent({
                type: "input_transcript",
                text: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              pushEvent({
                type: "output_transcript",
                text: content.outputTranscription.text,
              });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                pushEvent({ type: "audio", data: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              pushEvent({ type: "interrupted" });
            }
            if (content?.turnComplete) {
              pushEvent({ type: "turn_complete" });
            }
          },
          onerror: (event: unknown) => {
            if (!setupCompleted || entry.closed) return;
            const msg =
              event instanceof Error
                ? event.message
                : typeof event === "object" &&
                    event !== null &&
                    "message" in event &&
                    typeof (event as { message?: unknown }).message === "string"
                  ? (event as { message: string }).message
                  : "Live API session error.";
            pushEvent({ type: "error", message: msg });
          },
          onclose: () => {
            if (setupCompleted && !entry.closed) {
              pushEvent({ type: "closed" });
            }
          },
        },
      });

      setupCompleted = true;
      entry.session = session;
      httpLiveSessions.set(sessionId, entry);
      return res.json({ sessionId, voice: voiceName });
    } catch (err: unknown) {
      entry.cleanup();
      const message =
        err instanceof Error
          ? err.message
          : "Unable to start Live API voice session.";
      console.error("Live API HTTP start error:", message);
      return res.status(500).json({ error: message });
    }
  });

  app.get("/api/live/poll", async (req, res) => {
    const sessionId =
      typeof req.query.sessionId === "string" ? req.query.sessionId : "";
    const entry = httpLiveSessions.get(sessionId);
    if (!entry) {
      return res.status(404).json({ error: "Live session not found." });
    }
    entry.lastActivity = Date.now();

    if (entry.events.length === 0 && !entry.closed) {
      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (entry.waiter === done) {
            entry.waiter = null;
          }
          resolve();
        };
        const timer = setTimeout(done, 8000);
        entry.waiter = done;
        req.on("close", done);
      });
    }

    const events = entry.events.splice(0);
    return res.json({ events });
  });

  app.post("/api/live/input", (req, res) => {
    const { sessionId, type, data, text } = req.body ?? {};
    if (typeof sessionId !== "string") {
      return res.status(400).json({ error: "sessionId is required." });
    }
    const entry = httpLiveSessions.get(sessionId);
    if (!entry || !entry.session) {
      return res.status(404).json({ error: "Live session not found." });
    }
    entry.lastActivity = Date.now();
    try {
      if (type === "audio" && typeof data === "string" && data) {
        entry.session.sendRealtimeInput({
          audio: { data, mimeType: "audio/pcm;rate=16000" },
        });
      } else if (type === "text" && typeof text === "string" && text) {
        entry.session.sendRealtimeInput({ text });
      }
      return res.json({ ok: true });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to send live input.";
      return res.status(500).json({ error: msg });
    }
  });

  app.post("/api/live/close", (req, res) => {
    const { sessionId } = req.body ?? {};
    if (typeof sessionId === "string") {
      const entry = httpLiveSessions.get(sessionId);
      if (entry) {
        entry.cleanup();
      }
    }
    return res.json({ ok: true });
  });

  app.use("/api", (_req, res) => {
    return res.status(404).json({ error: "API route not found." });
  });

  app.use(
    "/api",
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      const msg =
        err instanceof Error ? err.message : "Unexpected API error.";
      return res.status(500).json({ error: msg });
    },
  );

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    try {
      const url = new URL(req.url ?? "", "http://localhost");
      if (url.pathname === "/live") {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit("connection", ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on("connection", async (clientWs, req) => {
    const url = new URL(req.url ?? "", "http://localhost");
    const requestedVoice = url.searchParams.get("voice") ?? "Zephyr";
    const voiceName = ALLOWED_VOICES.has(requestedVoice)
      ? requestedVoice
      : "Zephyr";
    const lang = url.searchParams.get("lang") === "en" ? "en" : "fr";

    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    let session: Awaited<ReturnType<GoogleGenAI["live"]["connect"]>> | null =
      null;
    let closedByClient = false;
    let setupCompleted = false;

    clientWs.on("message", (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
        };
        if (parsed.type === "audio" && parsed.data) {
          session.sendRealtimeInput({
            audio: { data: parsed.data, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (parsed.type === "text" && parsed.text) {
          session.sendRealtimeInput({ text: parsed.text });
        }
      } catch {
        // Ignore malformed frames
      }
    });

    clientWs.on("close", () => {
      closedByClient = true;
      try {
        session?.close();
      } catch {
        // Session already closed
      }
      session = null;
    });

    clientWs.on("error", () => {
      closedByClient = true;
      try {
        session?.close();
      } catch {
        // Session already closed
      }
      session = null;
    });

    try {
      // Gemini Live API (BidiGenerateContent) requires v1beta
      const ai = createAiClient("v1beta");
      session = await ai.live.connect({
        model: "gemini-3.8-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildLouiseSystemInstruction(lang, "voice"),
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendJson({
                type: "input_transcript",
                text: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              sendJson({
                type: "output_transcript",
                text: content.outputTranscription.text,
              });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson({ type: "audio", data: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              sendJson({ type: "interrupted" });
            }
            if (content?.turnComplete) {
              sendJson({ type: "turn_complete" });
            }
          },
          onerror: (event: unknown) => {
            if (!setupCompleted || closedByClient) return;
            const msg =
              event instanceof Error
                ? event.message
                : typeof event === "object" &&
                    event !== null &&
                    "message" in event &&
                    typeof (event as { message?: unknown }).message === "string"
                  ? (event as { message: string }).message
                  : "Live API session error.";
            sendJson({ type: "error", message: msg });
          },
          onclose: () => {
            if (setupCompleted && !closedByClient) {
              sendJson({ type: "closed" });
            }
          },
        },
      });

      setupCompleted = true;

      if (closedByClient || clientWs.readyState !== WebSocket.OPEN) {
        try {
          session.close();
        } catch {
          // Ignore
        }
        session = null;
        return;
      }

      sendJson({ type: "ready", voice: voiceName });
    } catch (err: unknown) {
      if (closedByClient) return;
      const message =
        err instanceof Error
          ? err.message
          : "Unable to start Live API voice session.";
      console.error("Live API connection error:", message);
      sendJson({ type: "error", message });
      clientWs.close();
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
