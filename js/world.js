/* The world map and the walk-around zones */
(function () {
  const { $, h, A, wait, esc } = UI;
  function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // put a scenery drawing inside a bigger SVG, anchored at its bottom centre
  function place(name, x, y, sc = 1, extra = '') {
    const [w, hh] = Art.box(name);
    return Art.svg(name).replace('<svg ', `<svg x="${(x - w * sc / 2).toFixed(1)}" y="${(y - hh * sc).toFixed(1)}" width="${(w * sc).toFixed(1)}" height="${(hh * sc).toFixed(1)}" ${extra} `);
  }

  /* =====================================================================
     WORLD MAP
     ===================================================================== */
  const NODES = { village: [480, 420], meadow: [235, 470], hollow: [285, 245], bay: [530, 150], caverns: [775, 245], peaks: [805, 455], volcano: [610, 590], coral: [1075, 545], clouds: [1110, 175], summit: [1300, 380] };
  const MapScreen = {
    show() {
      const s = Save.s;
      const zoneArt = {
        meadow: place('roundTree', 175, 470, .7) + place('lolliTree', 300, 455, .55) + place('flowers', 210, 515, .7) + place('roundTree', 280, 520, .5),
        hollow: place('mushroomBig', 215, 250, .55) + place('pineTree', 345, 235, .6) + place('mushroomRed', 330, 285, .7) + place('pineTree', 240, 180, .5),
        bay: place('palmTree', 455, 150, .55) + place('umbrella', 600, 140, .5) + place('shell', 580, 180, .7) + place('palmTree', 625, 110, .4),
        caverns: `<path d="M690 260 Q700 180 760 170 Q830 170 850 260 Z" fill="#6b5aa8" stroke="#2a0c5c" stroke-width="3.5"/><path d="M745 262 Q750 222 772 222 Q794 222 798 262 Z" fill="#2a1d5c" stroke="#2a0c5c" stroke-width="3"/>` + place('crystal', 705, 270, .45) + place('crystalPink', 840, 270, .45),
        peaks: `<path d="M735 470 L790 370 L845 470 Z M800 470 L850 390 L895 470 Z" fill="#c6d0e6" stroke="#2a0c5c" stroke-width="3.5" stroke-linejoin="round"/><path d="M772 402 L790 370 L808 402 L798 396 L790 404 L782 396 Z M838 410 L850 390 L862 410 L855 406 L850 412 L845 406 Z" fill="#fff" stroke="#2a0c5c" stroke-width="2.4" stroke-linejoin="round"/>` + place('pineSnow', 745, 500, .4) + place('pineSnow', 880, 500, .35),
        volcano: `<path d="M540 610 L590 520 Q610 508 630 520 L690 610 Z" fill="#6b3b3b" stroke="#2a0c5c" stroke-width="3.5" stroke-linejoin="round"/><path d="M590 522 Q610 540 630 522 L622 546 Q610 556 598 546 Z" fill="#ff6a2b" stroke="#2a0c5c" stroke-width="2.6"/><circle class="smoke" cx="612" cy="500" r="12" fill="#c9b8c4" opacity=".6"/><circle class="smoke" style="animation-delay:-1.2s" cx="620" cy="488" r="10" fill="#c9b8c4" opacity=".5"/>` + place('lavaRock', 540, 625, .5),
        coral: place('seaweed', 1010, 590, .4) + place('coral', 1135, 595, .55) + place('starfish', 1040, 610, .5) + place('bubbleCluster', 1150, 540, .45),
        clouds: place('castleTower', 1050, 190, .55) + place('rainbow', 1180, 150, .5) + place('cloudTree', 1165, 225, .4),
        summit: `<path d="M1225 420 L1275 315 Q1290 300 1305 315 L1365 420 Z" fill="#4c3f8f" stroke="#2a0c5c" stroke-width="3.5" stroke-linejoin="round"/><path d="M1262 342 L1275 315 Q1290 300 1305 315 L1318 342 L1306 336 L1296 346 L1286 336 L1276 346 Z" fill="#efe9ff" stroke="#2a0c5c" stroke-width="2.4" stroke-linejoin="round"/>` +
          place('crystalPink', 1235, 440, .4) + place('lantern', 1355, 445, .35) +
          [[1240, 290], [1345, 300], [1300, 250], [1380, 360]].map(([x, y], i) => `<circle class="twinkle" style="animation-delay:${-i * .5}s" cx="${x}" cy="${y}" r="4" fill="#fff6a8"/>`).join('')
      };
      const cloudBits = [[1035, 200, 46], [1090, 178, 58], [1150, 190, 52], [1200, 210, 36], [1110, 225, 44], [1000, 222, 30]];
      const isles = `<g class="isles">
          <ellipse cx="1075" cy="585" rx="125" ry="62" fill="#ffe3a3" stroke="#2a0c5c" stroke-width="5"/><ellipse cx="1075" cy="585" rx="78" ry="30" fill="#7fe0ff" stroke="#3fa0d6" stroke-width="3"/>
          ${cloudBits.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="#2a0c5c"/>`).join('')}${cloudBits.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 2}" fill="#fff"/>`).join('')}
          <path d="M1200 430 C1190 360 1250 300 1300 300 C1360 300 1400 360 1392 430 C1380 470 1220 475 1200 430 Z" fill="#3a2f7a" stroke="#2a0c5c" stroke-width="5"/>
          <path d="M1215 428 C1210 380 1250 320 1300 320 C1350 320 1385 370 1378 428 C1365 455 1230 458 1215 428 Z" fill="#4c3f8f"/></g>`;
      const order = ['village', ...Data.ZONES.map(z => z.id)];
      let d = `M${NODES.village[0]} ${NODES.village[1]}`;
      for (let i = 1; i < order.length; i++) {
        const [x0, y0] = NODES[order[i - 1]], [x1, y1] = NODES[order[i]];
        const mx = (x0 + x1) / 2 + (y1 - y0) * .18, my = (y0 + y1) / 2 - (x1 - x0) * .18;
        d += ` Q${mx.toFixed(0)} ${my.toFixed(0)} ${x1} ${y1}`;
      }
      const nodes = Data.ZONES.map((z, i) => {
        const [x, y] = NODES[z.id], locked = i > s.unlocked, zs = s.zones[z.id] || {};
        return `<g class="node ${locked ? 'locked' : ''}" data-i="${i}" transform="translate(${x} ${y})">
          <circle r="40" fill="${locked ? '#9aa0b8' : z.ground[0]}" stroke="#2a0c5c" stroke-width="5"/>
          <circle r="31" fill="#fff" fill-opacity=".35" stroke="none"/>
          ${Art.creature(locked ? z.creatures[0] : z.creatures[0]).replace('<svg ', '<svg x="-30" y="-32" width="60" height="60" ')}
          ${locked ? A('lock').replace('<svg ', '<svg x="8" y="6" width="34" height="34" ') : ''}
          ${zs.boss ? A('crown').replace('<svg ', '<svg x="-20" y="-70" width="40" height="40" ') : ''}
          <text y="62" class="nlabel">${esc(z.name)}</text><text y="82" class="nlv">Lv ${z.lvl}–${z.lvl + 3}</text>
          ${locked ? '' : `<g class="nstars" transform="translate(0 -52)">${landStars(zs).map((on, k) => `<path transform="translate(${(k - 1) * 20} ${k === 1 ? -5 : 0})" d="${Art.starPath(0, 0, 10, 4.4)}" fill="${on ? '#ffd93b' : '#6b5f8f'}" stroke="#2a0c5c" stroke-width="3" stroke-linejoin="round"/>`).join('')}</g>`}</g>`;
      }).join('');
      const cur = NODES[MapScreen.at || 'village'];
      $('#screen-map').innerHTML = `<div class="ocean"><i class="wave w1"></i><i class="wave w2"></i><i class="wave w3"></i><i class="mcloud c1"></i><i class="mcloud c2"></i></div>
        <svg class="mapsvg" viewBox="95 10 1375 690" preserveAspectRatio="xMidYMid meet">
          <defs><radialGradient id="mgr" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#9df07a"/><stop offset="1" stop-color="#4fb846"/></radialGradient></defs>
          <path d="M110 380 C80 240 200 110 350 100 C470 50 650 60 740 120 C880 120 960 250 930 380 C950 520 850 640 700 650 C560 700 370 690 270 630 C150 610 90 500 110 380 Z" fill="#ffe3a3" stroke="#2a0c5c" stroke-width="6"/>
          <path d="M140 380 C115 260 220 140 355 130 C470 85 640 95 725 150 C850 150 920 260 895 380 C910 500 830 605 695 615 C565 660 385 650 290 600 C180 580 125 490 140 380 Z" fill="url(#mgr)" stroke="#3fa04a" stroke-width="3"/>
          ${isles}
          ${Object.values(zoneArt).join('')}
          <path d="${d}" fill="none" stroke="#fff6dc" stroke-width="9" stroke-dasharray="1 18" stroke-linecap="round"/>
          <g class="node village" transform="translate(${NODES.village[0]} ${NODES.village[1]})">
            ${place('tower', -10, 18, .55)}${place('house', -62, 26, .45)}${place('house', 52, 30, .4)}${place('fountain', 0, 50, .5)}
            <text y="78" class="nlabel">Wordwood Village</text></g>
          ${nodes}
          <g class="marker" transform="translate(${cur[0]} ${cur[1] - 44})"><g class="bob">${Art.wizard(s.look, 'happy').replace('<svg ', '<svg x="-26" y="-66" width="52" height="68" ')}</g></g>
        </svg>
        <div class="map-title">${A('map')} Wordwood Island <span class="mstars">${A('star')} ${Data.ZONES.reduce((n, z) => n + landStars(s.zones[z.id] || {}).filter(Boolean).length, 0)} / ${Data.ZONES.length * 3}</span></div>`;
      UI.screen('map');
      Sound.Music.play('village');
      $('#screen-map').querySelectorAll('.node').forEach(n => n.addEventListener('click', () => MapScreen.tap(n)));
      const scroller = $('#screen-map'), mk = scroller.querySelector('.marker');
      if (scroller.scrollWidth > scroller.clientWidth && mk) { const r = mk.getBoundingClientRect(); scroller.scrollLeft = Math.max(0, r.left + scroller.scrollLeft - scroller.clientWidth / 2); }
    },
    async tap(n) {
      if (n.classList.contains('village')) { Sound.SFX.tap(); return Screens.village(); }
      const i = +n.dataset.i, z = Data.ZONES[i];
      if (i > Save.s.unlocked) { Sound.SFX.wrong(); return UI.toast(`Defeat ${Data.ZONES[i - 1].boss.name} in ${Data.ZONES[i - 1].name} to open this land!`, 'lock'); }
      Sound.SFX.tap();
      // hop the marker over
      const m = $('#screen-map .marker'), [x, y] = NODES[z.id];
      m.style.transition = 'transform .7s cubic-bezier(.4,1.4,.6,1)';
      m.setAttribute('transform', `translate(${x} ${y - 44})`);
      MapScreen.at = z.id;
      await wait(700);
      UI.wipe(() => Zone.enter(i));
    }
  };

  // 3 stars per land: win 4 battles, find both treasure chests, beat the boss
  function landStars(zs) { return [(zs.wins || 0) >= 4 || !!zs.boss, ((zs.found || []).length + 0 >= 2) || (zs.chests || []).length >= 2, !!zs.boss]; }

  /* =====================================================================
     ZONES (walk around, find creatures, chests and the boss gate)
     ===================================================================== */
  const W = 2400, H = 1200, TOP = 470, BOT = 1150, GATE = [2230, 760], EXIT = [110, 840], NEED = 4;
  const CHESTS = [[900, 560], [1720, 1050]];
  let Z = null; // zone state

  const Zone = {
    enter(idx, from) {
      const z = Data.ZONES[idx], R = seeded(idx * 977 + 13), zs = Save.zone(z.id);
      zs.found = Array.from(new Set([...(zs.found || []), ...zs.chests]));
      if (zs.chestDay !== Progress.today()) { zs.chestDay = Progress.today(); zs.chests = []; Save.save(); } // treasure chests refill every day
      const pathD = 'M0 860 C300 800 520 940 820 860 S1320 690 1620 790 S2060 860 2240 760';
      let ground = `<defs><linearGradient id="zsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${z.sky[0]}"/><stop offset="1" stop-color="${z.sky[1]}"/></linearGradient>
          <linearGradient id="zgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${z.ground[0]}"/><stop offset="1" stop-color="${z.ground[1]}"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#zsky)"/>
        <path d="M0 330 Q200 240 420 300 T860 280 T1300 300 T1760 270 T2400 300 V520 H0 Z" fill="${Art.mix(z.ground[0], z.sky[1], .45)}" stroke="#2a0c5c" stroke-width="5" stroke-opacity=".5"/>
        <path d="M0 400 Q300 360 600 400 T1200 390 T1800 400 T2400 390 V${H} H0 Z" fill="url(#zgr)" stroke="#2a0c5c" stroke-width="6"/>
        <path d="${pathD}" fill="none" stroke="#2a0c5c" stroke-width="150" stroke-linecap="round" stroke-opacity=".9"/>
        <path d="${pathD}" fill="none" stroke="${z.path}" stroke-width="136" stroke-linecap="round"/>
        <path d="${pathD}" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="2 46" stroke-opacity=".45" stroke-linecap="round"/>`;
      if (z.stars) for (let i = 0; i < 70; i++) ground += `<circle class="twinkle" style="animation-delay:${(-R() * 3).toFixed(2)}s" cx="${(R() * W).toFixed(0)}" cy="${(R() * 300).toFixed(0)}" r="${(1.5 + R() * 3).toFixed(1)}" fill="#fff6c9"/>`;
      if (z.stars) ground += `<circle cx="1900" cy="120" r="60" fill="#fff6c9" stroke="#2a0c5c" stroke-width="5"/><circle cx="1925" cy="105" r="52" fill="${z.sky[0]}"/>`;
      // a back row of scenery behind the walkable area
      const tall = z.decor.filter(n => Art.box(n)[1] >= 100);
      for (let x = 20; x < W; x += 130 + R() * 90) { const n = tall[Math.floor(R() * tall.length)] || z.decor[0]; ground += place(n, x, 420 + R() * 40, 1 + R() * .5); }
      // flat details on the ground
      const flat = z.flat || ['grass', 'flowers'].concat(z.decor.filter(n => Art.box(n)[1] < 70));
      for (let i = 0; i < 46; i++) ground += place(flat[Math.floor(R() * flat.length)], 60 + R() * (W - 120), TOP + 40 + R() * (BOT - TOP - 30), .7 + R() * .4);

      // standing scenery (depth-sorted sprites)
      let sprites = '';
      const big = z.decor.filter(n => n !== 'grass' && n !== 'flowers');
      for (let i = 0; i < 16; i++) {
        let x, y, tries = 0;
        do { x = 260 + R() * (W - 560); y = TOP + 60 + R() * (BOT - TOP - 60); tries++; } while (tries < 20 && (Math.abs(y - pathY(x)) < 150 || Math.hypot(x - GATE[0], y - GATE[1]) < 260));
        const n = big[Math.floor(R() * big.length)], [w, hh] = Art.box(n), sc = 1.1 + R() * .5;
        sprites += `<div class="sprite deco" style="left:${x}px;top:${y}px;width:${w * sc}px;height:${hh * sc}px;z-index:${Math.round(y)}">${Art.svg(n)}</div>`;
      }
      CHESTS.forEach(([x, y], i) => { const open = zs.chests.includes(i); sprites += `<div class="sprite chest ${open ? 'open' : ''}" data-i="${i}" style="left:${x}px;top:${y}px;z-index:${y}">${Art.svg(open ? 'chestOpen' : 'chest')}</div>`; });
      const gateOpen = zs.wins >= NEED || zs.boss;
      sprites += `<div class="sprite gate ${gateOpen ? 'open' : ''} ${zs.boss ? 'done' : ''}" style="left:${GATE[0]}px;top:${GATE[1]}px;z-index:${GATE[1]}">${Art.svg('gate')}
          <div class="gate-boss">${Art.creature(z.boss.id, { boss: z.boss.name })}</div><div class="gate-label"></div></div>`;
      sprites += `<div class="sprite sign" style="left:${EXIT[0]}px;top:${EXIT[1]}px;z-index:${EXIT[1]}">${Art.svg('signpost')}<span>Map</span></div>`;

      $('#screen-zone').innerHTML = `<div class="viewport"><div class="world" style="width:${W}px;height:${H}px">
          <svg class="ground" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${ground}</svg>${sprites}
          <div class="sprite player"><div class="shadow"></div><div class="body">${Art.wizard(Save.s.look)}</div></div>
          ${Save.pet() ? `<div class="sprite follower"><div class="shadow"></div><div class="body">${Save.petArt(Save.pet())}</div></div>` : ''}
          <div class="tapmark"></div></div></div>
        <div class="zone-banner"><b>${esc(z.name)}</b><span>Tap to walk. Bump into creatures to battle!</span></div>
        <button class="btn zone-exit">${A('map')} Map</button>`;
      UI.screen('zone');
      Sound.Music.play(z.music);
      const world = $('#screen-zone .world');
      Z = {
        idx, z, zs, world, last: performance.now(), raf: 0, busy: false, cool: 0, gateMsg: 0,
        p: { x: from === 'boss' ? GATE[0] - 180 : 200, y: from === 'boss' ? GATE[1] + 40 : pathY(200), tx: null, ty: null, el: world.querySelector('.player'), face: 1, moving: false },
        f: { x: 140, y: pathY(140) + 30, el: world.querySelector('.follower') },
        mons: [], s: 1, cam: { x: 0, y: 0 }
      };
      // spawn wandering creatures
      for (let i = 0; i < 6; i++) spawn(R);
      updateGate();
      world.addEventListener('pointerdown', onTap);
      $('#screen-zone .zone-exit').onclick = () => { Sound.SFX.tap(); leave(); };
      resize();
      setTimeout(() => $('#screen-zone .zone-banner') && $('#screen-zone .zone-banner').classList.add('hide'), 3200);
      Z.raf = requestAnimationFrame(loop);
    }
  };
  function pathY(x) { // approximate centre line of the path
    const pts = [[0, 860], [410, 870], [820, 860], [1220, 760], [1620, 790], [1930, 830], [2240, 760], [2400, 740]];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
    return 760;
  }
  function spawn(R = Math.random) {
    const z = Z.z;
    let x, y, t = 0;
    do { x = 560 + R() * 1500; y = TOP + 40 + R() * (BOT - TOP - 60); t++; } while (t < 30 && Math.hypot(x - Z.p.x, y - Z.p.y) < 400);
    const id = z.creatures[Math.floor(Math.random() * z.creatures.length)];
    const lvl = z.lvl + Math.floor(Math.random() * 3);
    const el = h(`<div class="sprite mon" style="z-index:${Math.round(y)}"><div class="shadow"></div><div class="body">${Art.creature(id)}</div><div class="lv">Lv ${lvl}</div></div>`);
    Z.world.appendChild(el);
    Z.mons.push({ id, lvl, x, y, hx: x, hy: y, tx: x, ty: y, el, wait: Math.random() * 2, stun: 0 });
  }
  function updateGate() {
    const lab = Z.world.querySelector('.gate-label'), g = Z.world.querySelector('.gate');
    const open = Z.zs.wins >= NEED || Z.zs.boss;
    g.classList.toggle('open', open);
    lab.innerHTML = Z.zs.boss ? `${A('crown')} Boss defeated!` : open ? `${A('swords')} Boss battle!` : `${A('lock')} Win ${NEED - Z.zs.wins} more battle${NEED - Z.zs.wins === 1 ? '' : 's'}`;
  }
  function resize() {
    if (!Z) return;
    const vw = innerWidth, vh = innerHeight;
    Z.s = Math.max(vh / 900, vw / W, .5);
    Z.world.style.transform = `scale(${Z.s})`;
  }
  window.addEventListener('resize', resize);

  function onTap(e) {
    if (!Z || Z.busy) return;
    const r = $('#screen-zone .viewport').getBoundingClientRect();
    const x = (e.clientX - r.left) / Z.s + Z.cam.x, y = (e.clientY - r.top) / Z.s + Z.cam.y;
    Z.p.tx = Math.max(60, Math.min(W - 60, x)); Z.p.ty = Math.max(TOP, Math.min(BOT, y));
    const m = Z.world.querySelector('.tapmark');
    m.style.left = Z.p.tx + 'px'; m.style.top = Z.p.ty + 'px';
    m.classList.remove('go'); void m.offsetWidth; m.classList.add('go');
  }

  function loop(now) {
    if (!Z) return;
    const dt = Math.min(.05, (now - Z.last) / 1000); Z.last = now;
    const p = Z.p;
    if (!Z.busy) {
      // player
      if (p.tx != null) {
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), sp = 380 * dt;
        if (d <= sp) { p.x = p.tx; p.y = p.ty; p.tx = null; }
        else { p.x += dx / d * sp; p.y += dy / d * sp; if (Math.abs(dx) > 4) p.face = dx < 0 ? -1 : 1; }
      }
      p.moving = p.tx != null;
      // follower trails behind
      if (Z.f.el) { const f = Z.f, tx = p.x - p.face * 90, ty = p.y + 10, d = Math.hypot(tx - f.x, ty - f.y); if (d > 30) { f.x += (tx - f.x) * Math.min(1, dt * 3.2); f.y += (ty - f.y) * Math.min(1, dt * 3.2); } f.moving = d > 30; }
      // creatures wander near home
      Z.mons.forEach(m => {
        if (m.stun > 0) { m.stun -= dt; return; }
        m.wait -= dt;
        if (m.wait <= 0) { m.tx = Math.max(300, Math.min(W - 300, m.hx + (Math.random() - .5) * 360)); m.ty = Math.max(TOP + 20, Math.min(BOT - 10, m.hy + (Math.random() - .5) * 260)); m.wait = 2 + Math.random() * 3; }
        const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy), sp = 70 * dt;
        if (d > sp) { m.x += dx / d * sp; m.y += dy / d * sp; m.el.classList.toggle('flip', dx > 0); }
      });
      // encounters
      Z.cool -= dt;
      for (const m of Z.mons) if (m.stun <= 0 && Z.cool <= 0 && Math.hypot(m.x - p.x, (m.y - p.y) * 1.4) < 80) { encounter(m); break; }
      // chests
      Z.world.querySelectorAll('.chest:not(.open)').forEach(c => { const i = +c.dataset.i, [cx, cy] = CHESTS[i]; if (Math.hypot(cx - p.x, cy - p.y) < 90) openChest(c, i); });
      // gate + exit
      if (Math.hypot(GATE[0] - p.x, GATE[1] - p.y) < 130) gate();
      if (Math.hypot(EXIT[0] - p.x, EXIT[1] - p.y) < 70 && p.tx == null && Z.leaveOk) leave();
      if (Math.hypot(EXIT[0] - p.x, EXIT[1] - p.y) > 140) Z.leaveOk = true;
    }
    draw();
    Z.raf = requestAnimationFrame(loop);
  }
  function draw() {
    const p = Z.p, s = Z.s, vw = innerWidth / s, vh = innerHeight / s;
    p.el.style.cssText = `left:${p.x}px;top:${p.y}px;z-index:${Math.round(p.y)}`;
    p.el.classList.toggle('walk', p.moving); p.el.classList.toggle('flip', p.face < 0);
    if (Z.f.el) { Z.f.el.style.cssText = `left:${Z.f.x}px;top:${Z.f.y}px;z-index:${Math.round(Z.f.y)}`; Z.f.el.classList.toggle('walk', Z.f.moving); Z.f.el.classList.toggle('flip', p.face < 0); }
    Z.mons.forEach(m => { m.el.style.left = m.x + 'px'; m.el.style.top = m.y + 'px'; m.el.style.zIndex = Math.round(m.y); });
    const tx = Math.max(0, Math.min(W - vw, p.x - vw / 2)), ty = Math.max(0, Math.min(H - vh, p.y - vh * .58));
    Z.cam.x += (tx - Z.cam.x) * .12; Z.cam.y += (ty - Z.cam.y) * .12;
    Z.world.style.transform = `scale(${s}) translate(${-Z.cam.x}px, ${-Z.cam.y}px)`;
  }

  async function encounter(m) {
    Z.busy = true; Z.p.tx = null;
    Sound.SFX.alert();
    m.el.insertAdjacentHTML('beforeend', '<div class="bang">!</div>');
    await wait(650);
    const zoneIdx = Z.idx;
    let done;
    await UI.wipe(() => { done = Battle.start({ zoneIdx, creature: m.id, level: m.lvl, delay: 600 }); });
    const result = await done;
    if (result === 'lose') { stop(); return UI.wipe(() => MapScreen.show()); }
    await UI.wipe(() => {
      UI.screen('zone'); Sound.Music.play(Z.z.music);
      m.el.querySelector('.bang') && m.el.querySelector('.bang').remove();
      if (result === 'win') { m.el.remove(); Z.mons = Z.mons.filter(x => x !== m); setTimeout(() => Z && spawn(), 4000); updateGate(); }
      else { m.stun = 4; const a = Math.atan2(Z.p.y - m.y, Z.p.x - m.x); Z.p.x += Math.cos(a) * 140; Z.p.y = Math.max(TOP, Math.min(BOT, Z.p.y + Math.sin(a) * 140)); }
      UI.HUD.render();
      Z.cool = 1.2; Z.busy = false; Z.last = performance.now();
    });
  }
  function openChest(c, i) {
    Z.zs.chests.push(i);
    Z.zs.found = Array.from(new Set([...(Z.zs.found || []), i]));
    Save.s.stats.chests++;
    Progress.Quests.track('chest', 1); Progress.Badges.check();
    const gold = 15 + Z.idx * 12;
    Save.s.gold += gold;
    if (Math.random() < .5) Save.s.potions.small++;
    Save.save();
    c.classList.add('open'); c.innerHTML = Art.svg('chestOpen');
    Sound.SFX.chest();
    const r = c.getBoundingClientRect();
    UI.burst(r.left + r.width / 2, r.top, ['#ffd93b', '#fff', '#ffb800'], 20, { art: ['coin', 'sparkle'], size: 26, dist: 120, fall: -40 });
    UI.float(`+${gold}`, r.left + r.width / 2, r.top - 10, 'gold');
    UI.HUD.render();
  }
  async function gate() {
    const now = performance.now();
    if (Z.zs.boss) { if (now - Z.gateMsg > 4000) { Z.gateMsg = now; UI.toast(`You already beat ${Z.z.boss.name}! The next land is open on the map.`, 'crown'); } return; }
    if (Z.zs.wins < NEED) { if (now - Z.gateMsg > 4000) { Z.gateMsg = now; Sound.SFX.wrong(); UI.toast(`The gate is sealed! Win ${NEED - Z.zs.wins} more battle${NEED - Z.zs.wins === 1 ? '' : 's'} in ${Z.z.name}.`, 'lock'); } return; }
    Z.busy = true; Z.p.tx = null;
    const z = Z.z, zoneIdx = Z.idx;
    const ok = await UI.confirm(`Challenge ${z.boss.name}, ${z.boss.title}? (Level ${z.lvl + 3})`, 'Battle!', 'Not yet');
    if (!ok) { Z.p.x -= 160; Z.busy = false; Z.last = performance.now(); return; }
    let done;
    await UI.wipe(() => { done = Battle.start({ zoneIdx, boss: true, level: z.lvl + 3, delay: 600 }); });
    const result = await done;
    stop();
    if (result === 'win') { MapScreen.at = z.id; return UI.wipe(() => MapScreen.show()); }
    if (result === 'lose') return UI.wipe(() => MapScreen.show());
    UI.wipe(() => Zone.enter(zoneIdx, 'boss'));
  }
  function stop() { if (Z) cancelAnimationFrame(Z.raf); Z = null; }
  function leave() { if (!Z || Z.busy) return; Z.busy = true; stop(); UI.wipe(() => MapScreen.show()); }

  window.MapScreen = MapScreen;
  window.Zone = Object.assign(Zone, { stop, get active() { return !!Z; } });
})();
