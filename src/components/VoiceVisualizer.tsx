import { useEffect, useRef } from "react";
import type { VoiceConnectionState } from "../hooks/useAssistantSession";

interface VoiceVisualizerProps {
  voiceState: VoiceConnectionState;
  inputLevelRef: React.RefObject<number>;
  outputLevelRef: React.RefObject<number>;
}

const BAR_COUNT = 28;

export function VoiceVisualizer({
  voiceState,
  inputLevelRef,
  outputLevelRef,
}: VoiceVisualizerProps) {
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let rafId = 0;
    let phase = 0;

    const render = () => {
      phase += voiceState === "live" ? 0.14 : 0.04;
      const inLvl = inputLevelRef.current ?? 0;
      const outLvl = outputLevelRef.current ?? 0;
      const energy = Math.max(inLvl, outLvl);

      for (let i = 0; i < BAR_COUNT; i++) {
        const bar = barsRef.current[i];
        if (!bar) continue;

        const centerDist = Math.abs(i - (BAR_COUNT - 1) / 2) / ((BAR_COUNT - 1) / 2);
        const envelope = 1 - centerDist * 0.65;

        let scale = 0.16;
        if (voiceState === "connecting") {
          scale = 0.22 + 0.16 * Math.sin(phase * 1.8 - i * 0.35);
        } else if (voiceState === "live") {
          const wave = 0.5 + 0.5 * Math.sin(phase + i * 0.55);
          const dynamic = 0.18 + energy * 0.78 * wave;
          scale = Math.min(1, Math.max(0.14, dynamic * envelope));
        } else {
          scale = 0.14 + 0.05 * Math.sin(phase + i * 0.3) * envelope;
        }

        bar.style.transform = `scaleY(${scale.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [voiceState, inputLevelRef, outputLevelRef]);

  const isOutputDominant =
    voiceState === "live" &&
    (outputLevelRef.current ?? 0) > (inputLevelRef.current ?? 0);

  return (
    <div
      aria-hidden="true"
      className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#FAF9F6] px-4"
    >
      {Array.from({ length: BAR_COUNT }).map((_, index) => (
        <div
          key={index}
          ref={(el) => {
            barsRef.current[index] = el;
          }}
          className={`h-8 w-1 origin-center rounded-full transition-colors duration-200 ${
            voiceState === "live"
              ? isOutputDominant
                ? "bg-[#8E5D6E]"
                : "bg-[#8E5D6E]/80"
              : voiceState === "connecting"
                ? "bg-[#8E5D6E]/45"
                : "bg-[#C8C3B8]"
          }`}
          style={{ transform: "scaleY(0.16)" }}
        />
      ))}
    </div>
  );
}
