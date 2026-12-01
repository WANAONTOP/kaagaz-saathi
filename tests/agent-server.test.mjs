import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { agentHandler, answerQuestion } from '../server/agent.mjs';

const question = { text: 'What does defective mean?', lang: 'en' };

test('without a key the local engine answers and no model is called', async () => {
  let calls = 0;
  const result = await answerQuestion(question, {
    env: {},
    fetchImpl: () => { calls += 1; throw new Error('the model must not be called without a key'); }
  });
  assert.equal(calls, 0);
  assert.equal(result.via, 'local');
  assert.equal(result.kind, 'status');
  assert.match(result.source.url, /scholarships\.gov\.in/u);
  assert.match(result.source.lastVerified, /^\d{4}-\d{2}-\d{2}$/u);
});

test('with a key the model rewords the answer inside the curated content and cites a real source', async () => {
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({ url, options, body: JSON.parse(options.body) });
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({
          answer: 'Defective is the portal status that means your application came back for a correction. Open the remark on the official portal and tell me what it asks to change.',
          sourceId: 'nsp'
        }) } }]
      })
    };
  };
  const result = await answerQuestion(question, { env: { KAAGAZ_LLM_KEY: 'test-key' }, fetchImpl });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer test-key');
  assert.equal(requests[0].body.messages[0].role, 'system');
  assert.match(requests[0].body.messages[0].content, /CONTEXT:/u);
  assert.match(requests[0].body.messages[0].content, /scholarships\.gov\.in/u);
  assert.equal(result.via, 'llm');
  assert.match(result.answer, /^Defective is the portal status/u);
  assert.equal(result.source.url, 'https://scholarships.gov.in/public/FAQ/NSP_FAQsORApplicationUsermanul_V2.2.pdf');
});

test('a custom endpoint and model are used when they are configured', async () => {
  const seen = [];
  const fetchImpl = async (url, options) => {
    seen.push({ url, model: JSON.parse(options.body).model });
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
      answer: 'The verified content does not list documents for a correction. Read the remark on the portal.',
      sourceId: 'nsp'
    }) } }] }) };
  };
  await answerQuestion(question, {
    env: { KAAGAZ_LLM_KEY: 'k', KAAGAZ_LLM_URL: 'https://llm.example.test/v1/chat/completions', KAAGAZ_LLM_MODEL: 'small-model' },
    fetchImpl
  });
  assert.deepEqual(seen, [{ url: 'https://llm.example.test/v1/chat/completions', model: 'small-model' }]);
});

test('an invented date, amount or unknown source falls back to the local answer', async () => {
  const replies = [
    { answer: 'The deadline is 15 March 2027, so apply soon.', sourceId: 'nsp' },
    { answer: 'You will receive ₹5000 for this scholarship.', sourceId: 'nsp' },
    { answer: 'Open the portal and read the correction remark before you change anything.', sourceId: 'made-up' }
  ];
  for (const reply of replies) {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(reply) } }] }) };
    };
    const result = await answerQuestion(question, { env: { KAAGAZ_LLM_KEY: 'k' }, fetchImpl });
    assert.equal(calls, 1);
    assert.equal(result.via, 'local-fallback', reply.answer);
    assert.doesNotMatch(result.answer, /₹|2027/u);
    assert.match(result.source.url, /scholarships\.gov\.in/u);
  }
});

test('a network failure or a malformed reply still returns the local answer', async () => {
  const broken = [
    async () => { throw new Error('offline'); },
    async () => ({ ok: false, json: async () => ({}) }),
    async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'not json at all' } }] }) })
  ];
  for (const fetchImpl of broken) {
    const result = await answerQuestion(question, { env: { KAAGAZ_LLM_KEY: 'k' }, fetchImpl });
    assert.equal(result.via, 'local-fallback');
    assert.equal(result.kind, 'status');
    assert.ok(result.answer.length > 40);
  }
});

test('POST /api/agent answers without any key, and rejects what it cannot read', async () => {
  const server = createServer((request, response) => agentHandler(request, response));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const ok = await fetch(base + '/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'मेरी छात्रवृत्ति की आखिरी तारीख कब है?', lang: 'hi', history: [] })
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('cache-control'), 'no-store');
    const body = await ok.json();
    assert.equal(body.topic, 'scholarship');
    assert.equal(body.kind, 'deadline');
    assert.match(body.answer, /[\u0900-\u097f]/u);
    assert.equal(body.source.lastVerified, '2026-11-30');

    const method = await fetch(base + '/api/agent');
    assert.equal(method.status, 405);

    const badJson = await fetch(base + '/api/agent', { method: 'POST', body: '{' });
    assert.equal(badJson.status, 400);

    const noText = await fetch(base + '/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ', lang: 'en' })
    });
    assert.equal(noText.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
