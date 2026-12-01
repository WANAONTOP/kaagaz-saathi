// The free-form answer engine.
//
// It is pure: no DOM, no network, no clock. Every sentence it can say comes
// from content/guidance.json, and every answer carries the official source and
// the date that source was checked. The same module runs in the browser (to
// decide whether a turn is a free-form question) and on the server (to compose
// the answer), so the two can never disagree.
import { answers, clarify, guides, intents, sources } from './content.mjs';
import { resolveService } from './guidance.mjs';

const locales = ['en', 'hi', 'ta', 'bn'];

export const topics = Object.freeze(['scholarship', 'pension', 'ration']);

function normalize(input) {
  return String(input ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘]/gu, "'")
    .replace(/[\u200b\u200c\u200d\ufeff]/gu, '')
    .replace(/[\s\p{P}]+/gu, (run) => (run === "'" ? "'" : ' '))
    .trim();
}

// Every term matches as a whole word. Indic scripts are written without
// spaces inside a word, so a looser rule turns "உதவி" (help) into a hit on
// "உதவித்தொகை" (scholarship); the term lists carry the inflected forms instead.
function matches(text, entries) {
  const padded = ' ' + text + ' ';
  return entries.some((entry) => padded.includes(' ' + entry + ' '));
}

const statusWords = [
  'defective', 'defect', 'defected', 'defectiv', 'defektiv', 'डिफेक्टिव', 'डिफेक्टिव',
  'திருத்தம் தேவை', 'ডিফেক্টিভ'
];
const rejectedWords = [
  'rejected', 'reject', 'rejection', 'rejected status', 'रिजेक्टेड', 'रिजेक्ट',
  'நிராகர', 'প্রত্যাখ্যাত', 'রিজেক্ট'
];
const meaningWords = [
  'mean', 'means', 'meaning', 'explain', 'matlab', 'matlab kya', 'mtlb', 'samjhao',
  'samjha', 'samjhaiye', 'difference', 'मतलब', 'समझाओ', 'समझाइए', 'அர்த்தம்', 'விளக்க',
  'অর্থ', 'বোঝাও', 'বুঝিয়ে'
];
const intentTerms = {
  deadline: [
    'deadline', 'last date', 'due date', 'by when', 'last day', 'kab tak', 'aakhri tarikh',
    'antim tithi', 'अंतिम तिथि', 'आखिरी तारीख', 'कब तक', 'கடைசி நாள்', 'கடைசி தேதி',
    'காலக்கெடு', 'শেষ তারিখ', 'কবে'
  ],
  amount: [
    'amount', 'how much', 'how many rupees', 'kitna', 'kitne', 'paisa', 'paise', 'money',
    'rupees', 'कितना', 'कितने', 'पैसा', 'पैसे', 'रकम', 'रुपये', 'எவ்வளவு', 'பணம்', 'தொகை',
    'কত', 'টাকা', 'অঙ্ক'
  ],
  help: [
    'help', 'helpline', 'contact', 'support', 'madad', 'sahayata', 'sahayta', 'phone',
    'email', 'मदद', 'सहायता', 'हेल्पलाइन', 'संपर्क', 'உதவி', 'தொடர்பு',
    'সহায়তা', 'যোগাযোগ'
  ],
  documents: [
    'document', 'documents', 'paper', 'papers', 'kagaz', 'kagaj', 'dastavez', 'dastavej',
    'certificate', 'proof', 'aadhaar', 'passbook', 'voter id', 'दस्तावेज़', 'दस्तावेज',
    'कागज़', 'कागज', 'प्रमाण', 'ஆவணம்', 'ஆவணங்கள்', 'காகிதம்', 'சான்று', 'নথি', 'কাগজ', 'প্রমাণ'
  ],
  screen: [
    'screen', 'page', 'button', 'option', 'click', 'tab', 'menu', 'my applications',
    'kahan click', 'kaun sa page', 'कौन सा पेज', 'कहाँ क्लिक', 'पेज', 'स्क्रीन',
    'திரை', 'பக்கம்', 'கிளிக்', 'স্ক্রিন', 'পৃষ্ঠা', 'ক্লিক'
  ],
  correct: [
    'correct', 'correction', 'fix', 'rectify', 'edit', 'change the', 'theek', 'thik',
    'sudhar', 'badalna', 'badal', 'सुधार', 'ठीक', 'बदल', 'संशोधन', 'திருத்த', 'திருத்தம்',
    'மாற்ற', 'সংশোধন', 'ঠিক', 'বদল'
  ],
  next: [
    'what should i do', 'what to do', 'what do i do', 'what can i do', 'kya karna',
    'kya karun', 'kya karu', 'ab kya', 'next step', 'how do i start', 'how to start',
    'क्या करना', 'क्या करूँ', 'क्या करूं', 'अब क्या', 'शुरू', 'அடுத்து என்ன',
    'என்ன செய்ய', 'என்ன செய்ய வேண்டும்', 'এবার কী', 'কী করব', 'কি করব'
  ]
};

