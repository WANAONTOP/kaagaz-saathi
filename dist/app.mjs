import { caseDetails, chooseText, guides, handoffs, language, prompts, services, sources } from './catalog.mjs';
import { localize } from './copy.mjs';
import { confirmationAnswer, confirmTransition, differentScholarshipStatus, guideFor, mentionsUnsupportedService, questions, readCommand, readDetail, resolveService } from './guidance.mjs';
import { freeFormIntent } from './agent-core.mjs';
import { redactNumbers } from './privacy.mjs';
import { confirmationSummaries, spokenChoice } from './voice.mjs';
import { isSupportedPhoto, readPhoto } from './photo.mjs';
import { canListenLocally, LocalEnglishRecognition, micErrorLabel } from './local-speech.mjs';
import { label } from './live-copy.mjs';
import { readCases, removeCase, saveCase, storageKey } from './saved.mjs';

const get = (id) => document.getElementById(id);
const ui = {
  form: get('ask-form'), message: get('message'), reply: get('reply'), feedback: get('input-feedback'),
  mic: get('mic'), micLabel: get('mic-label'), language: get('language'),
  upload: get('upload'), file: get('image-upload'), submit: get('submit'),
  saved: get('saved-dialog'), savedList: get('saved-list'), savedCount: get('saved-count'),
  sample: get('sample-dialog'), sampleImage: get('sample-image'),
  share: get('share-dialog'), shareText: get('share-text'), shareFeedback: get('share-feedback'),
  live: get('live-transcript')
};
const languageKey = 'kaagaz-saathi.language.v1';
const sampleUrl = new URL('./practice-notice.png', import.meta.url);

const state = {
  lang: preferredLanguage(),
  reply: null,
  plan: null,
  recognition: null,
  micTimer: null,
  voiceSession: false,
  pendingVoice: null,
  autoRead: false,
  sound: null,
  soundTimer: null,
  photoJob: null,
  feedback: null,
  pendingStatus: null,
  pendingRemark: '',
  card: null,
  attempts: 0,
  history: [],
  voiceLangRetry: false
};

function preferredLanguage() {
  try {
    const stored = localStorage.getItem(languageKey);
    if (Object.hasOwn(language, stored)) return stored;
  } catch {
    // The app can run without browser storage.
  }
  return 'en';
}

