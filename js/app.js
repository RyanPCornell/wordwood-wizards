/* Boot */
(function () {
  const { $ } = UI;
  // static icons in the page
  document.querySelectorAll('[data-a]').forEach(el => { el.outerHTML = Art.svg(el.dataset.a); });

  $('#modal .x').onclick = () => { Sound.SFX.back(); UI.close(); };
  $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && $('#modal .x').style.display !== 'none') UI.close(); });
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { Sound.SFX.tap(); Screens[b.dataset.open](); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !Spell.active) UI.close(); });

  // block double-tap zoom and long-press menus on iPad
  document.addEventListener('dblclick', e => e.preventDefault());
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });

  // keep the music style right when the tab comes back
  document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.Music.stop(true); else if (UI.current !== 'title') Sound.Music.resume(); });

  Screens.title();

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
})();
