/* Shared page behaviour: phone menu, EGP/USD prices, phone action bar. */
(function () {
  'use strict';

  window.setHomeCurrency = function (curr) {
    var mode = curr === 'USD' ? 'USD' : 'EGP';
    try { localStorage.setItem('mos_currency', mode); } catch (e) {}
    showCurrency(mode);
  };

  function showCurrency(mode) {
    document.querySelectorAll('[data-curr]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-curr') === mode));
    });
    document.querySelectorAll('[data-egp][data-usd]').forEach(function (el) {
      el.textContent = el.getAttribute(mode === 'USD' ? 'data-usd' : 'data-egp');
    });
  }

  function startCurrency() {
    var saved = null, tz = '';
    try { saved = localStorage.getItem('mos_currency'); } catch (e) {}
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    showCurrency(saved === 'USD' || saved === 'EGP' ? saved : (/cairo|egypt/i.test(tz) ? 'EGP' : 'USD'));
    document.querySelectorAll('[data-curr]').forEach(function (b) {
      b.addEventListener('click', function () { window.setHomeCurrency(b.getAttribute('data-curr')); });
    });
  }

  function startMenu() {
    var btn = document.getElementById('menuBtn');
    var menu = document.getElementById('siteMenu');
    if (!btn || !menu) return;
    function set(open) {
      menu.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Close' : 'Menu';
      document.body.style.overflow = open ? 'hidden' : '';
    }
    btn.addEventListener('click', function () { set(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); btn.focus(); }
    });
    window.matchMedia('(min-width: 941px)').addEventListener('change', function (m) { if (m.matches) set(false); });
  }

  /* The bar hides while any [data-main-cta] is on screen, so the same button never shows twice. */
  function startSticky() {
    var bar = document.querySelector('.sticky-cta');
    var mains = document.querySelectorAll('[data-main-cta]');
    if (!bar || !mains.length || !('IntersectionObserver' in window)) return;
    var seen = new Set();
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (i) { seen[i.isIntersecting ? 'add' : 'delete'](i.target); });
      bar.classList.toggle('is-on', seen.size === 0 && window.scrollY > 200);
    });
    mains.forEach(function (m) { io.observe(m); });
  }

  function start() { startCurrency(); startMenu(); startSticky(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