const word = (key, values) => localize(key, state.lang, values);
const value = (translations) => chooseText(translations, state.lang);
const number = (amount) => new Intl.NumberFormat(language[state.lang].locale).format(amount);

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function icon(name) {
  const node = element('span', '', 'icon icon-' + name);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function button(label, action, variant = 'secondary', glyph) {
  const node = element('button', '', 'button button-' + variant);
  node.type = 'button';
  if (glyph) node.append(icon(glyph));
  node.append(element('span', label));
  node.addEventListener('click', action);
  return node;
}

// The portal spells these words in English, so the read-back keeps them in English
// even when the rest of the sentence is in Hindi, Tamil or Bengali.
const portalWord = (status) => (status === 'defective' ? 'Defective'
  : status === 'rejected' ? 'Rejected' : value(prompts.scholarshipStatus.choices.unknown));

function showFeedback(key, error = false) {
  state.feedback = key ? { key, error } : null;
  ui.feedback.textContent = key ? word(key) : '';
  ui.feedback.classList.toggle('error', error);
}

function savedCases(onError = false) {
  try {
    return readCases(localStorage);
  } catch {
    if (onError) showFeedback('storageError', true);
    return [];
  }
}

function renderMenu() {
  const examples = get('examples');
  const icons = { scholarship: 'doc', pension: 'list', ration: 'ration' };
  examples.replaceChildren(...Object.entries(services).map(([id, service]) => {
    const option = element('button', '', 'example-item');
    option.type = 'button';
    option.dataset.sample = id;
    const picture = element('span', '', 'example-icon');
    picture.append(icon(icons[id]));
    const copy = element('span', '', 'example-copy');
    copy.append(element('strong', value(service.title)), element('span', value(service.subtitle)));
    option.append(picture, copy);
    option.addEventListener('click', () => {
      clearConversation();
      handleInput(value(service.sample), null);
    });
    return option;
  }));
}

function translatePage() {
  document.documentElement.lang = language[state.lang].locale;
  ui.language.value = state.lang;
  for (const node of document.querySelectorAll('[data-copy]')) node.textContent = word(node.dataset.copy);
  for (const node of document.querySelectorAll('[data-aria]')) node.setAttribute('aria-label', word(node.dataset.aria));
  ui.message.placeholder = word('placeholder');
  ui.file.setAttribute('aria-label', word('photo'));
  ui.reply.setAttribute('aria-label', word('guidance'));
  ui.sampleImage.alt = word('sampleAlt');
  renderMenu();
  renderSaved();
  renderReply();
  syncInput();
  if (state.feedback) showFeedback(state.feedback.key, state.feedback.error);
}

function syncInput() {
  get('local-voice-option').hidden = state.lang !== 'en' || !canListenLocally();
  const recording = state.recognition !== null;
  ui.mic.setAttribute('aria-pressed', String(recording || state.voiceSession));
  ui.micLabel.textContent = word(state.voiceSession ? 'endVoice' : (recording ? 'stopMic' : 'tapSpeak'));
  const hint = recording ? 'listening' : (recognitionEngine() ? 'micHint' : 'micUnavailable');
  get('mic-help').textContent = word(hint);
  ui.mic.disabled = Boolean(state.photoJob);
  ui.upload.disabled = Boolean(state.photoJob || recording);
  ui.submit.disabled = Boolean(state.photoJob || recording);
  document.body.dataset.voice = state.voiceSession ? 'live' : 'off';
  if (!state.voiceSession) showInterim('');
}

// The live transcript is the line under the microphone. Interim results show
// there while the browser is still guessing, so a long answer is never typed
// blind, and the final transcript replaces it.
function showInterim(text) {
  const visible = Boolean(text) && state.voiceSession && !state.sound;
  ui.live.hidden = !visible;
  ui.live.textContent = visible ? word('hearing', { text }) : '';
  document.body.dataset.interim = visible ? 'true' : 'false';
}

function stopRecognition() {
  const active = state.recognition;
  state.recognition = null;
  clearTimeout(state.micTimer);
  state.micTimer = null;
  if (active) {
    try { active.abort(); } catch { /* It may already have ended. */ }
  }
  showInterim('');
  syncInput();
}

function endConversationVoice() {
  state.voiceSession = false;
  state.pendingVoice = null;
  state.voiceLangRetry = false;
  stopRecognition();
  stopSound();
  document.body.dataset.voice = 'off';
}

function micTimeout(listener, duration) {
  clearTimeout(state.micTimer);
  state.micTimer = setTimeout(() => {
    if (state.recognition === listener) {
      endConversationVoice();
      showFeedback('micTimeout', true);
    }
  }, duration);
}

function recognitionEngine() {
  const native = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (state.lang === 'en' && canListenLocally() && (get('local-voice').checked || !native)) return LocalEnglishRecognition;
  return native;
}

function useMicrophone() {
  if (state.voiceSession) {
    endConversationVoice();
    showFeedback(null);
    return;
  }
  if (state.recognition) {
    try {
      const active = state.recognition;
      active.stop();
      if (state.recognition === active) micTimeout(active, 3000);
    } catch {
      stopRecognition();
    }
    return;
  }
  stopSound();
  const Recognizer = recognitionEngine();
  if (!Recognizer) {
    showFeedback('micUnavailable', true);
    ui.message.focus();
    return;
  }
  if (get('voice-mode').checked) {
    state.voiceSession = true;
    state.autoRead = true;
    syncInput();
    // The spoken prompt comes first, in the selected language, then the privacy
    // reminder; the microphone only opens after both finish.
    speak(word('stuckPrompt'), 'stuckPrompt',
      () => speak(word('voiceIntro'), 'voiceIntro', listenAgain));
    return;
  }
  startListening();
}

function listenAgain() {
  if (!state.voiceSession || document.hidden || document.querySelector('dialog[open]')) return;
  state.voiceLangRetry = false;
  startListening();
}

function startListening(forcedLocale) {
  if (state.sound) return;
  const Recognizer = forcedLocale
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : recognitionEngine();
  if (!Recognizer) {
    endConversationVoice();
    showFeedback('micUnavailable', true);
    return;
  }
  let listener;
  try {
    listener = Recognizer === LocalEnglishRecognition
      ? new LocalEnglishRecognition(Boolean(state.pendingVoice))
      : new Recognizer();
    // A retry after an unclear turn listens in the other language, so an
    // English sentence said during a Hindi session (or the reverse) gets one
    // honest second chance before the app falls back to tap or type.
    listener.lang = forcedLocale ?? language[state.lang].locale;
    listener.continuous = false;
    listener.interimResults = state.voiceSession;
    listener.maxAlternatives = 1;
    listener.onstart = () => {
      if (state.recognition !== listener) return;
      showFeedback(null);
      micTimeout(listener, 15_000);
      syncInput();
    };
    listener.onspeechstart = () => {
      if (state.recognition === listener) micTimeout(listener, 24_000);
    };
    listener.onresult = (event) => {
      if (state.recognition !== listener) return;
      const results = Array.from(event.results ?? []);
      const text = results.map((result) => result[0]?.transcript ?? '').join(' ').trim();
      const final = results.at(-1)?.isFinal ?? true;
      if (!text) return;
      if (!final && state.voiceSession) {
        showInterim(text);
        micTimeout(listener, 24_000);
        return;
      }
      if (!text) return;
      stopRecognition();
      state.autoRead = true;
      const safeText = redactNumbers(text).slice(0, ui.message.maxLength);
      if (state.voiceSession) {
        receiveVoiceTurn(safeText).catch(() => {
          endConversationVoice();
          showFeedback('micFailed', true);
        });
        return;
      }
      ui.message.value = safeText;
      showFeedback('micReady');
      ui.message.focus();
    };
    listener.onerror = (event) => {
      if (state.recognition !== listener) return;
      const key = micErrorLabel(event.error);
      if (key === 'micService' && state.lang === 'en' && Recognizer !== LocalEnglishRecognition && canListenLocally()) {
        stopRecognition();
        get('local-voice').checked = true;
        startListening();
        return;
      }
      endConversationVoice();
      showFeedback('micFailed', true);
      ui.feedback.textContent = label(key, state.lang);
    };
    listener.onend = () => {
      if (state.recognition !== listener) return;
      endConversationVoice();
      showFeedback('micFailed', true);
      ui.feedback.textContent = label('micSilent', state.lang);
    };
    state.recognition = listener;
    showFeedback(null);
    syncInput();
    const local = Recognizer === LocalEnglishRecognition;
    if (local) get('mic-help').textContent = label('preparingLocal', state.lang);
    micTimeout(listener, local ? 90_000 : 12_000);
    listener.start();
  } catch {
    endConversationVoice();
    showFeedback('micDenied', true);
  }
}

// ---- The free-form answer path -------------------------------------------------
// A typed or spoken question that the deterministic router would only send to
// the "which service?" prompt is answered from the curated content instead.
// A question that arrives while a status read-back is waiting is only allowed
// to step aside when it is clearly phrased as a question ("what does defective
// mean?"), never when it is just the status word itself.

function freeFormEligible(route, signal) {
  if (state.pendingStatus || state.plan) return false;
  // Only a clearly phrased question may take the turn: a notice, a statement
  // or a bare status word has to keep following the deterministic routes.
  if (!signal.confident || !signal.question) return false;
  if (route.kind === 'question') {
    return route.question === 'service' || route.question === 'scholarshipStatus';
  }
  return route.kind === 'unclear';
}

async function askAgent(text) {
  state.history.push({ role: 'user', text });
  try {
    const response = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang: state.lang, history: state.history.slice(-8) })
    });
    if (!response.ok) throw new Error('agent ' + response.status);
    const data = await response.json();
    if (typeof data?.answer !== 'string' || !data.source?.url) throw new Error('agent shape');
    return data;
  } catch {
    showFeedback('answerFail', true);
    return null;
  }
}

