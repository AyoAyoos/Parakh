"use client";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { LANG_INFO, type Lang } from "@/lib/languages";
import { cn } from "@/lib/utils";
import { appendSpoken, VoiceInput } from "./voice-input";

/** A textarea with a mic in its corner: speak and the words are added to the text. */
export function VoiceTextarea({ value, onValueChange, lang, className, ...props }: Omit<React.ComponentProps<"textarea">, "value" | "onChange" | "lang"> & {
  value: string; onValueChange: (v: string) => void; lang: Lang;
}) {
  const [hearing, setHearing] = useState("");
  return (
    <div className="relative">
      <Textarea {...props} lang={lang} value={value} onChange={(e) => onValueChange(e.target.value)} className={cn("pb-12", className)} />
      <VoiceInput
        lang={lang} size={36} className="absolute right-2 bottom-2"
        label={`Dictate in ${LANG_INFO[lang].name}`}
        onInterim={setHearing} onText={(t) => onValueChange(appendSpoken(value, t))}
      />
      {hearing && (
        <p className="pointer-events-none absolute bottom-2 left-3 max-w-[70%] truncate text-xs text-muted-foreground italic" aria-live="polite">
          “{hearing}”
        </p>
      )}
    </div>
  );
}
