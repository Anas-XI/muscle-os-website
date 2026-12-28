/* Makes the free tools behave like the app's own screens: chips instead of drop-down lists, the app's tab bar,
   and a closer look at each app screen. The tools work without this file. */
(function () {
  'use strict';
  var main = document.getElementById('main');
  if (!main) return;
  var ICONS = '../assets/app/icons.svg#';
  var TABS = [
    { id: 'today', icon: 'flash', en: ['Today', 'Your workout, food and tips for the day.'], ar: ['اليوم', 'تمرينك وأكلك ونصائح اليوم.'] },
    { id: 'train', icon: 'barbell', en: ['Train', 'Log each set and see what you lifted last time.'], ar: ['تمرين', 'سجّل كل مجموعة وشاهد ما رفعته آخر مرة.'] },
    { id: 'diet', icon: 'restaurant', en: ['Diet', 'Log your meals and see what is left for today.'], ar: ['تغذية', 'سجّل وجباتك واعرف ما تبقى لليوم.'] },
    { id: 'stats', icon: 'stats-chart', en: ['Stats', 'See how strong each muscle is getting.'], ar: ['إحصائيات', 'شاهد كيف تزيد قوة كل عضلة.'] },
    { id: 'tools', icon: 'grid', en: ['Tools', 'Calculators, plans and check-ins.'], ar: ['أدوات', 'حاسبات وخطط ومتابعة أسبوعية.'] }
  ];
  var WORDS = {
    en: { bar: 'App screens', close: 'Close', cta: 'Try the app free for 7 days', shot: 'The {0} screen in the Muscle OS app' },
    ar: { bar: 'شاشات التطبيق', close: 'إغلاق', cta: 'جرّب التطبيق مجانًا 7 أيام', shot: 'شاشة {0} في تطبيق Muscle OS' }
  };
  function lang() { return main.lang === 'ar' ? 'ar' : 'en'; }
  function icon(name) { return '<svg class="app-ico" aria-hidden="true"><use href="' + ICONS + name + '"></use></svg>'; }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  /* Chips. The list stays in the page and keeps the value, so each calculator reads it as before. */
  function chips(select) {
    var box = el('div', 'app-chips'), hint = el('span', 'hint');
    var label = document.querySelector('label[for="' + select.id + '"]');
    box.setAttribute('role', 'radiogroup');
    hint.setAttribute('aria-live', 'polite');
    function parts(text) { var m = text.trim().match(/^(.*?)(?:\s\(|[,،]\s)(.*?)\)?$/); return m ? [m[1], m[2]] : [text.trim(), '']; }
    function showHint() {
      var rest = parts(select.options[select.selectedIndex].textContent)[1];
      hint.textContent = rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : '';
      hint.hidden = !rest;
    }
    function draw() {
      box.textContent = '';
      if (label) box.setAttribute('aria-label', label.textContent);
      Array.prototype.forEach.call(select.options, function (o) {
        if (o.value === '') return;
        var l = el('label'), i = el('input'), s = el('span');
        i.type = 'radio'; i.name = 'chip_' + select.id; i.value = o.value; i.checked = o.value === select.value;
        i.addEventListener('change', function () { select.value = o.value; showHint(); select.dispatchEvent(new Event('change', { bubbles: true })); });
        s.textContent = parts(o.textContent)[0];
        l.append(i, s); box.append(l);
      });
      showHint();
    }
    draw();
    select.hidden = true;
    select.after(box, hint);
    new MutationObserver(draw).observe(select, { childList: true, characterData: true, subtree: true });
  }

  /* One app screen, bigger */
  var dialog, opened;
  function build() {
    dialog = el('dialog', 'app-dialog');
    dialog.setAttribute('aria-labelledby', 'appDialogTitle');
    dialog.innerHTML = '<header><h2 id="appDialogTitle"></h2><button type="button">' + icon('close') + '</button></header><p></p><img class="app-shot" width="780" height="1688" alt=""><a class="btn btn-primary btn-lg" target="_blank" rel="noopener noreferrer"></a>';
    dialog.querySelector('button').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () { if (opened) opened.focus(); });
    main.append(dialog);
  }
  function show(id, from) {
    var tab = TABS.filter(function (t) { return t.id === id; })[0], l = lang(), trial = document.querySelector('[data-trial]');
    if (!tab || !window.HTMLDialogElement) return false;
    if (!dialog) build();
    opened = from;
    dialog.querySelector('h2').textContent = tab[l][0];
    dialog.querySelector('p').textContent = tab[l][1];
    dialog.querySelector('button').setAttribute('aria-label', WORDS[l].close);
    var img = dialog.querySelector('img'), a = dialog.querySelector('.btn');
    img.src = '../assets/app/' + l + '-' + id + '.webp';
    img.alt = WORDS[l].shot.replace('{0}', tab[l][0]);
    a.textContent = WORDS[l].cta;
    a.href = trial ? trial.href : '../app.html';
    dialog.showModal();
    return true;
  }

  /* Tab bar */
  var phone = document.querySelector('.app-phone'), nav;
  if (phone) {
    nav = el('nav', 'app-tabs');
    TABS.forEach(function (t) {
      var b = el('button');
      b.type = 'button';
      b.innerHTML = icon(t.id === 'tools' ? t.icon : t.icon + '-outline') + '<span></span>';
      if (t.id === 'tools') b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { show(t.id, b); });
      nav.append(b);
    });
    phone.append(nav);
  }
  document.querySelectorAll('a[data-screen]').forEach(function (a) {
    a.addEventListener('click', function (e) { if (show(a.dataset.screen, a)) e.preventDefault(); });
  });

  /* The calorie page can switch to Arabic: names and pictures follow it. */
  function translate() {
    var l = lang();
    if (nav) {
      nav.setAttribute('aria-label', WORDS[l].bar);
      nav.querySelectorAll('span').forEach(function (s, i) { s.textContent = TABS[i][l][0]; });
    }
    document.querySelectorAll('img[data-shot]').forEach(function (i) { i.src = '../assets/app/' + l + '-' + i.dataset.shot + '.webp'; });
    document.querySelectorAll('a[data-screen]').forEach(function (a) {
      var t = TABS.filter(function (x) { return x.id === a.dataset.screen; })[0];
      a.querySelector('strong').textContent = t[l][0];
      a.querySelector('span').textContent = t[l][1];
    });
    document.querySelectorAll('.app-chips').forEach(function (b) {
      var lab = b.parentNode.querySelector('label[for]');
      if (lab) b.setAttribute('aria-label', lab.textContent);
    });
  }
  document.querySelectorAll('select[data-chips]').forEach(chips);
  translate();
  new MutationObserver(translate).observe(main, { attributes: true, attributeFilter: ['lang'] });
})();