function applyAnswer(data) {
  state.card = { ...data, kind: 'answer', intent: data.kind };
  state.reply = null;
  state.plan = null;
  state.pendingStatus = null;
  state.pendingRemark = '';
  state.attempts = 0;
  if (data.answer) state.history.push({ role: 'assistant', text: data.answer, topic: data.topic ?? null });
  state.history = state.history.slice(-10);
  showFeedback(null);
  revealReply();
}

async function maybeFreeForm(input) {
  if (!input || state.pendingStatus || state.plan) return false;
  const signal = freeFormIntent(input, state.history);
  if (!signal.confident) return false;
  const previous = currentQuestion(input);
  const route = guideFor(input, { previous, attempts: state.attempts });
  if (!freeFormEligible(route, signal)) return false;
  const data = await askAgent(input);
  if (!data || data.kind === 'clarify') return false;
  applyAnswer(data);
  return true;
}

function currentQuestion(input) {
  if (state.reply?.kind === 'question') return state.reply;
  if (state.plan?.guideId === 'scholarship-remark') return { question: 'scholarship' };
  if (guides[state.plan?.guideId]?.topic === 'scholarship' && differentScholarshipStatus(input)) return { question: 'scholarship' };
  return null;
}

async function receiveVoiceTurn(text) {
  if (state.card?.kind === 'confirm') {
    handleInput(text);
    return;
  }
  if (state.pendingVoice) {
    const confirmation = confirmationAnswer(text);
    if (!confirmation) {
      showFeedback('voiceYesNo');
      speak(word('voiceYesNo'), 'voiceYesNo', listenAgain);
      return;
    }
    const pending = state.pendingVoice;
    state.pendingVoice = null;
    if (confirmation === 'yes') handleInput(pending.text, pending.choice);
    else {
      ui.message.value = '';
      showFeedback('voiceRetry');
      speak(word('voiceRetry'), 'voiceRetry', listenAgain);
    }
    return;
  }
  const previous = currentQuestion(text);
  const choice = spokenChoice(previous?.question, text);
  const action = inputAction(text, choice);
  const route = action ? null : guideFor(text, { previous, answer: choice });
  const answerable = Boolean(route) && (route.kind === 'unclear' ||
    (route.kind === 'question' && ['service', 'scholarshipStatus'].includes(route.question)));
  if (!action && answerable && !state.pendingStatus && !state.plan) {
    // A free-form question that the gate cannot use is answered from the
    // curated content. If nothing recognises it, the turn gets one retry in
    // the other live language before the app falls back to tap or type.
    if (await maybeFreeForm(text)) {
      state.voiceLangRetry = false;
      return;
    }
    const signal = freeFormIntent(text, state.history);
    const routedNowhere = !resolveService(text) && !signal.confident;
    if (routedNowhere && state.voiceSession && !state.voiceLangRetry) {
      state.voiceLangRetry = true;
      const other = state.lang === 'en' ? 'hi-IN' : 'en-IN';
      const name = state.lang === 'en' ? language.hi.name : language.en.name;
      speak(word('voiceSwitch', { language: name }), 'voiceRetry', () => startListening(other));
      return;
    }
    if (route.kind === 'unclear') {
      showFeedback('unclearFallback');
      speak(word('unclearFallback'), 'unclear', endConversationVoice);
      return;
    }
  }
  state.voiceLangRetry = false;
  const key = action ?? route.id ?? route.reason ?? route.question;
  state.pendingVoice = { text, choice };
  ui.message.value = text;
  const confirmation = word('confirmVoice', { summary: confirmationSummaries(state.lang)[key] });
  showFeedback(null);
  ui.feedback.textContent = confirmation;
  speak(confirmation, 'confirm-' + key, listenAgain);
}

