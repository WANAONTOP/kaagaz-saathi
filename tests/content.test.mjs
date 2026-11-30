import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { guides, sources, contentMeta } from '../dist/catalog.mjs';
import { contentMeta as generatedMeta } from '../dist/content.mjs';

const curated = JSON.parse(readFileSync(new URL('../content/guidance.json', import.meta.url), 'utf8'));

test('the shipped module is generated from the curated JSON, with no drift', () => {
  assert.deepEqual(sources, curated.sources);
  assert.deepEqual(guides, curated.guides);
  assert.deepEqual(generatedMeta, { schema: curated.schema, lastVerified: curated.lastVerified });
  assert.match(contentMeta.lastVerified, /^\d{4}-\d{2}-\d{2}$/u);
});

test('every instruction carries an official government URL and a verification state', () => {
  for (const [id, source] of Object.entries(curated.sources)) {
    assert.match(source.url, /^https:\/\/[^/]+\.gov\.in\//u, id);
    assert.match(source.lastVerified, /^\d{4}-\d{2}-\d{2}$/u, id);
    assert.equal(typeof source.todo, 'boolean', id);
    if (source.todo) assert.ok(source.note, id + ' explains what is still to check');
  }
  for (const [id, guide] of Object.entries(guides)) {
    for (const [index, item] of guide.steps.entries()) {
      assert.ok(sources[item.source], id + ' step ' + index + ' has a known source');
      assert.ok(item.title.en && item.instructions.en, id + ' step ' + index);
    }
  }
});

test('every source records what was confirmed, and no link is presented as verified without a note', () => {
  for (const [id, source] of Object.entries(curated.sources)) {
    assert.ok(source.note && source.note.length > 20, id + ' says what was confirmed');
    if (source.todo) assert.match(source.note, /confirm|check/i, id + ' says what is still open');
  }
  // Sources were confirmed against the live pages on 2026-11-30; anything a
  // human still has to check comes back as a TODO instead of a silent guess.
  const open = Object.entries(curated.sources).filter(([, source]) => source.todo).map(([id]) => id);
  assert.deepEqual(open, []);
});
