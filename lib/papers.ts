import type { Lang } from "./languages";

/**
 * Ready-made question papers for Class 8 science, each question written in Hindi, Marathi and English.
 * Topics follow the ScAA dataset, so the sample answers in ml-eval/data match them.
 * The model answer is in Hindi; the embedding model compares meaning across languages.
 */
export type PaperQuestion = {
  prompt: Record<Lang, string>;
  referenceAnswer: string;
  rubric: string;
  maxMarks: number;
};
export type Paper = { id: string; title: string; subject: string; blurb: string; questions: PaperQuestion[] };

export const PAPERS: Paper[] = [
  {
    id: "light-vision",
    title: "Class 8 · Light and Vision",
    subject: "Science",
    blurb: "How we see: the eye, light and eye tests.",
    questions: [
      {
        prompt: {
          hi: "आंखों में धूल चली जाने पर आंसू क्यों आ जाते हैं?",
          mr: "डोळ्यात धूळ गेल्यावर डोळ्यांतून अश्रू का येतात?",
          en: "Why do tears come when dust gets into our eyes?",
        },
        referenceAnswer: "आंसू आंख को साफ करते हैं और धूल को बाहर निकाल देते हैं, जिससे आंख सुरक्षित रहती है।",
        rubric: "1 mark: tears clean or wash the eye. 1 mark: they push the dust out / protect the eye.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "प्रकाश की किरणें सबसे पहले आंख के किस भाग से गुजरती हैं?",
          mr: "प्रकाश किरणे सर्वात आधी डोळ्याच्या कोणत्या भागातून जातात?",
          en: "Through which part of the eye do light rays pass first?",
        },
        referenceAnswer: "प्रकाश की किरणें सबसे पहले कॉर्निया (स्वच्छपटल) से गुजरती हैं।",
        rubric: "1 mark: cornea.",
        maxMarks: 1,
      },
      {
        prompt: {
          hi: "कीड़ों की आंखों को संयुक्त आंखें क्यों कहा जाता है?",
          mr: "कीटकांच्या डोळ्यांना संयुक्त डोळे का म्हणतात?",
          en: "Why are the eyes of insects called compound eyes?",
        },
        referenceAnswer: "क्योंकि कीड़ों की आंखें हजारों छोटे-छोटे लेंस या इकाइयों से मिलकर बनी होती हैं।",
        rubric: "1 mark: made of many small units/lenses. 1 mark: thousands of them.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "हर्मन स्नेलेन ने किसका आविष्कार किया था?",
          mr: "हर्मन स्नेलेन यांनी कशाचा शोध लावला होता?",
          en: "What did Herman Snellen invent?",
        },
        referenceAnswer: "हर्मन स्नेलेन ने आंखों की दृष्टि जांचने के लिए स्नेलेन चार्ट बनाया था।",
        rubric: "1 mark: the eye-test chart (Snellen chart).",
        maxMarks: 1,
      },
      {
        prompt: {
          hi: "हमें वस्तुएं देखने के लिए प्रकाश की आवश्यकता क्यों होती है?",
          mr: "वस्तू पाहण्यासाठी आपल्याला प्रकाशाची गरज का असते?",
          en: "Why do we need light to see objects?",
        },
        referenceAnswer: "वस्तुओं से परावर्तित होकर प्रकाश हमारी आंखों तक पहुंचता है, तभी हम उन्हें देख पाते हैं।",
        rubric: "1 mark: light reflects off the object. 1 mark: the reflected light reaches our eyes.",
        maxMarks: 2,
      },
    ],
  },
  {
    id: "heat-water",
    title: "Class 8 · Heat and Water",
    subject: "Science",
    blurb: "Heat transfer, evaporation and the strange behaviour of water.",
    questions: [
      {
        prompt: {
          hi: "गर्म चाय का कप कुछ समय बाद ठंडा क्यों हो जाता है?",
          mr: "गरम चहाचा कप काही वेळानंतर थंड का होतो?",
          en: "Why does a cup of hot tea become cold after some time?",
        },
        referenceAnswer: "चाय की ऊष्मा आसपास की ठंडी हवा में चली जाती है, इसलिए चाय ठंडी हो जाती है।",
        rubric: "1 mark: heat moves from the tea to the surroundings. 1 mark: names heat transfer / hot to cold.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "द्रव और गैस में ऊष्मा स्थानांतरण की प्रक्रिया को क्या कहते हैं?",
          mr: "द्रव आणि वायूमध्ये होणाऱ्या उष्णता स्थानांतरणाच्या प्रक्रियेला काय म्हणतात?",
          en: "What is the process of heat transfer in liquids and gases called?",
        },
        referenceAnswer: "द्रव और गैस में ऊष्मा का स्थानांतरण संवहन द्वारा होता है।",
        rubric: "1 mark: convection.",
        maxMarks: 1,
      },
      {
        prompt: {
          hi: "कपड़े किस प्रक्रिया से सूखते हैं?",
          mr: "कपडे कोणत्या प्रक्रियेमुळे वाळतात?",
          en: "By which process do wet clothes dry?",
        },
        referenceAnswer: "कपड़े वाष्पीकरण की प्रक्रिया से सूखते हैं, पानी भाप बनकर उड़ जाता है।",
        rubric: "1 mark: evaporation.",
        maxMarks: 1,
      },
      {
        prompt: {
          hi: "बर्फ पानी पर क्यों तैरती है?",
          mr: "बर्फ पाण्यावर का तरंगतो?",
          en: "Why does ice float on water?",
        },
        referenceAnswer: "बर्फ का घनत्व पानी से कम होता है, इसलिए वह पानी पर तैरती है।",
        rubric: "1 mark: ice is less dense. 1 mark: compared with liquid water.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "समुद्र का पानी खारा क्यों होता है?",
          mr: "समुद्राचे पाणी खारे का असते?",
          en: "Why is sea water salty?",
        },
        referenceAnswer: "नदियां चट्टानों से नमक घोलकर समुद्र में लाती हैं। पानी भाप बनकर उड़ जाता है पर नमक वहीं रह जाता है।",
        rubric: "1 mark: rivers bring dissolved salts. 1 mark: water evaporates, salt stays behind.",
        maxMarks: 2,
      },
    ],
  },
  {
    id: "sound-body",
    title: "Class 8 · Sound and Our Skeleton",
    subject: "Science",
    blurb: "How sound travels, and how our bones let us move.",
    questions: [
      {
        prompt: {
          hi: "चांद पर अंतरिक्ष यात्री एक-दूसरे की आवाज़ क्यों नहीं सुन सकते?",
          mr: "अंतराळवीर चंद्रावर एकमेकांचे आवाज का ऐकू शकत नाहीत?",
          en: "Why can't astronauts hear each other's voices on the Moon?",
        },
        referenceAnswer: "चांद पर हवा नहीं है और ध्वनि को चलने के लिए माध्यम की जरूरत होती है।",
        rubric: "1 mark: no air on the Moon. 1 mark: sound needs a medium to travel.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "ध्वनि क्या है?",
          mr: "ध्वनी म्हणजे काय?",
          en: "What is sound?",
        },
        referenceAnswer: "ध्वनि कंपन से पैदा होने वाली ऊर्जा है जो माध्यम में तरंगों के रूप में चलती है।",
        rubric: "1 mark: made by vibrations. 1 mark: travels as waves through a medium.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "इंसानों की आवाज़ अलग-अलग क्यों होती है?",
          mr: "माणसांचे आवाज वेगवेगळे का असतात?",
          en: "Why are human voices different from each other?",
        },
        referenceAnswer: "हर व्यक्ति की स्वर रज्जु (वोकल कॉर्ड) की लंबाई और मोटाई अलग होती है।",
        rubric: "1 mark: vocal cords. 1 mark: different length or thickness.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "मानव कंकाल किससे बना होता है?",
          mr: "मानवी सांगाडा कशाचा बनलेला असतो?",
          en: "What is the human skeleton made of?",
        },
        referenceAnswer: "मानव कंकाल हड्डियों और उपास्थि (कार्टिलेज) से बना होता है।",
        rubric: "1 mark: bones (and cartilage).",
        maxMarks: 1,
      },
      {
        prompt: {
          hi: "अगर हड्डियों के बीच जोड़ न होते तो क्या होता?",
          mr: "हाडांमध्ये सांधे नसते तर काय झाले असते?",
          en: "What would happen if there were no joints between our bones?",
        },
        referenceAnswer: "जोड़ों के बिना हम अपने शरीर को मोड़ या हिला नहीं पाते।",
        rubric: "1 mark: we could not bend. 1 mark: we could not move body parts.",
        maxMarks: 2,
      },
    ],
  },
  {
    id: "living-world",
    title: "Class 8 · Plants, Animals and Blood",
    subject: "Science",
    blurb: "Adaptation in nature and what our blood does.",
    questions: [
      {
        prompt: {
          hi: "छलावरण का उपयोग किस लिए किया जाता है?",
          mr: "प्राणी छद्मावरणाचा उपयोग कशासाठी करतात?",
          en: "What do animals use camouflage for?",
        },
        referenceAnswer: "जानवर आसपास के रंग में घुल-मिलकर शिकारी से छिपते हैं और शिकार को पकड़ते हैं।",
        rubric: "1 mark: blending with the surroundings. 1 mark: to hide from predators or catch prey.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "कुछ फूलों पर रंगीन डिज़ाइन क्यों होते हैं?",
          mr: "काही फुलांवर रंगीबेरंगी नक्षी का असते?",
          en: "Why do some flowers have colourful designs on them?",
        },
        referenceAnswer: "रंगीन डिज़ाइन कीटों को आकर्षित करते हैं, जिससे परागण होता है।",
        rubric: "1 mark: attract insects. 1 mark: for pollination.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "रेगिस्तान के पौधों ने कम पानी में जीवित रहने के लिए अपनी पत्तियों में क्या बदलाव किया?",
          mr: "वाळवंटातील झाडांनी कमी पाण्यात जगण्यासाठी पानांमध्ये काय बदल केला?",
          en: "How did desert plants change their leaves to survive with little water?",
        },
        referenceAnswer: "पत्तियां कांटों में बदल गईं या बहुत छोटी हो गईं, ताकि पानी कम उड़े।",
        rubric: "1 mark: leaves became spines or very small. 1 mark: to lose less water.",
        maxMarks: 2,
      },
      {
        prompt: {
          hi: "रक्त का कौन-सा घटक ऑक्सीजन का वहन करता है?",
          mr: "रक्तातील कोणता घटक ऑक्सिजन वाहून नेण्याचे काम करतो?",
          en: "Which part of the blood carries oxygen?",
        },
        referenceAnswer: "लाल रक्त कोशिकाएं (हीमोग्लोबिन) ऑक्सीजन का वहन करती हैं।",
        rubric: "1 mark: red blood cells / haemoglobin.",
        maxMarks: 1,
      },
      {
        prompt: {
          hi: "प्लेटलेट की संख्या कम हो जाने से क्या होगा?",
          mr: "प्लेटलेटची संख्या कमी झाली तर काय होईल?",
          en: "What will happen if the platelet count in the blood falls?",
        },
        referenceAnswer: "चोट लगने पर खून का थक्का नहीं जमेगा और खून बहता रहेगा।",
        rubric: "1 mark: blood will not clot. 1 mark: bleeding will not stop.",
        maxMarks: 2,
      },
    ],
  },
];

/** Strip punctuation and spaces so the same question matches across small wording differences. */
export const normalise = (s: string) => s.normalize("NFC").replace(/[\s?।.,!-]/g, "");

/** Every known translation, looked up by any of its versions. */
export function findTranslations(text: string) {
  const key = normalise(text);
  for (const p of PAPERS)
    for (const q of p.questions)
      if (Object.values(q.prompt).some((t) => normalise(t) === key)) return q.prompt;
  return null;
}
