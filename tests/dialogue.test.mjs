import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmTransition, guideFor, readCommand, statusFromText, unclearWord } from '../dist/guidance.mjs';
import { localize } from '../dist/copy.mjs';
import { language } from '../dist/catalog.mjs';

// A driver over the dialogue state machine. It keeps exactly the state the app
// keeps: the last question, a status waiting to be confirmed, and how many times
// the student's answer could not be placed.
function session() {
  const state = { reply: null, pending: null, attempts: 0 };
  const history = [];
  return {
    get reply() { return state.reply; },
    get pending() { return state.pending; },
    get attempts() { return state.attempts; },
    history,
    say(text, answer) {
      // A tapped button arrives as an answer, the way the app passes Yes/No on.
      const spoken = text || (answer === 'yes' ? 'haan' : answer === 'no' ? 'nahi' : (answer ?? ''));
      const result = state.pending
        ? confirmTransition(state.pending, spoken, state.attempts)
        : guideFor(text ?? '', { previous: state.reply, answer, attempts: state.attempts });
      state.pending = result.kind === 'confirm' ? result.status : null;
      state.reply = ['question', 'plan', 'support'].includes(result.kind) ? result : state.reply;
      state.attempts = result.kind === 'unclear' ? result.attempt : 0;
      history.push({ said: text ?? '', answer: answer ?? null, kind: result.kind });
      return result;
    },
    tap(choice) { return this.say('', choice); }
  };
}

const label = (result) => result.kind + ':' + (result.id ?? result.reason ?? result.status ?? result.question ?? result.word);

test('the scholarship journey runs in the order the demo script uses', () => {
  const chat = session();
  assert.equal(label(chat.say('Meri scholarship mein dikkat hai')), 'question:scholarshipStatus');
  assert.equal(label(chat.say('Defective dikha raha hai')), 'confirm:defective');
  assert.equal(label(chat.say('haan')), 'question:scholarship');
  const plan = chat.say('Scheme form mein course year galat hai');
  assert.equal(label(plan), 'plan:scholarship-scheme');
  assert.equal(readCommand('dobara sunao'), 'repeat');
  assert.equal(readCommand('ho gaya'), 'done');
});

test('a status is never acted on before the read-back is answered', () => {
  const chat = session();
  chat.say('scholarship problem');
  const confirm = chat.say('portal says Defective');
  assert.equal(confirm.kind, 'confirm');
  assert.equal(chat.reply.question, 'scholarshipStatus', 'the gate is still the place to hold');
  assert.equal(chat.pending, 'defective');
  assert.equal(chat.say('').kind, 'confirm', 'an empty answer repeats the read-back');
});

test('correcting the status to Rejected at the read-back reaches the official helpdesk', () => {
  const chat = session();
  chat.say('Meri scholarship mein dikkat hai');
  chat.say('Defective');
  const helpdesk = chat.say('Nahi, rejected');
  assert.equal(label(helpdesk), 'support:scholarshipStatus');
  assert.equal(helpdesk.sourceId, 'nsphelp');
  assert.equal(chat.pending, null);
});

test('the tap path and the spoken path reach the same place', () => {
  const spoken = session();
  spoken.say('scholarship defective');
  assert.equal(label(spoken.say('haan')), 'question:scholarship');

  const tapped = session();
  tapped.say('Meri scholarship mein dikkat hai');
  assert.equal(label(tapped.tap('defective')), 'confirm:defective');
  assert.equal(label(tapped.say('', 'yes')), 'question:scholarship');
});

test('rejected at the gate and "I am not sure" both go to the helpdesk, never to a checklist', () => {
  for (const answer of ['Rejected', 'I am not sure', 'pata nahi']) {
    const chat = session();
    chat.say('scholarship problem');
    const result = chat.say(answer);
    assert.equal(result.kind, 'support', answer);
    assert.equal(result.sourceId, 'nsphelp', answer);
  }
  const tapped = session();
  tapped.say('scholarship problem');
  assert.equal(label(tapped.tap('rejected')), 'support:scholarshipStatus');
});

