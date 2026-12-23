/* The spelling challenge: hear a word, spell it, power up the spell */
(function () {
  const { $, h, A, wait, esc } = UI;
  const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  let st = null; // active state

  function run(words, opts = {}) {
    return new Promise(async resolve => {
      const ov = $('#spell');
      ov.innerHTML = `<div class="spell-card ${opts.el ? 'el-' + opts.el : ''}">
        <div class="sp-head">${opts.icon ? `<span class="sp-icon">${A(opts.icon)}</span>` : ''}<div class="sp-title">${esc(opts.title || 'Spell it!')}</div>
          <div class="sp-combo ${Progress.Combo.value ? 'on' : ''}">${A('fire')}<b>${Progress.Combo.value}</b><small>combo</small></div>
          ${opts.endless ? `<div class="sp-hearts">${('<i class="hrt">' + A('heart') + '</i>').repeat(opts.hearts)}</div>` : `<div class="sp-pips">${words.map(() => '<i></i>').join('')}</div>`}</div>
        <div class="sp-prompt">
          <button class="sp-say" aria-label="Hear the word">${A('speaker')}</button>
          <div class="sp-tools"><button class="chip" data-t="again">Hear it again</button><button class="chip" data-t="slow">Slowly</button>
            ${opts.endless ? '' : `<button class="chip peek" data-t="peek">${A('eye')} Peek</button>`}<span class="chip pos"></span></div>
        </div>
        <div class="sp-slots"></div>
        <div class="sp-msg"></div>
        <div class="sp-input"></div>
      </div>`;
      ov.classList.add('show');
      Sound.Music.duck(true);
      const results = [];
      const onCombo = e => updateCombo(e.detail);
      document.addEventListener('combo', onCombo);
      if (opts.endless) {
        // Spelling Arena: keep going until the hearts run out
        let hearts = opts.hearts, score = 0;
        while (hearts > 0) {
          const o = opts.next(score);
          const r = await doWord(o, score, 0, opts);
          results.push(r);
          if (r.ok) score++;
          else { hearts--; const hs = ov.querySelectorAll('.sp-hearts .hrt'); if (hs[hearts]) hs[hearts].classList.add('lost'); }
        }
        document.removeEventListener('combo', onCombo);
        const card = ov.querySelector('.spell-card');
        const best = score > (Save.s.arena.best || 0);
        card.insertAdjacentHTML('beforeend', `<div class="sp-sum ${best ? 'perfect' : ''}"><div>${score} word${score === 1 ? '' : 's'}!</div><small>${best ? 'New best score!' : 'Out of hearts'}</small></div>`);
        if (best) { Sound.SFX.perfect(); UI.confetti(60); } else Sound.SFX.win();
        await wait(1600);
        ov.classList.remove('show'); Sound.Music.duck(false); st = null;
        await wait(250);
        return resolve({ results, score, best });
      }
      for (let i = 0; i < words.length; i++) {
        const r = await doWord(words[i], i, words.length, opts);
        results.push(r);
        const pip = ov.querySelectorAll('.sp-pips i')[i];
        pip.className = r.ok ? (r.peeked ? 'half' : 'ok') : 'bad';
      }
      document.removeEventListener('combo', onCombo);
      // summary
      const score = results.reduce((s, r) => s + (r.ok ? (r.peeked ? .5 : 1) : 0), 0);
      const all = results.every(r => r.ok && !r.peeked);
      const card = ov.querySelector('.spell-card');
      card.insertAdjacentHTML('beforeend', `<div class="sp-sum ${all ? 'perfect' : ''}"><div>${all ? 'PERFECT!' : score > 0 ? `${results.filter(r => r.ok).length} of ${words.length}!` : 'Fizzle…'}</div>
        <small>${opts.practice ? 'Practice round' : all ? 'Full power + bonus!' : score > 0 ? `${Math.round(score / words.length * 100)}% power` : 'No power this time'}</small></div>`);
      if (all) { Sound.SFX.perfect(); UI.confetti(50); }
      await wait(all ? 1300 : 1000);
      ov.classList.remove('show');
      Sound.Music.duck(false);
      st = null;
      await wait(250);
      resolve({ results, score, frac: score / words.length, perfect: all });
    });
  }

  function doWord(o, idx, total, opts) {
    return new Promise(res => {
      const ov = $('#spell');
      const slotsEl = ov.querySelector('.sp-slots'), msg = ov.querySelector('.sp-msg'), input = ov.querySelector('.sp-input');
      ov.querySelector('.sp-title').innerHTML = `${esc(opts.title || 'Spell it!')} <small>${opts.endless ? `score ${idx}` : `word ${idx + 1} of ${total}`}</small>`;
      ov.querySelector('.pos').textContent = Save.POS[o.p] || 'word';
      ov.querySelector('.pos').style.display = o.p ? '' : 'none';
      msg.textContent = ''; msg.className = 'sp-msg';
      // build slots: letters are typed, spaces / hyphens / apostrophes are shown
      const chars = [...o.w], slots = [];
      slotsEl.innerHTML = '';
      chars.forEach(ch => {
        const n = Save.letters(ch);
        if (n.length === 1) { const s = h(`<span class="slot"></span>`); slotsEl.appendChild(s); slots.push({ el: s, want: n, got: '', tile: -1 }); }
        else slotsEl.appendChild(h(`<span class="fixed ${ch === ' ' ? 'gap' : ''}">${ch === ' ' ? '' : esc(ch)}</span>`));
      });
      slotsEl.style.setProperty('--n', Math.max(chars.length, 6));
      const peekBtn = ov.querySelector('.peek'); if (peekBtn) peekBtn.disabled = false;
      st = { o, slots, peeked: false, done: false, typed: () => slots.map(s => s.got).join('') };

      const say = (rate) => Sound.Speech.say(o.w, rate ? { rate } : {});
      ov.querySelector('.sp-say').onclick = () => { say(); pulse(ov.querySelector('.sp-say')); };
      ov.querySelectorAll('.sp-tools .chip[data-t]').forEach(b => b.onclick = () => {
        const t = b.dataset.t;
        if (t === 'again') say();
        else if (t === 'slow') say(.55);
        else if (t === 'peek' && !st.peeked) { st.peeked = true; b.disabled = true; ghost(1300); }
      });

      function ghost(ms) {
        slots.forEach(s => { s.el.dataset.ghost = s.want; s.el.classList.add('ghost'); });
        setTimeout(() => slots.forEach(s => s.el.classList.remove('ghost')), ms);
      }
      function render() {
        const next = slots.findIndex(s => !s.got);
        slots.forEach((s, i) => { s.el.textContent = s.got; s.el.classList.toggle('cur', i === next); s.el.classList.toggle('filled', !!s.got); });
        const sub = input.querySelector('.cast');
        if (sub) sub.disabled = next !== -1;
      }
      function type(ch, tileIdx = -1) {
        if (st.done || st.showing) return;
        const s = slots.find(s => !s.got); if (!s) return;
        s.got = ch; s.tile = tileIdx; Sound.SFX.key();
        s.el.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 160 });
        render();
        if (Save.settings.input === 'tiles' && !slots.some(x => !x.got)) setTimeout(submit, 250);
      }
      function del() {
        if (st.done || st.showing) return;
        for (let i = slots.length - 1; i >= 0; i--) if (slots[i].got) {
          if (slots[i].tile >= 0) { const t = input.querySelector(`.tile[data-i="${slots[i].tile}"]`); if (t) t.classList.remove('used'); }
          slots[i].got = ''; slots[i].tile = -1; break;
        }
        Sound.SFX.key(); render();
      }
      async function submit() {
        if (st.done || slots.some(s => !s.got)) return;
        st.done = true;
        const ok = Save.check(o, st.typed());
        Save.record(o.w, ok);
        if (ok) Progress.Quests.track('spell', 1);
        Progress.Combo.word(ok && !st.peeked);
        if (ok) {
          slots.forEach((s, i) => setTimeout(() => s.el.classList.add('ok'), i * 40));
          Sound.SFX.correct();
          msg.textContent = st.peeked ? 'Correct! (half power for peeking)' : UI_PRAISE[Math.floor(Math.random() * UI_PRAISE.length)];
          msg.className = 'sp-msg good';
          const c = UI.center(slotsEl); UI.burst(c.x, c.y, ['#ffd93b', '#4cd98a', '#fff', '#9fe0ff'], 18, { dist: 160 });
          await wait(900);
          res({ o, ok: true, peeked: st.peeked });
        } else {
          Sound.SFX.wrong();
          UI.shake(slotsEl, 8);
          await wait(350);
          slots.forEach(s => { const right = s.got === s.want; s.el.textContent = s.want; s.el.classList.add(right ? 'ok' : 'fix'); });
          msg.innerHTML = `Almost! It's spelled <b>${esc(o.w)}</b>`;
          msg.className = 'sp-msg bad';
          input.innerHTML = `<button class="btn big green gotit">Got it!</button>`;
          let moved = false;
          const go = () => { if (moved) return; moved = true; Sound.Speech.stop(); res({ o, ok: false, peeked: st.peeked }); };
          input.querySelector('.gotit').onclick = go;
          st.enter = go;
          await Sound.Speech.say(o.w);
          if (!moved) await Sound.Speech.spell(o.w);
        }
      }
      st.type = type; st.del = del; st.submit = submit;

      // input area
      if (Save.settings.input === 'tiles') {
        const letters = slots.map(s => s.want);
        const extra = 'aeiourstlnmcdp'; while (letters.length < slots.length + 2) letters.push(extra[Math.floor(Math.random() * extra.length)]);
        for (let i = letters.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [letters[i], letters[j]] = [letters[j], letters[i]]; }
        input.innerHTML = `<div class="tiles">${letters.map((l, i) => `<button class="tile" data-i="${i}">${l}</button>`).join('')}</div>
          <div class="row center"><button class="btn del">${A('back')} Undo</button></div>`;
        input.querySelectorAll('.tile').forEach(t => t.onclick = () => { if (t.classList.contains('used')) return; t.classList.add('used'); type(t.textContent, +t.dataset.i); });
        input.querySelector('.del').onclick = del;
      } else {
        input.innerHTML = `<div class="kb">${ROWS.map((r, ri) => `<div class="kr">${ri === 2 ? '<button class="k wide del">⌫</button>' : ''}${[...r].map(c => `<button class="k" data-k="${c}">${c}</button>`).join('')}${ri === 2 ? '<button class="k wide cast" disabled>Cast!</button>' : ''}</div>`).join('')}</div>`;
        input.querySelectorAll('.k[data-k]').forEach(k => k.addEventListener('pointerdown', e => { e.preventDefault(); type(k.dataset.k); }));
        input.querySelector('.del').addEventListener('pointerdown', e => { e.preventDefault(); del(); });
        input.querySelector('.cast').onclick = submit;
      }
      render();
      // say it (and optionally flash the word first for practice)
      setTimeout(() => {
        say();
        if (Save.settings.peekFirst) {
          const ms = (Save.settings.showSecs || 2.5) * 1000;
          st.showing = true; input.classList.add('waiting');
          slotsEl.classList.add('showing'); slotsEl.style.setProperty('--show', ms + 'ms');
          msg.innerHTML = `${A('eye')} Look carefully…`; msg.className = 'sp-msg look';
          ghost(ms);
          setTimeout(() => {
            if (st.o !== o) return;
            st.showing = false; input.classList.remove('waiting'); slotsEl.classList.remove('showing');
            msg.textContent = 'Now spell it!'; msg.className = 'sp-msg';
            render();
          }, ms);
        }
      }, idx === 0 ? 450 : 200);
    });
  }
  function updateCombo(n) {
    const c = $('#spell .sp-combo'); if (!c) return;
    const was = +c.querySelector('b').textContent;
    c.querySelector('b').textContent = n;
    c.classList.toggle('on', n > 0); c.classList.toggle('hot', n >= 5);
    if (n > was) c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 350 });
    else if (was > 0 && n === 0) { c.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); }
  }
  const UI_PRAISE = ['Spelled it!', 'Magical!', 'Brilliant!', 'Spot on!', 'Wonderful!', 'Super speller!', 'Nailed it!'];
  function pulse(el) { el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300 }); }

  document.addEventListener('keydown', e => {
    if (!st) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); st.type(e.key.toLowerCase()); }
    else if (e.key === 'Backspace') { e.preventDefault(); st.del(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (st.enter) st.enter(); else st.submit(); }
    else if (e.key === ' ') { e.preventDefault(); Sound.Speech.say(st.o.w); }
  });

  window.Spell = { run, get active() { return !!st; } };
})();
