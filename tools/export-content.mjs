// One-off helper: lift the authored guide data out of catalog.mjs into the
// curated JSON file. tools/build-content.mjs is the generator that ships.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { guides, sources } from '../dist/catalog.mjs';

const verified = '2026-11-30';
const todo = { nsp: true, bihar: true, onorc: true };
const note = {
  nsp: 'Confirm the exact FAQ question number and the on-screen menu labels before launch.',
  bihar: 'Confirm the current document list and eligibility conditions on the form.',
  onorc: 'Confirm the FAQ entry that covers using a card in another state.'
};

const out = {
  schema: 'kaagaz-saathi/guidance@1',
  lastVerified: verified,
  sources: Object.fromEntries(Object.entries(sources).map(([id, source]) => [id, {
    title: source.title,
    url: source.url,
    lastVerified: verified,
    todo: Boolean(todo[id]),
    note: note[id]
  }])),
  guides: Object.fromEntries(Object.entries(guides).map(([id, guide]) => [id, {
    topic: guide.topic,
    summary: guide.summary,
    steps: guide.steps.map((item) => ({
      title: item.title,
      instructions: item.instructions,
      source: item.source
    }))
  }]))
};
writeFileSync(fileURLToPath(new URL('../content/guidance.json', import.meta.url)), JSON.stringify(out, null, 2) + '\n');
console.log('wrote content/guidance.json');