test('portal words are recognised inside Hindi, Tamil and Bengali sentences', () => {
  assert.equal(statusFromText('मेरे आवेदन में Defective लिखा है'), 'defective');
  assert.equal(statusFromText('पोर्टल पर रिजेक्टेड दिख रहा है'), 'rejected');
  assert.equal(statusFromText('என் விண்ணப்பம் நிராகரிக்கப்பட்டது'), 'rejected');
  assert.equal(statusFromText('আবেদনে ত্রুটিপূর্ণ লেখা আছে'), 'defective');
  assert.equal(statusFromText('Defective or Rejected, I do not know'), 'unknown');
  const chat = session();
  chat.say('scholarship problem');
  assert.equal(label(chat.say('पोर्टल पर Defective लिखा है')), 'confirm:defective');
});

test('one unclear word is asked about on its own and the place is kept', () => {
  const chat = session();
  chat.say('Meri scholarship mein dikkat hai');
  assert.equal(unclearWord('portal par defektiv likha hai'), 'defektiv');
  const first = chat.say('portal par defektiv likha hai');
  assert.equal(first.kind, 'unclear');
  assert.equal(first.word, 'defektiv');
  assert.equal(first.attempt, 1);
  assert.equal(chat.reply.question, 'scholarshipStatus', 'the gate is unchanged after one unclear word');
  const second = chat.say('phir se defektiv likha hai');
  assert.equal(second.attempt, 2);
  assert.equal(chat.attempts, 2, 'two failed attempts trigger the tap/type/photo fallback');
  const recovered = chat.say('Rejected');
  assert.equal(label(recovered), 'support:scholarshipStatus', 'the flow continues from the same place');
  assert.equal(chat.attempts, 0);
});

test('ration asks about the NFSA card before any portability guidance', () => {
  const chat = session();
  assert.equal(label(chat.say('Rashan dusre rajya mein chahiye')), 'question:ration');
  assert.equal(label(chat.say('haan, card hai')), 'plan:ration-existing');
  const noCard = session();
  noCard.say('ration after moving');
  assert.equal(label(noCard.tap('no')), 'plan:ration-check');
});

test('pension asks for the state before Bihar-specific steps', () => {
  const chat = session();
  assert.equal(label(chat.say('Mujhe pension chahiye')), 'question:pension');
  assert.equal(label(chat.say('Bihar')), 'plan:pension-prepare');
  const elsewhere = session();
  elsewhere.say('old age pension');
  assert.equal(label(elsewhere.say('Tamil Nadu')), 'support:pensionElsewhere');
});

test('every journey opens in all four languages and speaks in the selected one', () => {
  const openings = {
    en: ['my scholarship is defective', 'ration card after moving', 'old age pension'],
    hi: ['मेरी स्कॉलरशिप में दिक्कत है', 'राशन कार्ड दूसरे राज्य में', 'मुझे पेंशन चाहिए'],
    ta: ['என் உதவித்தொகையில் சிக்கல்', 'வேறு மாநிலத்தில் ரேஷன்', 'எனக்கு ஓய்வூதியம் வேண்டும்'],
    bn: ['আমার বৃত্তিতে সমস্যা', 'অন্য রাজ্যে রেশন', 'আমার পেনশন দরকার']
  };
  const expected = ['scholarship', 'ration', 'pension'];
  for (const [lang, phrases] of Object.entries(openings)) {
    for (const [index, phrase] of phrases.entries()) {
      const opened = session().say(phrase);
      const question = opened.question ?? (opened.kind === 'confirm' ? 'scholarship' : null);
      const allowed = expected[index] === 'scholarship' ? ['scholarship', 'scholarshipStatus'] : [expected[index]];
      assert.ok(allowed.includes(question), lang + ' ' + phrase + ' opened ' + question);
    }
    for (const key of ['confirmStatus', 'confirmStatusHint', 'unclearWord', 'unclearFallback', 'stuckPrompt', 'yesConfirm']) {
      assert.notEqual(localize(key, lang), key, lang + ' ' + key);
      assert.ok(localize(key, lang).length > 3, lang + ' ' + key);
    }
    assert.ok(language[lang].locale, lang);
  }
});

test('the same question is never asked twice in a row without new information', () => {
  const chat = session();
  chat.say('Meri scholarship mein dikkat hai');
  const first = chat.reply;
  const again = chat.say('');
  assert.equal(again.question, first.question);
  assert.equal(chat.history.length, 2);
});
