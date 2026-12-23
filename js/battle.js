/* Turn-based battles: pick a spell, spell the words, blast the creature */
(function () {
  const { $, h, A, wait, esc } = UI;
  const E = Data.ELEMENTS;
  const EL_COLORS = { fire: ['#fff27a', '#ffb21c', '#ff6a2b', '#ff3b1c'], water: ['#ffffff', '#9fe0ff', '#2f9bff', '#1659b8'], leaf: ['#c4f48a', '#3fcf5a', '#1f8a3a', '#ffe14d'], storm: ['#fff27a', '#ffffff', '#b26bff', '#6a2fd1'] };
  const mult = (att, def) => E[att].beats === def ? 2 : E[def].beats === att ? .5 : 1;
  const rnd = (a, b) => a + Math.random() * (b - a);

  let B = null; // battle state
  let root;

  function start(opt) {
    return new Promise(async resolve => {
      const z = Data.ZONES[opt.zoneIdx];
      const boss = !!opt.boss;
      const cid = boss ? z.boss.id : opt.creature;
      const c = Data.CREATURES[cid];
      const lvl = opt.level;
      const foe = {
        id: cid, name: boss ? z.boss.name : c.name, title: boss ? z.boss.title : '', el: c.el, lvl, boss,
        max: Math.round((36 + lvl * 15) * (boss ? 2.6 : 1)), atk: (5 + lvl * 2.8) * (boss ? 1.35 : 1)
      };
      foe.hp = foe.max;
      const pet = Save.pet();
      B = { foe, pet, zone: z, zoneIdx: opt.zoneIdx, shield: false, turn: 0, resolve, over: false };
      Save.s.stats.battles++; Save.save();

      root = $('#screen-battle');
      root.innerHTML = `
        <div class="arena" style="--sky1:${z.sky[0]};--sky2:${z.sky[1]};--g1:${z.ground[0]};--g2:${z.ground[1]}">
          <div class="sky"></div><div class="far">${farDecor(z)}</div><div class="ground"></div>
          <div class="plat pl-me"></div><div class="plat pl-foe"></div>
          <div class="fighter wiz">${Art.wizard(Save.s.look)}</div>
          ${pet ? `<div class="fighter pet">${Save.petArt(pet)}</div>` : ''}
          <div class="fighter foe ${boss ? 'boss' : ''}">${Art.creature(cid, boss ? { boss: z.boss.name } : {})}</div>
        </div>
        <div class="bcard me"><div class="bc-name">${esc(Save.s.name)} <span>Lv ${Save.s.level}</span></div><div class="bar hp"><i></i></div><div class="bc-num"></div>
          ${pet ? `<div class="bc-pet">${Save.petArt(pet)} ${esc(Save.petName(pet))} <span>Lv ${pet.lvl || 1}</span> <span class="elb el-${pet.el}">${A(pet.el)}</span></div>` : ''}<div class="bc-shield">${A('shield')} Shield up!</div>
          <div class="bc-combo ${Progress.Combo.value ? 'on' : ''}">${A('fire')} Combo <b>${Progress.Combo.value}</b> <small>x${Progress.Combo.mult().toFixed(2)} power</small></div></div>
        <div class="bcard foe"><div class="bc-name">${esc(foe.name)} <span>Lv ${lvl}</span> <span class="elb el-${foe.el}">${A(foe.el)}</span></div>${foe.title ? `<div class="bc-title">${esc(foe.title)}</div>` : ''}<div class="bar hp"><i></i></div><div class="bc-num"></div></div>
        <div class="bmsg"></div>
        <div class="bpanel"></div>`;
      UI.screen('battle');
      Sound.Music.play(boss ? 'boss' : 'battle');
      document.addEventListener('combo', comboCard);
      updateBars(true);
      root.querySelector('.arena').classList.add('waiting');
      await wait(opt.delay || 0);
      root.querySelector('.arena').classList.remove('waiting');
      // entrance
      const wiz = root.querySelector('.wiz'), foeEl = root.querySelector('.foe'), petEl = root.querySelector('.pet');
      wiz.animate([{ transform: 'translateX(-60vw)' }, { transform: 'translateX(0)' }], { duration: 600, easing: 'cubic-bezier(.2,1.3,.5,1)' });
      if (petEl) petEl.animate([{ transform: 'translateX(-60vw)' }, { transform: 'translateX(0)' }], { duration: 700, easing: 'cubic-bezier(.2,1.3,.5,1)' });
      foeEl.animate([{ transform: 'translateY(-70vh) scale(.6)' }, { transform: 'translateY(0) scale(1.1)', offset: .7 }, { transform: 'translateY(0) scale(1)' }], { duration: 750, easing: 'ease-in' });
      setTimeout(() => { Sound.SFX.boing(); UI.shake(root.querySelector('.arena'), 6); }, 520);
      await wait(800);
      await say(boss ? `${foe.name}, ${foe.title}, blocks the way!` : `A wild ${foe.name} appears!`, 1300);
      if (B.turn === 0 && !Save.s.stats.wins) await say(`Tip: ${E[weakTo(foe.el)].name} spells are super strong against ${E[foe.el].name} creatures!`, 2200);
      menu();
    });
  }
  function comboCard(e) {
    const c = root && root.querySelector('.bc-combo'); if (!c) return;
    const n = e.detail;
    c.querySelector('b').textContent = n; c.querySelector('small').textContent = `x${Progress.Combo.mult().toFixed(2)} power`;
    c.classList.toggle('on', n > 0); c.classList.toggle('hot', n >= 5);
  }
  const weakTo = el => Object.keys(E).find(k => E[k].beats === el);

  function farDecor(z) {
    const n = 7; let s = '';
    for (let i = 0; i < n; i++) {
      const name = z.decor[i % z.decor.length];
      const [w, hh] = Art.box(name);
      const sc = 1.1 + Math.random() * .5;
      s += `<div class="fd" style="left:${(i + .2 + Math.random() * .5) / n * 100}%;width:${w * sc}px;height:${hh * sc}px">${Art.svg(name)}</div>`;
    }
    return s;
  }

  async function say(text, ms = 1100) {
    const m = root.querySelector('.bmsg');
    m.textContent = text; m.classList.add('show');
    await wait(ms);
    m.classList.remove('show');
  }

  function updateBars(instant) {
    const me = root.querySelector('.bcard.me'), fo = root.querySelector('.bcard.foe');
    const mh = Save.maxHp(), hp = Math.max(0, Save.s.hp);
    me.querySelector('.bar i').style.width = (hp / mh * 100) + '%';
    me.querySelector('.bar').className = 'bar hp' + (hp / mh < .25 ? ' low' : hp / mh < .5 ? ' mid' : '');
    me.querySelector('.bc-num').textContent = `${Math.ceil(hp)} / ${mh}`;
    fo.querySelector('.bar i').style.width = (Math.max(0, B.foe.hp) / B.foe.max * 100) + '%';
    fo.querySelector('.bar').className = 'bar hp' + (B.foe.hp / B.foe.max < .25 ? ' low' : B.foe.hp / B.foe.max < .5 ? ' mid' : '');
    fo.querySelector('.bc-num').textContent = `${Math.max(0, Math.ceil(B.foe.hp))} / ${B.foe.max}`;
    me.querySelector('.bc-shield').classList.toggle('on', B.shield);
    if (instant) root.querySelectorAll('.bar i').forEach(i => { i.style.transition = 'none'; void i.offsetWidth; i.style.transition = ''; });
  }

  /* ---------------- menus ---------------- */
  function menu() {
    const p = root.querySelector('.bpanel');
    const pots = Save.s.potions;
    p.innerHTML = `<div class="bm-title">Choose a spell!</div><div class="bmenu">
      <div class="ecards">${Object.keys(E).map(k => {
        const m = mult(k, B.foe.el);
        return `<button class="ecard el-${k}" data-el="${k}"><span class="ei">${A(k)}</span><b>${E[k].name}</b>${m > 1 ? '<em class="good">Super strong!</em>' : m < 1 ? '<em class="weak">Weak</em>' : ''}</button>`;
      }).join('')}</div>
      <div class="bside"><button class="btn sidebtn pot" ${pots.small + pots.big ? '' : 'disabled'}>${A('potionSmall')}<span>Potions<small>${pots.small + pots.big}</small></span></button>
        <button class="btn sidebtn run" ${B.foe.boss ? 'disabled' : ''}>${A('boot')}<span>Run</span></button></div></div>`;
    p.querySelectorAll('.ecard').forEach(b => b.onclick = () => { Sound.SFX.tap(); tiers(b.dataset.el); });
    p.querySelector('.pot').onclick = () => { Sound.SFX.tap(); potions(); };
    p.querySelector('.run').onclick = run;
    p.classList.add('show');
  }
  function tiers(el) {
    const p = root.querySelector('.bpanel');
    p.innerHTML = `<div class="bm-title"><button class="btn tiny back">${A('back')}</button> ${E[el].name} spells <small>More words = more power!</small></div>
      <div class="tiers">${Data.TIERS.map((t, i) => {
        const lock = Save.s.level < t.lvl;
        return `<button class="tier el-${el}" data-i="${i}" ${lock ? 'disabled' : ''}><span class="ti">${A(el)}</span><b>${E[el].spell[i]}</b>
          <span class="twc">${lock ? `${A('lock')} Level ${t.lvl}` : `${t.words} words`}</span><span class="tp">${'★'.repeat(i + 1)}</span></button>`;
      }).join('')}</div>`;
    p.querySelector('.back').onclick = () => { Sound.SFX.back(); menu(); };
    p.querySelectorAll('.tier').forEach(b => b.onclick = () => { Sound.SFX.tap(); cast(el, +b.dataset.i); });
  }
  function potions() {
    const p = root.querySelector('.bpanel');
    p.innerHTML = `<div class="bm-title"><button class="btn tiny back">${A('back')}</button> Potions</div>
      <div class="tiers">${Data.POTIONS.map(po => `<button class="tier pot" data-id="${po.id}" ${Save.s.potions[po.id] ? '' : 'disabled'}><span class="ti">${A(po.id === 'small' ? 'potionSmall' : 'potionBig')}</span><b>${po.name}</b>
        <span class="twc">Heals ${po.heal >= 1 ? 'all' : Math.round(po.heal * 100) + '%'} HP</span><span class="tp">x${Save.s.potions[po.id] || 0}</span></button>`).join('')}</div>`;
    p.querySelector('.back').onclick = () => { Sound.SFX.back(); menu(); };
    p.querySelectorAll('.tier').forEach(b => b.onclick = async () => {
      const po = Data.POTIONS.find(x => x.id === b.dataset.id);
      Save.s.potions[po.id]--; Save.save();
      hidePanel();
      await heal(Math.round(Save.maxHp() * po.heal), po.name);
      await foeTurn();
    });
  }
  const hidePanel = () => root.querySelector('.bpanel').classList.remove('show');

  async function run() {
    hidePanel();
    Sound.SFX.whoosh();
    root.querySelector('.wiz').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-70vw)' }], { duration: 600, fill: 'forwards', easing: 'ease-in' });
    const pe = root.querySelector('.pet'); if (pe) pe.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-70vw)' }], { duration: 650, fill: 'forwards', easing: 'ease-in' });
    await say('You got away safely!', 1000);
    finish('run');
  }

  /* ---------------- casting ---------------- */
  async function cast(el, ti) {
    const tier = Data.TIERS[ti];
    hidePanel();
    const words = Save.pick(tier.words, B.zoneIdx);
    const res = await Spell.run(words, { title: E[el].spell[ti], el, icon: el });
    const wiz = root.querySelector('.wiz');
    B.turn++;
    if (res.score <= 0) {
      wiz.innerHTML = Art.wizard(Save.s.look, 'cast');
      const c = UI.center(wiz);
      UI.burst(c.x + c.r.width * .35, c.y - c.r.height * .2, ['#c9c2f0', '#9a8fd0', '#ffffff'], 10, { dist: 50 });
      Sound.SFX.hurt();
      await say('The spell fizzled! Keep practicing those words.', 1500);
      wiz.innerHTML = Art.wizard(Save.s.look);
      return foeTurn();
    }
    const m = mult(el, B.foe.el);
    const cm = Progress.Combo.mult();
    let dmg = Save.power() * tier.mult * res.frac * m * cm * rnd(.9, 1.1);
    if (res.perfect) { dmg *= 1.15; Save.s.stats.perfect++; Progress.Quests.track('perfect', 1); Progress.Badges.check(); }
    dmg = Math.max(1, Math.round(dmg));
    await castAnim(el, ti);
    B.foe.hp -= dmg;
    hitFoe(dmg, m, el);
    updateBars();
    await wait(700);
    if (m > 1) await say("It's super effective!", 900); else if (m < 1) await say("It's not very effective…", 900);
    if (cm >= 1.3) await say(`Combo x${cm.toFixed(2)}! Your streak powered up the spell!`, 1000);
    if (B.foe.hp <= 0) return victory();
    if (res.perfect) { B.shield = true; Sound.SFX.shield(); updateBars(); await say('Perfect spelling! Your shield is up!', 1100); }
    if (B.pet) {
      await petAttack(res.perfect);
      if (B.foe.hp <= 0) return victory();
    }
    await foeTurn();
  }

  function wandTip() { const r = root.querySelector('.wiz').getBoundingClientRect(); return { x: r.left + r.width * .93, y: r.top + r.height * .43 }; }
  function foeCenter() { const r = root.querySelector('.foe').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .55, r }; }

  async function castAnim(el, ti) {
    const wiz = root.querySelector('.wiz');
    wiz.innerHTML = Art.wizard(Save.s.look, 'cast');
    wiz.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 400 });
    const from = wandTip(), to = foeCenter();
    UI.burst(from.x, from.y, EL_COLORS[el], 12, { dist: 60, size: 10 });
    Sound.SFX[el]();
    const big = ti >= 3;
    if (big) {
      root.querySelector('.arena').classList.add('dim');
      await wait(250);
    }
    if (el === 'storm') {
      for (let k = 0; k < 1 + ti; k++) { bolt(to, ti); Sound.SFX.storm(); await wait(170); }
      flash('#fff7c2');
    } else if (el === 'fire') {
      await projectile(from, to, `<div class="orb fire" style="--s:${70 + ti * 26}px">${A('fire')}</div>`, el, 520);
    } else if (el === 'water') {
      const n = 2 + ti * 2;
      await Promise.all(Array.from({ length: n }, (_, k) => wait(k * 70).then(() => projectile(from, { x: to.x + rnd(-30, 30), y: to.y + rnd(-30, 30) }, `<div class="orb water" style="--s:${34 + ti * 8}px">${A('water')}</div>`, el, 480, rnd(-.6, .2)))));
    } else {
      const n = 3 + ti * 2;
      await Promise.all(Array.from({ length: n }, (_, k) => wait(k * 60).then(() => projectile(from, { x: to.x + rnd(-40, 40), y: to.y + rnd(-40, 40) }, `<div class="orb leaf spin" style="--s:${36 + ti * 6}px">${A('leaf')}</div>`, el, 560, rnd(-.8, .4)))));
    }
    if (big) await ultimate(el, to);
    root.querySelector('.arena').classList.remove('dim');
    wiz.innerHTML = Art.wizard(Save.s.look);
  }

  function projectile(from, to, html, el, dur, curve = -.35) {
    return new Promise(res => {
      const p = h(`<div class="proj">${html}</div>`); $('#fx').appendChild(p);
      const t0 = performance.now(), dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy);
      const step = now => {
        const t = Math.min(1, (now - t0) / dur), e = t * t * (3 - 2 * t) * .4 + t * .6;
        const x = from.x + dx * e, y = from.y + dy * e + Math.sin(e * Math.PI) * dist * curve;
        p.style.transform = `translate(${x}px, ${y}px)`;
        if (Math.random() < .7) UI.burst(x, y, EL_COLORS[el], 1, { dist: 26, size: 9, dur: 450 });
        if (t < 1) requestAnimationFrame(step); else { p.remove(); res(); }
      };
      requestAnimationFrame(step);
    });
  }
  function bolt(to, ti) {
    const W = innerWidth;
    let x = to.x + rnd(-60, 60), y = -20, pts = [`${x},${y}`];
    while (y < to.y) { y += rnd(30, 60); x += rnd(-38, 38); pts.push(`${x.toFixed(0)},${Math.min(y, to.y).toFixed(0)}`); }
    pts.push(`${to.x},${to.y}`);
    const svg = h(`<svg class="bolt" viewBox="0 0 ${W} ${innerHeight}" style="width:${W}px;height:${innerHeight}px"><polyline points="${pts.join(' ')}" fill="none" stroke="#b26bff" stroke-width="${16 + ti * 4}" stroke-linejoin="round" opacity=".5"/><polyline points="${pts.join(' ')}" fill="none" stroke="#fff27a" stroke-width="${7 + ti * 2}" stroke-linejoin="round"/><polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>`);
    $('#fx').appendChild(svg);
    svg.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 380 }).onfinish = () => svg.remove();
    UI.burst(to.x, to.y, EL_COLORS.storm, 10, { dist: 90 });
  }
  async function ultimate(el, to) {
    const sym = h(`<div class="ultimate el-${el}">${A(el)}</div>`); $('#fx').appendChild(sym);
    sym.style.left = to.x + 'px'; sym.style.top = to.y + 'px';
    await sym.animate([{ transform: 'translate(-50%,-260%) scale(.3) rotate(-40deg)', opacity: 0 }, { transform: 'translate(-50%,-150%) scale(1.6) rotate(0)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-50%) scale(2.2)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-50%) scale(3)', opacity: 0 }], { duration: 950, easing: 'ease-in' }).finished;
    sym.remove();
    flash(EL_COLORS[el][1]);
    Sound.SFX.bigHit();
    UI.burst(to.x, to.y, EL_COLORS[el], 40, { dist: 260, size: 16 });
  }
  function flash(c) { const f = h(`<div class="flash" style="background:${c}"></div>`); $('#fx').appendChild(f); f.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 450 }).onfinish = () => f.remove(); }

  function hitFoe(dmg, m, el) {
    const foe = root.querySelector('.foe'), c = foeCenter();
    Sound.SFX[m > 1 || dmg > 60 ? 'bigHit' : 'hit']();
    UI.burst(c.x, c.y, EL_COLORS[el], 22, { dist: 150, size: 13 });
    foe.classList.remove('hit'); void foe.offsetWidth; foe.classList.add('hit');
    UI.shake(root.querySelector('.arena'), m > 1 ? 14 : 8);
    UI.float(`-${dmg}`, c.x, c.r.top + 10, m > 1 ? 'crit' : '');
  }

  async function petAttack(perfect) {
    const pe = root.querySelector('.pet'); if (!pe) return;
    const pel = Data.CREATURES[B.pet.id].el, m = mult(pel, B.foe.el);
    const dmg = Math.max(1, Math.round(Save.petPower(B.pet) * m * (perfect ? 2 : 1) * rnd(.85, 1.15)));
    pe.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-40px) rotate(-10deg)' }, { transform: 'translateY(0)' }], { duration: 420 });
    await wait(200);
    const r = pe.getBoundingClientRect();
    Sound.SFX[pel]();
    await projectile({ x: r.left + r.width * .7, y: r.top + r.height * .4 }, foeCenter(), `<div class="orb ${pel}" style="--s:38px">${A(pel)}</div>`, pel, 450);
    B.foe.hp -= dmg;
    hitFoe(dmg, m, pel);
    updateBars();
    await wait(650);
    await say(`${Save.petName(B.pet)} helps out${perfect ? ' with a double-power move' : ''}!`, 900);
  }

  async function foeTurn() {
    if (B.over) return;
    const foe = root.querySelector('.foe'), wiz = root.querySelector('.wiz');
    const superMove = B.foe.boss && Math.random() < .3;
    if (superMove) { Sound.SFX.alert(); await say(`${B.foe.name} is powering up a super attack!`, 1200); }
    else await wait(250);
    foe.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(30px)' }, { transform: 'translate(-90px, 20px) scale(1.08)' }, { transform: 'translateX(0)' }], { duration: 650, easing: 'ease-in-out' });
    await wait(330);
    const f = foeCenter(), w = wiz.getBoundingClientRect();
    Sound.SFX[B.foe.el]();
    await projectile({ x: f.x - 30, y: f.y }, { x: w.left + w.width / 2, y: w.top + w.height * .5 }, `<div class="orb ${B.foe.el}" style="--s:${superMove ? 80 : 48}px">${A(B.foe.el)}</div>`, B.foe.el, 450, -.2);
    let dmg = B.foe.atk * rnd(.85, 1.15) * (superMove ? 1.7 : 1);
    const blocked = B.shield; if (blocked) dmg *= .5;
    B.shield = false;
    dmg = Math.max(1, Math.round(dmg));
    Save.s.hp -= dmg; Save.save();
    wiz.innerHTML = Art.wizard(Save.s.look, 'hurt');
    Sound.SFX.hurt(); if (superMove) Sound.SFX.bigHit();
    UI.shake(wiz, 12); UI.burst(w.left + w.width / 2, w.top + w.height / 2, EL_COLORS[B.foe.el], 14, { dist: 100 });
    UI.float(`-${dmg}`, w.left + w.width / 2, w.top, 'hurt');
    updateBars();
    await wait(650);
    if (blocked) await say('Your shield blocked half the damage!', 900);
    if (Save.s.hp <= 0) return defeat();
    wiz.innerHTML = Art.wizard(Save.s.look);
    menu();
  }

  async function heal(n, from) {
    const wiz = root.querySelector('.wiz'), r = wiz.getBoundingClientRect();
    Save.s.hp = Math.min(Save.maxHp(), Save.s.hp + n); Save.save();
    Sound.SFX.heal();
    wiz.innerHTML = Art.wizard(Save.s.look, 'happy');
    for (let i = 0; i < 4; i++) setTimeout(() => UI.burst(r.left + r.width / 2, r.top + r.height * .6, ['#7cffb2', '#ffffff', '#c4f48a'], 8, { dist: 70, fall: -90, dur: 1000 }), i * 150);
    UI.float(`+${n}`, r.left + r.width / 2, r.top, 'heal');
    updateBars();
    await say(`${from} healed you!`, 1000);
    wiz.innerHTML = Art.wizard(Save.s.look);
  }

  /* ---------------- endings ---------------- */
  async function victory() {
    B.over = true;
    const foe = root.querySelector('.foe');
    Sound.SFX.faint();
    foe.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.15) rotate(-8deg)', opacity: 1, offset: .3 }, { transform: 'translateY(40px) scale(.2) rotate(30deg)', opacity: 0 }], { duration: 800, fill: 'forwards', easing: 'ease-in' });
    const c = foeCenter(); setTimeout(() => UI.burst(c.x, c.y, ['#ffd93b', '#ffffff', '#ff7eb6'], 24, { dist: 160, art: ['star', 'sparkle'], size: 26 }), 500);
    await wait(900);
    Sound.Music.stop();
    Sound.SFX.win();
    root.querySelector('.wiz').innerHTML = Art.wizard(Save.s.look, 'happy');
    const s = Save.s, f = B.foe;
    const xp = Math.round((18 + f.lvl * 9) * (f.boss ? 3 : 1));
    const gold = Math.round((6 + f.lvl * 3 + Math.random() * 5) * (f.boss ? 5 : 1));
    s.gold += gold; s.stats.wins++;
    const zs = Save.zone(B.zone.id);
    if (f.boss) { if (!zs.boss) { zs.boss = true; s.unlocked = Math.max(s.unlocked, B.zoneIdx + 1); } }
    else zs.wins++;
    const before = s.level;
    const ups = Save.addXp(xp);
    const pet = B.pet, petXp = pet ? Math.round((10 + f.lvl * 3) * (f.boss ? 2 : 1)) : 0;
    const pr = pet ? Save.addPetXp(pet, petXp) : { ups: 0, evolved: 0 };
    Save.save();
    Progress.Quests.track('win', 1);
    const last = f.boss && B.zoneIdx === Data.ZONES.length - 1;
    const body = UI.modal(`<div class="victory">
      <div class="v-burst"></div><h1>${f.boss ? 'Boss defeated!' : 'Victory!'}</h1>
      <div class="v-foe">${Art.creature(f.id, f.boss ? { boss: f.name } : {})}</div>
      <div class="v-rewards"><div>${A('bolt')} <b>+${xp}</b> XP</div><div>${A('coin')} <b>+${gold}</b> gold</div></div>
      <div class="v-xp"><div class="bar xp"><i style="width:${s.xp / Save.xpNeed(s.level) * 100}%"></i></div><small>Level ${s.level}: ${s.xp} / ${Save.xpNeed(s.level)} XP</small></div>
      ${pet ? `<div class="v-pet">${pr.evolved ? Art.creature(pet.id, { evo: pr.evolved - 1 }) : Save.petArt(pet)}<div><b>${esc(pr.evolved ? (['', 'Super '][pr.evolved - 1] || '') + pet.name : Save.petName(pet))}</b> +${petXp} XP${pr.ups ? ` · <em>grew to level ${pet.lvl}!</em>` : ` · Lv ${pet.lvl}`}
        <div class="bar xp"><i style="width:${pet.lvl >= Save.PET_MAX ? 100 : pet.xp / Save.petXpNeed(pet.lvl) * 100}%"></i></div></div></div>` : ''}
      ${ups ? `<div class="v-level">${A('star')} LEVEL UP! You're now level ${s.level}! ${levelPerks(before, s.level)}</div>` : ''}
      ${f.boss ? `<div class="v-level boss">${A('crown')} ${last ? 'You saved Wordwood! You are a true Word Wizard!' : `A new land is open: <b>${Data.ZONES[B.zoneIdx + 1].name}</b>!`}</div>` : ''}
      <button class="btn big green v-ok">Continue</button></div>`, { noClose: true, cls: 'victory-panel' });
    if (ups) { setTimeout(() => { Sound.SFX.levelUp(); UI.confetti(80); }, 500); }
    if (f.boss) UI.confetti(140);
    await new Promise(r => body.querySelector('.v-ok').onclick = r);
    UI.close();
    if (pr.evolved) await evolve(pet, pr.evolved);
    Progress.Badges.check();
    if (!f.boss && !s.pets.some(p => p.id === f.id)) await befriend(f);
    finish('win');
  }
  function levelPerks(a, b) {
    const t = Data.TIERS.find(t => t.lvl > a && t.lvl <= b);
    return t ? `<br><small>New power unlocked: ${t.words}-word spells!</small>` : '<br><small>More HP and spell power!</small>';
  }

  // a pet reached level 5 (Super) or 10 (Mega)
  async function evolve(pet, stage) {
    const before = Art.creature(pet.id, { evo: stage - 1 });
    const body = UI.modal(`<div class="befriend evolve"><h2>What's happening?!</h2><div class="bf-art evo-art">${before}</div><p class="evo-msg">${esc(pet.name)} is glowing…</p></div>`, { noClose: true, cls: 'evo-panel' });
    Sound.SFX.swirl();
    const art = body.querySelector('.evo-art');
    art.classList.add('evolving');
    await wait(1800);
    art.innerHTML = Save.petArt(pet);
    art.classList.remove('evolving'); art.classList.add('evolved');
    Sound.SFX.levelUp(); UI.confetti(120);
    body.querySelector('h2').textContent = `${Save.petName(pet)}!`;
    body.querySelector('.evo-msg').innerHTML = `${esc(pet.name)} evolved into <b>${esc(Save.petName(pet))}</b>! Its attacks are stronger than ever.<br><button class="btn big green ok">Amazing!</button>`;
    await new Promise(r => body.querySelector('.ok').onclick = r);
    UI.close();
  }

  async function befriend(f) {
    const c = Data.CREATURES[f.id];
    const body = UI.modal(`<div class="befriend"><div class="bf-art">${Art.creature(f.id)}</div><h2>${c.name} wants to be friends!</h2>
      <p>${c.desc}</p><p><b>Spell 3 words</b> (get at least 2 right) to make ${c.name} your pet.</p>
      <div class="row center"><button class="btn big green yes">${A('heart')} Befriend!</button><button class="btn no">No thanks</button></div></div>`, { noClose: true });
    const yes = await new Promise(r => { body.querySelector('.yes').onclick = () => r(true); body.querySelector('.no').onclick = () => r(false); });
    UI.close();
    if (!yes) return;
    const res = await Spell.run(Save.pick(3, B.zoneIdx), { title: `Befriend ${c.name}`, icon: 'heart' });
    const ok = res.results.filter(r => r.ok).length >= 2;
    if (ok) {
      Save.s.pets.push({ id: f.id, name: c.name, el: c.el, lvl: 1, xp: 0 });
      Progress.Quests.track('befriend', 1); Progress.Badges.check();
      if (Save.s.pets.length === 1) Save.s.activePet = 0;
      Save.save();
      Sound.SFX.befriend(); UI.confetti(70);
    } else Sound.SFX.wrong();
    const b2 = UI.modal(`<div class="befriend"><div class="bf-art ${ok ? 'happy' : ''}">${Art.creature(f.id)}</div>
      <h2>${ok ? `${c.name} joined your team!` : `${c.name} wandered off…`}</h2>
      <p>${ok ? 'Choose your battle buddy any time from the Pet Den (paw button).' : 'Try again next time you meet one!'}</p>
      <button class="btn big green ok">OK</button></div>`, { noClose: true });
    await new Promise(r => b2.querySelector('.ok').onclick = r);
    UI.close();
  }

  async function defeat() {
    B.over = true;
    const wiz = root.querySelector('.wiz');
    Sound.Music.stop(); Sound.SFX.lose();
    wiz.animate([{ transform: 'rotate(0)', opacity: 1 }, { transform: 'rotate(-80deg) translateY(30px)', opacity: .5 }], { duration: 700, fill: 'forwards' });
    await wait(900);
    const body = UI.modal(`<div class="befriend"><div class="bf-art">${Art.wizard(Save.s.look, 'hurt')}</div><h2>Oh no, you fainted!</h2>
      <p>${B.pet ? esc(B.pet.name) + ' carried you' : 'A friendly owl carried you'} back to Wordwood Village to rest. Your HP is full again.</p>
      <p><small>Tip: words you missed will come back so you can practice them!</small></p><button class="btn big green ok">OK</button></div>`, { noClose: true });
    Save.s.hp = Save.maxHp(); Save.save();
    await new Promise(r => body.querySelector('.ok').onclick = r);
    UI.close();
    finish('lose');
  }

  function finish(result) {
    document.removeEventListener('combo', comboCard);
    const r = B.resolve; B = null;
    Sound.Speech.stop();
    r(result);
  }

  window.Battle = { start, mult };
})();
