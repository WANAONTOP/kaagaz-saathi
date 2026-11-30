const topics = Object.freeze({
  scholarship: [
    'scholarship', 'scholarships', 'scholar ship', 'skolarship', 'chhatravritti', 'nsp', 'student grant', 'छात्रवृत्ति', 'स्कॉलरशिप',
    'கல்வி உதவித்தொகை', 'உதவித்தொகை', 'ஸ்காலர்ஷிப்', 'বৃত্তি', 'স্কলারশিপ'
  ],
  pension: [
    'pension', 'penshan', 'penshun', 'mvpy', 'old age', 'pension yojana', 'पेंशन', 'वृद्धजन', 'वृद्धावस्था',
    'ஓய்வூதியம்', 'முதியோர்', 'পেনশন', 'বার্ধক্য', 'বয়স্ক ভাতা', 'বয়স্ক ভাতা'
  ],
  ration: [
    'ration', 'rashan', 'raashan', 'nfsa', 'fair price shop', 'onorc', 'राशन', 'राशनकार्ड',
    'ரேஷன்', 'நியாய விலை', 'রেশন', 'ন্যায্যমূল্য'
  ]
});

const otherStates = [
  'andhra', 'arunachal', 'assam', 'chhattisgarh', 'delhi', 'goa', 'gujarat',
  'haryana', 'himachal', 'jammu', 'kashmir', 'jharkhand', 'karnataka', 'kerala',
  'ladakh', 'madhya pradesh', 'maharashtra', 'manipur', 'meghalaya', 'mizoram',
  'nagaland', 'odisha', 'orissa', 'punjab', 'rajasthan', 'sikkim', 'tamil nadu',
  'telangana', 'tripura', 'uttar pradesh', 'uttarakhand', 'west bengal',
  'andaman', 'chandigarh', 'dadra', 'daman', 'lakshadweep', 'puducherry',
  'दिल्ली', 'उत्तर प्रदेश', 'महाराष्ट्र', 'झारखंड', 'राजस्थान', 'पंजाब',
  'बंगाल', 'तमिलनाडु', 'गुजरात', 'हरियाणा', 'केरल', 'कर्नाटक', 'ओडिशा',
  'தமிழ்நாடு', 'கேரளா', 'கர்நாடகா', 'டெல்லி', 'உத்தரப் பிரதேசம்',
  'পশ্চিমবঙ্গ', 'কলকাতা', 'দিল্লি', 'ঝাড়খণ্ড', 'উত্তর প্রদেশ', 'মহারাষ্ট্র'
];

const pensionStatus = [
  'already applied', 'application status', 'payment status', 'not received',
  'status check', 'payment pending', 'paisa nahi aaya', 'paise nahi aaye', 'paise nahi mile', 'pending verification', 'पैसे नहीं', 'पैसा नहीं आया', 'आवेदन की स्थिति',
  'पहले आवेदन', 'நிலை என்ன', 'பணம் வரவில்லை', 'আবেদনের অবস্থা', 'টাকা আসেনি'
];

const negativeBihar = [
  'not bihar', 'not in bihar', 'not from bihar', 'outside bihar', 'bihar nahi',
  'bihar nahin', 'bihar se nahi', 'bihar mein nahi', 'बिहार नहीं',
  'बिहार से नहीं', 'बिहार में नहीं', 'பீகார் இல்லை', 'বিহার নয়', 'বিহারে নয়'
];

const unknownTerms = [
  'not sure', 'do not know', "don't know", 'unsure', 'pata nahi', 'malum nahi',
  'पता नहीं', 'मालूम नहीं', 'தெரியவில்லை', 'জানি না', 'নিশ্চিত নই'
];

const noCard = [
  'no ration card', "don't have a ration card", 'do not have a ration card',
  'no nfsa', 'non nfsa', 'not nfsa', 'not an nfsa', 'not under nfsa', 'no card', 'card nahi',
  'card nahin', 'card nahi hai', 'nfsa nahi', 'राशन कार्ड नहीं है',
  'एनएफएसए नहीं', 'ரேஷன் அட்டை இல்லை', 'nfsa அட்டை இல்லை', 'রেশন কার্ড নেই',
  'এনএফএসএ নয়'
];

const positiveCard = [
  'nfsa ration card', 'nfsa card', 'aay card', 'aay ration', 'phh card',
  'phh ration', 'under nfsa', 'nfsa hai', 'mera nfsa', 'ration card nfsa',
  'एनएफएसए राशन कार्ड', 'एनएफएसए कार्ड', 'अंत्योदय कार्ड', 'अंत्योदय राशन',
  'nfsa ரேஷன் அட்டை', 'nfsa அட்டை', 'என்எஃப்எஸ்ஏ அட்டை', 'ஏஏஒய் அட்டை',
  'এনএফএসএ রেশন কার্ড', 'এনএফএসএ কার্ড', 'অন্ত্যোদয় কার্ড'
];

