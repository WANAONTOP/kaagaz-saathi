import { parse } from 'node-html-parser';
import { get } from 'node:https';
import { rootCertificates } from 'node:tls';
import { readFileSync } from 'node:fs';

export const sources = Object.freeze({
  scholarships: 'https://scholarships.gov.in/All-Scholarships',
  ration: 'https://nfsa.gov.in/portal/ration_card_state_portals_aa',
  benefits: 'https://www.india.gov.in/category/benefits-social-development',
  identity: 'https://www.india.gov.in/category/citizenship-visa-passports',
  states: 'https://igod.gov.in/sg/states',
});

const ttl = 300_000;
const cache = new Map();
const pending = new Map();
// IGOD omits intermediates on some connections. Supply the public, ISRG-signed
// chain for this single host. Normal root validation and hostname checks stay on.
const igodCAs = [
  ...rootCertificates,
  readFileSync(new URL('./igod-intermediates.crt', import.meta.url), 'utf8'),
];
const clean = (node) => (node?.textContent ?? '').replace(/\s+/gu, ' ').trim();

function officialLink(raw, base) {
  if (!raw) return null;
  try {
    const url = new URL(raw, base);
    return url.protocol === 'https:' &&
      /\.(?:gov|nic)\.in$/i.test(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function parseDirectory(source, html) {
  const base = sources[source];
  const doc = parse(html, { blockTextElements: { script: false, style: false, pre: true } });
  const rows = [];
  if (source === 'scholarships') {
    for (const card of doc.querySelectorAll('.col-md-10')) {
      const title = clean(card.querySelector('h6'));
      const details = card
        .querySelectorAll('span')
        .map(clean)
        .filter(
          (line) => line.length < 180 && /application|verification|scheme\s+(?:open|closed)/iu.test(line),
        );
      if (!title || !details.length) continue;
      const document = card
        .querySelectorAll('a[href]')
        .find((a) => /specifications|guidelines/iu.test(clean(a)));
      rows.push({ title, details, url: officialLink(document?.getAttribute('href'), base) ?? base });
    }
  } else if (source === 'ration') {
    for (const link of doc.querySelectorAll('.box-body table td a[href]')) {
      const title = clean(link);
      if (!title || title.length > 70) continue;
      rows.push({ title, details: [], url: officialLink(link.getAttribute('href'), base) ?? base });
    }
  } else if (source === 'states') {
    for (const link of doc.querySelectorAll('a[href]')) {
      const url = officialLink(link.getAttribute('href'), base);
      if (url && /^https:\/\/igod\.gov\.in\/sg\/[A-Z]{2}\/categories\/?$/u.test(url)) {
        rows.push({ title: clean(link), details: [], url });
      }
    }
  } else {
    for (const link of doc.querySelectorAll('a[href]')) {
      const href = link.getAttribute('href');
      if (!href.startsWith('/services/details/')) continue;
      const title = link.getAttribute('title') || clean(link.querySelector('p[title]'));
      if (title) rows.push({ title, details: [], url: officialLink(href, base) });
    }
  }
  const unique = new Map();
  for (const row of rows) {
    if (row.title && row.url && !unique.has(row.title)) unique.set(row.title, row);
  }
  if (!unique.size) throw new Error('The source returned no recognizable records');
  return [...unique.values()];
}

async function readDirectory(source) {
  const result = await new Promise((resolve, reject) => {
    get(
      sources[source],
      {
        signal: AbortSignal.timeout(10000),
        ...(source === 'states' ? { ca: igodCAs } : {}),
        headers: { Accept: 'text/html', 'User-Agent': 'KaagazSaathi/1.0 public-service-directory' },
      },
      resolve,
    ).on('error', reject);
  });
  if (result.statusCode !== 200 || !result.headers['content-type']?.includes('text/html')) {
    result.destroy();
    throw new Error('Source unavailable');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of result) {
    length += chunk.length;
    if (length > 4_000_000) throw new Error('Source too large');
    chunks.push(chunk);
  }
  const records = parseDirectory(source, Buffer.concat(chunks).toString('utf8'));
  const data = { source, url: sources[source], fetchedAt: new Date().toISOString(), records };
  cache.set(source, data);
  return data;
}

export async function directory(request, response) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  const send = (status, data) => {
    response.statusCode = status;
    response.end(JSON.stringify(data));
  };
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return send(405, { error: 'method' });
  }
  const params = new URL(request.url, 'http://localhost').searchParams;
  const source = params.get('source');
  if (!Object.hasOwn(sources, source) || [...params.keys()].some((key) => key !== 'source'))
    return send(400, { error: 'source' });
  try {
    let data = cache.get(source);
    if (!data || Date.now() - Date.parse(data.fetchedAt) >= ttl) {
      if (!pending.has(source))
        pending.set(
          source,
          readDirectory(source).finally(() => pending.delete(source)),
        );
      data = await pending.get(source);
    }
    return send(200, data);
  } catch {
    return send(503, { source, url: sources[source], error: 'source_unavailable' });
  }
}