function speakerButton() {
  const active = Boolean(state.sound);
  const node = button(word(active ? 'stopAudio' : 'listen'), () => {
    if (state.voiceSession) endConversationVoice();
    else if (state.sound) stopSound();
    else speakReply();
  }, 'secondary button-small', 'audio');
  node.dataset.listen = '';
  return node;
}

function refreshSpeaker() {
  const node = ui.reply.querySelector('[data-listen]');
  if (node) node.lastElementChild.textContent = word(state.sound ? 'stopAudio' : 'listen');
}

function stopSound() {
  clearTimeout(state.soundTimer);
  const active = state.sound;
  if (!active) return;
  state.sound = null;
  document.body.dataset.speaking = 'false';
  if (active instanceof HTMLAudioElement) active.pause();
  else window.speechSynthesis?.cancel();
  refreshSpeaker();
}

function endSound(active) {
  if (state.sound !== active) return;
  clearTimeout(state.soundTimer);
  state.sound = null;
  document.body.dataset.speaking = 'false';
  refreshSpeaker();
}

function watchSound(active) {
  state.soundTimer = setTimeout(() => {
    if (state.sound !== active) return;
    endConversationVoice();
    showFeedback('speakFail', true);
  }, 90_000);
}

function playClip(clip, after) {
  if (!clip) {
    showFeedback('speakFail', true);
    return;
  }
  const audio = new Audio(new URL('./audio/' + state.lang + '/' + clip + '.mp3', import.meta.url));
  state.sound = audio;
  document.body.dataset.speaking = 'true';
  watchSound(audio);
  refreshSpeaker();
  audio.addEventListener('ended', () => {
    if (state.sound !== audio) return;
    endSound(audio);
    after?.();
  }, { once: true });
  const onFailure = () => {
    if (state.sound !== audio) return;
    endConversationVoice();
    showFeedback('speakFail', true);
  };
  audio.addEventListener('error', onFailure, { once: true });
  audio.play().catch(onFailure);
}