const hasCard = [
  'i have', 'we have', 'i already have', 'we already have', 'i hold', 'we hold',
  'my nfsa', 'our nfsa', 'my ration card', 'our ration card', 'my family has',
  'mera nfsa', 'mere paas', 'hamare paas', 'card hai', 'nfsa hai',
  'मेरे पास', 'हमारे पास', 'मेरा राशन कार्ड', 'मेरा एनएफएसए',
  'என்னிடம்', 'எங்களிடம்', 'என் அட்டை', 'அட்டை உள்ளது',
  'আমার কাছে', 'আমাদের কাছে', 'আমার রেশন কার্ড', 'কার্ড আছে'
];

const askingAboutCard = [
  'do i need', 'do we need', 'what is', 'how do i get', 'how can i get an',
  'need an nfsa', 'is an nfsa card needed', 'is an nfsa ration card needed',
  'card chahiye', 'कार्ड चाहिए', 'कार्ड ज़रूरी', 'அட்டை தேவையா', 'কার্ড লাগবে'
];

const genericRation = [
  'new ration card', 'new card application', 'correct my ration card',
  'add a name', 'delete a name', 'naya ration card', 'नया राशन कार्ड',
  'பெயர் சேர்க்க', 'புதிய ரேஷன் அட்டை', 'নতুন রেশন কার্ড', 'নাম যোগ'
];

const followUpTerms = {
  deadline: [
    'deadline', 'last date', 'by when', 'due date', 'kab tak', 'aakhri tarikh',
    'अंतिम तिथि', 'आखिरी तारीख', 'कब तक', 'கடைசி நாள்', 'காலக்கெடு', 'শেষ তারিখ'
  ],
  repeat: [
    'repeat', 'again', 'what next', 'what do i do now', 'next step', 'where do i',
    'what should i bring', 'what documents', 'what do i bring', 'source',
    'ab kya', 'ab mujhe', 'phir se', 'dobara sunao', 'dubara sunao', 'दोबारा सुनाओ', 'अब क्या', 'फिर से', 'अगला कदम',
    'आगे क्या', 'कौन से दस्तावेज़', 'அடுத்து என்ன', 'மீண்டும் சொல்லுங்கள்',
    'என்ன ஆவணம்', 'এবার কী', 'আবার বলুন', 'এরপর কী', 'কোন নথি'
  ],
  resume: [
    'resume', 'continue my case', 'saved case', 'saved steps', 'mera saved case',
    'मेरा केस जारी', 'सहेजा हुआ मामला', 'முந்தைய வழக்கு', 'সেভ করা কেস'
  ]
};

function normalized(input) {
  return String(input ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘]/gu, "'")
    .replace(/[\u200b\u200c\u200d\ufeff]/gu, '')
    .replace(/[\s\p{P}]+/gu, (run) => (run === "'" ? "'" : ' '))
    .trim();
}

function matches(text, entries) {
  const padded = ' ' + text + ' ';
  return entries.some((entry) => {
    if (/[\u0900-\u0bff]/u.test(entry)) return padded.includes(' ' + entry);
    return padded.includes(' ' + entry + ' ');
  });
}

const isOtherState = (text) => matches(text, otherStates);

// Portal words stay in English on the National Scholarship Portal even when the
// student explains the problem in Hindi, Tamil or Bengali, so the vocabulary
// below mixes scripts and transliterations on purpose.
const statusTerms = {
  defective: ['defective', 'defect', 'defected', 'defective status', 'डिफेक्टिव', 'डिफ़ेक्टिव', 'डिफेक्टीव',
    'दोषपूर्ण', 'குறைபாடு', 'குறை', 'त्रुटिपूर्ण', 'ডিফেক্টিভ', 'ডিফেকটিভ', 'ত্রুটিপূর্ণ'],
  rejected: ['rejected', 'reject', 'rejection', 'रिजेक्ट', 'रिजेक्टेड', 'अस्वीकृत', 'नामंजूर',
    'நிராகரிப்பு', 'நிராகரிக்கப்பட்டது', 'পுறக்கணிப்பு', 'বাতিল', 'রিজেক্ট', 'প্রত্যাখ্যাত']
};

