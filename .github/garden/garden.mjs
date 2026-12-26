import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { E, grp, box, txt, use, animation, drawScene } from './art.mjs';
import { flowerFor, flowers } from './flowers.mjs';

const MS = 86_400_000;
const dateKey = (ms) => new Date(ms).toISOString().slice(0, 10);
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

const query = [
  'query PixelGarden($from:DateTime!, $to:DateTime!) {',
  '  user(login:"acarva203") { contributionsCollection(from:$from, to:$to) {',
  '    contributionCalendar { weeks { contributionDays { date contributionCount } } }',
  '  } }',
  '}',
].join('\n');

// Request only aggregate daily counts. Never put repository names or commit details into the image.
export async function loadDays(token, now = new Date(), request = globalThis.fetch) {
  if (!token) throw new Error('Missing GITHUB_TOKEN.');
  const from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).toISOString();
  const variables = { from, to: now.toISOString() };
  const response = await request('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      'User-Agent': 'acarva203-pixel-garden',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(25_000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error('GitHub returned HTTP ' + response.status);
  const body = await response.json();
  const weeks = body.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (body.errors?.length || !Array.isArray(weeks)) throw new Error('GitHub calendar unavailable.');
  const days = new Map();
  const startKey = from.slice(0, 10);
  const endKey = dateKey(now);
  for (const { contributionDays } of weeks) {
    for (const { date, contributionCount: count } of contributionDays) {
      if (date < startKey || date > endKey) continue;
      if (days.has(date) || !Number.isSafeInteger(count) || count < 0)
        throw new Error('Invalid daily count.');
      days.set(date, count);
    }
  }
  // An incomplete response should never replace yesterday's garden.
  for (let t = Date.parse(from); t <= now.getTime(); t += MS) {
    if (!days.has(dateKey(t))) throw new Error('Missing calendar day ' + dateKey(t));
  }
  return days;
}

const escape = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
function serialize({ tag, attrs, children, text }) {
  let s = '<' + tag;
  for (const [key, value] of Object.entries(attrs)) {
    s += ' ' + key + '="' + escape(typeof value === 'number' ? +value.toFixed(3) : value) + '"';
  }
  if (!children.length && text === undefined) return s + '/>';
  return (
    s +
    '>' +
    escape(text ?? '') +
    children.map(serialize).join('') +
    '</' +
    tag +
    '>' +
    (tag === 'g' ? '\n' : '')
  );
}

export function render(days, now = new Date()) {
  const year = now.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const offset = new Date(start).getUTCDay();
  // Accommodates a leap year beginning on Saturday (54 partial/full weeks).
  const cols = Math.ceil(((end - start) / MS + offset) / 7);
  const w = 64 + cols * 16,
    h = 340;
  const svg = E(null, 'svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    'xmlns:xlink': 'http://www.w3.org/1999/xlink',
    viewBox: '0 0 ' + w + ' ' + h,
    width: w,
    height: h,
    role: 'img',
    'aria-labelledby': 'title description',
  });
  const title = E(svg, 'title', { id: 'title' });
  E(
    svg,
    'desc',
    { id: 'description' },
    'A cat sleeps under cherry trees. Daily GitHub contributions by flower. ' +
      flowers.map(({ name, range }) => name + ' ' + range).join(', ') +
      '.',
  );
  E(svg, 'style', {}, animation);
  const scene = drawScene(svg, w, h);
  const x0 = 44,
    y0 = 144;
  let active = 0,
    total = 0;
  for (let ms = start, cell = offset; ms < end; ms += MS, cell++) {
    const d = new Date(ms),
      key = dateKey(ms);
    const col = Math.floor(cell / 7);
    const x = x0 + col * 16,
      y = y0 + (cell % 7) * 16;
    if (d.getUTCDate() === 1) txt(svg, x, y0 - 10, months[d.getUTCMonth()], 16, '#e5ead3', 'start');
    // Reserve the whole year so passing midnight without a contribution is a no-op.
    const n = ms > now.getTime() ? 0 : days.get(key);
    if (!Number.isSafeInteger(n) || n < 0) throw new Error('No valid count for ' + key);
    total += n;
    const g = grp(scene, x, y, 1, 0, { id: 'day-' + key });
    const flower = flowerFor(n);
    E(
      g,
      'title',
      {},
      flower
        ? key + ' · ' + n + (n === 1 ? ' contribution' : ' contributions') + ' · ' + flower.name
        : key,
    );
    box(g, 0, 0, 14, 14, n ? '#25483f' : '#1d3d38', { rx: 2 });
    if (flower) {
      active++;
      const parent =
        n >= 10
          ? E(g, 'g', { class: 'fl-lift', style: '--offset:-' + ((cell * 7) % 34) / 10 + 's' })
          : g;
      use(parent, flower.id);
    } else if ((cell * 47) % 101 < 34) {
      for (const [cx, cy] of [
        [4, 6],
        [6, 8],
        [8, 5],
      ])
        box(g, cx, cy, 2, 2, '#33604e');
    } else {
      box(g, 6, 6, 2, 2, '#315748');
    }
  }
  ['M', 'W', 'F'].forEach((day, i) => txt(svg, x0 - 16, y0 + 28 + 32 * i, day, 15, '#a3c0ad'));
  const totals = total + (total === 1 ? ' contribution in ' : ' contributions in ') + year;
  const blooms = active + (active === 1 ? ' day in bloom' : ' days in bloom');
  title.text = totals + ' · ' + blooms;
  const face = 'system-ui, sans-serif';
  txt(svg, 24, 291, totals, 17, '#f3f7e9', 'start', 600, face);
  txt(svg, 24, 316, blooms, 16, '#c1ddce', 'start', 500, face);
  const spacing = (w - 282) / flowers.length;
  flowers.forEach(({ id, name, range }, i) => {
    const x = Math.round(264 + (i + 0.5) * spacing);
    const item = E(svg, 'g', { id: 'key-' + id });
    E(
      item,
      'title',
      {},
      name + ' · ' + range + (range === '1' ? ' contribution' : ' contributions'),
    );
    use(item, id, x - 14, 271, 2);
    txt(item, x, 321, range, 16, '#e2efde');
  });
  return serialize(svg) + '\n';
}

export async function generate(
  target,
  now = new Date(),
  request = globalThis.fetch,
  token = process.env.GITHUB_TOKEN,
) {
  const days = await loadDays(token, now, request);
  const svg = render(days, now);
  const previous = await readFile(target, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  });
  if (previous === svg) return false;
  await writeFile(target, svg, 'utf8');
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const changed = await generate(new URL('../../pixel-garden.svg', import.meta.url));
  console.log(changed ? 'Updated pixel-garden.svg' : 'Garden is current.');
}
