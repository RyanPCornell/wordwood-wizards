/* Wordwood Wizards 2: combo streaks, daily quests and badges */
(function () {
  const { A, esc } = UI;

  /* ================= combo streak ================= */
  // every word spelled right in a row (without peeking) adds to the combo; a miss resets it
  let combo = 0;
  const Combo = {
    get value() { return combo; },
    mult: () => 1 + Math.min(combo, 10) * .06, // up to x1.6 at 10 in a row
    word(ok) {
      const s = Save.s;
      if (ok) {
        combo++;
        if (combo > (s.stats.maxCombo || 0)) s.stats.maxCombo = combo;
        Quests.track('combo', combo, true);
      } else combo = 0;
      document.dispatchEvent(new CustomEvent('combo', { detail: combo }));
      Badges.check();
    },
    reset() { combo = 0; document.dispatchEvent(new CustomEvent('combo', { detail: 0 })); }
  };

  /* ================= daily quests ================= */
  const QT = {
    spell:    { goals: [15, 25, 40], icon: 'book',   text: n => `Spell ${n} words correctly` },
    win:      { goals: [2, 3, 5],    icon: 'swords', text: n => `Win ${n} battles` },
    perfect:  { goals: [1, 2, 3],    icon: 'star',   text: n => `Cast ${n} perfect spell${n > 1 ? 's' : ''}` },
    combo:    { goals: [5, 8, 12],   icon: 'fire',   text: n => `Reach a ${n}-word combo streak`, max: true },
    arena:    { goals: [1, 1, 2],    icon: 'trophy', text: n => n > 1 ? `Play the Spelling Arena ${n} times` : 'Play the Spelling Arena' },
    chest:    { goals: [1, 2, 2],    icon: 'chest',  text: n => `Open ${n} treasure chest${n > 1 ? 's' : ''}` },
    befriend: { goals: [1, 1, 1],    icon: 'heart',  text: () => 'Befriend a new Wordling' }
  };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  function seeded(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return (h >>> 0) / 4294967296; }; }

  const Quests = {
    TYPES: QT,
    list() {
      const s = Save.s, d = today();
      if (!s.quests || s.quests.day !== d) {
        const R = seeded(d + s.name);
        const allPets = s.pets.length >= Object.keys(Data.CREATURES).length;
        const types = Object.keys(QT).filter(t => !(t === 'befriend' && allPets));
        const pick = [];
        while (pick.length < 3) { const t = types[Math.floor(R() * types.length)]; if (!pick.includes(t)) pick.push(t); }
        const diff = s.level < 6 ? 0 : s.level < 14 ? 1 : 2;
        s.quests = { day: d, bonus: false, list: pick.map(t => ({ t, goal: QT[t].goals[diff], prog: 0, done: false, claimed: false, gold: 30 + diff * 25 + s.level * 2, xp: 20 + s.level * 4 })) };
        Save.save();
      }
      return s.quests.list;
    },
    track(type, n = 1, isMax = false) {
      const list = Quests.list();
      list.forEach(q => {
        if (q.t !== type || q.done) return;
        q.prog = isMax ? Math.max(q.prog, n) : q.prog + n;
        if (q.prog >= q.goal) {
          q.prog = q.goal; q.done = true;
          Sound.SFX.chest();
          UI.toast(`Quest complete: ${QT[q.t].text(q.goal)}! Claim your reward on the quest board.`, 'scroll');
        }
      });
      Save.save(); Quests.badge();
    },
    claimable: () => Quests.list().some(q => q.done && !q.claimed) || (Quests.list().every(q => q.claimed) && !Save.s.quests.bonus),
    claim(i) {
      const s = Save.s, q = Quests.list()[i];
      if (!q || !q.done || q.claimed) return null;
      q.claimed = true; s.gold += q.gold; s.stats.questsDone++;
      const ups = Save.addXp(q.xp);
      Save.save(); Badges.check(); Quests.badge();
      return { gold: q.gold, xp: q.xp, ups };
    },
    claimBonus() {
      const s = Save.s;
      if (!Quests.list().every(q => q.claimed) || s.quests.bonus) return null;
      s.quests.bonus = true; s.gold += 100; s.potions.big++;
      Save.save(); Quests.badge();
      return { gold: 100 };
    },
    badge() { const b = document.getElementById('hud-quest-dot'); if (b) b.classList.toggle('on', Quests.claimable()); }
  };

  /* ================= badges ================= */
  const bosses = s => Data.ZONES.filter(z => (s.zones[z.id] || {}).boss).length;
  const BADGES = [
    { id: 'first_win',  name: 'First Victory',       icon: 'swords',  desc: 'Win your first battle',                 test: s => s.stats.wins >= 1 },
    { id: 'wins_25',    name: 'Battle Hero',         icon: 'swords',  desc: 'Win 25 battles',                        test: s => s.stats.wins >= 25 },
    { id: 'wins_100',   name: 'Legendary Wizard',    icon: 'crown',   desc: 'Win 100 battles',                       test: s => s.stats.wins >= 100 },
    { id: 'words_100',  name: 'Word Explorer',       icon: 'book',    desc: 'Spell 100 words correctly',             test: s => s.stats.correct >= 100 },
    { id: 'words_500',  name: 'Word Master',         icon: 'book',    desc: 'Spell 500 words correctly',             test: s => s.stats.correct >= 500 },
    { id: 'words_1000', name: 'Spelling Champion',   icon: 'trophy',  desc: 'Spell 1,000 words correctly',           test: s => s.stats.correct >= 1000 },
    { id: 'perfect_1',  name: 'Flawless',            icon: 'star',    desc: 'Cast a perfect spell',                  test: s => s.stats.perfect >= 1 },
    { id: 'perfect_25', name: 'Perfectionist',       icon: 'star',    desc: 'Cast 25 perfect spells',                test: s => s.stats.perfect >= 25 },
    { id: 'combo_10',   name: 'On Fire',             icon: 'fire',    desc: 'Reach a 10-word combo streak',          test: s => s.stats.maxCombo >= 10 },
    { id: 'combo_25',   name: 'Unstoppable',         icon: 'fire',    desc: 'Reach a 25-word combo streak',          test: s => s.stats.maxCombo >= 25 },
    { id: 'pets_3',     name: 'Pet Pal',             icon: 'paw',     desc: 'Have 3 pets',                           test: s => s.pets.length >= 3 },
    { id: 'pets_10',    name: 'Wordling Whisperer',  icon: 'paw',     desc: 'Have 10 pets',                          test: s => s.pets.length >= 10 },
    { id: 'pets_all',   name: 'Complete Collection', icon: 'heart',   desc: 'Befriend every Wordling',               test: s => s.pets.length >= Object.keys(Data.CREATURES).length },
    { id: 'evo_1',      name: 'Growing Up',          icon: 'sparkle', desc: 'Evolve a pet into its Super form',      test: s => s.stats.evos >= 1 || s.pets.some(p => p.lvl >= 5) },
    { id: 'evo_mega',   name: 'Mega Power',          icon: 'sparkle', desc: 'Evolve a pet into its Mega form',       test: s => s.stats.megas >= 1 || s.pets.some(p => p.lvl >= 10) },
    { id: 'boss_1',     name: 'Boss Buster',         icon: 'crown',   desc: 'Defeat your first boss',                test: s => bosses(s) >= 1 },
    { id: 'boss_all',   name: 'Hero of Wordwood',    icon: 'crown',   desc: 'Defeat all 9 bosses',                   test: s => bosses(s) >= Data.ZONES.length },
    { id: 'level_10',   name: 'Rising Star',         icon: 'bolt',    desc: 'Reach level 10',                        test: s => s.level >= 10 },
    { id: 'level_20',   name: 'Archmage',            icon: 'wand',    desc: 'Reach level 20',                        test: s => s.level >= 20 },
    { id: 'arena_10',   name: 'Arena Contender',     icon: 'trophy',  desc: 'Spell 10 words in one Spelling Arena',  test: s => s.arena.best >= 10 },
    { id: 'arena_25',   name: 'Arena Ace',           icon: 'trophy',  desc: 'Spell 25 words in one Spelling Arena',  test: s => s.arena.best >= 25 },
    { id: 'quests_10',  name: 'Quest Keeper',        icon: 'scroll',  desc: 'Complete 10 daily quests',              test: s => s.stats.questsDone >= 10 },
    { id: 'chests_10',  name: 'Treasure Hunter',     icon: 'chest',   desc: 'Open 10 treasure chests',               test: s => s.stats.chests >= 10 }
  ];
  const Badges = {
    LIST: BADGES,
    // silent: award without the celebration (used when an older save is upgraded)
    check(silent) {
      const s = Save.s, got = [];
      BADGES.forEach(b => { if (!s.badges[b.id] && b.test(s)) { s.badges[b.id] = Date.now(); got.push(b); } });
      if (got.length) {
        Save.save();
        if (!silent) got.forEach((b, i) => setTimeout(() => { Sound.SFX.levelUp(); UI.toast(`New badge: <b>${esc(b.name)}</b>! ${esc(b.desc)}.`, 'medal'); }, i * 2800));
      }
      return got;
    },
    count: () => Object.keys(Save.s.badges).length
  };

  window.Progress = { Combo, Quests, Badges, today };
})();