function speak(text, clip, after) {
  if (!text) return;
  stopRecognition();
  stopSound();
  const engine = window.speechSynthesis;
  const requested = language[state.lang].locale.toLowerCase();
  const voices = engine?.getVoices() ?? [];
  const match = voices.find((voice) => voice.lang.toLowerCase() === requested && voice.localService) ??
    voices.find((voice) => voice.lang.toLowerCase().split('-')[0] === state.lang && voice.localService);
  if (!match || typeof SpeechSynthesisUtterance === 'undefined') {
    if (clip) playClip(clip, after);
    else after?.();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = match;
  utterance.lang = requested;
  utterance.rate = .95;
  state.sound = utterance;
  document.body.dataset.speaking = 'true';
  watchSound(utterance);
  refreshSpeaker();
  utterance.onend = () => {
    if (state.sound !== utterance) return;
    endSound(utterance);
    after?.();
  };
  utterance.onerror = () => {
    if (state.sound !== utterance) return;
    endSound(utterance);
    playClip(clip, after);
  };
  try {
    engine.speak(utterance);
  } catch {
    endSound(utterance);
    playClip(clip, after);
  }
}

function speakReply() {
  const result = state.card ?? state.reply;
  if (!result) return;
  if (result.kind === 'answer') {
    speak(result.answer, null, listenAgain);
    return;
  }
  if (result.kind === 'confirm') {
    speak(word('confirmStatus', { status: portalWord(result.status) }) + ' ' + word('confirmStatusHint'),
      'confirm-status-' + result.status, listenAgain);
    return;
  }
  if (result.kind === 'unclear') {
    speak(word(result.attempt >= 2 ? 'unclearFallback' : 'unclearWord', { word: result.word ?? '?' }), 'unclear', listenAgain);
    return;
  }
  if (result.kind === 'question') {
    const prompt = prompts[result.question];
    speak(value(prompt.text) + ' ' + questions[result.question].map((id) => value(prompt.choices[id])).join('. '),
      'question-' + result.question, listenAgain);
  } else if (result.kind === 'support') {
    const help = handoffs[result.reason];
    speak(value(help.title) + '. ' + value(help.detail), 'help-' + result.reason, endConversationVoice);
  } else if (state.plan) {
    const entry = guides[state.plan.guideId];
    const step = entry.steps[state.plan.completed];
    const detail = caseDetails[state.plan.detail];
    const instruction = step ? value(step.title) + '. ' + value(step.instructions) : word('doneText');
    const text = step && detail ? value(detail.description) + ' ' + instruction : instruction;
    const suffix = detail ? '-' + state.plan.detail : '';
    const after = step && state.voiceSession
      ? () => speak(word('voiceStepHint'), 'voiceStepHint', listenAgain)
      : endConversationVoice;
    speak(text, step ? state.plan.guideId + '-' + state.plan.completed + suffix : 'complete', after);
  }
}

function sourceLink(id) {
  const source = sources[id];
  const link = element('a', value(source.title), 'source-link');
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function addSource(card, id) {
  const source = sources[id];
  const block = element('div', '', 'source-block');
  const stamp = element('span', '', 'source-stamp');
  stamp.append(document.createTextNode(source.todo
    ? word('verifyTodo')
    : word('sourceVerified', { date: source.lastVerified })));
  stamp.title = source.note ?? '';
  block.append(sourceLink(id), stamp);
  card.append(element('p', word('source'), 'source-note'), block);
}

// An answer from /api/agent already carries its source (title, URL and the
// date that URL was checked), so the card shows those exact values.
function addAnswerSource(card, source) {
  const block = element('div', '', 'source-block');
  const link = element('a', source.title, 'source-link');
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const stamp = element('span', word('sourceVerified', { date: source.lastVerified }), 'source-stamp');
  block.append(link, stamp);
  card.append(element('p', word('source'), 'source-note'), block);
}

function progress(plan) {
  const total = guides[plan.guideId].steps.length;
  return word('stepX', { number: number(Math.min(plan.completed + 1, total)), total: number(total) });
}

function renderReply() {
  const result = state.card ?? state.reply;
  ui.reply.hidden = !result;
  get('new-case').hidden = !result;
  ui.reply.replaceChildren();
  if (!result) return;
  const header = element('div', '', 'reply-header');
  if (result.kind === 'answer') {
    header.append(element('h3', result.title ?? word('guidance')), speakerButton());
    ui.reply.append(header, element('p', result.answer, 'answer-text'));
    const card = element('div', '', 'next-card answer-card');
    addAnswerSource(card, result.source);
    ui.reply.append(card);
    if (result.topic && services[result.topic]) {
      const actions = element('div', '', 'result-actions');
      actions.append(button(word('startSteps'), () => startTopic(result.topic), 'primary', 'check'));
      ui.reply.append(actions);
    }
    return;
  }
  if (result.kind === 'confirm') {
    header.append(element('h3', word('confirmStatus', { status: portalWord(result.status) })), speakerButton());
    ui.reply.append(header, element('p', word('confirmStatusHint')));
    const options = element('div', '', 'choices');
    options.append(button(word('yesConfirm'), () => { endConversationVoice(); handleInput('haan'); }, 'primary', 'check'));
    options.append(button(word('noRejected'), () => { endConversationVoice(); handleInput('nahi, rejected'); }));
    options.append(button(word('noOtherStatus'), () => { endConversationVoice(); handleInput('nahi'); }, 'text'));
    ui.reply.append(options);
    return;
  }
  if (result.kind === 'unclear') {
    header.append(element('h3', word('unclearWord', { word: result.word ?? '?' })), speakerButton());
    ui.reply.append(header);
    const prior = state.reply;
    if (result.attempt >= 2) {
      ui.reply.append(element('p', word('unclearFallback')));
    }
    if (prior?.kind === 'question') {
      ui.reply.append(element('p', value(prompts[prior.question].text), 'next-label'));
      const options = element('div', '', 'choices');
      for (const choice of questions[prior.question]) {
        options.append(button(value(prompts[prior.question].choices[choice]), () => {
          endConversationVoice();
          handleInput('', choice);
        }));
      }
      ui.reply.append(options);
    }
    if (result.attempt >= 2) {
      const actions = element('div', '', 'result-actions');
      actions.append(button(word('typeInstead'), () => ui.message.focus(), 'primary'));
      actions.append(button(word('showNotice'), () => { endConversationVoice(); ui.file.click(); }));
      actions.append(button(word('sample'), openSample, 'text'));
      ui.reply.append(actions);
    }
    return;
  }
  if (result.kind === 'question') {
    const prompt = prompts[result.question];
    header.append(element('h3', value(prompt.text)), speakerButton());
    ui.reply.append(header);
    if (result.question === 'service') ui.reply.append(element('p', word('unsupported')));
    const options = element('div', '', 'choices');
    for (const option of questions[result.question]) {
      options.append(button(value(prompt.choices[option]), () => {
        endConversationVoice();
        handleInput('', option);
      }));
    }
    ui.reply.append(options);
    return;
  }
  if (result.kind === 'support') {
    const handoff = handoffs[result.reason];
    header.append(element('h3', value(handoff.title)), speakerButton());
    const detail = element('div', '', 'next-card');
    detail.append(element('p', value(handoff.detail)));
    if (handoff.contact) {
      const reach = element('p', '', 'handoff-contact');
      const phone = element('a', handoff.contact.split(' · ')[0]);
      phone.href = 'tel:' + handoff.contact.split(' · ')[0].replace(/\s/gu, '');
      reach.append(phone, document.createTextNode(' · ' + handoff.contact.split(' · ')[1]));
      detail.append(reach);
    }
    addSource(detail, result.sourceId);
    ui.reply.append(header, detail);
    return;
  }

  const running = state.plan;
  const guide = guides[running.guideId];
  const step = guide.steps[running.completed];
  header.append(element('h3', value(services[guide.topic].title)), speakerButton());
  ui.reply.append(header, element('p', value(guide.summary)));
  if (running.detail) {
    const marker = element('p', '', 'case-detail');
    marker.append(element('strong', word('yourRemark') + ' · '), document.createTextNode(value(caseDetails[running.detail].description)));
    ui.reply.append(marker);
  }
  const card = element('div', '', 'next-card');
  if (step) {
    card.append(
      element('p', progress(running), 'next-label'),
      element('h3', value(step.title)),
      element('p', value(step.instructions))
    );
    addSource(card, step.source);
    if (running.guideId === 'scholarship-basic') card.append(document.createElement('br'), sourceLink('nsphelp'));
  } else {
    card.append(element('h3', word('done')), element('p', word('doneText')));
    addSource(card, guide.steps.at(-1).source);
  }
  ui.reply.append(card);
  const actions = element('div', '', 'result-actions');
  if (step) {
    const label = running.guideId === 'scholarship-remark' ? 'foundRemark' : 'finish';
    actions.append(button(word(label), () => {
      endConversationVoice();
      completeStep();
    }, 'primary', 'check'));
  }
  if (!running.id) actions.append(button(word('save'), saveCurrent, 'secondary', 'bookmark'));
  else actions.append(element('span', word('savedHere'), 'source-note'));
  actions.append(button(word('share'), showShare, 'secondary'));
  ui.reply.append(actions);
  if (running.completed > 0) {
    const past = element('ol', '', 'completed-list');
    past.setAttribute('aria-label', word('yourProgress'));
    for (const completed of guide.steps.slice(0, running.completed)) {
      past.append(element('li', value(completed.title)));
    }
    ui.reply.append(past);
  }
}

function revealReply() {
  renderReply();
  if (ui.reply.hidden) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ui.reply.focus({ preventScroll: true });
  ui.reply.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'instant' : 'smooth' });
  if (state.autoRead) speakReply();
}

