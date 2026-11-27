import { guides, handoffs, prompts, services } from './catalog.mjs';
import { localize } from './copy.mjs';

// Confirm the interpreted action in the user's language. Each phrase also has
// a bundled recording, so confirming never requires a local synthesis voice.
export function confirmationSummaries(lang) {
  const entries = {};
  for (const [id, service] of Object.entries(services)) entries[id] = service.title[lang];
  for (const [id, guide] of Object.entries(guides)) entries[id] = guide.steps[0].title[lang];
  for (const [id, help] of Object.entries(handoffs)) entries[id] = help.title[lang];
  entries.service = localize('unsupported', lang);
  for (const [key, label] of Object.entries({ done: 'finish', repeat: 'listen', deadline: 'deadline', resume: 'saved', followUp: 'followUp' })) {
    entries[key] = localize(label, lang);
  }
  return entries;
}

export function spokenChoice(question, text) {
  if (!prompts[question]) return null;
  const normalize = (s) => s.normalize('NFKC').toLowerCase().replace(/[’‘]/gu, "'").replace(/[\p{P}\s]+$/gu, '').trim();
  for (const [choice, labels] of Object.entries(prompts[question].choices)) {
    if (Object.values(labels).some((label) => normalize(label) === normalize(text))) return choice;
  }
  return null;
}
