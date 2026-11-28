import { canListenLocally, LocalEnglishRecognition } from './local-speech.mjs';
import { isSupportedPhoto, readPhoto } from './photo.mjs';
import { redactNumbers } from './privacy.mjs';
import { label, locales, scripts } from './live-copy.mjs';
import { sourceLinks, sourceFor, matchRecords, noticeEvidence } from './paperwork.mjs';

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
  if (utterance) {
    stopAudio();
    return;
  }
  stopMic();
  const engine = window.speechSynthesis;
  const code = spokenLang || lang;
  const voice = engine?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(code));
  if (!voice || !spoken || !window.SpeechSynthesisUtterance) {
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
  if (result.type === 'notice') {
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
    result = { type: 'notice', groups: noticeEvidence(text) };
    render();
  } else {
    if (!text && select.value === 'auto') {
      feedback('need');
      message.focus();
      return;
    }
    const source = select.value === 'auto' ? sourceFor(text) : select.value;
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
    const fail = () => {
      if (listener === active) {
        stopMic();
        feedback('micFailed');
      }
    };
    active.onerror = fail;
    active.onend = fail;
    active.onstart = () => {
      if (listener !== active) return;
      clearTimeout(micTimer);
      micTimer = setTimeout(fail, 30000);
      el('mic-state').textContent = t('listening');
    };
    active.onresult = (event) => {
      if (listener !== active) return;
      const heard = Array.from(event.results, (r) => r[0]?.transcript || '')
        .join(' ')
        .trim();
      if (!heard) {
        fail();
        return;
      }
      stopMic();
      message.value = redactNumbers(heard).slice(0, message.maxLength);
      void run(true);
    };
    micTimer = setTimeout(fail, local ? 90000 : 16000);
    el('mic-state').textContent = t('preparing');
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
