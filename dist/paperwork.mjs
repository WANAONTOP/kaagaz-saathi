import { redactNumbers } from './privacy.mjs';
import { differentScholarshipStatus, guideFor, mentionsUnsupportedService, readCommand } from './guidance.mjs';
import { spokenChoice } from './voice.mjs';

export const sourceLinks = {
  scholarships: 'https://scholarships.gov.in/All-Scholarships',
  ration: 'https://nfsa.gov.in/portal/ration_card_state_portals_aa',
  benefits: 'https://www.india.gov.in/category/benefits-social-development',
  identity: 'https://www.india.gov.in/category/citizenship-visa-passports',
  states: 'https://igod.gov.in/sg/states',
};

const topics = {
  scholarships: /scholarship|scholar ship|छात्रवृत्ति|स्कॉलरशिप|உதவித்தொகை|স্কলারশিপ|বৃত্তি|\bnsp\b/iu,
  ration: /ration|राशन|ரேஷன்|রেশন|\bnfsa\b/iu,
  benefits: /pension|welfare|disabilit|पेंशन|पेंशनर|ஓய்வூதியம்|பென்ஷன்|পেনশন/iu,
  identity: /passport|visa|aadhaar|aadhar|पासपोर्ट|आधार|பாஸ்போர்ட்|ஆதார்|পাসপোর্ট|আধার/iu,
};
export function sourceFor(text) {
  return Object.keys(topics).find((key) => topics[key].test(text)) ?? 'states';
}

export function lookupSource(text, selected, followingUp) {
  if (selected !== 'auto') return selected;
  const source = sourceFor(text);
  if (followingUp && source === 'states' && !mentionsUnsupportedService(text) && readCommand(text) === 'deadline') return 'scholarships';
  return source;
}

// Only a correction or a recognisable answer to the last question belongs in
// this conversation. A new scheme name must still search the live directory.
export function correctionFor(text, selectedSource, followingUp = false) {
  if (!['auto', 'scholarships'].includes(selectedSource) || mentionsUnsupportedService(text)) return null;
  const source = sourceFor(text);
  if (!['scholarships', 'states'].includes(source)) return null;
  const isScholarship = source === 'scholarships' || selectedSource === 'scholarships';
  const correction = /\b(?:defect(?:ive)?|correction|corrected)\b|डिफेक्टिव|सुधार|त्रुटि|திருத்த|ডিফেক্টিভ|সংশোধন/iu.test(text);
  const previous = { question: 'scholarship' };
  const answer = spokenChoice('scholarship', text);
  const route = guideFor(text, { previous, answer });
  const explicitStatus = isScholarship && (correction || differentScholarshipStatus(text));
  const replyToRemark = followingUp && (answer || route.id?.startsWith('scholarship-') || differentScholarshipStatus(text));
  if (explicitStatus || replyToRemark) {
    if (route.kind === 'support') return { id: 'scholarshipStatus' };
    return { id: route.kind === 'plan' ? route.id : 'scholarship-remark' };
  }
  return null;
}

const regionalNames = {
  bihar: /बिहार|பீகார்|বিহার/u,
  delhi: /दिल्ली|டெல்லி|দিল্লি/u,
  'tamil nadu': /तमिलनाडु|தமிழ்நாடு|தமிழ் நாடு|তামিলনাড়ু/u,
  'west bengal': /पश्चिम बंगाल|மேற்கு வங்கம்|পশ্চিমবঙ্গ/u,
  karnataka: /कर्नाटक|கர்நாடக|কর্ণাটক/u,
  maharashtra: /महाराष्ट्र|மகாராஷ்டிர|মহারাষ্ট্র/u,
  'uttar pradesh': /उत्तर प्रदेश|உத்தரப் பிரதேச|উত্তর প্রদেশ/u,
  kerala: /केरल|கேரள|কেরল/u,
  punjab: /पंजाब|பஞ்சாப்|পাঞ্জাব/u,
  telangana: /तेलंगाना|தெலங்கா|তেলেঙ্গানা/u,
  odisha: /ओडिशा|ஒடிசா|ওড়িশা/u,
};
const noise = new Set(
  'a an and are at by can check could do does for from get give how i in is it me my of on or please show the to want what when where which who with application apply card cards certificate due deadline details find government scheme schemes state status student scholarship scholarships ration portal portals date dates'.split(
    ' ',
  ),
);
const words = (text) =>
  text
    .toLowerCase()
    .normalize('NFKC')
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

export function matchRecords(records, text, source) {
  if (!text.trim()) return records;
  const aliases = Object.keys(regionalNames).filter((key) => regionalNames[key].test(text));
  const tokens = [...new Set(words([text, ...aliases].join(' ')).filter((word) => !noise.has(word)))];
  if (!tokens.length) return records;
  const ranked = records
    .map((record) => {
      const title = new Set(words(record.title));
      const score = tokens.filter((word) => title.has(word)).length;
      return { record, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  if (ranked.length) return ranked.map((item) => item.record);
  if (source === 'states' && /birth|death|certificate|जन्म|मृत्यु|பிறப்பு|இறப்பு|জন্ম|মৃত্যু/iu.test(text))
    return records;
  // A category-only utterance in any supported script means browse that source.
  const categoryOnly = topics[source] && !text.replace(topics[source], '').replace(/[?!.\s]/gu, '');
  return categoryOnly ? records : [];
}

const dates =
  /\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b|\p{Nd}{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|ஜனவரி|பிப்ரவரி|மார்ச்|ஏப்ரல்|மே|ஜூன்|ஜூலை|ஆகஸ்ட்|செப்டம்பர்|அக்டோபர்|நவம்பர்|டிசம்பர்|জানুয়ারি|ফেব্রুয়ারি|মার্চ|এপ্রিল|মে|জুন|জুলাই|আগস্ট|সেপ্টেম্বর|অক্টোবর|নভেম্বর|ডিসেম্বর)|\p{Nd}{1,4}[-/.]\p{Nd}{1,2}[-/.]\p{Nd}{1,4}/iu;
const money =
  /(?:₹|\bINR\b|\bRs\.?|रु\.?|रुपये|ரூ\.?|টাকা)\s*\p{Nd}|\p{Nd}[\p{Nd},.]*\s*(?:rupees|रुपये|ரூபாய்|টাকা)/iu;
const action =
  /\b(?:submit|bring|upload|pay|return|sign|attach|provide|visit|correct|renew|contact|attend)\b|जमा|लाएँ|संलग्न|भुगतान|सुधार|சமர்ப்பி|செலுத்த|திருத்த|கொண்டு வர|জমা|সংশোধন|আনতে|পরিশোধ/iu;

export function noticeEvidence(input) {
  const text = redactNumbers(input).trim();
  const lines = [
    ...new Set(
      text
        .split(/\n+|(?<=[!?।])\s+|(?<=\.)\s+(?=[\p{Lu}\p{Lo}])/u)
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  ];
  return {
    dates: lines.filter((line) => dates.test(line)),
    amounts: lines.filter((line) => money.test(line)),
    actions: lines.filter((line) => action.test(line)),
  };
}
