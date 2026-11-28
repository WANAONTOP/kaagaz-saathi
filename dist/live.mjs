import { canListenLocally, LocalEnglishRecognition, micErrorLabel } from './local-speech.mjs';
import { isSupportedPhoto, readPhoto } from './photo.mjs';
import { redactNumbers } from './privacy.mjs';
import { label, locales, scripts } from './live-copy.mjs';
import { sourceLinks, lookupSource, matchRecords, noticeEvidence, correctionFor } from './paperwork.mjs';
import { guides, handoffs, prompts, sources } from './catalog.mjs';

const el = (id) => document.getElementById(id);
const select = el('source');
const message = el('message');
const reply = el('reply');
let lang = 'en';
try {
  const saved = localStorage.getItem('kaagaz-saathi.language.v1');
  if (Object.hasOwn(locales, saved)) lang = saved;
} catch {
  /* Browser storage is optional. */
}
el('language').value = lang;
let mode = 'lookup';
let requestNumber = 0;
let controller, listener, micTimer, utterance;
let result = null;
let spoken = '';
let spokenLang = '';
let recording, clipNames = [], awaitingRemark = false;
let visible = 6;
const drafts = { lookup: '', notice: '' };
const t = (key) => label(key, lang);
function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function action(text, run) {
  const button = node('button', text, 'button button-secondary');
  button.type = 'button';
  button.addEventListener('click', run);
  return button;
}
function link(text, url) {
  const a = node('a', text, 'source-link');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
const feedback = (key) => {
  el('feedback').textContent = key ? t(key) : '';
};

function stopAudio() {
  if (recording) {
    recording.pause();
    recording = null;
  }
  if (utterance) {
    utterance = null;
    window.speechSynthesis?.cancel();
  }
  el('listen').textContent = t('listen');
}
function stopMic() {
  const active = listener;
  listener = null;
  clearTimeout(micTimer);
  try {
    active?.abort();
  } catch {
    /* Already ended. */
  }
  el('mic').setAttribute('aria-pressed', 'false');
  el('mic-label').textContent = t('speak');
  el('mic-state').textContent = '';
}
function interrupt() {
  requestNumber++;
  controller?.abort();
  controller = null;
  stopMic();
  stopAudio();
}
function speakResult() {
  if (utterance || recording) {
    stopAudio();
    return;
  }
  stopMic();
  const engine = window.speechSynthesis;
  const code = spokenLang || lang;
  const voice = engine?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(code));
  if (!voice || !spoken || !window.SpeechSynthesisUtterance) {
    if (clipNames.length) {
      const queue = clipNames.map(name => new URL('./audio/' + lang + '/' + name + '.mp3', import.meta.url).href);
      const clip = new Audio(queue.shift());
      recording = clip;
      const finish = () => { if (recording === clip) stopAudio(); };
      const failed = () => { if (recording === clip) { finish(); feedback('speechMissing'); } };
      clip.onended = () => {
        if (recording !== clip) return;
        if (!queue.length) return finish();
        clip.src = queue.shift();
        clip.play().catch(failed);
      };
      clip.onerror = failed;
      el('listen').textContent = t('stopAudio');
      clip.play().catch(failed);
      return;
    }
    feedback('speechMissing');
    return;
  }
  const playing = new SpeechSynthesisUtterance(spoken.slice(0, 1200));
  playing.voice = voice;
  playing.lang = voice.lang;
  const finish = () => {
    if (utterance === playing) {
      utterance = null;
      el('listen').textContent = t('listen');
    }
  };
  playing.onend = finish;
  playing.onerror = () => {
    if (utterance === playing) {
      finish();
      feedback('speechMissing');
    }
  };
  utterance = playing;
  el('listen').textContent = t('stopAudio');
  engine.speak(playing);
}
function render() {
  reply.replaceChildren();
  spoken = '';
  spokenLang = '';
  clipNames = [];
  el('listen').hidden = true;
  if (!result) {
    reply.append(node('p', t(mode === 'notice' ? 'noticeHint' : 'searchHint'), 'side-intro'));
    return;
  }
  if (result.type === 'loading') {
    reply.append(node('p', t('loading')));
    return;
  }
  if (result.type === 'error') {
    reply.append(node('p', t('error')), link(t('open'), sourceLinks[result.source]));
    return;
  }
  if (result.type === 'correction') {
    const { id } = result;
    const guide = guides[id];
    const item = guide ? guide.steps[0] : handoffs.scholarshipStatus;
    const title = item.title[lang];
    const body = (item.instructions || item.detail)[lang];
    reply.append(node('p', t('nspScope'), 'source-note'), node('h3', title), node('p', body));
    const source = sources[item.source || 'nsphelp'];
    const url = item.source === 'nsp' ? 'https://scholarships.gov.in/public/FAQ/NSP_FAQsORApplicationUsermanul_V2.2.pdf#page=4' : source.url;
    reply.append(link(source.title[lang], url));
    spoken = title + '. ' + body;
    clipNames.push(guide ? id + '-0' : 'help-scholarshipStatus');
    if (id === 'scholarship-remark') {
      reply.append(node('h4', prompts.scholarship.text[lang]));
      spoken += ' ' + prompts.scholarship.text[lang];
      clipNames.push('question-scholarship');
      const options = node('div', '', 'choices');
      for (const choice of ['scheme', 'basic', 'other']) {
        const value = prompts.scholarship.choices[choice][lang];
        options.append(action(value, () => { message.value = value; void run(); }));
      }
      reply.append(options);
    } else if (guide?.steps[1]) {
      const next = guide.steps[1];
      reply.append(node('h4', next.title[lang]), node('p', next.instructions[lang]));
      spoken += ' ' + next.title[lang] + '. ' + next.instructions[lang];
      clipNames.push(id + '-1');
    }
    reply.append(action(t('scholarships'), () => {
      select.value = 'scholarships';
      message.value = '';
      void run();
    }));
  } else if (result.type === 'notice') {
    reply.append(node('h3', t('evidence')));
    const read = [];
    for (const [key, lines] of Object.entries(result.groups)) {
      if (!lines.length) continue;
      const box = node('section', '', 'next-card');
      box.append(node('h4', t(key)));
      for (const line of lines) box.append(node('p', line));
      read.push(t(key), ...lines);
      reply.append(box);
    }
    if (!read.length) {
      reply.append(node('p', t('noEvidence')));
      read.push(t('noEvidence'));
    }
    if (result.correction) {
      reply.append(action(t('correctionHelp'), () => {
        const match = result.correction;
        switchMode('lookup');
        select.value = 'auto';
        result = { type: 'correction', id: match.id };
        awaitingRemark = true;
        render();
      }));
    }
    spoken = read.join('. ');
  } else {
    const { data, records } = result;
    reply.append(link(t(data.source), data.url));
    reply.append(
      node(
        'p',
        t('checked') +
          ' · ' +
          new Intl.DateTimeFormat(locales[lang], {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Asia/Kolkata',
          }).format(new Date(data.fetchedAt)) +
          ' IST',
        'source-note',
      ),
    );
    if (data.source === 'states') reply.append(node('p', t('directory')));
    if (!records.length) {
      reply.append(
        node('p', t('none')),
        action(t('browse'), () => {
          result.records = data.records;
          visible = 6;
          render();
        }),
      );
      spoken = t('none');
    } else {
      reply.append(
        node('p', t('entries') + ' · ' + records.length + '. ' + t('sourceLanguage'), 'source-note'),
      );
      for (const item of records.slice(0, visible)) {
        const box = node('article', '', 'next-card');
        box.lang = 'en';
        box.append(link(item.title, item.url));
        for (const line of item.details) box.append(node('p', line));
        reply.append(box);
      }
      if (visible < records.length)
        reply.append(
          action(t('more'), () => {
            visible += 6;
            render();
          }),
        );
      spoken = records
        .slice(0, 3)
        .map((row) => [row.title, ...row.details].join('. '))
        .join('. ');
      spokenLang = 'en';
    }
  }
  el('listen').hidden = !spoken;
}
function translate() {
  document.documentElement.lang = locales[lang];
  for (const item of document.querySelectorAll('[data-label]')) item.textContent = t(item.dataset.label);
  const chosen = select.value || 'auto';
  select.replaceChildren(...['auto', ...Object.keys(sourceLinks)].map((key) => new Option(t(key), key)));
  select.value = chosen;
  el('view-title').textContent = t(mode);
  el('lookup-mode').setAttribute('aria-pressed', String(mode === 'lookup'));
  el('notice-mode').setAttribute('aria-pressed', String(mode === 'notice'));
  el('hint').textContent = t(mode === 'notice' ? 'noticeHint' : 'searchHint');
  el('source-control').hidden = mode === 'notice';
  el('message-label').textContent = t(mode === 'notice' ? 'document' : 'question');
  el('submit').textContent = t(mode === 'notice' ? 'extract' : 'submit');
  el('local-option').hidden = lang !== 'en' || !canListenLocally();
  el('mic-label').textContent = t('speak');
  render();
}
function switchMode(next) {
  interrupt();
  drafts[mode] = message.value;
  mode = next;
  message.value = drafts[mode];
  result = null;
  awaitingRemark = false;
  feedback(null);
  translate();
}
async function run(autoSpeak = false) {
  interrupt();
  feedback(null);
  const current = requestNumber;
  const text = redactNumbers(message.value.trim());
  message.value = text;
  if (mode === 'notice') {
    if (!text) {
      feedback('need');
      message.focus();
      return;
    }
    result = { type: 'notice', groups: noticeEvidence(text), correction: correctionFor(text, 'auto') };
    render();
  } else if (showCorrection(text)) {
    render();
  } else {
    if (!text && select.value === 'auto') {
      feedback('need');
      message.focus();
      return;
    }
    const source = lookupSource(text, select.value, awaitingRemark);
    awaitingRemark = false;
    result = { type: 'loading' };
    render();
    controller = new AbortController();
    const abort = controller;
    const timer = setTimeout(() => abort.abort(), 16000);
    try {
      const response = await fetch('/api/directory?source=' + source, {
        signal: abort.signal,
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Feed unavailable');
      const data = await response.json();
      if (current !== requestNumber) return;
      if (!Array.isArray(data.records) || !data.records.length || data.source !== source)
        throw new Error('Invalid directory');
      result = { type: 'records', data, records: matchRecords(data.records, text, source) };
      visible = 6;
    } catch {
      if (current !== requestNumber) return;
      result = { type: 'error', source };
    } finally {
      clearTimeout(timer);
      if (controller === abort) controller = null;
    }
    render();
  }
  if (autoSpeak && spoken) speakResult();
  if (window.matchMedia('(max-width: 720px)').matches) reply.scrollIntoView({ block: 'start' });
}
function showCorrection(text) {
  const match = correctionFor(text, select.value, awaitingRemark);
  if (!match) return false;
  result = { type: 'correction', id: match.id };
  awaitingRemark = true;
  return true;
}
function microphone() {
  if (listener) {
    const active = listener;
    try {
      active.stop();
      if (listener === active) {
        clearTimeout(micTimer);
        micTimer = setTimeout(stopMic, 3000);
      }
    } catch {
      stopMic();
    }
    return;
  }
  interrupt();
  feedback(null);
  const native = window.SpeechRecognition || window.webkitSpeechRecognition;
  const local = lang === 'en' && canListenLocally() && (el('local-voice').checked || !native);
  const Type = local ? LocalEnglishRecognition : native;
  if (!Type) {
    feedback('micFailed');
    return;
  }
  try {
    const active = new Type();
    listener = active;
    active.lang = locales[lang];
    active.continuous = false;
    active.interimResults = false;
    const fail = (code) => {
      if (listener === active) {
        stopMic();
        if (!local && lang === 'en' && canListenLocally() && micErrorLabel(code) === 'micService') {
          el('local-voice').checked = true;
          microphone();
          return;
        }
        feedback(micErrorLabel(code));
      }
    };
    active.onerror = (event) => fail(event.error);
    active.onend = () => fail('no-speech');
    active.onstart = () => {
      if (listener !== active) return;
      clearTimeout(micTimer);
      micTimer = setTimeout(() => fail('no-speech'), 30000);
      el('mic-state').textContent = t('listening');
    };
    active.onresult = (event) => {
      if (listener !== active) return;
      const heard = Array.from(event.results, (r) => r[0]?.transcript || '')
        .join(' ')
        .trim();
      if (!heard) {
        fail('no-speech');
        return;
      }
      stopMic();
      message.value = redactNumbers(heard).slice(0, message.maxLength);
      void run(true);
    };
    micTimer = setTimeout(() => fail(local ? 'model' : 'timeout'), local ? 90000 : 16000);
    el('mic-state').textContent = t(local ? 'preparingLocal' : 'preparing');
    el('mic-label').textContent = t('stop');
    el('mic').setAttribute('aria-pressed', 'true');
    active.start();
  } catch {
    stopMic();
    feedback('micFailed');
  }
}
el('lookup-mode').onclick = () => switchMode('lookup');
el('notice-mode').onclick = () => switchMode('notice');
el('ask-form').onsubmit = (event) => {
  event.preventDefault();
  void run();
};
el('mic').onclick = microphone;
el('listen').onclick = speakResult;
el('local-voice').onchange = stopMic;
el('clear').onclick = () => {
  interrupt();
  awaitingRemark = false;
  drafts.lookup = '';
  drafts.notice = '';
  message.value = '';
  result = null;
  feedback(null);
  render();
  message.focus();
};
el('photo').onclick = () => el('photo-file').click();
el('photo-file').onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  switchMode('notice');
  const id = requestNumber;
  if (!isSupportedPhoto(file)) {
    feedback('ocrError');
    return;
  }
  feedback('ocr');
  try {
    const text = await readPhoto(file, scripts[lang]);
    if (id !== requestNumber) return;
    if (!text) throw new Error('Unreadable');
    message.value = redactNumbers(text).slice(0, message.maxLength);
    await run();
  } catch {
    if (id === requestNumber) feedback('ocrError');
  }
};
message.oninput = () => {
  interrupt();
  feedback(null);
  result = null;
  render();
};
select.onchange = () => {
  interrupt();
  awaitingRemark = false;
  result = null;
  feedback(null);
  render();
};
el('language').onchange = (event) => {
  interrupt();
  lang = event.target.value;
  if (result?.type === 'loading') result = null;
  try {
    localStorage.setItem('kaagaz-saathi.language.v1', lang);
  } catch {
    /* Optional preference. */
  }
  feedback(null);
  translate();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopMic();
    stopAudio();
  }
});
translate();
window.speechSynthesis?.getVoices();
