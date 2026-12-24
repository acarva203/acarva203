import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Read the public language details that the repository's Metrics workflow already produces.
// Only carry validated names, hex colors and percentages into the standalone graphic.
export function languageShares(metrics) {
  const shares = [];
  const entries = metrics.matchAll(/<div class="field language details">([\s\S]*?)<\/small>/g);
  for (const [, entry] of entries) {
    const color = entry.match(/fill="(#[a-f0-9]{6})"/i)?.[1];
    const name = entry.match(/<\/svg>\s*([^<]+)<\/div>/)?.[1].trim();
    const share = Number(entry.match(/<div>([\d.]+)%<\/div>/)?.[1]);
    if (!color || !name || !/^[\w .+#()-]+$/.test(name) || !(share >= 0 && share <= 100))
      throw Error('Unexpected language entry in github-metrics.svg');
    shares.push({ name, color, share });
  }
  const sum = shares.reduce((n, row) => n + row.share, 0);
  if (Math.abs(sum - 100) > 0.1)
    throw Error('Missing or incomplete language breakdown in github-metrics.svg');

  const result = shares.sort((a, b) => b.share - a.share).slice(0, 4);
  if (shares.length > 4)
    result.push({
      name: 'Other',
      color: '#8b949e',
      share: shares.slice(4).reduce((n, r) => n + r.share, 0),
    });
  return result;
}

export function renderLanguages(metrics) {
  const rows = languageShares(metrics);
  const total = rows.reduce((n, r) => n + r.share, 0);
  const pct = (row) => (Math.round(row.share * 10) / 10).toFixed(1) + '%';
  const title = rows.map((row) => row.name + ' ' + pct(row)).join(', ');
  let x = 0;
  const bar = rows.map(({ share, color }, i) => {
    const width = (share / total) * 100;
    const gap = i === rows.length - 1 ? 0 : Math.min(0.24, width / 4);
    const rect =
      '<rect x="' +
      x.toFixed(3) +
      '%" width="' +
      (width - gap).toFixed(3) +
      '%" height="8" fill="' +
      color +
      '"/>';
    x += width;
    return rect;
  });
  const labels = rows.map(
    ({ name, color }, i) =>
      '<g id="language-' +
      i +
      '"><circle cx="5" cy="-4" r="5" fill="' +
      color +
      '"/>' +
      '<text x="15">' +
      name +
      '<tspan dx="5">' +
      pct(rows[i]) +
      '</tspan></text></g>',
  );
  function legend(narrow) {
    const coords = narrow ? [0, 51] : [0, 23, 42, 65, 83];
    return rows
      .map((_, i) => {
        const x = coords[i % coords.length];
        const y = narrow ? 24 + Math.floor(i / 2) * 17 : 30;
        return '<use xlink:href="#language-' + i + '" x="' + x + '%" y="' + y + '"/>';
      })
      .join('');
  }
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100%" height="64" role="img" aria-labelledby="title">',
    '<title id="title">' + title + '</title>',
    '<style>',
    'text { font: 600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; fill: #1f2328 }',
    'tspan { font-weight: 400; fill: #59636e }',
    '@media (prefers-color-scheme:dark) { text { fill:#f0f6fc } tspan { fill:#9fa9b5 } }',
    '.mobile { display:none }',
    '@media (max-width:620px) { .wide { display:none } .mobile { display:inline } }',
    '@media (max-width:300px) { text { font-size:11px } }',
    '</style>',
    '<defs>',
    '<clipPath id="bar"><rect width="100%" height="8" rx="4"/></clipPath>',
    ...labels,
    '</defs>',
    '<g clip-path="url(#bar)">',
    ...bar,
    '</g>',
    '<g class="wide">' + legend(false) + '</g>',
    '<g class="mobile">' + legend(true) + '</g>',
    '</svg>',
    '',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const metrics = await readFile(new URL('../../github-metrics.svg', import.meta.url), 'utf8');
  const output = renderLanguages(metrics);
  await writeFile(new URL('../../languages.svg', import.meta.url), output, 'utf8');
}
