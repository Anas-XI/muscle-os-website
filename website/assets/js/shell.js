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

  /* Phone menu: Menu opens it; Menu again, Escape or a tap outside closes it. */
  function startMenu() {
    var btn = document.getElementById('menuBtn');
    var menu = document.getElementById('siteMenu');
    if (!btn || !menu) return;
    btn.hidden = false;
    function isOpen() { return menu.classList.contains('is-open'); }
    function set(open) {
      menu.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Close' : 'Menu';
      document.body.style.overflow = open ? 'hidden' : '';
      // While it is open, Tab stays in the menu and its button.
      document.querySelectorAll('.site-head, .trail, main, .site-foot, .sticky-cta, .phone-bar a').forEach(function (el) { el.inert = open; });
    }
    function close() { set(false); btn.focus(); }
    btn.addEventListener('click', function () {
      if (isOpen()) return close();
      set(true);
      var first = menu.querySelector('a');
      if (first) first.focus();
    });
    menu.addEventListener('click', function (e) {
      if (e.target === menu) close();
      else if (e.target.closest('a')) set(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(); });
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