function applyResult(result, input) {
  if (result.kind === 'confirm') {
    state.card = result;
    state.pendingStatus = result.status;
    state.pendingRemark = input ?? '';
    state.attempts = 0;
    state.plan = null;
    revealReply();
    return;
  }
  if (result.kind === 'unclear') {
    state.card = result;
    state.attempts = result.attempt;
    revealReply();
    return;
  }
  const remark = state.pendingRemark || input;
  state.card = null;
  state.pendingStatus = null;
  state.pendingRemark = '';
  state.attempts = 0;
  const old = state.plan;
  state.reply = result;
  state.plan = null;
  if (result.kind === 'plan') {
    const detail = readDetail(remark, result.id);
    if (old?.guideId === result.id) {
      state.plan = old;
      if (detail && detail !== old.detail) {
        state.plan.detail = detail;
        if (old.id) persistPlan(old.id);
      }
    } else {
      state.plan = { guideId: result.id, completed: 0 };
      if (detail) state.plan.detail = detail;
      if (old?.guideId === 'scholarship-remark' && old.id && guides[result.id].topic === 'scholarship') {
        persistPlan(old.id);
      }
    }
  }
  revealReply();
}

function clearConversation() {
  endConversationVoice();
  state.photoJob = null;
  state.autoRead = false;
  state.history = [];
  state.voiceLangRetry = false;
  state.plan = null;
  state.reply = null;
  state.card = null;
  state.pendingStatus = null;
  state.pendingRemark = '';
  state.attempts = 0;
  ui.message.value = '';
  showFeedback(null);
  syncInput();
  renderReply();
}

function inputAction(input, answer) {
  if (answer || mentionsUnsupportedService(input)) return null;
  if (currentQuestion(input)?.question === 'scholarship' && differentScholarshipStatus(input)) return null;
  const command = readCommand(input);
  // At the status gate every word of the answer matters: "phir se defektiv"
  // is an answer we could not place, not a request to repeat the prompt.
  if (command === 'repeat' && state.reply?.question === 'scholarshipStatus') return null;
  if (command === 'resume' || command === 'deadline') return command;
  const topic = resolveService(input);
  if (state.reply?.kind === 'plan' && (!topic || topic === guides[state.plan.guideId].topic)) {
    if (command === 'done' && state.plan.completed >= guides[state.plan.guideId].steps.length) return 'repeat';
    if (!topic && (command === 'repeat' || command === 'done')) return command;
    if (!topic && state.plan.guideId !== 'scholarship-remark') return 'followUp';
  }
  if (state.reply?.kind === 'question' && !topic && command === 'repeat') return 'repeat';
  return null;
}

