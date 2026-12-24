// Original pixel garden. Geometry and CSS are self-contained in the generated SVG.
export const animation = `.fl-gleam{animation:fl-glint var(--period,3.2s) ease-in-out var(--offset,-1s) infinite alternate}
.fl-blink{animation:fl-nap 4.8s steps(1) infinite}
.fl-snore{animation:fl-rise 3.6s steps(7) infinite}
.fl-snore2{animation-delay:-1.8s}
.fl-lift{animation:fl-lift 3.4s ease-in-out var(--offset) infinite}

@keyframes fl-glint{0%{opacity:.18}80%,100%{opacity:.94}}
@keyframes fl-nap{0%,85%{opacity:1}88%,94%{opacity:0}96%{opacity:1}}
@keyframes fl-rise{0%{opacity:0;transform:translate(0px,0px)}20%{opacity:1}70%{opacity:.8}100%{opacity:0;transform:translate(14px,-16px)}}
@keyframes fl-lift{0%,85%,100%{transform:translateY(0px)}92%{transform:translateY(-1.6px)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
`;

export function E(p, tag, attrs = {}, text) {
  const node = { tag, attrs, text, children: [] };
  if (p) p.children.push(node);
  return node;
}
const grp = (p, x = 0, y = 0, s = 1, a = 0, extra = {}) =>
  E(p, 'g', {
    transform: 'translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')',
    ...extra,
  });
const box = (p, x, y, w, h, fill, a = {}) =>
  E(p, 'rect', { x, y, width: w, height: h, fill, ...a });
const txt = (
  p,
  x,
  y,
  words,
  size,
  fill,
  anchor = 'middle',
  w = 500,
  font = 'ui-monospace,Menlo,monospace',
) =>
  E(
    p,
    'text',
    { x, y, fill, 'text-anchor': anchor, 'font-size': size, 'font-family': font, 'font-weight': w },
    words,
  );
const use = (p, key, x = 0, y = 0, s = 1, a = 0, attrs = {}) =>
  E(p, 'use', {
    'xlink:href': '#' + key,
    transform: 'translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')',
    ...attrs,
  });
const gradient = (defs, id, colors, radial = false) => {
  const grad = E(
    defs,
    radial ? 'radialGradient' : 'linearGradient',
    radial ? { id } : { id, x1: 0, x2: 0, y1: 0, y2: 1 },
  );
  colors.forEach((c, i) => {
    const [col, alpha = 1] = c.split('/');
    E(grad, 'stop', { offset: i / (colors.length - 1), 'stop-color': col, 'stop-opacity': alpha });
  });
  return 'url(#' + id + ')';
};
const seeded = (start) => () => {
  start = (Math.imul(1664525, start) + 1013904223) >>> 0;
  return start / 4294967296;
};
const pick = (r, set) => set[Math.floor(r() * set.length)];
const sin = Math.sin;
const motion = (p, type, r) =>
  E(p, 'g', {
    class: type,
    style: '--offset:' + (-r() * 9).toFixed(3) + 's;--period:' + (2.2 + r() * 3.5).toFixed(3) + 's',
  });