const questionWords = [
  'what', 'how', 'why', 'which', 'where', 'when', 'who', 'kya', 'kaise', 'kaun', 'kab',
  'kitna', 'kitne', 'kaunse', 'kahan', 'kahaan', 'क्या', 'कैसे', 'कौन', 'कब', 'कितना',
  'कितने', 'कौनसे', 'कहाँ', 'என்ன', 'எப்படி', 'எந்த', 'எங்கே', 'எவ்வளவு', 'எப்போது',
  'কী', 'কীভাবে', 'কোন', 'কোথায়', 'কত', 'কখন'
];

const topicHints = {
  pension: ['aadhaar', 'passbook', 'voter', 'आधार', 'पासबुक', 'बैंक', 'ஆதார்', 'আধার'],
  ration: ['nfsa', 'ration card', 'rashan card', 'fair price shop', 'एनएफएसए', 'राशन कार्ड',
    'அட்டை', 'রেশন কার্ড']
};

function statusMentioned(text) {
  return matches(text, statusWords) || matches(text, rejectedWords) ||
    /defective|rejected|डिफेक्टिव|रिजेक्टेड/iu.test(text);
}

// Which of the three services a sentence is about. The word lists in
// guidance.mjs already understand four languages, so they decide first.
export function detectTopic(text, history = []) {
  const direct = resolveService(text);
  if (direct) return direct;
  const normalized = normalize(text);
  if (matches(normalized, topicHints.ration)) return 'ration';
  if (matches(normalized, topicHints.pension)) return 'pension';
  if (statusMentioned(normalized)) return 'scholarship';
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const turn = history[index];
    if (!turn) continue;
    if (topics.includes(turn.topic)) return turn.topic;
    const fromText = resolveService(turn.text ?? '');
    if (fromText) return fromText;
  }
  return null;
}

// The kind of question, or null when the sentence is not a question the
// engine can answer (a status the gate has to confirm, a greeting, a command).
export function detectIntent(text) {
  const normalized = normalize(text);
  if (!normalized) return null;
  const rejected = matches(normalized, rejectedWords);
  const status = statusMentioned(normalized);
  for (const intent of ['deadline', 'amount', 'help']) {
    if (matches(normalized, intentTerms[intent])) return intent;
  }
  // "rejected" alone is a status question; with "help" above it is answered
  // by the helpdesk answer instead, which is the same next step.
  if (rejected) return 'rejected';
  if (matches(normalized, intentTerms.documents)) return 'documents';
  if (matches(normalized, intentTerms.screen)) return 'screen';
  if (matches(normalized, intentTerms.correct)) return 'correct';
  if (status && (matches(normalized, meaningWords) || normalized.split(' ').length <= 5)) return 'status';
  if (matches(normalized, intentTerms.next)) return 'next';
  return null;
}

// What the browser needs before it calls the API: is this a question we can
// answer without walking the deterministic gate?
export function freeFormIntent(text, history = []) {
  const normalized = normalize(text);
  const intent = detectIntent(text);
  const topic = detectTopic(text, history);
  const question = /[?？]/u.test(String(text ?? '')) ||
    matches(normalized, questionWords) ||
    matches(normalized, meaningWords);
  return { intent, topic, question, confident: Boolean(intent && topic) };
}