async function handleInput(input, answer) {
  stopSound();
  showFeedback(null);
  if (!input && !answer) {
    showFeedback(state.pendingStatus ? 'confirmStatusHint' : 'enter', true);
    if (!state.pendingStatus) ui.message.focus();
    return;
  }
  ui.message.value = '';
  if (state.pendingStatus) {
    const remark = state.pendingRemark;
    applyResult(confirmTransition(state.pendingStatus, input ?? '', state.attempts, remark), input ?? '');
    return;
  }
  // The answer engine runs before the command words, but only when the
  // deterministic router has nothing safer to offer (see freeFormEligible).
  if (input && !answer && await maybeFreeForm(input)) return;
  const command = inputAction(input, answer);
  if (command === 'resume') {
    openSaved(true);
    return;
  }
  if (command === 'deadline') {
    showFeedback('deadline');
    const service = resolveService(input) ?? state.reply?.question ?? guides[state.plan?.guideId]?.topic;
    if (service === 'scholarship') ui.feedback.append(' ', sourceLink('nspDates'));
    if (state.autoRead) speak(word('deadline'), 'deadline', listenAgain);
    return;
  }
  if (command === 'done') {
    completeStep();
    return;
  }
  if (command === 'repeat') {
    speakReply();
    return;
  }
  if (command === 'followUp') {
    showFeedback('followUp');
    if (state.voiceSession) speak(word('followUp'), 'followUp', listenAgain);
    return;
  }
  const previous = currentQuestion(input);
  applyResult(guideFor(input, { previous, answer, attempts: state.attempts }), input);
}

function persistPlan(id) {
  const current = state.plan;
  try {
    state.plan = saveCase(localStorage, { ...current, id, updatedAt: Date.now() });
    renderSaved();
    return true;
  } catch {
    showFeedback('storageError', true);
    return false;
  }
}

function saveCurrent() {
  if (!state.plan || state.plan.id) return;
  const id = globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  if (persistPlan(id)) {
    renderReply();
    showFeedback('savedHere');
    ui.reply.focus({ preventScroll: true });
  }
}

function completeStep() {
  const running = state.plan;
  if (!running || running.completed >= guides[running.guideId].steps.length) return;
  stopSound();
  if (running.guideId === 'scholarship-remark') {
    state.reply = { kind: 'question', question: 'scholarship' };
    revealReply();
    return;
  }
  running.completed += 1;
  if (running.id) persistPlan(running.id);
  revealReply();
}

function startTopic(topic) {
  if (!services[topic]) return;
  endConversationVoice();
  clearConversation();
  // Entering the guided flow is a tapped choice, not a free-form question:
  // route it as the answer to the "which service" question so the gate opens
  // exactly as it does from the example buttons.
  applyResult(guideFor('', { previous: { kind: 'question', question: 'service' }, answer: topic }), '');
}

function resumeCase(record) {
  if (ui.saved.open) ui.saved.close();
  stopRecognition();
  stopSound();
  showFeedback(null);
  state.photoJob = null;
  ui.message.value = '';
  syncInput();
  state.plan = { ...record };
  state.reply = { kind: 'plan', id: record.guideId };
  revealReply();
}

function renderSaved() {
  const entries = savedCases();
  ui.savedCount.hidden = !entries.length;
  ui.savedCount.textContent = number(entries.length);
  ui.savedList.replaceChildren();
  if (!entries.length) {
    ui.savedList.append(element('p', word('emptySaved')));
    return;
  }
  const formatter = new Intl.DateTimeFormat(language[state.lang].locale, { dateStyle: 'medium' });
  for (const entry of entries) {
    const guide = guides[entry.guideId];
    const complete = entry.completed >= guide.steps.length;
    const card = element('div', '', 'saved-entry');
    const detail = element('div');
    detail.append(
      element('strong', value(services[guide.topic].title)),
      element('p', (complete ? word('done') : progress(entry)) + ' · ' + formatter.format(entry.updatedAt))
    );
    const actions = element('div', '', 'saved-entry-actions');
    const open = button(word(complete ? 'view' : 'resume'), () => resumeCase(entry));
    const remove = button(word('delete'), () => {
      try {
        removeCase(localStorage, entry.id);
        if (state.plan?.id === entry.id) {
          state.plan = { ...state.plan, id: undefined };
          renderReply();
        }
        renderSaved();
        ui.saved.querySelector('.icon-button').focus();
        showFeedback('removed');
      } catch {
        showFeedback('storageError', true);
      }
    }, 'text delete-case');
    actions.append(open, remove);
    card.append(detail, actions);
    ui.savedList.append(card);
  }
}

function openSaved(preferResume = false) {
  const entries = savedCases(true);
  if (preferResume && entries.length === 1) {
    resumeCase(entries[0]);
    return;
  }
  renderSaved();
  endConversationVoice();
  if (!ui.saved.open) ui.saved.showModal();
}