export function statusFromText(input) {
  const text = normalized(input);
  const defective = matches(text, statusTerms.defective);
  const rejected = matches(text, statusTerms.rejected);
  // Naming both shows the student is unsure which one the portal shows.
  if (defective && rejected) return 'unknown';
  if (defective) return 'defective';
  if (rejected) return 'rejected';
  return null;
}

// Words a student is likely to answer with here. A token one or two letters
// away from one of them is the single word we ask about again.
const repairableTerms = [...statusTerms.defective, ...statusTerms.rejected,
  'scheme', 'basic', 'course', 'year', 'form', 'स्कीम', 'कोर्स', 'फॉर्म',
  'yes', 'no', 'haan', 'nahi', 'हाँ', 'नहीं', 'ஆம்', 'இல்லை', 'হ্যাঁ', 'না'];

const stopWords = new Set(['the', 'and', 'for', 'with', 'this', 'that', 'what', 'says', 'said',
  'mera', 'meri', 'mere', 'hai', 'hain', 'mein', 'main', 'par', 'kya', 'kar', 'koi', 'aur',
  'नहीं', 'है', 'हैं', 'में', 'पर', 'क्या', 'कर', 'मेरा', 'मेरी',
  'என்று', 'உள்ளது', 'আছে', 'কি', 'কী', 'এটা', 'এটি',
  'rahe', 'raha', 'rahi', 'kuch', 'batao', 'bolo', 'samajh', 'aaya', 'suna', 'phir', 'abhi']);

function distance(a, b) {
  const rows = Array.from({ length: b.length + 1 }, (_, index) => [index]);
  for (let column = 1; column <= a.length; column += 1) rows[0][column] = column;
  for (let row = 1; row <= b.length; row += 1) {
    for (let column = 1; column <= a.length; column += 1) {
      const cost = a[column - 1] === b[row - 1] ? 0 : 1;
      rows[row][column] = Math.min(rows[row - 1][column] + 1, rows[row][column - 1] + 1,
        rows[row - 1][column - 1] + cost);
    }
  }
  return rows[b.length][a.length];
}

// Ask about the single word we could not place, so the student keeps their
// place in the conversation instead of starting over.
export function unclearWord(input) {
  const tokens = normalized(input).split(' ')
    .filter((token) => token.length >= 3 && !/^\p{Nd}+$/u.test(token) && !stopWords.has(token));
  if (!tokens.length) return null;
  let best = null;
  for (const term of repairableTerms) {
    for (const token of tokens) {
      if (token === term) continue;
      const gap = distance(term, token);
      if (gap >= 1 && gap <= 2 && (!best || gap < best.gap || (gap === best.gap && token.length > best.word.length))) {
        best = { word: token, gap };
      }
    }
  }
  if (best) return best.word;
  const longest = tokens.reduce((kept, token) => (token.length > kept.length ? token : kept), '');
  return longest.length >= 4 ? longest : null;
}


export function resolveService(input) {
  const text = normalized(input);
  const found = Object.keys(topics).filter((topic) => matches(text, topics[topic]));
  return found.length === 1 ? found[0] : (found.length > 1 ? 'ambiguous' : null);
}

export const questions = Object.freeze({
  service: ['scholarship', 'pension', 'ration'],
  scholarshipStatus: ['defective', 'rejected', 'unknown'],
  scholarship: ['scheme', 'basic', 'unknown', 'other'],
  pension: ['bihar', 'other', 'unknown'],
  ration: ['yes', 'unknown', 'no']
});

const courseYear = [
  'course year', 'year of study', 'पाठ्यक्रम का वर्ष', 'कोर्स का वर्ष', 'कोर्स ईयर',
  'படிப்பின் ஆண்டு', 'படிப்பு ஆண்டு', 'কোর্সের বর্ষ', 'কোর্সের বছর'
];

export function readDetail(input, guideId) {
  if (guideId === 'scholarship-scheme' && matches(normalized(input), courseYear)) return 'course-year';
  return undefined;
}

const question = (name, context = {}) => ({ kind: 'question', question: name, context });
const plan = (id) => ({ kind: 'plan', id });
const support = (reason, sourceId) => ({ kind: 'support', reason, sourceId });

export function differentScholarshipStatus(input) {
  return matches(normalized(input), ['rejected', 'reject', 'denied', 'withdraw', 'withdrawn',
    'already submitted', 'payment pending', 'payment status', 'payment failed', 'payment success',
    'not received', 'पैसा नहीं आया', 'रिजेक्ट', 'अस्वीकृत', 'நிராகரிக்கப்பட்டது', 'বাতিল']);
}

const unreadable = (text, attempts = 0) => ({ kind: 'unclear', word: unclearWord(text), attempt: attempts + 1 });

