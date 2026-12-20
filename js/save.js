/* Saved game, player stats and word picking */
(function () {
  const KEY = 'wordwood.v1';
  const WORDS = window.WORD_DATA.map(r => ({ w: r[0], l: r[1], p: r[2] || '', alt: r[3] || [] }));
  const BY = Object.create(null); WORDS.forEach(o => { BY[o.w] = o; });
  const POS = { a: 'adjective', n: 'noun', np: 'plural noun', v: 'verb', r: 'adverb' };

  const DEFAULT_SETTINGS = { levels: [1, 2, 3], input: 'keyboard', peekFirst: true, showSecs: 2.5, sv: 2, tricky: true, useRatings: true, voice: '', rate: .85, music: 55, sfx: true };
  function fresh() {
    return {
      v: 1, created: false, name: '', look: { skin: Data.SKINS[1], hair: 'short', hairColor: Data.HAIRS[1], hat: 'pointy', robe: 'violet', wand: 'twig' },
      level: 1, xp: 0, hp: 102, gold: 20,
      owned: { hats: ['pointy'], robes: ['violet'], wands: ['twig'] }, potions: { small: 2, big: 0 },
      pets: [], activePet: 0, zones: {}, unlocked: 0,
      words: {}, stats: { spelled: 0, correct: 0, battles: 0, wins: 0, perfect: 0 }, recent: [],
      settings: Object.assign({}, DEFAULT_SETTINGS)
    };
  }
  let S = load();
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.v === 1) {
        const f = fresh(), st = Object.assign({}, DEFAULT_SETTINGS, s.settings || {});
        if (((s.settings || {}).sv || 1) < 2) { st.peekFirst = true; st.showSecs = 2.5; st.sv = 2; } // show-the-word-first became the default
        return Object.assign(f, s, { settings: st, stats: Object.assign(f.stats, s.stats || {}) });
      }
    } catch (e) { /* ignore */ }
    return fresh();
  }
  let saveTimer = null;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* full */ } }, 150); }

  /* ---------- player math ---------- */
  const xpNeed = l => 60 + l * 40;
  const maxHp = (l = S.level) => 90 + l * 12;
  const wand = () => Data.WANDS.find(w => w.id === S.look.wand) || Data.WANDS[0];
  const power = () => 12 + S.level * 4 + wand().power;
  function addXp(n) {
    S.xp += n; let ups = 0;
    while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; ups++; }
    if (ups) S.hp = maxHp();
    save(); return ups;
  }
  const zone = id => (S.zones[id] = S.zones[id] || { wins: 0, boss: false, chests: [] });
  const pet = () => S.pets[S.activePet] || null;

  /* ---------- Word Check ratings from Super Crazy Fun Spelling Fun Time (same website) ---------- */
  let ratings = null;
  function linkedRatings() {
    if (ratings) return ratings;
    try { ratings = (JSON.parse(localStorage.getItem('scfsft.v1') || 'null') || {}).ratings || {}; } catch (e) { ratings = {}; }
    return ratings;
  }
  const hasLinked = () => Object.keys(linkedRatings()).length > 0;

  /* ---------- word picking ---------- */
  const letters = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  function pool() {
    const lv = S.settings.levels.length ? S.settings.levels : [1, 2, 3];
    return WORDS.filter(o => lv.includes(o.l) && (S.settings.tricky || /^[a-z]+$/.test(o.w)));
  }
  function pick(n, zoneIdx = 0) {
    const P = pool(); if (!P.length) return [];
    const lvW = zoneIdx < 2 ? { 1: 3, 2: 1, 3: .35 } : zoneIdx < 4 ? { 1: 1.4, 2: 2, 3: .8 } : { 1: 1, 2: 1.5, 3: 1.6 };
    const R = S.settings.useRatings ? linkedRatings() : {};
    const recent = new Set(S.recent);
    const out = [];
    for (let k = 0; k < n; k++) {
      // weighted pick from a random sample of candidates
      let best = null, total = 0; const cand = [];
      for (let i = 0; i < 300; i++) {
        const o = P[Math.floor(Math.random() * P.length)];
        if (recent.has(o.w) || out.includes(o)) continue;
        const h = S.words[o.w] || { c: 0, m: 0 };
        const r = R[o.w] && R[o.w].r;
        let w = lvW[o.l] || 1;
        w *= 1 + Math.min(h.m, 4) * 1.5;            // missed before: much more likely
        w *= Math.pow(.6, Math.min(h.c, 4));          // already spelled right: less likely
        if (r === 'dont') w *= 3; else if (r === 'maybe') w *= 2; else if (r === 'know') w *= .5;
        cand.push([o, w]); total += w;
      }
      if (!cand.length) { best = P[Math.floor(Math.random() * P.length)]; }
      else { let x = Math.random() * total; for (const [o, w] of cand) { if ((x -= w) <= 0) { best = o; break; } } best = best || cand[cand.length - 1][0]; }
      out.push(best);
      S.recent.push(best.w); if (S.recent.length > 80) S.recent.shift();
    }
    save();
    return out;
  }
  function check(o, typed) {
    const t = letters(typed);
    return [o.w, ...o.alt].some(x => letters(x) === t);
  }
  function record(word, ok) {
    const h = S.words[word] = S.words[word] || { c: 0, m: 0 };
    if (ok) h.c++; else h.m++;
    h.t = Date.now();
    S.stats.spelled++; if (ok) S.stats.correct++;
    save();
  }
  function tricky() {
    return Object.entries(S.words).filter(([, h]) => h.m > 0).sort((a, b) => (b[1].m - b[1].c * .5) - (a[1].m - a[1].c * .5)).map(([w, h]) => ({ w, ...h, o: BY[w] }));
  }
  function exportCsv() {
    const rows = [['word', 'list', 'times correct', 'times missed', 'last practiced']];
    Object.entries(S.words).forEach(([w, h]) => rows.push([w, BY[w] ? ['', 'One Bee', 'Two Bee', 'Three Bee'][BY[w].l] : '', h.c, h.m, h.t ? new Date(h.t).toLocaleDateString() : '']));
    return rows.map(r => r.map(c => /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c).join(',')).join('\n');
  }
  function reset() { localStorage.removeItem(KEY); S = fresh(); }

  window.Save = {
    get s() { return S; }, get settings() { return S.settings; },
    save, reset, xpNeed, maxHp, power, wand, addXp, zone, pet, pick, check, record, tricky, exportCsv, letters, hasLinked,
    WORDS, BY, POS, refreshLinked() { ratings = null; }
  };
})();