function sprite(parent, x, y, pixels, ink, scale = 1, extra = {}) {
  const g = grp(parent, x, y, scale, 0, extra);
  pixels.forEach((row, j) => {
    for (let i = 0; i < row.length;) {
      const c = row[i];
      let k = i + 1;
      while (k < row.length && row[k] === c) k++;
      if (ink[c]) box(g, i, j, k - i, 1, ink[c]);
      i = k;
    }
  });
  return g;
}
export function drawScene(svg, w, h) {
  const r = seeded(408);
  const defs = E(svg, 'defs');
  const palette = [
    ['#596cce', '#bdf6ff', '#8fbafa'],
    ['#9562d0', '#f8e2ff', '#e2a2f6'],
    ['#d35179', '#ffcfeb', '#ff89b4'],
    ['#d06830', '#fff6a8', '#ffc34a'],
  ];
  const buds = [
    [
      '......hh......',
      '.....hffh.....',
      '.....lffl.....',
      '...hhfyyfhh...',
      '...hffyyffh...',
      '...llffffll...',
      '.....lffl.....',
      '..g...ds...gg.',
      '..sg..ds..gsg.',
      '...sg.ds.gs...',
      '....sgdsgs....',
      '......ds......',
      '......dd......',
    ],
    [
      '.....hh.h.....',
      '....hffffh....',
      '...hlfffflh...',
      '..hffhyyhffh..',
      '..hffyccyffh..',
      '..lffyyyyffl..',
      '...llfhflll...',
      '....lfffl..g..',
      '.gg..lll..gs..',
      '..sgg.ds.gss..',
      '...ssgdsdg....',
      '......ds......',
      '......dd......',
    ],
    [
      '....hh..hh....',
      '...hffhhffh...',
      '...hffffffl...',
      '.hhffhyyhffhh.',
      '.hfffyccyfffh.',
      '.lfffyccyfffl.',
      '..llffyyffll..',
      '...hffllffh...',
      '...lfl..lfl.g.',
      '..g...ds..ggs.',
      '.ggsg.ds.gss..',
      '...ssgdsgs....',
      '......ds......',
    ],
    [
      '....h.h..h....',
      '...hfhhfhfh...',
      '..hhfffffffhh.',
      '.hfllcyyccllh.',
      '.lhfcyyoychfl.',
      'hfffcyoocyfffh',
      'lffflcooclfffl',
      '.llfflccfflll.',
      '..hffhffhffh..',
      '..lfl.ff.lfl..',
      '.g.l..ll..l.gg',
      '.ssgg.ds.ggss.',
      '...ssgdsgss...',
      '......ds......',
    ],
  ];
  palette.forEach(([l, hf, f], i) =>
    sprite(
      defs,
      0,
      0,
      buds[i],
      {
        l,
        h: hf,
        f,
        c: '#ffbb45',
        y: '#fff494',
        o: '#984132',
        d: '#447553',
        s: '#5bb77c',
        g: '#a3df83',
      },
      1,
      { id: 'as-px-b' + i },
    ),
  );
  const px = E(svg, 'g', { 'shape-rendering': 'crispEdges' });
  const sky = gradient(defs, 'as-px-light', ['#292652', '#694581', '#ef8e9e', '#ffda9f']);
  box(px, 0, 0, w, h, '#122d30');
  box(px, 0, 0, w, 108, sky);
  const moon = w * 0.69;
  for (let j = -12; j <= 12; j += 2) {
    let b = 2 * Math.round(Math.sqrt(158 - j * j) / 2);
    box(px, moon - b, 33 + j, b * 2, 2, '#fff4c5');
  }
  for (let i = 0; i < Math.floor(w / 13); i++) {
    const x = Math.floor((r() * w) / 2) * 2,
      y = Math.floor(r() * 36) * 2;
    if (Math.hypot(x - moon, y - 33) < 18) continue;
    const g = motion(grp(px, x, y), 'fl-gleam', r);
    box(g, 0, 0, 2, 2, '#ffe7bf');
    if (i % 7 === 0) {
      box(g, -2, 0, 6, 2, '#fff9c8');
      box(g, 0, -3, 2, 8, '#fff9c8');
    }
  }
  for (let i = 0; i < 14; i++) {
    let x = Math.floor(r() * w * 0.5) * 2,
      y = 37 + Math.floor(r() * 18) * 2,
      b = 28 + r() * 68;
    box(px, x, y, b, 2, '#ffc2bd', { opacity: 0.43 });
    box(px, x + b * 0.23, y - 2, b * 0.45, 2, '#ffc2bd', { opacity: 0.44 });
  }
  for (const [y, c, amp, phase] of [
    [68, '#9e6594', 12, 0],
    [78, '#715a91', 8, 1],
    [87, '#464b73', 9, 2.1],
  ]) {
    for (let x = 0; x < w; x += 4) {
      const yy =
        2 *
        Math.round((y + sin(x * 0.018 + phase) * amp + sin(0.043 * x + phase) * 2 + r() * 1.6) / 2);
      box(px, x, yy, 4, 111 - yy, c);
    }
  }
  const pines = 53;
  for (let i = 0; i < pines; i++) {
    const x = Math.round(r() * w),
      t = 5 + Math.round(r() * 10),
      c = pick(r, ['#203c50', '#30495a', '#303354']);
    for (let j = 0; j < t; j++) {
      let ww = 1 + 2 * Math.floor((j % 5) * 0.33 + j * 0.15);
      box(px, x - ww, 100 - t * 2 + 2 * j, ww * 2, 2, c);
    }
  }
  function blossomTree(x, flip) {
    const g = E(px, 'g', { transform: 'translate(' + x + ' 0) scale(' + flip + ' 1)' });
    const bark = '#35263d';
    box(g, 22, 40, 16, 65, bark);
    box(g, 18, 69, 8, 36, bark);
    box(g, 30, 42, 4, 32, '#784359');
    for (let i = 0; i < 12; i++) {
      box(g, 32 + i * 4, 69 - i * 3, 9, 8, bark);
      box(g, 62 + i * 4, 44 - i * 2, 8, 5, bark);
    }
    for (let i = 0; i < 9; i++) {
      box(g, 13 + i * 4, 39 + i * 3, 8, 6, bark);
    }
    const bunches = [
      [-3, 35, 43],
      [38, 19, 44],
      [70, 17, 34],
      [94, 11, 29],
      [121, 9, 28],
      [142, 4, 14],
      [74, 37, 21],
      [100, 27, 22],
      [117, 33, 11],
      [40, 40, 18],
      [1, 56, 13],
    ];
    function puff(x, y, rad, c) {
      for (let j = -rad; j <= rad; j += 4) {
        const width = Math.round(Math.sqrt(rad * rad - j * j) * 0.53) * 2;
        box(g, x - width, y + j * 0.7, 2 * width, 3, c);
      }
    }
    bunches.forEach(([x, y, s]) => {
      puff(x, y + 5, s + 2, '#66375d');
      puff(x, y, s, '#a54577');
      puff(x - 4, y - 5, s * 0.9, '#da5d88');
      puff(x - 5, y - 9, s * 0.74, '#fa8aa1');
      for (let j = 0; j < 14; j++) {
        const xx = Math.round(x + (r() - 0.5) * s * 1.7),
          yy = Math.round(y + (r() - 0.55) * s);
        const cc = pick(r, ['#ffc9be', '#f884ac', '#d95589', '#f866a6']);
        box(g, xx, yy, 4, 3, cc);
        if (j % 3 === 0) box(g, xx + 1, yy - 2, 2, 7, cc);
      }
    });
    for (let j = 0; j < 26; j++) {
      const x = Math.round(r() * 150),
        y = 31 + Math.round(r() * 60);
      const bit = motion(grp(g, x, y), 'fl-gleam', r);
      box(bit, 0, 0, 4, 2, '#ffafbb');
      box(bit, 2, -2, 2, 2, '#ff95ac');
    }
  }
  blossomTree(-4, 1);
  blossomTree(w + 1, -1);
  for (let i = 0; i < w; i += 4) {
    const yy = Math.round(r() * 3) * 2 + 94;
    box(px, i, yy, 4, 111 - yy, '#225245');
    box(px, i, yy - 2, 4, 3, pick(r, ['#46734e', '#6a9360', '#38715e']));
    box(px, i, yy + 3, 4, 4, '#1e443d');
    if (i % 12 === 0 && r() < 0.54) {
      const c = pick(r, ['#ff92b1', '#ffc34d', '#d3a7ff', '#fce7d5']);
      box(px, i, yy - 8, 2, 7, '#70aa69');
      box(px, i - 2, yy - 10, 6, 4, c);
      box(px, i, yy - 12, 2, 8, c);
      box(px, i, yy - 9, 2, 2, '#fff39a');
    }
  }
  {
    const cat = grp(px, Math.round(w * 0.41 - 29), 68, 2);
    const ink = {
      x: '#3d2c45',
      y: '#e8b682',
      w: '#fff2d2',
      o: '#e9914d',
      p: '#ff9ba2',
      b: '#b76047',
    };
    sprite(
      cat,
      0,
      0,
      [
        '...xx.......xx...................',
        '...xox.....xox...................',
        '...xypxxxxxpyx...................',
        '..xyooyywwwyyx...................',
        '..xwoowwwwwwwxxxxxxx.............',
        '.xwwwwwwwwwwwyyyooooxxx..........',
        '.xwwwwwwwwwwwwwyooowooyxx........',
        '.xwwwwwwpwwwwwwwywwwwooyxx...xxx.',
        '.xwwppwwwwppwwwwwwwwwwwyyx..xoyx.',
        '..xwwwwwwwwwwwwwywwwwwwyyxxxyoox.',
        '...xwwwwwwwwwwwwywwwwwwyyyyoobx..',
        '....xyyyyyywwwwwwywwwwyybbbbxx...',
        '...xwwwwwxwwwwwwxxwwwwyyyyxx.....',
        '...xxxxxxxxxxxxxxxxxxxxxxx.......',
      ],
      ink,
    );
    const eyes = E(cat, 'g', { class: 'fl-blink' });
    box(eyes, 4, 7, 2, 1, ink.x);
    box(eyes, 10, 7, 2, 1, ink.x);
    for (let j = 0; j < 2; j++)
      sprite(cat, 14, 0, ['xxxx', '..x.', '.x..', 'xxxx'], { x: '#fff1ba' }, 0.85, {
        class: 'fl-snore' + (j ? ' fl-snore2' : ''),
      });
  }
  box(px, 0, 104, w, 5, '#1b4037');
  box(px, 0, 108, w, 2, '#427157');
  box(px, 0, 110, w, h - 110, '#102729');
  return px;
}

export { grp, box, txt, use };
