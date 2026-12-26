import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate, loadDays, render } from './garden.mjs';
import { flowers, flowerFor } from './flowers.mjs';
import { languageShares, renderLanguages } from './languages.mjs';

const now = new Date('2026-01-02T12:00:00Z');

test('language bar ranks the four largest languages and groups the rest', () => {
  const entries = [
    ['Python', 20],
    ['CSS', 3],
    ['TypeScript', 49],
    ['HTML', 10],
    ['Swift', 4],
    ['JavaScript', 14],
  ];
  const metrics = entries
    .map(
      ([name, share]) =>
        '<div class="field language details"><div class="field"><svg><path fill="#3178c6"/></svg> ' +
        name +
        '</div><small><div>1 MB</div><div>' +
        share +
        '%</div></small></div>',
    )
    .join('');
  assert.deepEqual(
    languageShares(metrics).map((r) => [r.name, r.share]),
    [
      ['TypeScript', 49],
      ['Python', 20],
      ['JavaScript', 14],
      ['HTML', 10],
      ['Other', 7],
    ],
  );
  assert.match(renderLanguages(metrics), /Other 7.0%/);
  assert.throws(() => renderLanguages(''));
  assert.throws(() => renderLanguages(metrics.replace('49%', '9%')));
  assert.throws(() => renderLanguages(metrics.replace('Swift', '&bogus;')));
});

test('the checked-in Metrics output can provide the language strip', async () => {
  const metrics = await readFile(new URL('../../github-metrics.svg', import.meta.url), 'utf8');
  const svg = renderLanguages(metrics);
  assert.match(svg, /<title id="title">.+%/);
  assert.doesNotMatch(svg, /NaN|undefined|<script|foreignObject/);
});
const fake =
  (counts, year = 2026) =>
  async (url, init) => {
    assert.equal(url, 'https://api.github.com/graphql');
    const body = JSON.parse(init.body);
    assert.equal(body.variables.from, year + '-01-01T00:00:00.000Z');
    assert.equal(init.method, 'POST');
    assert.equal(body.query.includes('contributionDays { date contributionCount }'), true);
    const contributionDays = counts.map((contributionCount, i) => ({
      date: new Date(Date.UTC(year, 0, i + 1)).toISOString().slice(0, 10),
      contributionCount,
    }));
    const weeks = [{ contributionDays }];
    return {
      ok: true,
      json: async () => ({
        data: { user: { contributionsCollection: { contributionCalendar: { weeks } } } },
      }),
    };
  };
const sample = async (counts, when = now) =>
  render(await loadDays('fixture', when, fake(counts, when.getUTCFullYear())), when);

test('a new active day adds one flower, additional contributions change the daily count', async () => {
  const once = await sample([1, 0]);
  const twice = await sample([1, 1]);
  const more = await sample([1, 2]);
  assert.match(once, /1 contribution in 2026 · 1 day in bloom/);
  assert.match(twice, /2 contributions in 2026 · 2 days in bloom/);
  assert.match(more, /3 contributions in 2026 · 2 days in bloom/);
  assert.notEqual(once, twice);
  assert.notEqual(twice, more);
  assert.notEqual(await sample([1, 2]), await sample([1, 3]));
  assert.equal(await sample([1, 0]), await sample([1, 0, 0], new Date('2026-01-03T08:20:00Z')));
});

test('daily counts select the right species at every boundary', () => {
  assert.equal(flowerFor(0), undefined);
  const ranges = [
    [1, 1, 'Bluebell'],
    [2, 3, 'Lavender'],
    [4, 6, 'Daisy'],
    [7, 9, 'Tulip'],
    [10, 14, 'Poppy'],
    [15, 24, 'Sunflower'],
    [25, 49, 'Lotus'],
    [50, 999, 'Moonflower'],
  ];
  for (const [start, end, name] of ranges) {
    assert.equal(flowerFor(start).name, name);
    assert.equal(flowerFor(end).name, name);
  }
});

test('all eight flowers fit inside a day and use distinct silhouettes', () => {
  assert.equal(new Set(flowers.map((f) => f.id)).size, 8);
  const shapes = new Set();
  for (const { pixels, ink } of flowers) {
    assert.equal(pixels.length, 14);
    for (const row of pixels) {
      assert.equal(row.length, 14);
      for (const c of row) if (c !== '.') assert.match(ink[c], /^#[a-f0-9]{6}$/i);
    }
    shapes.add(pixels.join('').replace(/[^.]/g, '*'));
  }
  assert.equal(shapes.size, 8);
});

test('flowers in the calendar match the legend and README description', async () => {
  const now = new Date('2026-01-09T08:00Z');
  const art = await sample([0, 1, 2, 4, 7, 10, 15, 25, 50], now);
  const readme = await readFile(new URL('../../ReadMe.md', import.meta.url), 'utf8');
  const labels = ['1', '2–3', '4–6', '7–9', '10–14', '15–24', '25–49', '50+'];
  const cells = art.split('id="day-2026-01-');
  assert.ok(!cells[1].includes('xlink:href="#bloom-'));
  flowers.forEach(({ name, id, range }, i) => {
    assert.equal(range, labels[i]);
    assert.ok(readme.includes('(' + range + ')'));
    assert.ok(cells[i + 2].includes(' · ' + name + '</title>'));
    assert.ok(cells[i + 2].includes('xlink:href="#' + id + '"'));
    assert.equal(art.split('xlink:href="#' + id + '"').length - 1, 2);
    assert.ok(art.includes('>' + range + '</text>'));
  });
});

test('year rollover, leap day and the last week all fit', async () => {
  for (const [year, length] of [
    [2026, 365],
    [2027, 365],
    [2028, 366],
  ]) {
    const counts = Array(length).fill(0);
    counts[length - 1] = 3;
    const image = await sample(counts, new Date(year + '-12-31T23:59:00Z'));
    assert.equal(image.match(/id="day-/g).length, length);
    assert.ok(image.includes('day-' + year + '-12-31'));
    assert.equal(image.includes('day-' + year + '-02-29'), length === 366);
    assert.ok(image.includes('3 contributions in ' + year + ' · 1 day in bloom'));
    assert.doesNotMatch(image, /NaN|Infinity|<script|foreignObject/);
  }
});

test('only a changed image is written and failed refreshes keep the previous SVG', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'pixel-garden-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = join(folder, 'garden.svg');
  await writeFile(file, 'initial');
  const update = (request) => generate(file, now, request, 'fixture');
  assert.equal(await update(fake([1, 1])), true);
  assert.equal(await update(fake([1, 1])), false);
  assert.equal(await update(fake([1, 3])), true);
  const last = await readFile(file, 'utf8');
  for (const api of [
    fake([0]),
    fake([1, -5]),
    fake([1, 1.2]),
    async () => ({ ok: false, status: 403 }),
    async () => ({ ok: true, json: async () => ({ errors: [{ message: 'error' }] }) }),
  ]) {
    await assert.rejects(update(api));
    assert.equal(await readFile(file, 'utf8'), last);
  }
});
