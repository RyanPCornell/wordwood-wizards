/* Title, character creator, village, shop, wardrobe, pets, spellbook, settings */
(function () {
  const { $, h, A, wait, esc } = UI;
  const GUIDE = () => Art.creature('gustowl', { acc: 'tophat' });

  /* ---------------- title ---------------- */
  function title() {
    const s = Save.s;
    const letters = (w, d) => [...w].map((c, i) => `<span style="animation-delay:${(d + i * .06).toFixed(2)}s">${c}</span>`).join('');
    $('#screen-title').innerHTML = `<div class="t-stars"></div>
      <div class="t-wrap">
        <h1 class="logo"><div class="l1">${letters('Wordwood', 0)}</div><div class="l2">${letters('Wizards', .5)}</div></h1>
        <p class="tag">A magical spelling adventure</p>
        <div class="t-cast">
          <div class="tc c1">${Art.creature('sproutle')}</div><div class="tc c2">${Art.creature('bubbit')}</div>
          <div class="tc wiz">${Art.wizard(s.created ? s.look : { hair: 'curly', hairColor: '#6b3e1f', skin: '#d9a273', robe: 'violet' }, 'cast')}</div>
          <div class="tc c3">${Art.creature('emberkit')}</div><div class="tc c4">${Art.creature('zappuff')}</div>
        </div>
        <div class="t-btns">${s.created ? `<button class="btn big green go">${A('wand')} Continue</button><button class="btn new">New wizard</button>` : `<button class="btn big green go">${A('wand')} Play!</button>`}</div>
        <p class="t-foot">Words from the 2027 Words of the Champions spelling bee list</p>
      </div>`;
    UI.screen('title');
    const st = $('#screen-title .t-stars');
    for (let i = 0; i < 40; i++) st.insertAdjacentHTML('beforeend', `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${-Math.random() * 3}s;transform:scale(${.4 + Math.random()})"></i>`);
    $('#screen-title .go').onclick = () => {
      Sound.audio(); Sound.SFX.tap();
      if (Save.s.created) UI.wipe(() => MapScreen.show());
      else UI.wipe(() => create());
    };
    const n = $('#screen-title .new');
    if (n) n.onclick = async () => { if (await UI.confirm('Start over with a new wizard? Your current progress will be erased.', 'Start over', 'Keep playing')) { Save.reset(); create(); } };
  }

  /* ---------------- character creator ---------------- */
  const FREE_ROBES = ['violet', 'ruby', 'ocean', 'forest'];
  function create() {
    const s = Save.s;
    let step = 1, starter = null;
    const L = s.look;
    $('#screen-create').innerHTML = `<div class="cr-wrap">
      <div class="cr-preview"><div class="cr-glow"></div><div class="cr-wiz"></div><div class="cr-platform"></div></div>
      <div class="cr-panel panel-card"></div></div>`;
    UI.screen('create');
    Sound.Music.play('village');
    const prev = () => { $('#screen-create .cr-wiz').innerHTML = Art.wizard(L, 'happy'); };
    const sw = (list, cur, key) => list.map(c => `<button class="swatch ${c === cur ? 'on' : ''}" data-k="${key}" data-v="${c}" style="background:${c}"></button>`).join('');
    function render() {
      const p = $('#screen-create .cr-panel');
      if (step === 1) {
        p.innerHTML = `<h2>Create your wizard</h2>
          <label class="fld">Wizard name<input id="cr-name" maxlength="14" placeholder="Type a name" value="${esc(s.name)}" autocomplete="off" autocapitalize="words"></label>
          <div class="opt"><span>Skin</span><div class="sws">${sw(Data.SKINS, L.skin, 'skin')}</div></div>
          <div class="opt"><span>Hair</span><div class="chips">${Data.HAIR_STYLES.map(x => `<button class="chip ${x === L.hair ? 'on' : ''}" data-k="hair" data-v="${x}">${x}</button>`).join('')}</div></div>
          <div class="opt"><span>Hair color</span><div class="sws">${sw(Data.HAIRS, L.hairColor, 'hairColor')}</div></div>
          <div class="opt"><span>Robe</span><div class="sws">${FREE_ROBES.map(id => { const r = Data.ROBES.find(x => x.id === id); return `<button class="swatch ${id === L.robe ? 'on' : ''}" data-k="robe" data-v="${id}" style="background:${r.color}"></button>`; }).join('')}</div></div>
          <button class="btn big green next">Next: choose a pet ${A('paw')}</button>`;
        p.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { L[b.dataset.k] = b.dataset.v; Sound.SFX.tap(); s.name = $('#cr-name').value; render(); prev(); });
        p.querySelector('.next').onclick = () => {
          s.name = ($('#cr-name').value || '').trim();
          if (!s.name) { Sound.SFX.wrong(); $('#cr-name').focus(); return UI.toast('Give your wizard a name!', 'wand'); }
          Sound.SFX.tap(); step = 2; render();
        };
      } else {
        p.innerHTML = `<h2>Choose your first pet</h2><p class="sub">Your pet joins every battle and helps attack.</p>
          <div class="starters">${Data.STARTERS.map(id => { const c = Data.CREATURES[id]; return `<button class="starter ${id === starter ? 'on' : ''}" data-id="${id}">
            <div class="sa">${Art.creature(id)}</div><b>${c.name}</b><span class="elb el-${c.el}">${A(c.el)} ${Data.ELEMENTS[c.el].name}</span><small>${c.desc}</small></button>`; }).join('')}</div>
          <div class="row"><button class="btn back">${A('back')} Back</button><button class="btn big green start" ${starter ? '' : 'disabled'}>Start adventure!</button></div>`;
        p.querySelectorAll('.starter').forEach(b => b.onclick = () => { starter = b.dataset.id; Sound.SFX.befriend(); render(); });
        p.querySelector('.back').onclick = () => { step = 1; render(); };
        p.querySelector('.start').onclick = async () => {
          const c = Data.CREATURES[starter];
          s.pets = [{ id: starter, name: c.name, el: c.el }]; s.activePet = 0;
          s.owned.robes = Array.from(new Set([...s.owned.robes, L.robe]));
          s.created = true; s.hp = Save.maxHp(); Save.save();
          await intro();
          UI.wipe(() => MapScreen.show());
        };
      }
    }
    render(); prev();
  }

  async function intro() {
    const pages = [
      `Welcome to Wordwood Island, <b>${esc(Save.s.name)}</b>! I'm Headmaster Hootsworth.`,
      'Wild Wordlings are causing mischief all over the island. Only a Word Wizard can calm them down!',
      'To cast a spell, listen to the words and <b>spell them</b>. More words spelled right means a stronger spell!',
      'Spell <b>every</b> word perfectly to raise a shield and give your pet a double-power move.',
      'Win 4 battles in a land to open the boss gate. Beat the boss to unlock the next land. Good luck!'
    ];
    for (let i = 0; i < pages.length; i++) {
      const b = UI.modal(`<div class="dialog"><div class="d-guide">${GUIDE()}</div><div class="d-bubble"><p>${pages[i]}</p>
        <button class="btn green d-next">${i === pages.length - 1 ? "Let's go!" : 'Next'}</button></div></div>`, { noClose: true, cls: 'dialog-panel' });
      Sound.SFX.tap();
      await new Promise(r => b.querySelector('.d-next').onclick = r);
    }
    UI.close();
  }

  /* ---------------- village ---------------- */
  function village() {
    const s = Save.s, full = s.hp >= Save.maxHp();
    const b = UI.modal(`<div class="village"><div class="vg-art">${Art.svg('tower')}${Art.svg('house')}${Art.svg('fountain')}${Art.svg('house')}</div>
      <h2>Wordwood Village</h2>
      <div class="vg-grid">
        <button class="vg fountain">${A('heart')}<b>Fountain</b><small>${full ? 'HP is full' : 'Rest and heal'}</small></button>
        <button class="vg shop">${A('bag')}<b>Shop</b><small>Hats, robes, wands</small></button>
        <button class="vg ward">${A('shirt')}<b>Wardrobe</b><small>Change your look</small></button>
        <button class="vg pets">${A('paw')}<b>Pet Den</b><small>${s.pets.length} pet${s.pets.length === 1 ? '' : 's'}</small></button>
        <button class="vg book">${A('book')}<b>Spellbook</b><small>Practice words</small></button>
        <button class="vg settings">${A('gear')}<b>Settings</b><small>Word lists & sound</small></button>
      </div></div>`, { cls: 'wide' });
    b.querySelector('.fountain').onclick = () => {
      if (Save.s.hp >= Save.maxHp()) return UI.toast('Your HP is already full!', 'heart');
      Save.s.hp = Save.maxHp(); Save.save(); Sound.SFX.heal(); UI.HUD.render();
      const c = UI.center(b.querySelector('.fountain')); UI.burst(c.x, c.y, ['#7cffb2', '#9fe0ff', '#fff'], 24, { dist: 120, fall: -60 });
      UI.toast('You feel refreshed! HP fully restored.', 'heart'); village();
    };
    b.querySelector('.shop').onclick = () => shop();
    b.querySelector('.ward').onclick = () => wardrobe();
    b.querySelector('.pets').onclick = () => pets();
    b.querySelector('.book').onclick = () => spellbook();
    b.querySelector('.settings').onclick = () => settings();
  }

  /* ---------------- shop ---------------- */
  function shop(tab = 'hats') {
    const s = Save.s;
    const tabs = { hats: 'Hats', robes: 'Robes', wands: 'Wands', potions: 'Potions' };
    let items = '';
    if (tab === 'hats') items = Data.HATS.map(x => card(x.id, x.name, x.price, s.owned.hats.includes(x.id), s.look.hat === x.id, Art.wizard(Object.assign({}, s.look, { hat: x.id }), 'happy'), 'hat')).join('');
    if (tab === 'robes') items = Data.ROBES.map(x => card(x.id, x.id[0].toUpperCase() + x.id.slice(1) + ' Robe', x.price, s.owned.robes.includes(x.id), s.look.robe === x.id, Art.wizard(Object.assign({}, s.look, { robe: x.id }), 'happy'), 'robe')).join('');
    if (tab === 'wands') items = Data.WANDS.map(x => card(x.id, x.name, x.price, s.owned.wands.includes(x.id), s.look.wand === x.id, Art.wizard(Object.assign({}, s.look, { wand: x.id }), 'cast'), 'wand', `+${x.power} power`)).join('');
    if (tab === 'potions') items = Data.POTIONS.map(x => `<div class="item"><div class="ia pot">${A(x.id === 'small' ? 'potionSmall' : 'potionBig')}</div><b>${x.name}</b><small>Heals ${x.heal >= 1 ? 'all' : Math.round(x.heal * 100) + '%'} HP · you have ${s.potions[x.id]}</small>
      <button class="btn green buy" data-pot="${x.id}" ${s.gold < x.price ? 'disabled' : ''}>${A('coin')} ${x.price}</button></div>`).join('');
    const b = UI.modal(`<div class="shop"><div class="m-head"><h2>${A('bag')} Shop</h2><div class="gold">${A('coin')} ${s.gold}</div></div>
      <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${v}</button>`).join('')}</div>
      <div class="items">${items}</div></div>`, { cls: 'wide' });
    b.querySelectorAll('.tab').forEach(t => t.onclick = () => { Sound.SFX.tap(); shop(t.dataset.t); });
    b.querySelectorAll('.buy').forEach(btn => btn.onclick = () => {
      if (btn.dataset.pot) {
        const p = Data.POTIONS.find(x => x.id === btn.dataset.pot);
        if (s.gold < p.price) return; s.gold -= p.price; s.potions[p.id]++;
      } else {
        const kind = btn.dataset.kind, list = { hat: Data.HATS, robe: Data.ROBES, wand: Data.WANDS }[kind], it = list.find(x => x.id === btn.dataset.id);
        const key = kind + 's';
        if (!s.owned[key].includes(it.id)) { if (s.gold < it.price) return; s.gold -= it.price; s.owned[key].push(it.id); }
        s.look[kind] = it.id;
      }
      Save.save(); Sound.SFX.coin(); UI.HUD.render(); shop(tab);
    });
  }
  function card(id, name, price, owned, on, art, kind, extra = '') {
    return `<div class="item ${on ? 'on' : ''}"><div class="ia">${art}</div><b>${esc(name)}</b>${extra ? `<small>${extra}</small>` : ''}
      <button class="btn ${owned ? '' : 'green'} buy" data-id="${id}" data-kind="${kind}" ${on || (!owned && Save.s.gold < price) ? 'disabled' : ''}>${on ? 'Wearing' : owned ? 'Wear' : `${A('coin')} ${price}`}</button></div>`;
  }

  /* ---------------- wardrobe ---------------- */
  function wardrobe() {
    const s = Save.s, L = s.look;
    const sw = (list, cur, key) => list.map(c => `<button class="swatch ${c === cur ? 'on' : ''}" data-k="${key}" data-v="${c}" style="background:${c}"></button>`).join('');
    const b = UI.modal(`<div class="ward"><div class="m-head"><h2>${A('shirt')} Wardrobe</h2></div><div class="wd-grid">
      <div class="wd-prev">${Art.wizard(L, 'happy')}</div><div class="wd-opts">
      <div class="opt"><span>Skin</span><div class="sws">${sw(Data.SKINS, L.skin, 'skin')}</div></div>
      <div class="opt"><span>Hair</span><div class="chips">${Data.HAIR_STYLES.map(x => `<button class="chip ${x === L.hair ? 'on' : ''}" data-k="hair" data-v="${x}">${x}</button>`).join('')}</div></div>
      <div class="opt"><span>Hair color</span><div class="sws">${sw(Data.HAIRS, L.hairColor, 'hairColor')}</div></div>
      <div class="opt"><span>Hat</span><div class="chips">${s.owned.hats.map(id => `<button class="chip ${id === L.hat ? 'on' : ''}" data-k="hat" data-v="${id}">${esc(Data.HATS.find(x => x.id === id).name)}</button>`).join('')}</div></div>
      <div class="opt"><span>Robe</span><div class="sws">${s.owned.robes.map(id => { const r = Data.ROBES.find(x => x.id === id); return `<button class="swatch ${id === L.robe ? 'on' : ''}" data-k="robe" data-v="${id}" style="background:${r.color === 'rainbow' ? 'linear-gradient(90deg,#ff4d6d,#ffd93b,#4cd98a,#2f9bff,#8b5cff)' : r.color}"></button>`; }).join('')}</div></div>
      <div class="opt"><span>Wand</span><div class="chips">${s.owned.wands.map(id => `<button class="chip ${id === L.wand ? 'on' : ''}" data-k="wand" data-v="${id}">${esc(Data.WANDS.find(x => x.id === id).name)}</button>`).join('')}</div></div>
      <p class="sub">Buy more hats, robes and wands in the shop!</p></div></div></div>`, { cls: 'wide' });
    b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { L[x.dataset.k] = x.dataset.v; Save.save(); Sound.SFX.tap(); UI.HUD.render(); wardrobe(); });
  }

  /* ---------------- pets ---------------- */
  function pets() {
    const s = Save.s, active = Save.pet();
    const b = UI.modal(`<div class="pets"><div class="m-head"><h2>${A('paw')} Pet Den</h2><span class="sub">${s.pets.length} of ${Object.keys(Data.CREATURES).length} Wordlings befriended</span></div>
      ${active ? `<div class="pd-active"><div class="pa">${Art.creature(active.id)}</div><div><b>${esc(active.name)}</b> is your battle buddy<br><span class="elb el-${active.el}">${A(active.el)} ${Data.ELEMENTS[active.el].name}</span><p>${Data.CREATURES[active.id].desc}</p></div></div>` : ''}
      <div class="pd-grid">${Object.keys(Data.CREATURES).map(id => {
        const idx = s.pets.findIndex(p => p.id === id), c = Data.CREATURES[id];
        return idx >= 0 ? `<button class="pd ${s.activePet === idx ? 'on' : ''}" data-i="${idx}">${Art.creature(id)}<b>${c.name}</b><span class="elb el-${c.el}">${A(c.el)}</span></button>`
          : `<div class="pd unknown">${Art.creature(id)}<b>???</b></div>`;
      }).join('')}</div><p class="sub">Win a battle against a new Wordling, then spell 3 words to befriend it.</p></div>`, { cls: 'wide' });
    b.querySelectorAll('.pd[data-i]').forEach(x => x.onclick = () => { s.activePet = +x.dataset.i; Save.save(); Sound.SFX.befriend(); UI.HUD.render(); pets(); });
  }

  /* ---------------- spellbook ---------------- */
  function spellbook() {
    const s = Save.s, st = s.stats, tr = Save.tricky();
    const acc = st.spelled ? Math.round(st.correct / st.spelled * 100) : 0;
    const b = UI.modal(`<div class="book"><div class="m-head"><h2>${A('book')} Spellbook</h2></div>
      <div class="stats"><div><b>${st.spelled}</b><span>words spelled</span></div><div><b>${acc}%</b><span>correct</span></div><div><b>${st.wins}</b><span>battles won</span></div><div><b>${Object.keys(s.words).length}</b><span>different words</span></div></div>
      <h3>Tricky words <small>(ones you've missed)</small></h3>
      ${tr.length ? `<div class="tricky">${tr.slice(0, 40).map(t => `<button class="tw" data-w="${esc(t.w)}">${A('speaker')}<b>${esc(t.w)}</b><small>${t.c} right · ${t.m} missed</small></button>`).join('')}</div>` : '<p class="sub">No tricky words yet. Words you miss in battle show up here.</p>'}
      <div class="row center">${tr.length ? `<button class="btn big green practice">${A('wand')} Practice tricky words</button>` : ''}<button class="btn csv">${A('book')} Download progress (CSV)</button></div></div>`, { cls: 'wide' });
    b.querySelectorAll('.tw').forEach(x => x.onclick = () => Sound.Speech.say(x.dataset.w));
    const pr = b.querySelector('.practice');
    if (pr) pr.onclick = async () => {
      UI.close();
      const words = tr.slice(0, 12).sort(() => Math.random() - .5).slice(0, 5).map(t => t.o).filter(Boolean);
      const r = await Spell.run(words, { title: 'Practice', icon: 'book', practice: true });
      UI.toast(`Practice done: ${r.results.filter(x => x.ok).length} of ${words.length} right!`, 'star');
      spellbook();
    };
    b.querySelector('.csv').onclick = () => {
      const blob = new Blob([Save.exportCsv()], { type: 'text/csv' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'wordwood-wizards-progress.csv'; document.body.appendChild(a); a.click(); a.remove();
    };
  }

  /* ---------------- settings ---------------- */
  function settings() {
    const st = Save.settings;
    const voices = Sound.Speech.voices(), best = Sound.Speech.best();
    const b = UI.modal(`<div class="settings"><div class="m-head"><h2>${A('gear')} Settings</h2></div>
      <div class="set"><span>Word lists</span><div class="chips">${[1, 2, 3].map(l => `<button class="chip ${st.levels.includes(l) ? 'on' : ''}" data-lv="${l}">${['', 'One', 'Two', 'Three'][l]} Bee</button>`).join('')}</div></div>
      <div class="set"><span>How to spell</span><div class="chips"><button class="chip ${st.input === 'keyboard' ? 'on' : ''}" data-in="keyboard">Keyboard</button><button class="chip ${st.input === 'tiles' ? 'on' : ''}" data-in="tiles">Letter tiles (easier)</button></div></div>
      <label class="set tog"><span>Show each word for a few seconds before spelling it</span><input type="checkbox" data-b="peekFirst" ${st.peekFirst ? 'checked' : ''}></label>
      <div class="set"><span>How long to show the word</span><div class="chips">${[1.5, 2.5, 4].map(v => `<button class="chip ${st.showSecs === v ? 'on' : ''}" data-sec="${v}">${v} sec</button>`).join('')}</div></div>
      <label class="set tog"><span>Include words with capitals, spaces or hyphens</span><input type="checkbox" data-b="tricky" ${st.tricky ? 'checked' : ''}></label>
      ${Save.hasLinked() ? `<label class="set tog"><span>Use my Word Check ratings from Super Crazy Fun Spelling Fun Time</span><input type="checkbox" data-b="useRatings" ${st.useRatings ? 'checked' : ''}></label>` : ''}
      <div class="set"><span>Voice</span><select data-s="voice"><option value="">Automatic${best ? ` (${esc(best.name)})` : ''}</option>${voices.map(v => `<option ${v.name === st.voice ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select><button class="btn tiny test">${A('speaker')}</button></div>
      <div class="set"><span>Speaking speed</span><input type="range" min="0.5" max="1.2" step="0.05" value="${st.rate}" data-r="rate"></div>
      <div class="set"><span>Music volume</span><input type="range" min="0" max="100" step="5" value="${st.music}" data-r="music"></div>
      <label class="set tog"><span>Sound effects</span><input type="checkbox" data-b="sfx" ${st.sfx ? 'checked' : ''}></label>
      <div class="row center"><button class="btn red reset">Erase progress</button></div>
      <p class="sub">Progress saves automatically on this device.</p></div>`, { cls: 'wide' });
    b.querySelectorAll('[data-lv]').forEach(x => x.onclick = () => {
      const l = +x.dataset.lv, i = st.levels.indexOf(l);
      if (i >= 0) { if (st.levels.length > 1) st.levels.splice(i, 1); } else st.levels.push(l);
      Save.save(); settings();
    });
    b.querySelectorAll('[data-sec]').forEach(x => x.onclick = () => { st.showSecs = +x.dataset.sec; Save.save(); settings(); });
    b.querySelectorAll('[data-in]').forEach(x => x.onclick = () => { st.input = x.dataset.in; Save.save(); settings(); });
    b.querySelectorAll('[data-b]').forEach(x => x.onchange = () => { st[x.dataset.b] = x.checked; Save.save(); });
    b.querySelector('[data-s="voice"]').onchange = e => { st.voice = e.target.value; Save.save(); Sound.Speech.say('magnificent'); };
    b.querySelector('.test').onclick = () => Sound.Speech.say('magnificent');
    b.querySelectorAll('[data-r]').forEach(x => x.oninput = () => { st[x.dataset.r] = +x.value; Save.save(); if (x.dataset.r === 'music') { Sound.Music.refresh(); if (+x.value && !Sound.Music.playing) Sound.Music.play('village'); } });
    b.querySelectorAll('[data-r="rate"]').forEach(x => x.onchange = () => Sound.Speech.say('wonderful'));
    b.querySelector('.reset').onclick = async () => {
      if (await UI.confirm('Erase ALL progress, pets and gear? This cannot be undone.', 'Erase everything', 'Cancel')) { Save.reset(); Zone.stop(); title(); }
    };
  }

  window.Screens = { title, create, village, shop, wardrobe, pets, spellbook, settings };
})();
