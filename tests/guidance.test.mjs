import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { confirmationAnswer, confirmTransition } from '../dist/guidance.mjs';
import { redactNumbers } from '../dist/privacy.mjs';
import { confirmationSummaries, spokenChoice } from '../dist/voice.mjs';
import { guides, handoffs, language, prompts, services, sources } from '../dist/catalog.mjs';
import { guideFor, questions, readCommand, readDetail, resolveService } from '../dist/guidance.mjs';
import { readCases, removeCase, saveCase, storageKey } from '../dist/saved.mjs';

function memory() {
  const values = new Map();
  return { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
}

const routingCases = JSON.parse(readFileSync(new URL('./routing-cases.json', import.meta.url)));
for (const [phrase, expected, prior] of routingCases) {
  test('routing fixture · ' + phrase, () => {
    const result = guideFor(phrase, { previous: prior ? guideFor(prior) : null });
    assert.equal(result.kind + ':' + (result.id ?? result.reason ?? result.status ?? result.question), expected);
  });
}

test('identifiers are masked in supported scripts and ordinary dates remain readable', () => {
  for (const text of ['OTP: 6789', 'ओटीपी है १२३४५६', '123456 is my OTP', 'Aadhaar 1234 5678 9012',
    'account ০১২৩৪৫৬৭৮৯১২৩৪', 'bank account: 12345678', 'phone +91 98765 43210']) {
    assert.doesNotMatch(redactNumbers(text), /\p{Nd}/u, text);
  }
  assert.equal(redactNumbers('My course year is 2026. Due 15/12/2026.'), 'My course year is 2026. Due 15/12/2026.');
});

test('voice confirmation requires a clear answer and every spoken menu label is accepted', () => {
  for (const answer of ['हाँ', 'haan!', 'ஆம்', 'হ্যাঁ', 'yes.', 'yes please', 'sahi hai']) assert.equal(confirmationAnswer(answer), 'yes');
  for (const answer of ['no', 'nahi', 'இல்லை', 'না', 'no thanks', 'galat']) assert.equal(confirmationAnswer(answer), 'no');
  for (const answer of ['yes and no', 'no idea', 'I guess']) assert.equal(confirmationAnswer(answer), null);
  for (const [question, prompt] of Object.entries(prompts)) {
    for (const [choice, labels] of Object.entries(prompt.choices)) {
      for (const label of Object.values(labels)) assert.equal(spokenChoice(question, label), choice);
    }
  }
});

test('a bundled spoken prompt exists for every confirmation and language', () => {
  for (const lang of Object.keys(language)) {
    const summaries = confirmationSummaries(lang);
    const clips = ['voiceIntro', 'voiceRetry', 'voiceYesNo', 'voiceStepHint', 'followUp',
      ...Object.keys(summaries).map((key) => 'confirm-' + key)];
    for (const clip of clips) {
      const audio = readFileSync(new URL('../dist/audio/' + lang + '/' + clip + '.mp3', import.meta.url));
      assert.ok(audio.length > 500, lang + '/' + clip);
    }
  }
});

test('each demo language can start each service without typing an official name', () => {
  for (const [topic, info] of Object.entries(services)) {
    for (const locale of Object.keys(language)) {
      assert.equal(resolveService(info.sample[locale]), topic, locale + ' ' + topic);
      const opened = guideFor(info.sample[locale]);
      assert.ok(opened.question === topic || opened.kind === 'confirm' ||
        (topic === 'scholarship' && opened.question === 'scholarshipStatus'),
        locale + ' ' + topic + ' opened ' + opened.kind + ':' + opened.question);
    }
  }
});

test('every question and action has localized content and an official link', () => {
  const locales = Object.keys(language);
  for (const [question, options] of Object.entries(questions)) {
    assert.deepEqual(Object.keys(prompts[question].text), locales);
    for (const option of options) assert.deepEqual(Object.keys(prompts[question].choices[option]), locales);
  }
  for (const [id, guide] of Object.entries(guides)) {
    assert.ok(guide.steps.length, id);
    for (const item of guide.steps) {
      assert.deepEqual(Object.keys(item.title), locales);
      assert.deepEqual(Object.keys(item.instructions), locales);
      assert.match(sources[item.source].url, /^https:\/\/[^/]+\.gov\.in\//);
    }
  }
  for (const item of Object.values(handoffs)) assert.deepEqual(Object.keys(item.detail), locales);
});

test('scholarship correction gives different paths for scheme, basic, and other statuses', () => {
  // Defective is read back first; only a confirmed status opens the remark question.
  assert.equal(guideFor('NSP scholarship defective').status, 'defective');
  const ask = confirmTransition('defective', 'haan');
  assert.equal(ask.question, 'scholarship');
  for (const [choice, expected] of [
    ['scheme', 'scholarship-scheme'], ['basic', 'scholarship-basic'], ['unknown', 'scholarship-remark']
  ]) assert.equal(guideFor('', { previous: ask, answer: choice }).id, expected);
  assert.equal(guideFor('', { previous: ask, answer: 'other' }).sourceId, 'nsphelp');
  assert.equal(guideFor('My NSP scholarship is rejected').kind, 'support');
  assert.equal(guideFor('My scholarship is defective for basic information and scheme-related changes').kind, 'confirm');
  assert.equal(guideFor('Remark: correct course year in the scheme section', { previous: ask }).id, 'scholarship-scheme');
  assert.equal(guideFor('My scholarship is defective').kind, 'confirm');
});

test('pension requires jurisdiction and preserves a payment-status question across clarification', () => {
  const ask = guideFor('I have not received my pension');
  assert.equal(ask.question, 'pension');
  assert.equal(guideFor('Bihar', { previous: ask }).reason, 'pensionStatus');
  assert.equal(guideFor('Bihar pension, but I do not know what to bring').id, 'pension-prepare');
  assert.equal(guideFor('Old-age pension for Tamil Nadu').reason, 'pensionElsewhere');
  assert.equal(guideFor('I live in Delhi but am applying for a pension in Bihar').question, 'pension');
  assert.equal(guideFor('Pension in Bihar nahi, from Uttar Pradesh').reason, 'pensionElsewhere');
});

test('ration portability distinguishes existing NFSA cards from a mention or a non-NFSA card', () => {
  assert.equal(guideFor('I moved. I have an NFSA ration card.').id, 'ration-existing');
  assert.equal(guideFor('I have a non-NFSA ration card').id, 'ration-check');
  assert.equal(guideFor('Do I need an NFSA ration card?').question, 'ration');
  assert.equal(guideFor('My ration card is not under NFSA').id, 'ration-check');
  assert.equal(guideFor('I already have a new ration card issued under NFSA and moved states').id, 'ration-existing');
  assert.equal(guideFor('I want a new ration card').reason, 'rationOther');
  const ask = guideFor('ration after moving');
  assert.equal(guideFor('No', { previous: ask }).id, 'ration-check');
  assert.equal(guideFor('', { previous: ask, answer: 'yes' }).id, 'ration-existing');
});

test('ambiguous or unsupported input does not choose a guide', () => {
  assert.equal(guideFor('Help with pension and scholarship').question, 'service');
  assert.equal(guideFor('Please help with my insurance refund').question, 'service');
  assert.equal(guideFor('', { previous: { question: 'ration' }, answer: 'anything' }).question, 'service');
});

test('voice progress commands require an affirmative completion statement', () => {
  assert.equal(readCommand('I’ve done this.'), 'done');
  assert.equal(readCommand('I think I’ve done this incorrectly'), null);
  assert.equal(readCommand('I have not done this'), null);
  assert.equal(readCommand('Ab mujhe kya karna hai?'), 'repeat');
  assert.equal(readCommand('When is the deadline?'), 'deadline');
  assert.equal(readCommand('Continue my case'), 'resume');
});

test('saved cases keep only structured progress and remove it when requested', () => {
  const storage = memory();
  const example = { id: 'case-1', guideId: 'ration-existing', completed: 1, updatedAt: 123 };
  assert.deepEqual(saveCase(storage, { ...example, transcript: 'private', audio: 'private' }), example);
  assert.equal(saveCase(storage, { ...example, completed: 0 }).completed, 1);
  assert.deepEqual(readCases(storage), [example]);
  assert.ok(!storage.getItem(storageKey).includes('private'));
  removeCase(storage, example.id);
  assert.deepEqual(readCases(storage), []);
});

test('the app retains a recognized field name without retaining the uploaded remark', () => {
  const input = 'Remark: Correct the course year in the scheme section. This is private text.';
  assert.equal(readDetail(input, 'scholarship-scheme'), 'course-year');
  assert.equal(readDetail(input, 'pension-prepare'), undefined);
  const storage = memory();
  const record = { id: 'case-2', guideId: 'scholarship-scheme', completed: 0, updatedAt: 123, detail: 'course-year' };
  saveCase(storage, { ...record, transcript: input });
  assert.deepEqual(readCases(storage), [record]);
  assert.ok(!storage.getItem(storageKey).includes('private text'));
  assert.equal(saveCase(storage, { ...record, guideId: 'pension-prepare' }).detail, undefined);
});

test('saved state tolerates corrupted, duplicate and out-of-range records', () => {
  const storage = memory();
  const keep = { id: 'ok', guideId: 'pension-prepare', completed: 1, updatedAt: 123 };
  storage.setItem(storageKey, '{');
  assert.deepEqual(readCases(storage), []);
  storage.setItem(storageKey, JSON.stringify([
    null, keep, { ...keep, completed: 2 }, { ...keep, id: 'invalid', completed: -1 },
    { ...keep, id: 'no-route', guideId: 'unknown' }, { ...keep, id: 'bad-time', updatedAt: 9e30 }
  ]));
  assert.deepEqual(readCases(storage), [keep]);
});
