/* Shared UI helpers: screens, modal panels, transitions, floating text, particles, HUD */
(function () {
  const $ = s => document.querySelector(s);
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const A = (n, c) => Art.svg(n, c);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let current = 'title';
  function screen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + id));
    current = id;
    HUD.show(id === 'map' || id === 'zone');
  }

  /* swirling magic wipe between screens */
  async function wipe(fn) {
    const w = $('#wipe');
    Sound.SFX.swirl();
    w.classList.remove('out'); w.classList.add('in');
    await wait(520);
    await fn();
    await wait(80);
    w.classList.remove('in'); w.classList.add('out');
    await wait(520);
    w.classList.remove('out');
  }

  let toastT;
  function toast(msg, icon) {
    const t = $('#toast');
    t.innerHTML = (icon ? A(icon) : '') + `<span>${msg}</span>`;
    t.classList.add('show'); clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- modal panel ---------- */
  let onClose = null;
  function modal(html, opts = {}) {
    const m = $('#modal'), p = m.querySelector('.panel');
    p.className = 'panel' + (opts.cls ? ' ' + opts.cls : '');
    p.querySelector('.body').innerHTML = html;
    p.querySelector('.x').style.display = opts.noClose ? 'none' : '';
    onClose = opts.onClose || null;
    m.classList.add('show');
    return p.querySelector('.body');
  }
  function close() {
    const m = $('#modal'); if (!m.classList.contains('show')) return;
    m.classList.remove('show');
    const f = onClose; onClose = null; if (f) f();
  }
  function confirm(msg, yes = 'Yes', no = 'No') {
    return new Promise(res => {
      const b = modal(`<h2>${msg}</h2><div class="row center"><button class="btn red" data-v="1">${yes}</button><button class="btn" data-v="0">${no}</button></div>`, { cls: 'small', onClose: () => res(false) });
      b.querySelectorAll('button').forEach(x => x.onclick = () => { onClose = null; $('#modal').classList.remove('show'); res(x.dataset.v === '1'); });
    });
  }

  /* ---------- floating text + particles (screen coordinates) ---------- */
  function float(text, x, y, cls = '') {
    const el = h(`<div class="float ${cls}">${text}</div>`);
    $('#fx').appendChild(el);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.animate([{ transform: 'translate(-50%,0) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-30px) scale(1.25)', opacity: 1, offset: .2 },
      { transform: 'translate(-50%,-60px) scale(1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-100px) scale(.9)', opacity: 0 }], { duration: 1400, easing: 'ease-out' }).onfinish = () => el.remove();
  }
  function burst(x, y, colors, n = 16, opts = {}) {
    const fx = $('#fx');
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div');
      const c = colors[i % colors.length], sz = (opts.size || 12) * (.6 + Math.random() * .8);
      el.className = 'pt' + (opts.shape ? ' ' + opts.shape : '');
      el.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${c};box-shadow:0 0 ${sz}px ${c}`;
      if (opts.art) { el.className = 'pt art-pt'; el.style.background = 'none'; el.style.boxShadow = 'none'; el.innerHTML = A(opts.art[i % opts.art.length]); }
      fx.appendChild(el);
      const a = Math.random() * Math.PI * 2, d = (opts.dist || 120) * (.4 + Math.random() * .8);
      el.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + (opts.fall || 0)}px)) scale(.2) rotate(${Math.random() * 360}deg)`, opacity: 0 }],
      { duration: (opts.dur || 700) * (.7 + Math.random() * .6), easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => el.remove();
    }
  }
  function confetti(n = 90) {
    const W = innerWidth, H = innerHeight, fx = $('#fx');
    const cols = ['#ff4d6d', '#ffd93b', '#4cd98a', '#2f9bff', '#8b5cff', '#ff7eb6', '#ff9f1c'];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div'); el.className = 'confetti'; el.style.background = cols[i % cols.length];
      fx.appendChild(el);
      let x = W / 2 + (Math.random() - .5) * 200, y = H * .3, vx = (Math.random() - .5) * 22, vy = -8 - Math.random() * 12, r = 0, vr = (Math.random() - .5) * 30, life = 0;
      const step = () => { life++; vy += .45; vx *= .985; x += vx; y += vy; r += vr; el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) rotateX(${r * 2}deg)`; if (y < H + 40 && life < 260) requestAnimationFrame(step); else el.remove(); };
      requestAnimationFrame(step);
    }
  }
  function shake(el, amt = 10, dur = 400) {
    el.animate([0, 1, 2, 3, 4, 5, 6].map(i => ({ transform: `translate(${i === 6 ? 0 : (Math.random() - .5) * amt * 2}px, ${i === 6 ? 0 : (Math.random() - .5) * amt}px)` })), { duration: dur });
  }
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };

  /* ---------- HUD ---------- */
  const HUD = {
    show(on) { $('#hud').classList.toggle('show', on); if (on) HUD.render(); },
    render() {
      const s = Save.s;
      $('#hud-face').innerHTML = Art.wizard(s.look, 'happy');
      $('#hud-name').textContent = s.name || 'Wizard';
      $('#hud-lvl').textContent = 'Lv ' + s.level;
      const mh = Save.maxHp();
      $('#hud-hp').style.setProperty('--p', Math.max(0, s.hp / mh));
      $('#hud-hp-t').textContent = `${Math.max(0, Math.ceil(s.hp))} / ${mh}`;
      $('#hud-xp').style.setProperty('--p', s.xp / Save.xpNeed(s.level));
      $('#hud-gold').textContent = s.gold;
      const p = Save.pet();
      $('#hud-pet').innerHTML = p ? Save.petArt(p) : A('paw');
      if (window.Progress) Progress.Quests.badge();
    }
  };

  window.UI = { $, h, A, wait, esc, screen, wipe, toast, modal, close, confirm, float, burst, confetti, shake, center, HUD, get current() { return current; } };
})();
