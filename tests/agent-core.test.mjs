import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { answerLocally, freeFormIntent } from '../dist/agent-core.mjs';

const curated = JSON.parse(readFileSync(new URL('../content/guidance.json', import.meta.url), 'utf8'));
const hasDigit = (text) => /\p{Nd}|₹/u.test(text);

test('English free-form questions are answered from the curated content, with the source and its date', () => {
  const cases = [
    ['What does defective mean?', 'status', 'scholarships.gov.in'],
    ['What do I need to correct in my scholarship application?', 'correct', 'scholarships.gov.in'],
    ['Which screen do I open for scholarship?', 'screen', 'scholarships.gov.in'],
    ['What documents do I need for scholarship?', 'documents', 'scholarships.gov.in'],
    ['What if my application is rejected?', 'rejected', 'nsphelpdesk'],
    ['Where can I get help with scholarship?', 'help', 'nsphelpdesk'],
    ['When is the last date for scholarship?', 'deadline', 'All-Scholarships'],
    ['How much scholarship money will I get?', 'amount', 'All-Scholarships'],
    ['What should I do next for scholarship?', 'next', 'scholarships.gov.in']
  ];
  for (const [question, kind, urlPart] of cases) {
    const result = answerLocally({ text: question, lang: 'en' });
    assert.equal(result.kind, kind, question);
    assert.equal(result.topic, 'scholarship', question);
    assert.ok(result.answer.length > 40, question);
    assert.match(result.source.url, /^https:\/\/[^/]+\.gov\.in\//u, question);
    assert.ok(result.source.url.includes(urlPart), question + ' → ' + result.source.url);
    assert.match(result.source.lastVerified, /^\d{4}-\d{2}-\d{2}$/u, question);
    assert.ok(result.title, question);
  }
});

test('Hindi and Hinglish questions get a Hindi answer, its source and its date', () => {
  const cases = [
    ['डिफेक्टिव का मतलब क्या है?', 'status', 'scholarships.gov.in'],
    ['मेरी छात्रवृत्ति की आखिरी तारीख कब है?', 'deadline', 'All-Scholarships'],
    ['छात्रवृत्ति में मदद कहाँ मिलेगी?', 'help', 'nsphelpdesk'],
    ['पेंशन के लिए कौन से कागज़ तैयार रखें?', 'documents', 'sspmis.bihar.gov.in'],
    ['राशन के लिए क्या करना है?', 'next', 'nfsa.gov.in']
  ];
  for (const [question, kind, urlPart] of cases) {
    const result = answerLocally({ text: question, lang: 'hi' });
    assert.equal(result.kind, kind, question);
    assert.match(result.answer, /[\u0900-\u097f]/u, question + ' answers in Hindi');
    assert.ok(result.source.url.includes(urlPart), question + ' → ' + result.source.url);
    assert.match(result.source.title, /[\u0900-\u097f]/u, question + ' source title is Hindi');
  }
});

test('a deadline or an amount is never invented, in any language', () => {
  for (const lang of ['en', 'hi', 'ta', 'bn']) {
    for (const text of ['What is the deadline?', 'scholarship last date', 'how much money']) {
      const result = answerLocally({ text, lang });
      assert.doesNotMatch(result.answer, /\p{Nd}|₹/u, lang + ' ' + text + ' → ' + result.answer);
    }
  }
  for (const [id, answer] of Object.entries(curated.answers)) {
    for (const [lang, body] of Object.entries(answer.body)) {
      assert.doesNotMatch(body, /\p{Nd}|₹/u, id + ' ' + lang + ' carries no number or amount');
      assert.ok(body.length > 20, id + ' ' + lang);
    }
  }
});

test('a question without a service asks one clarifying question, still with a source', () => {
  const result = answerLocally({ text: 'Hello, I need some help', lang: 'en' });
  assert.equal(result.kind, 'clarify');
  assert.match(result.source.url, /^https:\/\//u);
  assert.match(result.source.lastVerified, /^\d{4}-\d{2}-\d{2}$/u);
  assert.equal(result.topic, null);
});

test('the conversation history keeps the topic for a follow-up question', () => {
  const history = [{ role: 'user', text: 'Bihar pension papers' }, { role: 'assistant', topic: 'pension' }];
  const result = answerLocally({ text: 'and what documents do I need?', lang: 'en', history });
  assert.equal(result.kind, 'documents');
  assert.equal(result.topic, 'pension');
});

test('the browser can tell a free-form question from a status answer or a notice', () => {
  const question = freeFormIntent('What does defective mean?');
  assert.deepEqual({ intent: question.intent, topic: question.topic, confident: question.confident, question: question.question },
    { intent: 'status', topic: 'scholarship', confident: true, question: true });
  // A bare status word is the read-back answer, never a request to explain it.
  assert.equal(freeFormIntent('Defective').question, false);
  // A printed notice is not a question, even when it names a service and a
  // correction, so the app keeps it on the deterministic route.
  const notice = freeFormIntent('பயிற்சி அறிவிப்பு உதவித்தொகை விண்ணப்பம் திட்டம் சார்ந்த திருத்தம்');
  assert.equal(notice.question, false);
  assert.equal(freeFormIntent('my scholarship has a problem').question, false);
});

test('every answer is complete in the four supported languages', () => {
  for (const [id, answer] of Object.entries(curated.answers)) {
    for (const lang of ['en', 'hi', 'ta', 'bn']) {
      assert.ok(answer.body[lang], id + ' ' + lang);
    }
    const source = curated.sources[answer.source];
    assert.ok(source, id + ' cites a known source');
    assert.match(source.url, /^https:\/\/[^/]+\.gov\.in\//u, id);
    for (const intent of answer.intents) assert.ok(curated.intents[intent], id + ' uses a known intent');
  }
  for (const [lang, body] of Object.entries(curated.clarify.body)) {
    assert.ok(body, 'clarify ' + lang);
  }
});