// The safety rule: a status is never acted on before the student confirms it.
function statusRoute(status) {
  if (status === 'defective') return { kind: 'confirm', status: 'defective' };
  // A rejection is decided by the issuer, not by this checklist, so an explicit
  // "rejected" and an unsure answer both end at the official helpdesk.
  return support('scholarshipStatus', 'nsphelp');
}

function scholarshipRoute(text, answer, stage = 'start', attempts = 0) {
  if (stage === 'status') {
    const status = answer && questions.scholarshipStatus.includes(answer) ? answer : statusFromText(text);
    if (status) return statusRoute(status);
    if (matches(text, unknownTerms)) return statusRoute('unknown');
    if (!text) return question('scholarshipStatus');
    return unreadable(text, attempts);
  }
  if (answer) {
    const routes = { scheme: 'scholarship-scheme', basic: 'scholarship-basic', unknown: 'scholarship-remark' };
    return answer === 'other' ? support('scholarshipStatus', 'nsphelp') : plan(routes[answer]);
  }
  if (stage === 'remark') {
    // "No, it is rejected" inside the remark question still belongs to the helpdesk.
    if (matches(text, statusTerms.rejected)) return support('scholarshipStatus', 'nsphelp');
    const basic = matches(text, [
      'basic information', 'basic details', 'basic info', 'बेसिक जानकारी', 'मूल जानकारी',
      'அடிப்படை தகவல்', 'অ্যাপ্লিকেশনের মৌলিক তথ্য', 'মৌলিক তথ্য'
    ]);
    const scheme = matches(text, [
      'scheme specific', 'scheme related', 'scheme field', 'scheme section', 'scheme form',
      'योजना वाले भाग', 'योजना से जुड़ी', 'स्कीम वाले भाग', 'திட்டம் சார்ந்த',
      'திட்ட விவரம்', 'স্কিমের ঘর', 'প্রকল্প সংক্রান্ত', 'স্কিমের তথ্য'
    ]);
    if (basic && scheme) return question('scholarship');
    if (basic && !matches(text, ['not basic information', 'not basic info', 'बेसिक नहीं', 'মৌলিক তথ্য নয়'])) return plan('scholarship-basic');
    if (scheme && !matches(text, ['not scheme related', 'not scheme specific', 'स्कीम वाला नहीं'])) return plan('scholarship-scheme');
    if (matches(text, unknownTerms)) return plan('scholarship-remark');
    if (!text) return question('scholarship');
    return unreadable(text, attempts);
  }
  // A first description of the problem opens the status gate.
  const stated = statusFromText(text);
  if (stated) return statusRoute(stated);
  if (differentScholarshipStatus(text)) return support('scholarshipStatus', 'nsphelp');
  return question('scholarshipStatus');
}

function pensionRoute(text, answer, context) {
  const knownBihar = matches(text, ['bihar', 'बिहार', 'பீகார்', 'বিহার', 'mvpy']);
  const elsewhere = isOtherState(text);
  const explicitlyElsewhere = matches(text, negativeBihar);
  const status = context.status === true || matches(text, pensionStatus);
  const jurisdiction = answer || (explicitlyElsewhere ? 'other' :
    (knownBihar && elsewhere ? null : (knownBihar ? 'bihar' : (elsewhere ? 'other' : null))));
  if (jurisdiction === 'bihar') {
    return status ? support('pensionStatus', 'biharStatus') : plan('pension-prepare');
  }
  if (jurisdiction === 'other' || jurisdiction === 'unknown') return support('pensionElsewhere', 'myscheme');
  return question('pension', { status });
}

function rationRoute(text, answer) {
  if (answer === 'yes') return plan('ration-existing');
  // Answering the gate out loud ("haan, card hai") is the same as tapping Yes.
  if (matches(text, ['yes', 'haan', 'han', 'ha', 'हाँ', 'हां', 'ஆம்', 'ஆமாம்', 'হ্যাঁ']) && !matches(text, noCard)) {
    return plan('ration-existing');
  }
  if (answer === 'no' || answer === 'unknown') return plan('ration-check');
  const hasMobilityContext = matches(text, [
    'moved', 'work in', 'another state', 'new city', 'portability', 'onorc',
    'दूसरे राज्य', 'काम के लिए', 'இடம் மாறி', 'வேறு மாநிலம்', 'অন্য রাজ্যে', 'কাজের জন্য'
  ]);
  if (matches(text, genericRation) && !hasMobilityContext) return support('rationOther', 'nfsaPortals');
  if (matches(text, unknownTerms) || matches(text, noCard)) return plan('ration-check');
  if (matches(text, positiveCard) && matches(text, hasCard) && !matches(text, askingAboutCard)) {
    return plan('ration-existing');
  }
  return question('ration');
}

