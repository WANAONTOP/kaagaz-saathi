import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { caseDetails, guides, handoffs, prompts } from '../dist/catalog.mjs';
import { localize } from '../dist/copy.mjs';
import { questions } from '../dist/guidance.mjs';
import { confirmationSummaries } from '../dist/voice.mjs';

const cliModule = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
const importUrl = cliModule
  ? pathToFileURL(resolve(cliModule)).href
  : '@echogarden/espeak-ng-emscripten';
const { default: loadEngine } = await import(importUrl);
const module = await loadEngine();
const engine = new module.eSpeakNGWorker();
engine.rate = 151;
const voices = {
  en: ['English (Great Britain)', 'en-gb'],
  hi: ['Hindi', 'hi'],
  ta: ['Tamil', 'ta'],
  bn: ['Bengali', 'bn']
};

const onlyMissing = process.argv.includes('--missing');

function encode(text, destination) {
  if (onlyMissing && existsSync(destination)) return;
  const frames = [];
  engine.synthesize(text, (samples) => {
    if (samples.length) frames.push(Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength));
    return false;
  });
  if (!frames.length) throw new Error('No audio produced for ' + destination);
  const output = spawnSync('ffmpeg', [
    '-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(engine.samplerate),
    '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', destination
  ], { input: Buffer.concat(frames), windowsHide: true });
  if (output.error || output.status !== 0) throw new Error(output.error?.message ?? output.stderr.toString());
}

for (const [locale, voice] of Object.entries(voices)) {
  if (engine.set_voice(...voice) !== 0) throw new Error('Speech voice unavailable for ' + locale);
  const folder = fileURLToPath(new URL('../dist/audio/' + locale + '/', import.meta.url));
  mkdirSync(folder, { recursive: true });
  const clips = {
    complete: localize('doneText', locale),
    deadline: localize('deadline', locale)
  };
  for (const key of ['voiceIntro', 'voiceRetry', 'voiceYesNo', 'voiceStepHint', 'followUp',
    'unclearFallback', 'stuckPrompt']) clips[key] = localize(key, locale);
  clips.unclear = localize('unclearFallback', locale);
  for (const status of ['defective', 'rejected', 'unknown']) {
    const shown = status === 'unknown' ? prompts.scholarshipStatus.choices.unknown[locale]
      : status.charAt(0).toUpperCase() + status.slice(1);
    clips['confirm-status-' + status] = localize('confirmStatus', locale, { status: shown }) + ' ' +
      localize('confirmStatusHint', locale);
  }
  for (const [key, summary] of Object.entries(confirmationSummaries(locale))) {
    clips['confirm-' + key] = localize('confirmVoice', locale, { summary });
  }
  for (const [id, prompt] of Object.entries(prompts)) {
    clips['question-' + id] = prompt.text[locale] + ' ' +
      questions[id].map((choice) => prompt.choices[choice][locale]).join('. ');
  }
  for (const [id, topic] of Object.entries(handoffs)) {
    clips['help-' + id] = topic.title[locale] + '. ' + topic.detail[locale];
  }
  for (const [guideId, guide] of Object.entries(guides)) {
    guide.steps.forEach((step, index) => {
      const key = guideId + '-' + index;
      clips[key] = step.title[locale] + '. ' + step.instructions[locale];
      for (const [detail, info] of Object.entries(caseDetails)) {
        if (info.guideId === guideId) clips[key + '-' + detail] = info.description[locale] + ' ' + clips[key];
      }
    });
  }
  const selected = Object.entries(clips).filter(([name]) => !process.argv[3] || name === process.argv[3]);
  if (!selected.length) throw new Error('Unknown clip name');
  for (const [name, text] of selected) encode(text, resolve(folder, name + '.mp3'));
  console.log(locale + ': ' + selected.length + ' audio clips');
}

module.destroy(engine);
