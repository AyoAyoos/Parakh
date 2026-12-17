"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import VoicePill from "@/components/reactbits/VoicePill";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LANG_INFO, type Lang } from "@/lib/languages";
import { cn } from "@/lib/utils";

/** The parts of the browser's Web Speech API that we use (not in every TypeScript DOM lib). */
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type RecognitionCtor = new () => Recognition;

const ctor = () =>
  typeof window === "undefined"
    ? null
    : ((window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor })
        .SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: RecognitionCtor }).webkitSpeechRecognition ?? null);

const noop = () => () => {};
export const useVoiceSupported = () => useSyncExternalStore(noop, () => !!ctor(), () => false);

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow it in the browser's address bar and try again.",
  "service-not-allowed": "Microphone access was blocked. Allow it in the browser's address bar and try again.",
  "audio-capture": "No microphone was found.",
  network: "Voice typing needs an internet connection.",
  "language-not-supported": "This browser cannot type this language by voice yet. Try Chrome or Edge.",
};

/**
 * Mic button that turns speech into text in the chosen language (Hindi, Marathi or English),
 * using the browser's speech recognition. Finished phrases go to onText; the words still
 * being heard go to onInterim so they can be shown live.
 */
export function VoiceInput({ lang, onText, onInterim, size = 36, accent, className, label }: {
  lang: Lang; onText: (text: string) => void; onInterim?: (text: string) => void;
  size?: number; accent?: string; className?: string; label?: string;
}) {
  const supported = useVoiceSupported();
  const rec = useRef<Recognition | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const cb = useRef({ onText, onInterim });
  useEffect(() => { cb.current = { onText, onInterim }; });

  // Stop listening when the language changes or the component goes away.
  useEffect(() => () => rec.current?.abort(), [lang]);

  function start() {
    const Ctor = ctor();
    if (!Ctor) return;
    rec.current?.abort();
    const r = new Ctor();
    r.lang = LANG_INFO[lang].speech;
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        if (e.results[i].isFinal) cb.current.onText(text.trim());
        else interim += text;
      }
      cb.current.onInterim?.(interim);
    };
    r.onerror = (e) => {
      if (e.error !== "aborted" && e.error !== "no-speech") toast.error(ERRORS[e.error] ?? `Voice typing stopped (${e.error}).`);
    };
    // The browser can stop on its own after a pause: put the button back to idle.
    r.onend = () => {
      if (rec.current !== r) return;
      rec.current = null;
      cb.current.onInterim?.("");
      setResetKey((k) => k + 1);
    };
    rec.current = r;
    try { r.start(); } catch { /* already started */ }
  }

  function stop() {
    rec.current?.stop();
  }

  const name = label ?? `Speak your answer in ${LANG_INFO[lang].name}`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("inline-flex", className)}>
          <VoicePill
            key={`${lang}:${resetKey}`}
            mode="toggle"
            reactive="mic"
            size={size}
            accentColor={accent}
            slideToCancel={false}
            disabled={!supported}
            ariaLabel={supported ? name : "Voice typing is not available in this browser"}
            onStart={start}
            onStop={({ reason }) => reason !== "unmount" && stop()}
          />
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {supported ? `${name}. Tap again to stop.` : "Voice typing works in Chrome and Edge."}
      </TooltipContent>
    </Tooltip>
  );
}

/** Adds spoken text to what is already written, with a space between. */
export const appendSpoken = (current: string, spoken: string) =>
  !spoken ? current : current && !/\s$/.test(current) ? `${current} ${spoken}` : current + spoken;