export function guideFor(input, { previous, answer, attempts = 0 } = {}) {
  const text = normalized(input);
  if (answer && !questions[previous?.question]?.includes(answer)) return question('service');
  if (!answer && mentionsUnsupportedService(text)) return question('service');
  const topic = answer && previous.question === 'service' ? answer : resolveService(input);
  if (topic === 'ambiguous') return question('service');
  const prior = previous?.question;
  const selected = topic ?? (prior === 'scholarshipStatus' || prior === 'scholarship' ? 'scholarship' : prior);
  if (selected === 'scholarship') {
    const stage = previous?.question === 'scholarship' ? 'remark'
      : (previous?.question === 'scholarshipStatus' ? 'status' : 'start');
    return scholarshipRoute(text, answer === selected ? undefined : answer, stage, attempts);
  }
  if (selected === 'pension') {
    const context = previous?.question === selected ? previous.context ?? {} : {};
    if (text === 'bihar' || text === 'बिहार' || text === 'பீகார்' || text === 'বিহার') return pensionRoute(text, 'bihar', context);
    if (unknownTerms.includes(text)) return pensionRoute(text, 'unknown', context);
    return pensionRoute(text, answer === selected ? undefined : answer, context);
  }
  if (selected === 'ration') {
    const followUp = previous?.question === 'ration';
    const simpleAnswer = followUp && /^(yes|han|haan|हाँ|हां|ஆம்|হ্যাঁ)$/u.test(text) ? 'yes' :
      (followUp && /^(no|nahi|nahin|नहीं|இல்லை|না)$/u.test(text) ? 'no' : undefined);
    return rationRoute(text, (answer === selected ? undefined : answer) ?? simpleAnswer);
  }
  return question('service');
}

// The safety rule as one function: read the status back and wait for the
// student's answer, including a spoken correction such as "nahi, rejected".
export function confirmTransition(status, input, attempts = 0, remarkText = '') {
  const text = normalized(input);
  const correction = statusFromText(text);
  if (correction && correction !== status) return statusRoute(correction);
  const answer = confirmationAnswer(text);
  if (answer === 'yes' || correction === status) {
    // If the same message already carried the remark, keep the student moving
    // instead of asking for it a second time.
    if (remarkText) {
      const routed = scholarshipRoute(normalized(remarkText), undefined, 'remark', attempts);
      if (routed.kind === 'plan') return routed;
    }
    return question('scholarship');
  }
  if (answer === 'no') return question('scholarshipStatus');
  if (!text) return { kind: 'confirm', status };
  return unreadable(text, attempts);
}

// A new document can mention the same fields as the case that was just open.
// Clarify before inheriting that case's jurisdiction or correction path.
export function mentionsUnsupportedService(input) {
  return matches(normalized(input), [
    'pan card', 'passport', 'driving licence', 'driving license', 'voter id', 'birth certificate',
    'electricity bill', 'ayushman', 'income tax', 'railway ticket', 'epfo', 'nps',
    'employee pension', 'family pension', 'widow pension', 'disability pension', 'बिजली बिल',
    'पैन कार्ड', 'पासपोर्ट', 'पैनकार्ड', 'வாக்காளர் அட்டை', 'பாஸ்போர்ட்', 'পাসপোর্ট', 'প্যান কার্ড'
  ]);
}

export function confirmationAnswer(input) {
  const text = normalized(input);
  if (['yes', 'yes please', 'sahi hai', 'सही है', 'haan', 'han', 'ha', 'हाँ', 'हां', 'जी हाँ', 'ஆம்', 'ஆமாம்', 'হ্যাঁ'].includes(text)) return 'yes';
  if (['no', 'no thanks', 'galat', 'गलत', 'nahi', 'nahin', 'नहीं', 'இல்லை', 'না'].includes(text)) return 'no';
  return null;
}

export function readCommand(input) {
  const text = normalized(input);
  if (matches(text, followUpTerms.resume)) return 'resume';
  if (matches(text, followUpTerms.deadline)) return 'deadline';
  if (/^(done|ho gaya|हो गया|i've done (this|that)|i did it|i have done it|i finished|mark this done|step completed|kar diya|कर दिया|पूरा कर लिया|செய்துவிட்டேன்|முடித்துவிட்டேன்|করে ফেলেছি|শেষ করেছি)$/u.test(text)) return 'done';
  if (matches(text, followUpTerms.repeat)) return 'repeat';
  return null;
}
