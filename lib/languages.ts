/** Languages a question can be shown in and a student can answer in. */
export const LANGS = ["hi", "mr", "en"] as const;
export type Lang = (typeof LANGS)[number];
export type Translations = Partial<Record<Lang, string>>;

export const LANG_INFO: Record<Lang, { name: string; native: string; speech: string; placeholder: string }> = {
  hi: { name: "Hindi", native: "हिन्दी", speech: "hi-IN", placeholder: "यहाँ अपना उत्तर लिखें या माइक दबाकर बोलें…" },
  mr: { name: "Marathi", native: "मराठी", speech: "mr-IN", placeholder: "येथे तुमचे उत्तर लिहा किंवा माइक दाबून बोला…" },
  en: { name: "English", native: "English", speech: "en-IN", placeholder: "Write your answer here, or tap the mic and speak…" },
};

export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as readonly string[]).includes(v);

/** The question in the wanted language, falling back to whichever version the teacher wrote. */
export function promptIn(q: { promptText: string; translations?: Translations | null }, lang: Lang) {
  const t = q.translations ?? {};
  return { text: t[lang]?.trim() || q.promptText, translated: !!t[lang]?.trim() };
}

/** Short words for the student screens, in the student's chosen language. */
export const STUDENT_TEXT: Record<Lang, {
  hello: string; who: string; idLabel: string; idHint: string; pickLang: string; test: string;
  question: string; of: string; marks: string; speak: string; listening: string; next: string; back: string;
  send: string; sending: string; review: string; reviewHint: string; empty: string; showIn: string;
  onlyOne: string; sent: string; sentText: string; again: string; answered: string; pickTest: string; noTests: string; noTestsText: string; needId: string;
}> = {
  hi: {
    hello: "नमस्ते!", who: "चलो शुरू करें", idLabel: "आपका स्टूडेंट आईडी", idHint: "हर बार वही आईडी लिखें।",
    pickLang: "किस भाषा में लिखेंगे?", test: "टेस्ट चुनें", question: "प्रश्न", of: "में से", marks: "अंक",
    speak: "बोलकर लिखें", listening: "सुन रहे हैं…", next: "आगे", back: "पीछे", send: "उत्तर भेजें", sending: "भेज रहे हैं…",
    review: "एक नज़र डालें", reviewHint: "भेजने से पहले अपने उत्तर देख लें।", empty: "खाली छोड़ा", showIn: "प्रश्न की भाषा",
    onlyOne: "यह प्रश्न अभी केवल एक भाषा में है।", sent: "शाबाश! उत्तर भेज दिए", sentText: "आपके शिक्षक जल्द ही इन्हें जांचेंगे।",
    again: "दूसरा टेस्ट दें", answered: "उत्तर दिए", pickTest: "कौन-सा टेस्ट देंगे?", noTests: "अभी कोई टेस्ट नहीं है",
    noTestsText: "आपके शिक्षक ने अभी टेस्ट नहीं बनाया है। थोड़ी देर बाद देखें।", needId: "पहले अपना स्टूडेंट आईडी लिखें।",
  },
  mr: {
    hello: "नमस्कार!", who: "चला सुरू करूया", idLabel: "तुमचा स्टुडंट आयडी", idHint: "प्रत्येक वेळी तोच आयडी लिहा.",
    pickLang: "कोणत्या भाषेत लिहाल?", test: "टेस्ट निवडा", question: "प्रश्न", of: "पैकी", marks: "गुण",
    speak: "बोलून लिहा", listening: "ऐकत आहोत…", next: "पुढे", back: "मागे", send: "उत्तरे पाठवा", sending: "पाठवत आहोत…",
    review: "एकदा पाहून घ्या", reviewHint: "पाठवण्यापूर्वी तुमची उत्तरे तपासा.", empty: "रिकामे सोडले", showIn: "प्रश्नाची भाषा",
    onlyOne: "हा प्रश्न सध्या एकाच भाषेत आहे.", sent: "शाब्बास! उत्तरे पाठवली", sentText: "तुमचे शिक्षक लवकरच ती तपासतील.",
    again: "दुसरी टेस्ट द्या", answered: "उत्तरे दिली", pickTest: "कोणती टेस्ट द्याल?", noTests: "अजून कोणतीही टेस्ट नाही",
    noTestsText: "तुमच्या शिक्षकांनी अजून टेस्ट तयार केलेली नाही. थोड्या वेळाने पाहा.", needId: "आधी तुमचा स्टुडंट आयडी लिहा.",
  },
  en: {
    hello: "Hello!", who: "Let's get started", idLabel: "Your student ID", idHint: "Use the same ID every time.",
    pickLang: "Which language will you write in?", test: "Choose a test", question: "Question", of: "of", marks: "marks",
    speak: "Speak to type", listening: "Listening…", next: "Next", back: "Back", send: "Send answers", sending: "Sending…",
    review: "Quick look", reviewHint: "Check your answers before sending.", empty: "Left blank", showIn: "Question language",
    onlyOne: "This question is only available in one language for now.", sent: "Well done! Answers sent", sentText: "Your teacher will check them soon.",
    again: "Take another test", answered: "answered", pickTest: "Which test are you taking?", noTests: "No tests yet",
    noTestsText: "Your teacher has not made a test yet. Check back a little later.", needId: "Write your student ID first.",
  },
};

/** "30 Hindi · 12 Marathi", leaving out languages nobody used. */
export function languageSummary(items: { language: Lang }[]) {
  const parts = LANGS.map((l) => [l, items.filter((i) => i.language === l).length] as const).filter(([, n]) => n > 0);
  return parts.length ? parts.map(([l, n]) => `${n} ${LANG_INFO[l].name}`).join(" · ") : "none yet";
}