function localized(value, lang) {
  return value?.[lang] ?? value?.en ?? '';
}

export function sourceFor(id, lang = 'en') {
  const source = sources[id];
  if (!source) return null;
  return {
    title: localized(source.title, lang),
    url: source.url,
    lastVerified: source.lastVerified
  };
}

function guideForTopic(topic) {
  if (topic === 'scholarship') return 'scholarship-scheme';
  if (topic === 'pension') return 'pension-prepare';
  if (topic === 'ration') return 'ration-check';
  return null;
}

function entryFor(topic, intent) {
  for (const [id, entry] of Object.entries(answers)) {
    if (entry.topic === topic && entry.intents.includes(intent)) return { id, entry };
  }
  return null;
}

// Some questions (a screen or a correction for pension and ration) are answered
// by the curated first step itself, so the two can never drift apart.
function composeFromGuide(topic, intent, lang) {
  if (!['screen', 'correct', 'documents', 'next'].includes(intent)) return null;
  const guideId = guideForTopic(topic);
  const guide = guides[guideId];
  const step = guide?.steps?.[0];
  if (!step) return null;
  const body = [
    localized(guide.summary, lang),
    localized(step.title, lang) + '.',
    localized(step.instructions, lang)
  ].join(' ');
  return { body, source: step.source, kind: intent };
}

function answerFrom(entry, lang, kind) {
  return {
    answer: localized(entry.body, lang),
    source: sourceFor(entry.source, lang),
    kind,
    title: localized(intents[kind]?.title, lang),
    topic: entry.topic
  };
}

function clarification(lang, topic) {
  return {
    answer: localized(clarify.body, lang),
    source: sourceFor(clarify.source, lang),
    kind: 'clarify',
    title: localized(intents.clarify?.title, lang),
    topic: topic ?? null
  };
}

// The whole local engine: pick the curated answer that matches the question,
// or ask one clarifying question. No key, no network, no invented fact.
export function answerLocally(input = {}) {
  const lang = locales.includes(input.lang) ? input.lang : 'en';
  const text = typeof input.text === 'string' ? input.text : '';
  const history = Array.isArray(input.history) ? input.history.slice(-10) : [];
  const intent = detectIntent(text);
  const topic = detectTopic(text, history);
  if (!intent || !topic) return clarification(lang, topic);

  const exact = entryFor(topic, intent);
  if (exact) return answerFrom(exact.entry, lang, intent);

  const composed = composeFromGuide(topic, intent, lang);
  if (composed) {
    return {
      answer: composed.body,
      source: sourceFor(composed.source, lang),
      kind: composed.kind,
      title: localized(intents[composed.kind]?.title, lang),
      topic
    };
  }
  // A rejected application for a service without a rejection answer is a
  // helpdesk question, not a guess.
  if (intent === 'rejected') {
    const help = entryFor(topic, 'help');
    if (help) return { ...answerFrom(help.entry, lang, 'help'), topic };
  }
  if (intent === 'status') {
    const next = entryFor(topic, 'next');
    if (next) return { ...answerFrom(next.entry, lang, 'next'), topic };
  }
  return clarification(lang, topic);
}

// The only material an optional model is allowed to use. Returned as a compact
// JSON document so the system prompt can quote it verbatim.
export function curatedContext(topic) {
  const topicsInScope = topic && topics.includes(topic) ? [topic] : topics;
  const chosen = Object.fromEntries(Object.entries(answers)
    .filter(([, answer]) => topicsInScope.includes(answer.topic)));
  const guideIds = topicsInScope.map(guideForTopic).filter(Boolean);
  return JSON.stringify({
    schema: 'kaagaz-saathi/guidance@1',
    lastVerified: 'from each source',
    sources,
    answers: chosen,
    guides: Object.fromEntries(guideIds.map((id) => [id, guides[id]])),
    clarify
  });
}

export function languageName(lang) {
  return { en: 'English', hi: 'Hindi', ta: 'Tamil', bn: 'Bengali' }[lang] ?? 'English';
}

export function isKnownLanguage(lang) {
  return locales.includes(lang);
}