function showShare() {
  const running = state.plan;
  if (!running) return;
  endConversationVoice();
  const guide = guides[running.guideId];
  const step = guide.steps[running.completed];
  ui.shareText.value = [
    'Kaagaz Saathi · ' + value(services[guide.topic].title), '',
    step ? value(step.title) : word('done'),
    ...(step && running.detail ? [value(caseDetails[running.detail].description)] : []),
    step ? value(step.instructions) : word('doneText'), '',
    sources[(step ?? guide.steps.at(-1)).source].url
  ].join('\n');
  const whatsapp = new URL('https://wa.me/');
  whatsapp.searchParams.set('text', ui.shareText.value);
  get('share-whatsapp').href = whatsapp.href;
  ui.shareFeedback.textContent = '';
  get('share-device').hidden = typeof navigator.share !== 'function';
  if (!ui.share.open) ui.share.showModal();
}

async function copyShare() {
  try {
    await navigator.clipboard.writeText(ui.shareText.value);
    ui.shareFeedback.textContent = word('copied');
  } catch {
    ui.shareText.focus();
    ui.shareText.select();
    ui.shareFeedback.textContent = word('copyFallback');
  }
}

async function shareWithDevice() {
  try {
    await navigator.share({ title: 'Kaagaz Saathi', text: ui.shareText.value });
  } catch (error) {
    if (error.name !== 'AbortError') await copyShare();
  }
}

async function handlePhoto(file) {
  if (!isSupportedPhoto(file)) {
    showFeedback('photoType', true);
    return;
  }
  if (state.photoJob) return;
  endConversationVoice();
  const job = {};
  state.photoJob = job;
  syncInput();
  showFeedback('reading');
  try {
    const text = await readPhoto(file, language[state.lang].ocr);
    if (state.photoJob !== job) return;
    if (!text) {
      showFeedback('photoError', true);
      return;
    }
    ui.message.value = redactNumbers(text).slice(0, ui.message.maxLength);
    showFeedback('readingReady');
    ui.message.focus();
  } catch {
    if (state.photoJob === job) showFeedback('photoError', true);
  } finally {
    if (state.photoJob === job) {
      state.photoJob = null;
      syncInput();
    }
  }
}

function openSample() {
  endConversationVoice();
  ui.sampleImage.src = sampleUrl.href;
  ui.sample.showModal();
}

async function useSample() {
  ui.sample.close();
  clearConversation();
  const job = {};
  state.photoJob = job;
  syncInput();
  showFeedback('reading');
  try {
    const result = await fetch(sampleUrl);
    if (!result.ok) throw new Error('Practice image failed to load');
    const file = await result.blob();
    if (state.photoJob !== job) return;
    state.photoJob = null;
    await handlePhoto(file);
  } catch {
    if (state.photoJob === job) {
      state.photoJob = null;
      syncInput();
      showFeedback('sampleMissing', true);
    }
  }
}

ui.language.addEventListener('change', () => {
  if (!Object.hasOwn(language, ui.language.value)) return;
  endConversationVoice();
  state.lang = ui.language.value;
  try { localStorage.setItem(languageKey, state.lang); } catch { /* Keep it for this session. */ }
  translatePage();
});
ui.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!state.photoJob && !state.recognition) {
    endConversationVoice();
    handleInput(redactNumbers(ui.message.value.trim()), null);
  }
});
ui.message.addEventListener('input', () => { if (state.voiceSession) endConversationVoice(); });
get('voice-mode').addEventListener('change', endConversationVoice);
get('local-voice').addEventListener('change', endConversationVoice);
document.addEventListener('visibilitychange', () => { if (document.hidden) endConversationVoice(); });
ui.mic.addEventListener('click', useMicrophone);
ui.upload.addEventListener('click', () => ui.file.click());
ui.file.addEventListener('change', () => {
  const file = ui.file.files[0];
  ui.file.value = '';
  if (file) handlePhoto(file);
});
get('new-case').addEventListener('click', () => {
  clearConversation();
  ui.mic.focus();
});
get('saved-open').addEventListener('click', () => openSaved());
get('sample-open').addEventListener('click', openSample);
get('sample-use').addEventListener('click', useSample);
get('sample-download').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = sampleUrl.href;
  link.download = 'kaagaz-saathi-practice-notice.png';
  link.click();
});
get('share-copy').addEventListener('click', copyShare);
get('share-device').addEventListener('click', shareWithDevice);
window.addEventListener('storage', (event) => {
  if (event.key !== storageKey) return;
  renderSaved();
  if (!state.plan?.id) return;
  const latest = savedCases().find((item) => item.id === state.plan.id);
  if (!latest) {
    state.plan = { ...state.plan, id: undefined };
    renderReply();
  } else if (latest.guideId !== state.plan.guideId || latest.completed > state.plan.completed || latest.detail !== state.plan.detail) {
    stopSound();
    state.plan = latest;
    state.reply = { kind: 'plan', id: latest.guideId };
    renderReply();
  }
});
translatePage();
