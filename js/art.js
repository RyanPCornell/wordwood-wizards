/* All game art, hand-built SVG: chunky ink outlines, soft gradient shading and white shine.
   Art.svg(name)        icons + scenery (each knows its own viewBox)
   Art.wizard(look, pose)  the customizable player wizard
   Art.creature(id, opts)  creatures (opts.boss + opts.acc for boss versions) */
(function () {
  const INK = '#2a0c5c';
  let defs = [], gid = 0;

  /* ---------- color helpers ---------- */
  const hex = c => { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16)); };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
  const L = (c, t = .4) => mix(c, '#ffffff', t);
  const D = (c, t = .3) => mix(c, INK, t);

  /* ---------- gradient factories (unique ids per drawing) ---------- */
  function rg(c, cx = .36, cy = .3, r = .8) {
    const id = 'ww' + (++gid);
    defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${L(c, .5)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${D(c, .3)}"/></radialGradient>`);
    return `url(#${id})`;
  }
  function lg(c, x2 = 0, y2 = 1) {
    const id = 'ww' + (++gid);
    defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${L(c, .38)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${D(c, .25)}"/></linearGradient>`);
    return `url(#${id})`;
  }
  function stops(list, x2 = 0, y2 = 1) {
    const id = 'ww' + (++gid);
    defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${list.map((c, i) => `<stop offset="${i / (list.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
    return `url(#${id})`;
  }
  function glow(c, o = .8) {
    const id = 'ww' + (++gid);
    defs.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset=".45" stop-color="${c}" stop-opacity="${o * .45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`);
    return `url(#${id})`;
  }

  /* ---------- drawing helpers ---------- */
  const eye = (x, y, r = 5, ry) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry || r * 1.18}" fill="${INK}" stroke="none"/><circle cx="${x + r * .32}" cy="${y - r * .42}" r="${r * .42}" fill="#fff" stroke="none"/><circle cx="${x - r * .35}" cy="${y + r * .4}" r="${r * .18}" fill="#fff" stroke="none"/>`;
  const cheek = (x, y, r = 5) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .6}" fill="#ff6f9f" stroke="none" opacity=".55"/>`;
  const shine = (d, w = 3.4, o = .8) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round"/>`;
  const smile = (x, y, w = 5) => `<path d="M${x - w} ${y} q${w} ${w * .9} ${w * 2} 0" fill="none" stroke-width="3"/>`;
  const ol = (d, c, w = 6) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 6}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  // a soft silhouette made of circles: one clean outline, no inner lines
  const blob = (circles, fill, w = 3.5) => circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + w / 2}" fill="${INK}" stroke="none"/>`).join('') +
    circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - w / 2}" fill="${fill}" stroke="none"/>`).join('');
  function starPath(cx, cy, R, r, n = 5, rot = -90) {
    let d = '';
    for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r : R, a = (rot + i * 180 / n) * Math.PI / 180; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); }
    return d + 'Z';
  }
  function spiral(cx, cy, turns, r) {
    let d = '';
    for (let i = 0; i <= 48; i++) { const t = i / 48, a = t * turns * Math.PI * 2, rr = t * r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); }
    return d;
  }
  const flower = (x, y, r, c) => [0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * r).toFixed(1)}" cy="${(y + Math.sin(a * Math.PI / 180) * r).toFixed(1)}" r="${r * .75}" fill="${c}" stroke-width="2"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .6}" fill="#ffd93b" stroke-width="2"/>`;

  function wrap(vb, inner, cls = '') {
    const d = defs.join(''); defs = [];
    return `<svg class="art ${cls}" viewBox="${vb}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" overflow="visible"><defs>${d}</defs>${inner}</svg>`;
  }

  /* =====================================================================
     WIZARD
     ===================================================================== */
  function wizard(look = {}, pose = 'idle') {
    const skin = look.skin || '#f6c9a0', hc = look.hairColor || '#6b3e1f', hs = look.hair || 'short';
    const robe = (Data.ROBES.find(r => r.id === look.robe) || Data.ROBES[0]);
    const wand = (Data.WANDS.find(w => w.id === look.wand) || Data.WANDS[0]);
    const rainbow = robe.color === 'rainbow';
    const rc = rainbow ? '#8b5cff' : robe.color;
    const robeFill = rainbow ? stops(['#ff4d6d', '#ff9f1c', '#ffd93b', '#4cd98a', '#2f9bff', '#8b5cff'], 1, 0) : lg(rc, .4, 1);
    const sleeveFill = rainbow ? stops(['#4cd98a', '#2f9bff', '#8b5cff'], 1, 1) : lg(rc, .3, 1);
    const skinF = rg(skin, .38, .32), hairF = lg(hc, .3, 1);
    let s = '';

    /* back hair */
    const backShort = `<path d="M27 68 Q22 30 60 29 Q98 30 93 68 Q93 80 86 84 L34 84 Q27 80 27 68 Z" fill="${hairF}"/>`;
    if (hs === 'long') s += `<path d="M27 62 Q22 27 60 27 Q98 27 93 62 L99 114 Q88 123 79 112 L77 86 H43 L41 112 Q32 123 21 114 Z" fill="${hairF}"/>`;
    else if (hs === 'curly') s += blob([[30, 54, 11], [34, 39, 11], [46, 30, 11], [60, 27, 11], [74, 30, 11], [86, 39, 11], [90, 54, 11], [92, 69, 10], [28, 69, 10], [33, 82, 9], [87, 82, 9]], hairF);
    else if (hs === 'pigtails') s += backShort + `<ellipse cx="20" cy="88" rx="10" ry="17" transform="rotate(14 20 88)" fill="${hairF}"/><ellipse cx="100" cy="88" rx="10" ry="17" transform="rotate(-14 100 88)" fill="${hairF}"/>` +
      `<circle cx="25" cy="74" r="5" fill="#ff5d8f"/><circle cx="95" cy="74" r="5" fill="#ff5d8f"/>`;
    else if (hs === 'bun') s += `<circle cx="60" cy="28" r="14" fill="${hairF}"/>` + backShort;
    else s += backShort;

    /* boots + robe */
    s += `<path d="M42 144 h15 v10 q0 5 -5 5 h-13 q-5 0 -5 -4 q0 -7 8 -11z" fill="${lg('#7a4a2a')}"/><path d="M63 144 h15 q8 4 8 11 q0 4 -5 4 h-13 q-5 0 -5 -5z" fill="${lg('#7a4a2a')}"/>`;
    s += `<path d="M44 93 Q60 87 76 93 L95 143 Q60 155 25 143 Z" fill="${robeFill}"/>`;
    s += `<path d="M27 137 Q60 148 93 137 L95 143 Q60 155 25 143 Z" fill="${robe.trim}" stroke-width="3"/>`;
    s += `<path d="M47 95 Q60 112 73 95" fill="${robe.trim}" stroke-width="3"/>`;
    s += `<path d="${starPath(60, 122, 7, 3)}" fill="${robe.trim}" stroke-width="2.5"/>`;
    s += shine('M40 108 Q36 120 33 132', 3, .45);

    /* left arm (hangs) */
    s += `<path d="M47 98 Q31 107 27 127 Q34 134 42 129 Q45 114 53 106 Z" fill="${sleeveFill}"/><circle cx="32" cy="131" r="6.5" fill="${skinF}"/>`;

    /* right arm + wand */
    const cast = pose === 'cast';
    const hand = cast ? [105, 92] : [93, 122];
    const tip = cast ? [128, 74] : [113, 98];
    if (cast) s += `<path d="M73 98 Q92 94 104 86 Q109 94 102 100 Q89 108 69 108 Z" fill="${sleeveFill}"/>`;
    else s += `<path d="M73 98 Q90 104 97 120 Q91 127 84 123 Q80 111 67 106 Z" fill="${sleeveFill}"/>`;
    const stick = { twig: '#9a6a3c', oak: '#7a4a2a', crystal: '#b9e9ff', star: '#ffd93b', dragon: '#c2340f', rainbow: '#ff7eb6' }[wand.id] || '#9a6a3c';
    s += ol(`M${hand[0] - 2} ${hand[1] + 3} L${tip[0]} ${tip[1]}`, stick, 4.5);
    s += `<circle cx="${tip[0]}" cy="${tip[1]}" r="${cast ? 22 : 13}" fill="${glow(wand.tip)}" stroke="none"/>`;
    s += `<path d="${starPath(tip[0], tip[1], cast ? 9 : 7, cast ? 4 : 3)}" fill="${wand.tip}" stroke-width="2.6"/>`;
    s += `<circle cx="${hand[0]}" cy="${hand[1]}" r="6.5" fill="${skinF}"/>`;

    /* head */
    s += `<circle cx="29" cy="70" r="6.5" fill="${skinF}"/><circle cx="91" cy="70" r="6.5" fill="${skinF}"/>`;
    s += `<circle cx="60" cy="64" r="31" fill="${skinF}"/>`;
    /* face */
    if (pose === 'hurt') s += `<path d="M44 66 l8 4 l-8 4 M76 66 l-8 4 l8 4" fill="none" stroke-width="3.2"/><path d="M52 84 q4 -4 8 0 q4 4 8 0" fill="none" stroke-width="3"/>`;
    else {
      s += eye(49, 70, 4.8) + eye(71, 70, 4.8);
      s += cast ? `<path d="M43 60 l10 2 M77 60 l-10 2" stroke-width="3"/><ellipse cx="60" cy="83" rx="4.5" ry="5" fill="#c2344f" stroke-width="2.6"/>`
        : pose === 'happy' ? `<path d="M51 80 q9 10 18 0 z" fill="#c2344f" stroke-width="2.6"/>` : smile(60, 80, 5);
    }
    s += cheek(41, 79, 5.5) + cheek(79, 79, 5.5);

    /* front hair */
    if (hs === 'curly') s += blob([[38, 44, 9], [50, 37, 10], [63, 35, 10], [75, 39, 9], [84, 48, 8], [32, 52, 7]], hairF);
    else if (hs === 'spiky') s += `<path d="M29 62 L32 38 L41 46 L45 26 L55 39 L62 22 L68 39 L79 27 L80 46 L89 38 L91 62 Q85 50 77 50 Q60 44 43 50 Q35 52 29 62 Z" fill="${hairF}"/>`;
    else if (hs === 'long') s += `<path d="M29 66 Q25 32 62 32 Q95 33 91 66 Q87 51 79 45 Q66 52 50 45 Q38 50 33 60 Z" fill="${hairF}"/>`;
    else s += `<path d="M29 63 Q27 33 60 32 Q93 33 91 63 Q85 50 77 48 Q70 40 60 46 Q52 40 44 48 Q35 50 29 63 Z" fill="${hairF}"/>`;
    s += shine('M40 40 q8 -6 18 -6', 3, .5);

    /* hat */
    s += hat(look.hat || 'pointy', rc, robe.trim);
    return wrap('-8 -24 144 186', s, 'wizard');
  }

  function hat(id, rc, trim) {
    switch (id) {
      case 'beanie':
        return `<path d="M27 50 Q27 16 60 15 Q93 16 93 50 Z" fill="${lg('#ff4d6d')}"/><path d="M40 22 Q44 34 44 48 M60 15 V48 M80 22 Q76 34 76 48" stroke="#ffb3c7" stroke-width="3"/>` +
          `<path d="M24 44 Q60 35 96 44 L96 55 Q60 46 24 55 Z" fill="${lg('#ffe3ec')}"/>` + `<circle cx="60" cy="13" r="10" fill="${rg('#ffffff')}"/>`;
      case 'flower':
        return `<path d="M27 48 Q60 30 93 48" fill="none" stroke="#3fae4a" stroke-width="5"/>` +
          [[29, 47, '#ff7eb6'], [40, 40, '#ffd93b'], [52, 36, '#9b6bff'], [65, 36, '#ff4d6d'], [77, 40, '#4da3ff'], [89, 47, '#ff9f1c']].map(([x, y, c]) => flower(x, y, 4.6, c)).join('');
      case 'star':
        return `<path d="M33 42 Q46 12 54 -6 Q60 -20 80 -16 Q66 -8 66 8 Q70 28 87 42 Z" fill="${lg('#2b2d6e')}"/>` +
          `<path d="M22 42 Q60 30 98 42 Q102 51 60 51 Q18 51 22 42 Z" fill="${lg('#2b2d6e')}"/>` +
          `<path d="${starPath(55, 18, 6, 2.6)}" fill="#ffd93b" stroke-width="2"/><path d="${starPath(68, 30, 4.5, 2)}" fill="#ffd93b" stroke-width="2"/><path d="M48 32 a5 5 0 1 0 5 7 a4 4 0 1 1 -5 -7 z" fill="#fff6a8" stroke-width="2"/>` +
          `<circle cx="80" cy="-16" r="5" fill="#ffd93b" stroke-width="2.5"/>`;
      case 'tophat':
        return `<path d="M38 44 V8 Q60 2 82 8 V44 Q60 49 38 44 Z" fill="${lg('#3b2f52')}"/><path d="M38 33 Q60 38 82 33 V42 Q60 47 38 42 Z" fill="#ff4d6d" stroke-width="3"/>` +
          `<path d="M20 44 Q60 35 100 44 Q101 53 60 53 Q19 53 20 44 Z" fill="${lg('#3b2f52')}"/>` + shine('M45 12 v20', 3, .4) + flower(76, 37, 3.6, '#ffd93b');
      case 'pirate':
        return `<path d="M16 46 Q28 12 60 22 Q92 12 104 46 Q60 35 16 46 Z" fill="${lg('#33264d')}"/><path d="M20 44 Q60 33 100 44" fill="none" stroke="#ffd93b" stroke-width="3.5"/>` +
          `<path d="${starPath(60, 30, 7, 3)}" fill="#fff" stroke-width="2.4"/>` + ol('M78 20 Q92 2 106 4', '#ff7eb6', 5);
      case 'crown':
        return `<path d="M30 48 L27 18 L42 32 L52 11 L60 29 L68 11 L78 32 L93 18 L90 48 Z" fill="${lg('#ffd93b')}"/>` +
          `<path d="M30 40 Q60 34 90 40" fill="none" stroke="#ffb800" stroke-width="3"/><circle cx="60" cy="40" r="5" fill="#ff4d6d" stroke-width="2.4"/><circle cx="42" cy="42" r="3.4" fill="#4da3ff" stroke-width="2"/><circle cx="78" cy="42" r="3.4" fill="#4cd98a" stroke-width="2"/>` +
          `<circle cx="27" cy="17" r="3.6" fill="#fff" stroke-width="2"/><circle cx="52" cy="10" r="3.6" fill="#fff" stroke-width="2"/><circle cx="68" cy="10" r="3.6" fill="#fff" stroke-width="2"/><circle cx="93" cy="17" r="3.6" fill="#fff" stroke-width="2"/>`;
      case 'dragon':
        return `<path d="M33 30 Q15 22 12 2 Q26 10 41 20 Z" fill="${lg('#fff1d0')}"/><path d="M87 30 Q105 22 108 2 Q94 10 79 20 Z" fill="${lg('#fff1d0')}"/>` +
          `<path d="M48 18 L54 2 L60 16 L66 2 L72 18" fill="#ff9f1c" stroke-width="3"/>` +
          `<path d="M25 54 Q25 14 60 13 Q95 14 95 54 Q60 44 25 54 Z" fill="${lg('#3fcf5a')}"/>` +
          [[44, 30], [60, 26], [76, 30], [36, 42], [84, 42]].map(([x, y]) => `<path d="M${x - 5} ${y + 3} q5 -8 10 0" fill="#1f8a3a" stroke-width="2.4"/>`).join('') + shine('M34 36 q6 -14 18 -18', 3, .5);
      default: // pointy wizard hat in the robe's color
        return `<path d="M33 42 Q47 16 55 0 Q61 -12 78 -10 Q66 -3 66 11 Q70 28 87 42 Z" fill="${lg(rc, .3, 1)}"/>` +
          `<path d="M22 42 Q60 30 98 42 Q102 51 60 51 Q18 51 22 42 Z" fill="${lg(rc)}"/>` +
          `<path d="M35 38 Q60 30 85 38 L86 44 Q60 36 34 44 Z" fill="${trim}" stroke-width="2.6"/>` +
          `<path d="${starPath(58, 20, 6, 2.6)}" fill="${trim}" stroke-width="2"/>` + shine('M45 30 Q50 18 56 8', 3, .5);
    }
  }

  /* =====================================================================
     CREATURES (front facing, 100x100, feet at ~y96)
     ===================================================================== */
  const PAL = {
    sproutle: { m: '#8ee86a', b: '#fff6c9', a: '#3fae4a' },
    mossbun: { m: '#b6e3a0', b: '#fffbe8', a: '#5fb85a', f: '#ff7eb6' },
    thornhog: { m: '#c98a5a', b: '#ffe3c4', a: '#2f8a4a', f: '#ff9ec7' },
    bubbit: { m: '#5ab8ff', b: '#d4f1ff', a: '#ffb84d' },
    squibble: { m: '#8f7cff', b: '#d9d1ff', a: '#ff7eb6' },
    puddlepup: { m: '#9fb3d9', b: '#eef4ff', a: '#4da3ff' },
    emberkit: { m: '#ff8a3d', b: '#fff3e0', a: '#ffd166', d: '#ff3d2e' },
    wickling: { m: '#fff1c9', b: '#ffd9a0', a: '#ffb21c', d: '#ff5a2b' },
    magmoss: { m: '#5a4a5e', b: '#ffb26b', a: '#ff6a2b', s: '#9c8a7a' },
    zappuff: { m: '#9a8fd0', b: '#c9c2f0', a: '#fff27a' },
    gustowl: { m: '#7f9fd6', b: '#e3ecff', a: '#ffd166' },
    voltbat: { m: '#6a4fc9', b: '#b9a8ff', a: '#fff27a' },
    snapcrab: { m: '#ff6b5b', b: '#ffd0c4', a: '#ffd93b' },
    glimmerjelly: { m: '#ff9ee6', b: '#ffe0f7', a: '#9ff0ff' },
    cumulamb: { m: '#f4f6ff', b: '#c9d4f0', a: '#fff27a', f: '#b9c3ea' },
    cometpup: { m: '#ffd166', b: '#fff6e0', a: '#c98a4a', d: '#9ff0ff' },
    moonmoth: { m: '#7cd9a8', b: '#fff3d0', a: '#ffe979', d: '#3fae7a' }
  };
  // boss color schemes, keyed by boss name
  const BOSS_PAL = {
    'Queen Clover': { m: '#ffd6ec', b: '#fffbe8', a: '#ff7eb6', f: '#ffd93b' },
    'Baron Bramble': { m: '#8b5a3c', b: '#e8c49a', a: '#6a2f7a', f: '#ffd93b' },
    'Captain Inkwell': { m: '#3b4c8f', b: '#9fb0ff', a: '#ff4d6d' },
    'Duchess Glimmer': { m: '#c94fbf', b: '#ffc2f0', a: '#9ff0ff' },
    'Old Stormbeak': { m: '#4a5a8a', b: '#c9d4f0', a: '#fff27a' },
    'King Cinderback': { m: '#2e2230', b: '#ffcc4d', a: '#ff3b1c', s: '#6e5a5a' },
    'Admiral Pinch': { m: '#c2344f', b: '#ffb3a0', a: '#ffd93b' },
    'Princess Nimbus': { m: '#ffe0f5', b: '#ffc2e4', a: '#9ff0ff', f: '#d9a6ff' },
    'The Comet King': { m: '#7b6bff', b: '#d9d1ff', a: '#3b2f8f', d: '#fff27a' }
  };
  const BOSS_ACC = { 'Queen Clover': 'crown', 'Baron Bramble': 'tophat', 'Captain Inkwell': 'pirate', 'Duchess Glimmer': 'tiara', 'Old Stormbeak': 'crown', 'King Cinderback': 'flamecrown', 'Admiral Pinch': 'pirate', 'Princess Nimbus': 'tiara', 'The Comet King': 'crown' };
  // where a hat sits on each creature: x, y (bottom of hat), scale
  const HEAD = { sproutle: [50, 40, .8], mossbun: [50, 32, .85], thornhog: [44, 30, .9], bubbit: [50, 16, .8], squibble: [50, 14, .85], puddlepup: [52, 36, .85],
    emberkit: [46, 32, .8], wickling: [50, 46, .8], magmoss: [22, 54, .7], zappuff: [50, 22, .9], gustowl: [50, 24, .9], voltbat: [50, 40, .8],
    snapcrab: [50, 20, .8], glimmerjelly: [50, 22, .85], cumulamb: [50, 24, .8], cometpup: [46, 30, .8], moonmoth: [50, 24, .7] };

  const C = {
    sproutle: p => `<ellipse cx="37" cy="93" rx="9" ry="5" fill="${D(p.m, .15)}"/><ellipse cx="63" cy="93" rx="9" ry="5" fill="${D(p.m, .15)}"/>` +
      `<path d="M50 42 Q49 32 52 24" fill="none" stroke-width="4"/>` +
      `<path d="M51 28 Q30 8 18 24 Q33 40 51 28 Z" fill="${rg(p.a)}"/><path d="M51 26 Q67 2 86 13 Q76 35 51 26 Z" fill="${rg(p.a)}"/>` +
      `<path d="M47 27 Q34 22 25 24 M55 25 Q68 16 79 15" fill="none" stroke-width="2.2" opacity=".6"/>` +
      `<ellipse cx="50" cy="66" rx="32" ry="29" fill="${rg(p.m)}"/><ellipse cx="50" cy="76" rx="18" ry="13" fill="${p.b}" stroke="none" opacity=".85"/>` +
      eye(39, 62, 5.4) + eye(61, 62, 5.4) + cheek(29, 72) + cheek(71, 72) + smile(50, 73, 5) + shine('M25 57 q4 -14 18 -18'),

    mossbun: p => `<ellipse cx="35" cy="24" rx="9" ry="22" transform="rotate(-12 35 24)" fill="${rg(p.m)}"/><ellipse cx="65" cy="22" rx="9" ry="22" transform="rotate(14 65 22)" fill="${rg(p.m)}"/>` +
      `<ellipse cx="35" cy="26" rx="4" ry="14" transform="rotate(-12 35 26)" fill="${p.b}" stroke="none"/><ellipse cx="65" cy="24" rx="4" ry="14" transform="rotate(14 65 24)" fill="${p.b}" stroke="none"/>` +
      `<path d="M28 6 q2 -8 10 -6 q-2 8 -10 6z" fill="${p.a}" stroke-width="2.4"/>` + flower(71, 8, 4.4, p.f) +
      `<circle cx="78" cy="82" r="8" fill="${rg('#ffffff')}"/>` +
      `<ellipse cx="50" cy="76" rx="28" ry="21" fill="${rg(p.m)}"/><circle cx="50" cy="53" r="24" fill="${rg(p.m)}"/>` +
      `<path d="M34 38 q6 -8 14 -4 q8 -6 16 2 q-8 4 -14 2 q-8 4 -16 0z" fill="${p.a}" stroke="none" opacity=".7"/>` +
      `<ellipse cx="50" cy="80" rx="15" ry="11" fill="${p.b}" stroke="none"/>` +
      eye(42, 52, 4.8) + eye(58, 52, 4.8) + `<path d="M47 59 h6 l-3 3 z" fill="#ff7eb6" stroke-width="2"/><path d="M50 62 v2 M45 65 q5 4 10 0" fill="none" stroke-width="2.6"/>` +
      cheek(36, 61) + cheek(64, 61) + `<ellipse cx="38" cy="95" rx="8" ry="4.5" fill="${D(p.m, .12)}"/><ellipse cx="62" cy="95" rx="8" ry="4.5" fill="${D(p.m, .12)}"/>` + shine('M33 46 q3 -8 10 -11'),

    thornhog: p => `<path d="M12 82 L8 64 L19 66 L14 47 L27 51 L26 32 L39 40 L43 22 L53 34 L61 19 L66 35 L78 27 L77 43 L91 43 L83 57 L94 65 L86 82 Z" fill="${rg(p.a, .5, .3)}"/>` +
      flower(27, 46, 3, p.f) + flower(56, 31, 3.2, p.f) + flower(80, 47, 3, p.f) + flower(40, 36, 2.6, '#fff') +
      `<ellipse cx="50" cy="73" rx="27" ry="21" fill="${rg(p.m)}"/><ellipse cx="50" cy="79" rx="17" ry="12" fill="${p.b}" stroke="none"/>` +
      `<ellipse cx="50" cy="76" rx="9" ry="7" fill="${rg(p.b)}"/><circle cx="50" cy="72" r="4" fill="${INK}"/>` +
      eye(39, 64, 4.6) + eye(61, 64, 4.6) + cheek(32, 74) + cheek(68, 74) + `<path d="M46 82 q4 3 8 0" fill="none" stroke-width="2.6"/>` +
      `<ellipse cx="36" cy="94" rx="8" ry="4.5" fill="${D(p.m, .2)}"/><ellipse cx="64" cy="94" rx="8" ry="4.5" fill="${D(p.m, .2)}"/>` + shine('M30 62 q4 -8 10 -10'),

    bubbit: p => `<path d="M68 56 L86 43 L83 56 L86 69 Z" fill="${rg(p.a)}"/><path d="M38 41 Q49 26 60 41 Z" fill="${rg(p.a)}"/>` +
      `<ellipse cx="48" cy="57" rx="23" ry="18" fill="${rg(p.m)}"/><ellipse cx="46" cy="64" rx="13" ry="7" fill="${p.b}" stroke="none"/>` +
      `<path d="M52 47 q6 10 0 20 M58 48 q5 9 0 18" fill="none" stroke="${D(p.m, .2)}" stroke-width="2.4"/>` +
      eye(38, 53, 6) + cheek(34, 64, 4.5) + `<ellipse cx="26" cy="60" rx="3" ry="3.6" fill="#c2344f" stroke-width="2.2"/>` +
      `<path d="M60 64 q6 2 8 -2" fill="${p.a}" stroke-width="2.4"/>` +
      `<circle cx="50" cy="52" r="41" fill="${glow('#bfeaff', .35)}" stroke="#8fd3ff" stroke-width="3.5"/>` +
      shine('M22 34 Q30 18 46 13', 4.5, .9) + shine('M76 72 q4 -6 5 -12', 3, .6) +
      `<circle cx="86" cy="14" r="5" fill="${glow('#ffffff', .6)}" stroke="#8fd3ff" stroke-width="2.4"/><circle cx="94" cy="28" r="3" fill="none" stroke="#8fd3ff" stroke-width="2"/>`,

    squibble: p => [[30, 'M30 64 Q20 78 24 92 Q28 96 32 90'], [41, 'M41 68 Q38 84 30 94'], [50, 'M50 69 Q52 84 48 96'], [59, 'M59 68 Q62 84 70 94'], [70, 'M70 64 Q80 78 76 92 Q72 96 68 90']]
      .map(([, d]) => ol(d, p.m, 7)).join('') +
      `<path d="M24 34 L12 30 L20 46 Z" fill="${rg(p.m)}"/><path d="M76 34 L88 30 L80 46 Z" fill="${rg(p.m)}"/>` +
      `<path d="M50 7 C75 17 80 45 76 66 Q50 76 24 66 C20 45 25 17 50 7 Z" fill="${rg(p.m)}"/>` +
      `<circle cx="38" cy="26" r="3.4" fill="${p.a}" stroke="none"/><circle cx="62" cy="24" r="4" fill="${p.a}" stroke="none"/><circle cx="50" cy="18" r="2.6" fill="${p.a}" stroke="none"/>` +
      eye(40, 50, 6.4) + eye(60, 50, 6.4) + cheek(31, 61) + cheek(69, 61) + smile(50, 61, 4.5) + shine('M30 40 q2 -16 14 -24'),

    puddlepup: p => `<ellipse cx="50" cy="93" rx="42" ry="7" fill="${p.a}" stroke="none" opacity=".45"/>` +
      `<ellipse cx="17" cy="78" rx="12" ry="6" transform="rotate(-30 17 78)" fill="${rg(p.m)}"/><ellipse cx="83" cy="78" rx="12" ry="6" transform="rotate(30 83 78)" fill="${rg(p.m)}"/>` +
      `<path d="M18 84 C14 56 30 33 52 33 C76 33 88 56 84 84 Q50 95 18 84 Z" fill="${rg(p.m)}"/><ellipse cx="50" cy="74" rx="20" ry="14" fill="${p.b}" stroke="none"/>` +
      eye(39, 53, 5.6) + eye(62, 53, 5.6) + `<ellipse cx="51" cy="61" rx="4.6" ry="3.4" fill="${INK}"/>` +
      `<path d="M45 66 q3 3 6 0 q3 3 6 0" fill="none" stroke-width="2.6"/><path d="M36 64 l-12 -2 M36 68 l-11 3 M66 64 l12 -2 M66 68 l11 3" stroke-width="2"/>` +
      cheek(32, 62) + cheek(70, 62) + `<path d="M50 14 q8 10 0 16 q-8 -6 0 -16z" fill="${rg(p.a)}" stroke-width="2.6"/>` + shine('M28 50 q4 -10 14 -14'),

    emberkit: p => `<path d="M64 84 Q98 78 91 46 Q86 60 80 57 Q89 38 75 27 Q78 48 66 56 Z" fill="${stops([p.a, '#ff9f1c', p.d])}"/>` +
      `<path d="M72 74 Q86 70 84 56 Q80 64 74 62 Z" fill="#fff6a8" stroke="none"/>` +
      `<ellipse cx="46" cy="80" rx="20" ry="14" fill="${rg(p.m)}"/><ellipse cx="46" cy="83" rx="10" ry="9" fill="${p.b}" stroke="none"/>` +
      `<path d="M28 42 L24 14 L44 31 Z" fill="${rg(p.m)}"/><path d="M64 42 L68 14 L48 31 Z" fill="${rg(p.m)}"/><path d="M30 34 L28 20 L38 29 Z M62 34 L64 20 L54 29 Z" fill="${INK}" stroke="none"/>` +
      `<circle cx="46" cy="52" r="22" fill="${rg(p.m)}"/><path d="M26 56 Q36 60 46 70 Q56 60 66 56 Q64 72 46 74 Q28 72 26 56 Z" fill="${p.b}" stroke="none"/>` +
      eye(38, 51, 4.6) + eye(54, 51, 4.6) + `<ellipse cx="46" cy="61" rx="3.6" ry="2.8" fill="${INK}"/>` + cheek(31, 60) + cheek(61, 60) +
      `<path d="M42 30 q4 -12 8 -14 q0 8 4 10 q-6 6 -12 4z" fill="${p.a}" stroke-width="2.4"/>` +
      `<ellipse cx="38" cy="94" rx="6" ry="3.8" fill="${D(p.m, .2)}"/><ellipse cx="54" cy="94" rx="6" ry="3.8" fill="${D(p.m, .2)}"/>` + shine('M30 44 q3 -8 10 -10'),

    wickling: p => `<circle cx="50" cy="22" r="22" fill="${glow(p.a, .5)}" stroke="none"/>` +
      `<path d="M50 3 C65 18 69 30 50 41 C31 30 35 18 50 3 Z" fill="${stops(['#fff6a8', p.a, p.d])}"/><path d="M50 17 C57 25 58 31 50 38 C42 31 43 25 50 17 Z" fill="#fffbe0" stroke="none"/>` +
      `<path d="M50 41 V46" stroke-width="3"/>` +
      `<path d="M30 46 h40 v42 q0 7 -7 7 h-26 q-7 0 -7 -7 z" fill="${lg(p.m, 1, 0)}"/>` +
      `<path d="M30 48 q0 10 5 10 q5 0 5 -6 q0 12 6 12 q5 0 5 -10 q0 6 5 6 q5 0 5 -6 q2 8 9 6 V46 H30 Z" fill="${L(p.m, .5)}" stroke-width="2.6"/>` +
      `<path d="M30 70 q-8 2 -10 -6 M70 70 q8 2 10 -6" fill="none" stroke-width="3.2"/>` +
      eye(42, 70, 4.4) + eye(58, 70, 4.4) + cheek(36, 79, 4) + cheek(64, 79, 4) + smile(50, 79, 4) + shine('M35 58 v24', 3, .6),

    magmoss: p => `<ellipse cx="36" cy="92" rx="8" ry="5" fill="${rg(p.s)}"/><ellipse cx="80" cy="92" rx="8" ry="5" fill="${rg(p.s)}"/>` +
      `<path d="M30 84 C30 38 94 38 94 84 Z" fill="${rg(p.m, .5, .25)}"/>` +
      `<path d="M44 82 L50 64 L62 70 L66 52 M62 70 L78 66 L84 80 M50 64 L44 54" fill="none" stroke="${p.a}" stroke-width="7" opacity=".35"/>` +
      `<path d="M44 82 L50 64 L62 70 L66 52 M62 70 L78 66 L84 80 M50 64 L44 54" fill="none" stroke="${L(p.a, .3)}" stroke-width="3"/>` +
      `<path d="M27 82 h70 q3 8 -6 11 h-58 q-9 -3 -6 -11z" fill="${lg(p.b)}"/>` +
      `<circle cx="22" cy="66" r="16" fill="${rg(p.s)}"/>` + eye(17, 63, 4) + eye(29, 63, 4) + cheek(13, 72, 3.6) + cheek(32, 72, 3.6) + smile(23, 72, 4) +
      `<circle cx="60" cy="48" r="3" fill="${p.a}" stroke="none"/>` + shine('M42 56 q6 -10 16 -12'),

    zappuff: p => `<path d="M50 60 L39 83 L50 81 L43 98 L63 72 L52 74 L59 60 Z" fill="${rg(p.a)}"/>` +
      `<path d="M22 68 q-16 0 -16 -15 q0 -14 16 -14 q2 -19 23 -19 q10 -14 27 -6 q18 0 18 19 q14 2 12 18 q-2 17 -19 17 z" fill="${rg(p.m, .4, .25)}"/>` +
      `<path d="M30 64 q16 6 40 0" fill="none" stroke="${p.b}" stroke-width="4" opacity=".6"/>` +
      `<path d="M33 38 l12 5 M67 38 l-12 5" stroke-width="3.4"/>` + eye(40, 48, 4.6) + eye(60, 48, 4.6) +
      `<path d="M45 60 q5 -4 10 0" fill="none" stroke-width="3"/>` + cheek(31, 56) + cheek(69, 56) +
      `<path d="M8 30 l6 4 l-3 3 l6 4 M92 34 l-6 4 l3 3 l-6 4" fill="none" stroke="${p.a}" stroke-width="3"/>` + shine('M26 44 q4 -12 16 -16'),

    gustowl: p => `<path d="M24 28 L18 6 L38 20 Z" fill="${rg(p.m)}"/><path d="M76 28 L82 6 L62 20 Z" fill="${rg(p.m)}"/>` +
      `<path d="M20 50 q-14 24 4 38 q8 -12 4 -36 z" fill="${rg(D(p.m, .1))}"/><path d="M80 50 q14 24 -4 38 q-8 -12 -4 -36 z" fill="${rg(D(p.m, .1))}"/>` +
      `<ellipse cx="50" cy="58" rx="32" ry="37" fill="${rg(p.m)}"/><ellipse cx="50" cy="74" rx="19" ry="17" fill="${p.b}" stroke="none"/>` +
      `<path d="${spiral(50, 76, 1.6, 10)}" fill="none" stroke="${D(p.b, .2)}" stroke-width="2.4"/>` +
      `<circle cx="36" cy="45" r="13" fill="${p.b}" stroke="${p.a}" stroke-width="3.5"/><circle cx="64" cy="45" r="13" fill="${p.b}" stroke="${p.a}" stroke-width="3.5"/>` +
      eye(37, 46, 6) + eye(63, 46, 6) + `<path d="M45 55 L55 55 L50 64 Z" fill="#ff9f1c" stroke-width="2.6"/>` +
      `<path d="M38 95 l4 -6 l4 6 M54 95 l4 -6 l4 6" fill="none" stroke="#ff9f1c" stroke-width="3.6"/>` + shine('M25 42 q3 -10 10 -14'),

    voltbat: p => `<path d="M38 52 L5 30 L15 50 L1 57 L20 65 L9 78 L38 68 Z" fill="${rg(p.a)}"/><path d="M62 52 L95 30 L85 50 L99 57 L80 65 L91 78 L62 68 Z" fill="${rg(p.a)}"/>` +
      `<path d="M36 46 L30 18 L48 38 Z" fill="${rg(p.m)}"/><path d="M64 46 L70 18 L52 38 Z" fill="${rg(p.m)}"/><path d="M36 38 L34 26 L42 35 Z M64 38 L66 26 L58 35 Z" fill="#ff9ec7" stroke="none"/>` +
      `<circle cx="50" cy="60" r="21" fill="${rg(p.m)}"/><ellipse cx="50" cy="68" rx="11" ry="9" fill="${p.b}" stroke="none"/>` +
      eye(42, 57, 4.6) + eye(58, 57, 4.6) + `<path d="M45 67 q5 4 10 0" fill="none" stroke-width="2.6"/><path d="M46 68 l1.5 4 l1.5 -3.5 M54 68 l-1.5 4 l-1.5 -3.5" fill="#fff" stroke-width="1.6"/>` +
      cheek(36, 65, 4) + cheek(64, 65, 4) + `<path d="M43 82 l-2 7 M57 82 l2 7" stroke-width="3.4"/>` + shine('M35 53 q3 -8 10 -10'),

    snapcrab: p => ['M30 76 q-14 4 -20 14', 'M32 82 q-10 6 -14 14', 'M70 76 q14 4 20 14', 'M68 82 q10 6 14 14'].map(d => ol(d, D(p.m, .1), 5)).join('') +
      ol('M30 64 Q18 58 18 48', p.m, 7) + ol('M70 64 Q82 58 82 48', p.m, 7) +
      `<path d="M18 52 C4 50 2 30 13 23 L20 34 L26 25 C35 33 31 52 18 52 Z" fill="${rg(p.m)}"/><path d="M82 52 C96 50 98 30 87 23 L80 34 L74 25 C65 33 69 52 82 52 Z" fill="${rg(p.m)}"/>` +
      `<path d="M42 52 L40 34 M58 52 L60 34" stroke-width="3.5"/><circle cx="40" cy="31" r="8" fill="#fff"/><circle cx="60" cy="31" r="8" fill="#fff"/>` + eye(41, 32, 4.4) + eye(59, 32, 4.4) +
      `<ellipse cx="50" cy="68" rx="31" ry="21" fill="${rg(p.m)}"/><ellipse cx="50" cy="74" rx="18" ry="10" fill="${p.b}" stroke="none" opacity=".8"/>` +
      smile(50, 66, 6) + cheek(34, 66) + cheek(66, 66) + `<circle cx="40" cy="58" r="2.4" fill="${p.a}" stroke="none"/><circle cx="62" cy="56" r="3" fill="${p.a}" stroke="none"/>` + shine('M28 60 q4 -8 12 -10'),

    glimmerjelly: p => `<circle cx="50" cy="42" r="40" fill="${glow(p.a, .45)}" stroke="none"/>` +
      ['M28 56 Q22 70 30 80 Q36 90 28 98', 'M40 58 Q46 72 38 84 Q34 92 40 98', 'M60 58 Q54 72 62 84 Q66 92 60 98', 'M72 56 Q78 70 70 80 Q64 90 72 98'].map((d, i) => ol(d, i % 2 ? p.a : p.m, 5)).join('') +
      `<path d="M16 56 C16 14 84 14 84 56 Q76 63 67 56 Q58 63 50 56 Q42 63 33 56 Q24 63 16 56 Z" fill="${rg(p.m, .4, .25)}"/>` +
      `<path d="M26 50 C26 26 74 26 74 50" fill="none" stroke="${p.b}" stroke-width="4" opacity=".6"/>` +
      `<circle cx="34" cy="26" r="3.4" fill="#fff" stroke="none" opacity=".8"/><circle cx="66" cy="30" r="2.6" fill="#fff" stroke="none" opacity=".8"/>` +
      eye(40, 40, 4.6) + eye(60, 40, 4.6) + smile(50, 48, 4) + cheek(31, 47, 4) + cheek(69, 47, 4) + shine('M24 40 q2 -14 14 -20'),

    cumulamb: p => `<rect x="36" y="78" width="10" height="16" rx="4" fill="${D(p.f, .35)}"/><rect x="55" y="78" width="10" height="16" rx="4" fill="${D(p.f, .35)}"/>` +
      blob([[50, 60, 26], [27, 62, 16], [73, 62, 16], [35, 42, 15], [65, 42, 15], [50, 34, 16], [36, 76, 14], [64, 76, 14]], rg(p.m, .4, .25)) +
      `<ellipse cx="28" cy="52" rx="11" ry="5" transform="rotate(-20 28 52)" fill="${rg(p.f)}"/><ellipse cx="72" cy="52" rx="11" ry="5" transform="rotate(20 72 52)" fill="${rg(p.f)}"/>` +
      `<ellipse cx="50" cy="58" rx="15" ry="17" fill="${rg(p.f)}"/>` + eye(44, 55, 3.8) + eye(56, 55, 3.8) +
      `<path d="M46 66 q2 2 4 0 q2 2 4 0" fill="none" stroke-width="2.4"/>` + cheek(40, 63, 3.6) + cheek(60, 63, 3.6) +
      `<path d="M48 14 L42 26 L49 25 L45 34 L56 21 L49 22 L53 14 Z" fill="${rg(p.a)}" stroke-width="2.6"/>` + shine('M30 40 q4 -8 12 -10'),

    cometpup: p => `<path d="M60 80 Q92 74 99 38 Q86 54 76 54 Q88 44 86 26 Q76 48 62 62 Z" fill="${stops(['#fff27a', '#ff9f1c', '#ff4d6d'])}"/>` +
      `<path d="${starPath(92, 30, 7, 3)}" fill="#fff27a" stroke-width="2.4"/>` +
      `<ellipse cx="46" cy="80" rx="20" ry="14" fill="${rg(p.m)}"/><ellipse cx="46" cy="84" rx="10" ry="8" fill="${p.b}" stroke="none"/>` +
      `<ellipse cx="24" cy="52" rx="9" ry="16" transform="rotate(20 24 52)" fill="${rg(p.a)}"/><ellipse cx="68" cy="52" rx="9" ry="16" transform="rotate(-20 68 52)" fill="${rg(p.a)}"/>` +
      `<circle cx="46" cy="50" r="22" fill="${rg(p.m)}"/><ellipse cx="46" cy="61" rx="11" ry="8" fill="${p.b}"/>` +
      `<ellipse cx="46" cy="57" rx="4" ry="3" fill="${INK}"/><path d="M42 63 q4 3 8 0" fill="none" stroke-width="2.4"/>` + eye(38, 47, 4.4) + eye(54, 47, 4.4) +
      `<path d="${starPath(46, 35, 6, 2.6)}" fill="${p.d}" stroke-width="2.2"/>` + cheek(31, 56) + cheek(61, 56) +
      `<ellipse cx="38" cy="94" rx="6" ry="3.8" fill="${D(p.m, .2)}"/><ellipse cx="54" cy="94" rx="6" ry="3.8" fill="${D(p.m, .2)}"/>` + shine('M30 42 q3 -8 10 -10'),

    moonmoth: p => `<path d="M46 50 C26 20 2 22 6 46 C8 62 30 62 46 56 Z" fill="${rg(p.m)}"/><path d="M54 50 C74 20 98 22 94 46 C92 62 70 62 54 56 Z" fill="${rg(p.m)}"/>` +
      `<path d="M46 60 C30 62 16 76 26 86 C36 92 46 78 48 66 Z" fill="${rg(p.d)}"/><path d="M54 60 C70 62 84 76 74 86 C64 92 54 78 52 66 Z" fill="${rg(p.d)}"/>` +
      `<circle cx="24" cy="42" r="7" fill="${p.a}" stroke-width="2.6"/><circle cx="76" cy="42" r="7" fill="${p.a}" stroke-width="2.6"/><path d="M22 38 a5 5 0 1 0 5 7 a4 4 0 1 1 -5 -7z" fill="#fff" stroke="none"/><path d="M74 38 a5 5 0 1 0 5 7 a4 4 0 1 1 -5 -7z" fill="#fff" stroke="none"/>` +
      `<path d="M14 34 q10 -6 22 4 M86 34 q-10 -6 -22 4" fill="none" stroke="#fff" stroke-width="2.4" opacity=".6"/>` +
      `<ellipse cx="50" cy="64" rx="11" ry="22" fill="${rg(p.b)}"/><path d="M42 60 h16 M41 68 h18 M43 76 h14" stroke="${D(p.b, .25)}" stroke-width="2.2"/>` +
      `<path d="M46 26 Q40 10 30 8 M54 26 Q60 10 70 8" fill="none" stroke-width="2.8"/><path d="M30 8 q-6 -2 -6 6 q6 0 6 -6z M70 8 q6 -2 6 6 q-6 0 -6 -6z" fill="${p.m}" stroke-width="2"/>` +
      `<circle cx="50" cy="36" r="13" fill="${rg(p.b)}"/>` + eye(45, 36, 3.6) + eye(55, 36, 3.6) + cheek(41, 42, 3) + cheek(59, 42, 3) + smile(50, 42, 3)
  };

  // boss accessories, drawn around (0,0) = middle of the hat's bottom edge, about 40 wide
  const ACC = {
    crown: () => `<path d="M-19 0 L-21 -24 L-9 -12 L0 -30 L9 -12 L21 -24 L19 0 Z" fill="${lg('#ffd93b')}"/><circle cx="0" cy="-6" r="4" fill="#ff4d6d" stroke-width="2.2"/><circle cx="-12" cy="-5" r="2.6" fill="#4da3ff" stroke-width="1.8"/><circle cx="12" cy="-5" r="2.6" fill="#4cd98a" stroke-width="1.8"/>`,
    flamecrown: () => `<path d="M-14 -16 q-6 -14 4 -24 q0 10 6 12 q2 -14 10 -18 q-2 12 6 16 q6 -8 6 -16 q8 14 -2 30z" fill="${stops(['#fff27a', '#ff9f1c', '#ff3b1c'])}"/>` + ACC.crown(),
    tophat: () => `<path d="M-14 0 V-30 Q0 -34 14 -30 V0 Z" fill="${lg('#3b2f52')}"/><path d="M-14 -8 h28 v6 h-28 z" fill="#ff4d6d" stroke-width="2.4"/><path d="M-24 0 Q0 -6 24 0 Q24 6 0 6 Q-24 6 -24 0 Z" fill="${lg('#3b2f52')}"/>`,
    pirate: () => `<path d="M-30 2 Q-20 -24 0 -16 Q20 -24 30 2 Q0 -6 -30 2 Z" fill="${lg('#2a1f3d')}"/><path d="M-26 0 Q0 -8 26 0" fill="none" stroke="#ffd93b" stroke-width="3"/><path d="${starPath(0, -9, 6, 2.6)}" fill="#fff" stroke-width="2"/>`,
    tiara: () => `<path d="M-20 0 Q0 -10 20 0 L14 -4 L8 -14 L0 -6 L-8 -14 L-14 -4 Z" fill="${lg('#e6f7ff')}"/><path d="M0 -24 L5 -12 L0 -6 L-5 -12 Z" fill="${lg('#9ff0ff')}" stroke-width="2.4"/><circle cx="-8" cy="-14" r="2.6" fill="#ff7eb6" stroke-width="1.6"/><circle cx="8" cy="-14" r="2.6" fill="#ff7eb6" stroke-width="1.6"/>`
  };

  function creature(id, opts = {}) {
    const f = C[id]; if (!f) return '';
    const pal = (opts.boss && BOSS_PAL[opts.boss]) || PAL[id];
    let s = f(pal);
    // evolved pets: a glowing aura and sparkles (Super), plus a crown and more sparkle (Mega)
    const evo = opts.evo || 0;
    if (evo) {
      const ec = { fire: '#ff9f1c', water: '#5ab8ff', leaf: '#7cf08f', storm: '#c78bff' }[(Data.CREATURES[id] || {}).el] || '#ffd93b';
      s = `<circle cx="50" cy="56" r="${evo > 1 ? 52 : 46}" fill="${glow(ec, evo > 1 ? .75 : .55)}" stroke="none"/>` + s +
        [[10, 18, 7], [90, 22, 6], [88, 80, 5], [12, 76, 5]].slice(0, evo > 1 ? 4 : 2).map(([x, y, r]) => `<path d="${starPath(x, y, r, r * .42, 4, -90)}" fill="#fff6a8" stroke-width="2"/>`).join('');
    }
    const acc = opts.acc || (opts.boss && BOSS_ACC[opts.boss]) || (evo > 1 ? 'crown' : '');
    if (acc && ACC[acc]) { const [x, y, sc] = HEAD[id]; s += `<g transform="translate(${x} ${y}) scale(${sc}) rotate(-6)">${ACC[acc]()}</g>`; }
    if (opts.boss === 'Old Stormbeak') s += `<path d="M42 62 q8 22 8 30 q0 -8 8 -30 q-8 6 -16 0z" fill="#fff" stroke-width="2.6"/>`;
    if (opts.boss === 'Baron Bramble') s += `<circle cx="61" cy="64" r="8" fill="none" stroke="#ffd93b" stroke-width="2.8"/><path d="M68 68 q6 8 2 16" fill="none" stroke="#ffd93b" stroke-width="1.8"/>`;
    return wrap('0 0 100 100', s, 'creature');
  }

  /* =====================================================================
     ICONS + SCENERY (each: [viewBox, draw])
     ===================================================================== */
  const flame = (cx, cy, s, c1 = '#fff27a', c2 = '#ff9f1c', c3 = '#ff3b1c') => `<path d="M${cx} ${cy - 40 * s} C${cx + 26 * s} ${cy - 14 * s} ${cx + 30 * s} ${cy + 10 * s} ${cx} ${cy + 30 * s} C${cx - 30 * s} ${cy + 10 * s} ${cx - 22 * s} ${cy - 10 * s} ${cx - 8 * s} ${cy - 18 * s} C${cx - 6 * s} ${cy - 8 * s} ${cx - 2 * s} ${cy - 4 * s} ${cx + 2 * s} ${cy - 4 * s} C${cx - 2 * s} ${cy - 20 * s} ${cx} ${cy - 30 * s} ${cx} ${cy - 40 * s} Z" fill="${stops([c1, c2, c3])}"/>`;

  const crystalArt = (g, a, b) => `<ellipse cx="40" cy="70" rx="44" ry="40" fill="${glow(g, .4)}" stroke="none"/>` +
    `<path d="M14 108 L8 64 L20 46 L30 64 L30 108 Z" fill="${lg(a, 1, .3)}"/><path d="M30 108 L28 40 L42 10 L56 40 L54 108 Z" fill="${lg(b, 1, .3)}"/><path d="M54 108 L56 58 L66 44 L76 60 L70 108 Z" fill="${lg(a, 1, .3)}"/>` +
    `<path d="M42 10 V108 M20 46 V108 M66 44 V108" stroke="#fff" stroke-width="2.4" stroke-opacity=".6"/>` + shine('M34 40 L34 80', 3.4, .8);

  const S = {
    /* ----- icons (100x100) ----- */
    coin: ['0 0 100 100', () => `<circle cx="50" cy="50" r="40" fill="${rg('#ffd93b')}"/><circle cx="50" cy="50" r="29" fill="none" stroke="#e0a800" stroke-width="4"/><path d="${starPath(50, 51, 16, 7)}" fill="${lg('#fff3a6')}" stroke="#c98a00" stroke-width="3"/>` + shine('M22 40 q4 -14 18 -20')],
    heart: ['0 0 100 100', () => `<path d="M50 88 C10 62 6 36 20 22 C32 10 46 16 50 30 C54 16 68 10 80 22 C94 36 90 62 50 88 Z" fill="${rg('#ff4d6d')}"/>` + shine('M24 34 q4 -10 14 -10')],
    star: ['0 0 100 100', () => `<path d="${starPath(50, 54, 44, 20)}" fill="${rg('#ffd93b')}"/>` + shine('M36 38 l6 -10', 3.6)],
    bolt: ['0 0 100 100', () => `<path d="M58 4 L20 56 H46 L38 96 L80 40 H54 Z" fill="${rg('#7cffb2')}"/>` + shine('M50 18 L34 44', 3.4)],
    sparkle: ['0 0 100 100', () => `<path d="M50 4 Q56 44 96 50 Q56 56 50 96 Q44 56 4 50 Q44 44 50 4 Z" fill="${rg('#fff27a')}"/>`],
    bag: ['0 0 100 100', () => `<path d="M34 34 q0 -22 16 -22 q16 0 16 22" fill="none" stroke-width="6"/><path d="M16 34 h68 l-6 54 q-1 6 -7 6 h-42 q-6 0 -7 -6 z" fill="${lg('#ff7eb6')}"/><path d="M30 52 q20 14 40 0" fill="none" stroke="#fff" stroke-width="4" stroke-opacity=".7"/>` + `<path d="${starPath(50, 70, 9, 4)}" fill="#ffd93b" stroke-width="2.6"/>`],
    shirt: ['0 0 100 100', () => `<path d="M36 10 Q50 22 64 10 L94 26 L84 46 L74 40 V90 H26 V40 L16 46 L6 26 Z" fill="${lg('#8b5cff')}"/><path d="M36 10 Q50 30 64 10" fill="#ffd93b" stroke-width="3"/><path d="${starPath(50, 60, 10, 4.5)}" fill="#ffd93b" stroke-width="2.6"/>`],
    paw: ['0 0 100 100', () => `<ellipse cx="50" cy="66" rx="24" ry="20" fill="${rg('#ff9f1c')}"/>` + [[22, 40], [38, 22], [62, 22], [78, 40]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="12" fill="${rg('#ff9f1c')}"/>`).join('')],
    book: ['0 0 100 100', () => `<path d="M14 18 q18 -8 36 4 q18 -12 36 -4 v66 q-18 -8 -36 4 q-18 -12 -36 -4 z" fill="${lg('#4cd98a')}"/><path d="M50 22 V88" stroke-width="3.5"/><path d="M22 34 q12 -4 22 2 M22 48 q12 -4 22 2 M56 36 q12 -6 22 -2 M56 50 q12 -6 22 -2" fill="none" stroke="#fff" stroke-width="3.6" stroke-opacity=".8"/>`],
    gear: ['0 0 100 100', () => { let d = ''; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, w = Math.PI / 8; [[30, a - w * .7], [44, a - w * .4], [44, a + w * .4], [30, a + w * .7]].forEach(([r, aa], k) => { d += (i === 0 && k === 0 ? 'M' : 'L') + (50 + Math.cos(aa) * r).toFixed(1) + ' ' + (50 + Math.sin(aa) * r).toFixed(1); }); } return `<path d="${d}Z" fill="${rg('#a9b8ff')}"/><circle cx="50" cy="50" r="13" fill="#f3f0ff"/>`; }],
    speaker: ['0 0 100 100', () => `<path d="M14 38 h16 l22 -20 v64 l-22 -20 h-16 z" fill="${lg('#ffd93b')}"/><path d="M64 34 q10 16 0 32 M74 24 q18 26 0 52" fill="none" stroke-width="6"/>`],
    eye: ['0 0 100 100', () => `<path d="M6 50 Q50 6 94 50 Q50 94 6 50 Z" fill="#fff"/><circle cx="50" cy="50" r="18" fill="${rg('#4da3ff')}"/><circle cx="50" cy="50" r="8" fill="${INK}"/><circle cx="56" cy="44" r="4" fill="#fff" stroke="none"/>`],
    close: ['0 0 100 100', () => ol('M26 26 L74 74 M74 26 L26 74', '#ff4d6d', 10)],
    map: ['0 0 100 100', () => `<path d="M8 20 L36 10 L64 22 L92 12 V80 L64 90 L36 78 L8 88 Z" fill="${lg('#ffe3a3')}"/><path d="M36 10 V78 M64 22 V90" stroke-width="3"/><path d="M18 60 q14 -20 30 -6 q14 12 30 -14" fill="none" stroke="#ff4d6d" stroke-width="4" stroke-dasharray="2 8"/><path d="M74 34 l8 8 M82 34 l-8 8" stroke="#ff4d6d" stroke-width="4"/>`],
    boot: ['0 0 100 100', () => `<path d="M30 10 h30 v44 q20 4 30 16 q4 10 -4 16 h-60 q-6 0 -6 -6 v-60 q0 -10 10 -10z" fill="${lg('#b9774a')}"/><path d="M24 76 h70" stroke-width="4"/><path d="M40 26 h14 M40 38 h14" stroke="#fff" stroke-width="4" stroke-opacity=".7"/>` + ol('M4 40 h14 M0 56 h14', '#9fe0ff', 4)],
    potionSmall: ['0 0 100 100', () => `<rect x="40" y="10" width="20" height="16" rx="4" fill="${lg('#b9774a')}"/><path d="M42 26 v12 q-24 8 -24 30 q0 24 32 24 q32 0 32 -24 q0 -22 -24 -30 v-12 z" fill="${rg('#ff4d8d')}"/><path d="M22 62 q28 10 56 0" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".5"/>` + shine('M30 58 q2 -10 10 -14')],
    potionBig: ['0 0 100 100', () => `<rect x="38" y="6" width="24" height="16" rx="4" fill="${lg('#b9774a')}"/><path d="M40 22 v12 q-28 10 -28 32 q0 28 38 28 q38 0 38 -28 q0 -22 -28 -32 v-12 z" fill="${rg('#ffd93b')}"/><path d="${starPath(50, 64, 12, 5)}" fill="#fff6a8" stroke-width="2.6"/>` + shine('M24 56 q2 -10 12 -16')],
    fire: ['0 0 100 100', () => flame(50, 56, 1.1)],
    water: ['0 0 100 100', () => `<path d="M50 6 C66 32 82 48 82 66 A32 32 0 0 1 18 66 C18 48 34 32 50 6 Z" fill="${rg('#2f9bff')}"/>` + shine('M32 62 q0 -12 10 -22', 4.5)],
    leaf: ['0 0 100 100', () => `<path d="M14 86 Q8 30 60 14 Q86 8 92 10 Q94 40 82 62 Q62 94 14 86 Z" fill="${rg('#3fcf5a')}"/><path d="M16 84 Q46 54 76 26 M40 62 L36 44 M52 50 L66 52 M30 72 L46 74" fill="none" stroke-width="3"/>`],
    storm: ['0 0 100 100', () => `<path d="M56 4 L22 54 H46 L36 96 L78 40 H54 Z" fill="${rg('#fff27a')}"/>` + shine('M48 16 L34 40', 3.4)],
    lock: ['0 0 100 100', () => `<path d="M32 44 V32 q0 -18 18 -18 q18 0 18 18 V44" fill="none" stroke-width="8"/><rect x="20" y="42" width="60" height="48" rx="10" fill="${lg('#ffd93b')}"/><circle cx="50" cy="62" r="6" fill="${INK}"/><path d="M50 64 v12" stroke-width="5"/>`],
    crown: ['0 0 100 100', () => `<path d="M12 78 L8 26 L32 50 L50 16 L68 50 L92 26 L88 78 Z" fill="${lg('#ffd93b')}"/><rect x="12" y="68" width="76" height="12" fill="#ffb800"/><circle cx="50" cy="56" r="6" fill="#ff4d6d" stroke-width="2.6"/>`],
    trophy: ['0 0 100 100', () => `<path d="M26 16 h48 v20 q0 26 -24 28 q-24 -2 -24 -28 z" fill="${lg('#ffd93b')}"/><path d="M26 22 q-16 0 -14 14 q2 12 18 12 M74 22 q16 0 14 14 q-2 12 -18 12" fill="none" stroke-width="5"/><path d="M44 64 h12 v12 h-12 z" fill="#ffb800"/><rect x="28" y="76" width="44" height="14" rx="4" fill="${lg('#b9774a')}"/>`],
    home: ['0 0 100 100', () => `<path d="M20 48 h60 v38 q0 4 -4 4 h-52 q-4 0 -4 -4 z" fill="${lg('#fff6e0')}"/><path d="M8 54 L50 14 L92 54 q-4 4 -8 1 L50 24 L16 55 q-4 3 -8 -1 z" fill="${lg('#ff4d6d')}"/><path d="M40 90 v-20 q10 -10 20 0 v20 z" fill="#8b5cff"/>`],
    wand: ['0 0 100 100', () => ol('M20 82 L66 36', '#9a6a3c', 7) + `<circle cx="72" cy="28" r="24" fill="${glow('#fff27a')}" stroke="none"/><path d="${starPath(72, 28, 16, 7)}" fill="${rg('#ffd93b')}"/>`],
    bulb: ['0 0 100 100', () => `<circle cx="50" cy="40" r="40" fill="${glow('#fff27a', .6)}" stroke="none"/><path d="M50 8 a28 28 0 0 1 16 50 q-4 4 -4 12 h-24 q0 -8 -4 -12 a28 28 0 0 1 16 -50z" fill="${rg('#fff27a')}"/><rect x="38" y="70" width="24" height="16" rx="4" fill="${lg('#b9c7d9')}"/>`],
    check: ['0 0 100 100', () => ol('M18 52 L40 74 L82 28', '#4cd98a', 11)],
    cross: ['0 0 100 100', () => ol('M24 24 L76 76 M76 24 L24 76', '#ff4d6d', 11)],
    note: ['0 0 100 100', () => `<path d="M38 74 V22 L84 12 V62" fill="none" stroke-width="7"/><ellipse cx="28" cy="76" rx="14" ry="11" fill="${rg('#ff7eb6')}"/><ellipse cx="74" cy="64" rx="14" ry="11" fill="${rg('#ff7eb6')}"/>`],
    back: ['0 0 100 100', () => ol('M60 18 L28 50 L60 82', '#fff', 10)],
    swords: ['0 0 100 100', () => ol('M18 18 L78 78', '#e6eef7', 7) + ol('M82 18 L22 78', '#e6eef7', 7) + `<path d="M64 74 l12 -12 M24 62 l12 12" stroke-width="8"/>`],
    scroll: ['0 0 100 100', () => `<path d="M24 14 h52 q10 0 10 10 v52 q0 10 -10 10 h-46" fill="${lg('#fff3d0')}"/><path d="M24 14 q-12 0 -12 12 q0 8 10 8 h8 v42 q0 10 -10 10 q-10 0 -10 -10" fill="${lg('#ffe3a3')}"/>` +
      `<path d="M38 34 h34 M38 48 h34 M38 62 h22" stroke="#c98a4a" stroke-width="4"/><circle cx="72" cy="70" r="10" fill="${rg('#ff4d6d')}" stroke-width="3"/>`],
    medal: ['0 0 100 100', () => `<path d="M30 6 L44 44 L56 44 L70 6 Z" fill="${lg('#4da3ff')}"/><path d="M42 6 L50 30 L58 6" fill="none" stroke="#fff" stroke-width="3.5" stroke-opacity=".7"/>` +
      `<circle cx="50" cy="64" r="30" fill="${rg('#ffd93b')}"/><circle cx="50" cy="64" r="21" fill="none" stroke="#e0a800" stroke-width="4"/><path d="${starPath(50, 65, 12, 5)}" fill="${lg('#fff3a6')}" stroke="#c98a00" stroke-width="3"/>`],
    shield: ['0 0 100 100', () => `<path d="M50 6 L86 20 Q86 66 50 94 Q14 66 14 20 Z" fill="${lg('#4da3ff')}"/><path d="M50 18 L74 28 Q74 60 50 80 Z" fill="#fff" stroke="none" opacity=".35"/>`],

    /* ----- scenery (anchored at bottom centre) ----- */
    roundTree: ['0 0 120 150', () => `<path d="M52 148 Q54 116 48 92 h24 Q66 116 68 148 Z" fill="${lg('#9a6a3c', 1, 0)}"/>` + blob([[60, 56, 38], [30, 70, 24], [90, 70, 24], [44, 34, 22], [78, 36, 22]], rg('#4fcf5a', .4, .25)) +
      `<circle cx="44" cy="44" r="10" fill="#9ff58a" stroke="none" opacity=".6"/><circle cx="36" cy="66" r="4" fill="#ff4d6d" stroke-width="2"/><circle cx="76" cy="54" r="4" fill="#ff4d6d" stroke-width="2"/><circle cx="64" cy="80" r="4" fill="#ff4d6d" stroke-width="2"/>`],
    lolliTree: ['0 0 100 160', () => `<path d="M46 158 V80 h8 V158 Z" fill="#fff"/><path d="M46 92 l8 -6 M46 110 l8 -6 M46 128 l8 -6 M46 146 l8 -6" stroke="#ff4d8d" stroke-width="4"/>` +
      `<circle cx="50" cy="50" r="38" fill="${rg('#ff9ec7')}"/><path d="${spiral(50, 50, 3, 34)}" fill="none" stroke="#fff" stroke-width="7" stroke-opacity=".9"/>` + shine('M22 40 q6 -18 22 -24', 4.5)],
    flowers: ['0 0 90 60', () => `<path d="M20 60 V34 M44 60 V24 M68 60 V36" stroke="#2f9b4a" stroke-width="3.5"/><path d="M44 46 q-10 -6 -14 2 q8 6 14 -2z M44 40 q10 -6 14 2 q-8 6 -14 -2z" fill="#4fcf5a" stroke-width="2.4"/>` +
      flower(20, 30, 7, '#ff7eb6') + flower(44, 20, 8, '#9b6bff') + flower(68, 32, 7, '#ff9f1c')],
    bush: ['0 0 110 64', () => blob([[30, 40, 22], [56, 30, 28], [82, 40, 22]], rg('#3fbf55', .4, .2)) + `<rect x="6" y="54" width="98" height="10" fill="#3fbf55" stroke="none"/>` +
      `<circle cx="40" cy="30" r="4" fill="#ff4d6d" stroke-width="2"/><circle cx="64" cy="22" r="4" fill="#ff4d6d" stroke-width="2"/><circle cx="76" cy="40" r="4" fill="#ff4d6d" stroke-width="2"/>` + shine('M36 24 q6 -10 16 -12', 3, .5)],
    grass: ['0 0 60 34', () => `<path d="M8 34 Q10 16 4 6 Q16 16 18 34 M22 34 Q24 10 30 0 Q32 18 32 34 M36 34 Q40 16 52 8 Q46 22 46 34" fill="${lg('#4fcf5a')}" stroke-width="3"/>`],
    mushroomRed: ['0 0 70 70', () => `<path d="M26 68 Q24 46 28 36 h14 Q46 46 44 68 Z" fill="${lg('#fff1d0', 1, 0)}"/><path d="M4 40 Q6 6 35 6 Q64 6 66 40 Q35 48 4 40 Z" fill="${rg('#ff4d4d')}"/>` +
      `<circle cx="22" cy="24" r="5" fill="#fff" stroke="none"/><circle cx="42" cy="16" r="6" fill="#fff" stroke="none"/><circle cx="52" cy="32" r="4" fill="#fff" stroke="none"/>`],
    mushroomBlue: ['0 0 70 80', () => `<ellipse cx="35" cy="34" rx="36" ry="30" fill="${glow('#7cf3ff', .45)}" stroke="none"/><path d="M28 78 Q26 54 30 44 h12 Q46 54 42 78 Z" fill="${lg('#e6f7ff', 1, 0)}"/>` +
      `<path d="M6 46 Q8 14 35 14 Q62 14 64 46 Q35 54 6 46 Z" fill="${rg('#3fa7ff')}"/><circle cx="24" cy="30" r="4" fill="#bff7ff" stroke="none"/><circle cx="44" cy="24" r="5" fill="#bff7ff" stroke="none"/>`],
    mushroomBig: ['0 0 150 180', () => `<path d="M48 178 Q42 120 52 92 h46 Q108 120 102 178 Z" fill="${lg('#fff1d0', 1, 0)}"/><path d="M64 178 v-26 q11 -14 22 0 v26 z" fill="${lg('#9a6a3c')}"/><circle cx="82" cy="164" r="2.4" fill="${INK}"/>` +
      `<circle cx="75" cy="124" r="9" fill="${lg('#fff27a')}"/><path d="M66 124 h18 M75 115 v18" stroke-width="2.4"/>` +
      `<path d="M6 96 Q10 14 75 12 Q140 14 144 96 Q75 112 6 96 Z" fill="${rg('#b26bff', .4, .25)}"/>` +
      `<circle cx="40" cy="56" r="10" fill="#f3e6ff" stroke="none"/><circle cx="80" cy="36" r="13" fill="#f3e6ff" stroke="none"/><circle cx="112" cy="66" r="9" fill="#f3e6ff" stroke="none"/><circle cx="70" cy="80" r="7" fill="#f3e6ff" stroke="none"/>` + shine('M26 60 q10 -30 40 -38', 5, .6)],
    pineTree: ['0 0 100 160', () => `<rect x="42" y="128" width="16" height="30" fill="${lg('#7a4a2a', 1, 0)}"/>` +
      `<path d="M50 70 L90 132 H10 Z" fill="${lg('#2f9b5a')}"/><path d="M50 38 L82 96 H18 Z" fill="${lg('#36ad62')}"/><path d="M50 6 L74 60 H26 Z" fill="${lg('#43c070')}"/>` + shine('M44 22 L34 50', 3, .5)],
    pineSnow: ['0 0 100 160', () => S.pineTree[1]() + `<path d="M50 6 L62 32 Q56 28 50 34 Q44 28 38 32 Z M50 38 L64 62 Q58 60 52 66 Q46 60 36 64 Z M50 70 L68 96 Q60 94 54 100 Q46 94 32 98 Z" fill="#fff" stroke-width="2.6"/>`],
    fireflies: ['0 0 90 90', () => [[20, 30], [60, 18], [74, 58], [34, 66], [50, 44]].map(([x, y], i) => `<circle class="twinkle" style="animation-delay:${-i * .4}s" cx="${x}" cy="${y}" r="10" fill="${glow('#fff27a', .9)}" stroke="none"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fffbd0" stroke="none"/>`).join('')],
    rock: ['0 0 80 50', () => `<path d="M6 48 Q4 24 22 16 Q36 4 54 12 Q74 18 76 48 Z" fill="${rg('#a9b3c4', .4, .2)}"/>` + shine('M20 28 q8 -12 22 -12', 3, .6)],
    palmTree: ['0 0 140 180', () => `<path d="M64 178 Q60 120 74 64 h12 Q74 120 80 178 Z" fill="${lg('#c98a4a', 1, 0)}"/><path d="M66 150 h14 M68 124 h12 M71 98 h11" stroke-width="2.6"/>` +
      ['M80 62 Q50 30 12 50 Q44 46 80 62', 'M80 62 Q110 30 134 52 Q104 44 80 62', 'M80 60 Q70 20 40 14 Q66 30 80 60', 'M80 60 Q96 18 124 20 Q98 32 80 60', 'M80 64 Q48 66 30 92 Q58 72 80 64', 'M80 64 Q112 66 126 92 Q100 72 80 64']
        .map(d => `<path d="${d}" fill="${lg('#3fcf5a')}"/>`).join('') +
      `<circle cx="74" cy="68" r="7" fill="${rg('#8b5a3c')}"/><circle cx="86" cy="70" r="7" fill="${rg('#8b5a3c')}"/>`],
    shell: ['0 0 60 46', () => `<path d="M30 44 L6 26 Q8 4 30 4 Q52 4 54 26 Z" fill="${rg('#ffb3c7')}"/><path d="M30 44 L18 8 M30 44 V4 M30 44 L42 8 M30 44 L10 22 M30 44 L50 22" stroke-width="2.4"/><path d="M22 44 h16 l-4 -6 h-8 z" fill="#ffb3c7" stroke-width="2.4"/>`],
    coral: ['0 0 80 80', () => ol('M40 80 V40 M40 54 Q22 46 20 24 M40 46 Q58 40 60 18 M20 34 Q10 30 8 20 M60 28 Q70 22 72 12 M40 40 V16', '#ff7a8f', 8)],
    starfish: ['0 0 60 60', () => `<path d="${starPath(30, 32, 28, 12, 5, -90)}" fill="${rg('#ff9f1c')}"/>` + [[30, 14], [16, 28], [44, 28], [22, 44], [38, 44], [30, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff3d0" stroke="none"/>`).join('')],
    umbrella: ['0 0 100 120', () => `<path d="M50 30 V118" stroke-width="4"/><path d="M6 46 Q10 6 50 6 Q90 6 94 46 Q72 38 50 46 Q28 38 6 46 Z" fill="${stops(['#ff4d6d', '#fff', '#ff4d6d', '#fff', '#ff4d6d'], 1, 0)}"/><circle cx="50" cy="5" r="4" fill="#ffd93b" stroke-width="2.4"/>`],
    crystal: ['0 0 80 110', () => crystalArt('#7cf3ff', '#5fd8ff', '#8fe9ff')],
    crystalPink: ['0 0 80 110', () => crystalArt('#ff9ee6', '#ff7ad6', '#ffb8ee')],
    stalagmite: ['0 0 70 120', () => `<path d="M8 118 Q20 70 36 4 Q50 70 62 118 Z" fill="${lg('#8a7ac9', 1, 0)}"/><path d="M28 60 q6 -8 12 0 M24 86 q10 -8 20 0" fill="none" stroke-width="2.4" opacity=".6"/>`],
    glowMushroom: ['0 0 60 64', () => `<ellipse cx="30" cy="28" rx="32" ry="26" fill="${glow('#7cffb2', .5)}" stroke="none"/><path d="M24 62 Q22 44 26 36 h8 Q38 44 36 62 Z" fill="#e6fff2"/><path d="M6 38 Q8 12 30 12 Q52 12 54 38 Q30 44 6 38 Z" fill="${rg('#2fe08a')}"/><circle cx="22" cy="26" r="3.4" fill="#d9ffe9" stroke="none"/><circle cx="38" cy="22" r="4" fill="#d9ffe9" stroke="none"/>`],
    snowRock: ['0 0 80 54', () => S.rock[1]() + `<path d="M14 26 Q20 14 34 10 Q50 6 60 14 Q68 20 70 30 Q60 24 50 28 Q40 22 30 28 Q22 24 14 26 Z" fill="#fff" stroke-width="2.6"/>`],
    cloudPuff: ['0 0 130 70', () => blob([[34, 44, 22], [62, 32, 28], [94, 42, 24], [112, 52, 14], [16, 54, 12]], rg('#ffffff', .4, .2)) + `<rect x="8" y="56" width="114" height="10" fill="#fff" stroke="none"/>`],
    snowman: ['0 0 80 110', () => `<circle cx="40" cy="80" r="26" fill="${rg('#ffffff')}"/><circle cx="40" cy="40" r="18" fill="${rg('#ffffff')}"/>` + eye(34, 38, 2.6) + eye(46, 38, 2.6) +
      `<path d="M40 44 L54 48 L40 48 Z" fill="#ff9f1c" stroke-width="2.4"/><path d="M24 54 q16 8 32 0 l2 8 q-18 6 -36 0z" fill="#ff4d6d" stroke-width="2.6"/><path d="M26 24 h28 l-4 -16 h-20 z" fill="${lg('#3b2f52')}"/>` +
      `<circle cx="40" cy="74" r="2.6" fill="${INK}"/><circle cx="40" cy="86" r="2.6" fill="${INK}"/>`],
    lavaRock: ['0 0 90 60', () => `<path d="M6 58 Q4 30 24 20 Q40 6 60 16 Q84 22 86 58 Z" fill="${rg('#4a3a48', .4, .2)}"/><path d="M26 56 L34 36 L46 42 L52 26 M46 42 L64 40 L70 56" fill="none" stroke="#ff6a2b" stroke-width="6" opacity=".4"/><path d="M26 56 L34 36 L46 42 L52 26 M46 42 L64 40 L70 56" fill="none" stroke="#ffb347" stroke-width="2.6"/>`],
    deadTree: ['0 0 110 150', () => ol('M55 150 Q52 110 56 70 M56 92 Q36 80 26 54 M30 62 Q18 58 14 46 M56 80 Q78 66 84 40 M80 50 Q94 46 98 34 M56 70 Q58 46 50 26', '#5a3a3a', 8)],
    lavaPool: ['0 0 150 54', () => `<ellipse cx="75" cy="30" rx="72" ry="22" fill="${glow('#ff6a2b', .6)}" stroke="none"/><ellipse cx="75" cy="32" rx="64" ry="18" fill="${rg('#ff6a2b', .5, .4)}"/><ellipse cx="75" cy="30" rx="48" ry="10" fill="#ffb347" stroke="none" opacity=".7"/>` +
      `<circle class="bubble" cx="54" cy="28" r="4" fill="#ffd166" stroke-width="2"/><circle class="bubble" style="animation-delay:-.8s" cx="94" cy="32" r="3" fill="#ffd166" stroke-width="2"/>`],
    ventSmoke: ['0 0 90 120', () => `<circle class="smoke" cx="45" cy="50" r="14" fill="#c9b8c4" stroke="none" opacity=".6"/><circle class="smoke" style="animation-delay:-1s" cx="52" cy="40" r="12" fill="#c9b8c4" stroke="none" opacity=".5"/>` +
      `<path d="M10 118 Q20 70 34 66 h22 Q70 70 80 118 Z" fill="${rg('#5a4048', .4, .2)}"/><ellipse cx="45" cy="68" rx="12" ry="4" fill="#ff6a2b" stroke-width="2.6"/>`],
    seaweed: ['0 0 70 150', () => ol('M22 150 Q8 122 22 98 Q36 72 20 46 Q10 26 22 6', '#2fbf71', 8) + ol('M44 150 Q58 126 44 102 Q32 80 48 58 Q58 40 48 22', '#5fd88a', 7) + ol('M56 150 Q66 134 58 118', '#2fbf71', 6)],
    bubbleCluster: ['0 0 60 80', () => [[30, 64, 12], [18, 38, 8], [40, 30, 10], [26, 12, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${glow('#dff7ff', .5)}" stroke="#8fd3ff" stroke-width="3"/>` + shine(`M${x - r * .5} ${y - r * .2} q${r * .2} ${-r * .5} ${r * .6} ${-r * .6}`, 2.4, .9)).join('')],
    cloudTree: ['0 0 120 160', () => `<path d="M54 158 Q56 122 50 96 h20 Q64 122 66 158 Z" fill="${lg('#e8dcff', 1, 0)}"/>` +
      blob([[60, 58, 36], [32, 72, 22], [88, 72, 22], [44, 36, 22], [78, 36, 22]], rg('#ffffff', .4, .2)) +
      `<circle cx="40" cy="60" r="10" fill="#ffd6ec" stroke="none" opacity=".7"/><circle cx="80" cy="50" r="9" fill="#d9f2ff" stroke="none" opacity=".8"/>` +
      `<path d="${starPath(62, 70, 7, 3)}" fill="#ffd93b" stroke-width="2.2"/><path d="${starPath(36, 46, 5, 2.2)}" fill="#ffd93b" stroke-width="2"/>`],
    rainbow: ['0 0 170 100', () => ['#ff4d6d', '#ff9f1c', '#ffd93b', '#4cd98a', '#2f9bff', '#8b5cff'].map((c, i) => { const r = 72 - i * 8; return `<path d="M${85 - r} 92 A${r} ${r} 0 0 1 ${85 + r} 92" fill="none" stroke="${c}" stroke-width="8.5"/>`; }).join('') +
      `<path d="M13 92 A72 72 0 0 1 157 92 M37 92 A48 48 0 0 1 133 92" fill="none" stroke-width="3.5"/>` + blob([[16, 88, 14], [32, 92, 11], [4, 94, 8]], '#fff') + blob([[154, 88, 14], [138, 92, 11], [166, 94, 8]], '#fff')],
    castleTower: ['0 0 100 180', () => blob([[30, 166, 16], [70, 166, 16], [50, 170, 14]], '#fff') +
      `<path d="M26 162 V70 h48 v92 z" fill="${lg('#fff0fa', 1, 0)}"/><path d="M26 70 v-10 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v6 h8 v-6 h0 v10 z" fill="#fff0fa"/>` +
      `<path d="M20 70 L50 8 L80 70 Z" fill="${lg('#ff7eb6')}"/><path d="M50 8 V-6 l14 4 l-14 4" fill="#ffd93b" stroke-width="2.6"/>` +
      `<rect x="42" y="88" width="16" height="22" rx="8" fill="${lg('#9fe0ff')}"/><path d="M42 162 v-26 q8 -12 16 0 v26 z" fill="${lg('#c98a4a')}"/>` + `<path d="${starPath(50, 44, 7, 3)}" fill="#fff" stroke-width="2.2"/>`],
    lantern: ['0 0 60 150', () => `<circle cx="30" cy="34" r="30" fill="${glow('#fff27a', .55)}" stroke="none"/><rect x="26" y="50" width="8" height="100" fill="${lg('#3b2f52', 1, 0)}"/>` +
      `<path d="M16 22 h28 l-4 30 h-20 z" fill="${rg('#fff27a')}"/><path d="M12 22 h36 l-8 -10 h-20 z" fill="${lg('#3b2f52')}"/><path d="M18 140 h24 v10 h-24 z" fill="${lg('#3b2f52')}"/>` + shine('M22 28 v18', 2.6, .9)],
    moonFlower: ['0 0 70 80', () => `<ellipse cx="35" cy="30" rx="34" ry="30" fill="${glow('#c9b8ff', .5)}" stroke="none"/><path d="M35 80 V40" stroke="#3fae7a" stroke-width="4"/><path d="M35 62 q-14 -8 -18 2 q10 6 18 -2z" fill="#4cd98a" stroke-width="2.4"/>` +
      [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="${(35 + Math.cos(a * Math.PI / 180) * 11).toFixed(1)}" cy="${(30 + Math.sin(a * Math.PI / 180) * 11).toFixed(1)}" rx="9" ry="6" transform="rotate(${a} ${(35 + Math.cos(a * Math.PI / 180) * 11).toFixed(1)} ${(30 + Math.sin(a * Math.PI / 180) * 11).toFixed(1)})" fill="${rg('#efe9ff')}" stroke-width="2.4"/>`).join('') +
      `<circle cx="35" cy="30" r="6" fill="#fff27a" stroke-width="2.4"/>`],
    chest: ['0 0 80 70', () => `<path d="M8 34 h64 v30 q0 4 -4 4 h-56 q-4 0 -4 -4 z" fill="${lg('#b9774a')}"/><path d="M8 34 Q8 10 40 10 Q72 10 72 34 Z" fill="${lg('#c98a4a')}"/>` +
      `<path d="M8 34 h64 M24 12 V68 M56 12 V68" stroke="#ffd93b" stroke-width="5"/><path d="M8 34 h64" stroke-width="3.5"/><rect x="33" y="28" width="14" height="16" rx="3" fill="${lg('#ffd93b')}"/>`],
    chestOpen: ['0 0 80 70', () => `<path d="M10 30 Q10 2 40 2 Q70 2 70 30 Z" transform="translate(0 -8) rotate(-12 10 30)" fill="${lg('#c98a4a')}"/><ellipse cx="40" cy="34" rx="30" ry="10" fill="${glow('#fff27a', .9)}" stroke="none"/>` +
      `<path d="M8 34 h64 v30 q0 4 -4 4 h-56 q-4 0 -4 -4 z" fill="${lg('#b9774a')}"/><path d="M24 34 V68 M56 34 V68" stroke="#ffd93b" stroke-width="5"/><path d="M8 34 h64" stroke-width="3.5"/>`],
    gate: ['0 0 220 240', () => `<ellipse cx="110" cy="130" rx="90" ry="100" fill="${glow('#c78bff', .5)}" stroke="none"/>` +
      `<path d="M30 238 V110 Q30 30 110 30 Q190 30 190 110 V238 H160 V112 Q160 62 110 62 Q60 62 60 112 V238 Z" fill="${lg('#9da8c4', 1, .4)}"/>` +
      `<path d="M60 238 V112 Q60 62 110 62 Q160 62 160 112 V238 Z" fill="${rg('#8b5cff', .5, .5)}"/>` +
      `<path class="swirl" d="${spiral(110, 150, 3, 44)}" fill="none" stroke="#e8d6ff" stroke-width="6" stroke-opacity=".8"/>` +
      `<path d="M30 110 h30 M30 160 h30 M30 210 h30 M160 110 h30 M160 160 h30 M160 210 h30 M76 46 l10 22 M144 46 l-10 22 M110 30 v32" stroke-width="3"/>` +
      `<path d="${starPath(110, 22, 16, 7)}" fill="${rg('#ffd93b')}"/>`],
    signpost: ['0 0 80 100', () => `<rect x="36" y="30" width="8" height="70" fill="${lg('#9a6a3c', 1, 0)}"/><path d="M6 14 h56 l14 14 l-14 14 h-56 z" fill="${lg('#c98a4a')}"/><path d="M14 22 h40 M14 32 h30" stroke="#7a4a2a" stroke-width="3"/>`],
    house: ['0 0 120 120', () => `<path d="M20 60 h80 v56 h-80 z" fill="${lg('#fff1d0')}"/><path d="M50 116 v-26 q10 -10 20 0 v26 z" fill="${lg('#9a6a3c')}"/><rect x="28" y="72" width="16" height="16" rx="3" fill="${lg('#9fe0ff')}"/><rect x="76" y="72" width="16" height="16" rx="3" fill="${lg('#9fe0ff')}"/>` +
      `<path d="M6 66 Q20 8 60 6 Q100 8 114 66 Q60 56 6 66 Z" fill="${rg('#ff6b6b', .4, .2)}"/><circle cx="40" cy="38" r="6" fill="#fff" stroke="none" opacity=".7"/><circle cx="74" cy="28" r="7" fill="#fff" stroke="none" opacity=".7"/>` +
      `<rect x="80" y="10" width="12" height="22" fill="${lg('#b9774a')}"/>`],
    tower: ['0 0 120 200', () => `<path d="M30 198 V80 h60 v118 z" fill="${lg('#c9d2ea', 1, 0)}"/><path d="M30 120 h60 M30 160 h60 M50 80 v40 M70 120 v40 M50 160 v38" stroke-width="2.4" opacity=".5"/>` +
      `<path d="M50 198 v-24 q10 -12 20 0 v24 z" fill="${lg('#9a6a3c')}"/><rect x="50" y="96" width="20" height="24" rx="10" fill="${lg('#fff27a')}"/>` +
      `<path d="M20 84 L60 4 L100 84 Z" fill="${lg('#8b5cff')}"/><path d="M22 84 h76" stroke-width="4"/><path d="${starPath(60, 50, 9, 4)}" fill="#ffd93b" stroke-width="2.4"/>` +
      `<path d="M60 4 V-10 l16 5 l-16 5" fill="#ff4d6d" stroke-width="2.6"/>`],
    fountain: ['0 0 120 90', () => `<ellipse cx="60" cy="70" rx="56" ry="18" fill="${lg('#c9d2ea')}"/><ellipse cx="60" cy="66" rx="44" ry="11" fill="${rg('#5ab8ff')}"/><rect x="54" y="30" width="12" height="36" fill="${lg('#c9d2ea', 1, 0)}"/>` +
      `<path d="M60 30 q-30 -10 -34 30 M60 30 q30 -10 34 30 M60 30 q-12 -24 0 -28 q12 4 0 28" fill="none" stroke="#9fe0ff" stroke-width="4"/>`]
  };

  function svg(name, cls) {
    const e = S[name]; if (!e) return '';
    const inner = e[1]();
    return wrap(e[0], inner, cls || 'art-' + name);
  }
  function box(name) { const e = S[name]; if (!e) return [100, 100]; const v = e[0].split(' ').map(Number); return [v[2], v[3]]; }

  window.Art = { svg, wizard, creature, box, mix, L, D, starPath, INK, names: Object.keys(S) };
})();
