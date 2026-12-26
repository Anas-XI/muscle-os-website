/**
 * The card shown when a visitor finishes something big: order sent, form ready, plan saved.
 * Small frequent actions keep the small message.
 *
 * mosSuccess({ title, line, label, href, onAction })
 *   label + href opens a page; label + onAction runs on this page; no label shows only Close.
 * The browser's own dialog keeps the keyboard inside, closes on Escape and puts focus back.
 */
(function () {
  'use strict';

  var CSS =
    '.mos-done{box-sizing:border-box;width:calc(100% - 24px);max-width:400px;margin:auto;padding:28px 24px 24px;border:1px solid #2A2F40;border-radius:var(--mos-radius-card,24px);background:#16181F;color:#F8FAFC;font:400 16px/1.5 Archivo,system-ui,sans-serif;text-align:center;text-transform:none;letter-spacing:normal;box-shadow:0 20px 60px rgba(0,0,0,.6);max-height:calc(100% - 24px);overflow:auto}' +
    '.mos-done::backdrop{background:rgba(8,9,12,.75)}' +
    '.mos-done-tick{display:block;width:56px;height:56px;margin:0 auto 14px;color:#10B981}' +
    '.mos-done h2{margin:0 0 6px;padding:0;font:800 1.4rem/1.2 Archivo,system-ui,sans-serif;color:#F8FAFC;text-transform:none;letter-spacing:normal}' +
    '.mos-done p{margin:0 0 20px;padding:0;color:#CBD5E1}' +
    '.mos-done a,.mos-done button{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:10px 0 0;padding:10px 18px;border:1px solid #6B7489;border-radius:var(--mos-radius-control,14px);background:#1E212B;color:#F8FAFC;font:700 1rem/1.2 Archivo,system-ui,sans-serif;text-align:center;text-decoration:none;text-transform:none;letter-spacing:normal;cursor:pointer}' +
    '.mos-done .mos-done-go{border-color:#E2E8F0;background:#E2E8F0;color:#08090C}' +
    '.mos-done :focus-visible{outline:3px solid #38BDF8;outline-offset:3px}' +
    '@media print{.mos-done{display:none}}';

  function make(tag, text, className) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  window.mosSuccess = function (opts) {
    if (!window.HTMLDialogElement) return; // very old browser: the page's own message is enough
    if (!document.getElementById('mosDoneStyle')) {
      var style = make('style', CSS);
      style.id = 'mosDoneStyle';
      document.head.appendChild(style);
    }
    var old = document.getElementById('mosDone');
    if (old) { old.close(); old.remove(); }

    var box = make('dialog', '', 'mos-done');
    box.id = 'mosDone';
    box.setAttribute('aria-labelledby', 'mosDoneTitle');
    box.setAttribute('aria-describedby', 'mosDoneLine');
    box.innerHTML = '<svg class="mos-done-tick" viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="28" cy="28" r="25"/><path d="M17 29l8 8 15-17"/></svg>';

    var title = make('h2', opts.title);
    title.id = 'mosDoneTitle';
    var line = make('p', opts.line);
    line.id = 'mosDoneLine';
    box.appendChild(title);
    box.appendChild(line);

    var go = null;
    if (opts.label) {
      go = make(opts.href ? 'a' : 'button', opts.label, 'mos-done-go');
      if (opts.href) {
        go.href = opts.href;
        if (/^https?:/.test(opts.href)) { go.target = '_blank'; go.rel = 'noopener noreferrer'; }
      } else {
        go.type = 'button';
      }
      go.addEventListener('click', function () {
        box.close();
        if (opts.onAction) opts.onAction();
      });
      box.appendChild(go);
    }
    var close = make('button', 'Close');
    close.type = 'button';
    close.addEventListener('click', function () { box.close(); });
    box.appendChild(close);

    box.addEventListener('close', function () { box.remove(); });
    // Keys pressed on the card stay on the card (some tools act on Enter anywhere on the page).
    box.addEventListener('keydown', function (e) { e.stopPropagation(); });
    document.body.appendChild(box);
    box.showModal();
    (go || close).focus();
  };
})();
