/**
 * Muscle OS — MOS_Charts Engine v3.0
 * Zero-dependency Canvas 2D charts for strict CSP pages.
 *
 * Rules the engine keeps:
 *  - Colours come from the --mos-viz-* custom properties, read at draw time.
 *  - Missing data is drawn as a dash or an empty state, never as a sample value.
 *  - Every chart redraws when its container is resized and before/after printing,
 *    skips animation under reduced motion, and has a text label that states the data.
 *  - Tooltips work with mouse, touch (without blocking page scroll) and arrow keys.
 */
(function(window) {
  'use strict';

  var document = window.document;
  var MOS_Charts = {};
  var DASH = '\u2014';
  var FONT = "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // ───────────────────────── Theme ─────────────────────────
  var TOKENS = {
    card: ['--mos-card', '#16181F'],
    text: ['--mos-text', '#F8FAFC'],
    muted: ['--mos-text-secondary', '#94A3B8'],
    track: ['--mos-viz-dormant', '#242938'],
    grid: ['--mos-viz-grid', '#303646'],
    axis: ['--mos-viz-axis', '#4A5266'],
    series1: ['--mos-viz-series-1', '#338CED'],
    series2: ['--mos-viz-series-2', '#E76624'],
    series3: ['--mos-viz-series-3', '#00A888'],
    series4: ['--mos-viz-series-4', '#D28E05'],
    series5: ['--mos-viz-series-5', '#E24D8B'],
    series6: ['--mos-viz-series-6', '#0AAC23'],
    series7: ['--mos-viz-series-7', '#9887EF'],
    protein: ['--mos-viz-macro-protein', '#00A888'],
    carbs: ['--mos-viz-macro-carbs', '#338CED'],
    fat: ['--mos-viz-macro-fat', '#D28E05'],
    heatLow: ['--mos-viz-heat-low', '#1757AC'],
    heatMid: ['--mos-viz-heat-mid', '#338CED'],
    heatHigh: ['--mos-viz-heat-high', '#9DC8F7'],
    ready: ['--mos-viz-recovery-ready', '#00A888'],
    fatigued: ['--mos-viz-recovery-fatigued', '#D28E05'],
    strained: ['--mos-viz-recovery-strained', '#DC3C3D']
  };
  // On paper the surface is white, so the inks and neutrals swap; data colours stay.
  var PRINT = { card: '#FFFFFF', text: '#14151A', muted: '#475569', track: '#E2E8F0', grid: '#E2E8F0', axis: '#94A3B8' };
  var printing = false;

  function theme() {
    var css = window.getComputedStyle(document.documentElement);
    var t = {};
    Object.keys(TOKENS).forEach(function(k) {
      t[k] = css.getPropertyValue(TOKENS[k][0]).trim() || TOKENS[k][1];
    });
    if (printing) Object.keys(PRINT).forEach(function(k) { t[k] = PRINT[k]; });
    return t;
  }
  MOS_Charts.theme = theme;

  // `color` may be a token name ('protein', 'series2'), any CSS colour, or missing.
  function pick(t, color, fallback) {
    return (color && t[color]) || color || t[fallback];
  }

  // ───────────────────────── Helpers ─────────────────────────
  function num(v) {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function clamp(v, lo, hi) { return Math.min(Math.max(v, lo), hi); }
  function trim(n) { return String(Math.round(n * 100) / 100); }
  function font(px, weight) { return (weight || 400) + ' ' + Math.max(11, Math.round(px)) + 'px ' + FONT; }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function el(tag, css, text) {
    var n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /** Whole-number percentages that always add up to 100 (largest remainder). */
  function roundShares(values) {
    var clean = values.map(function(v) { return Math.max(0, num(v) || 0); });
    var total = clean.reduce(function(a, b) { return a + b; }, 0);
    if (total <= 0) return clean.map(function() { return 0; });
    var raw = clean.map(function(v) { return v / total * 100; });
    var out = raw.map(Math.floor);
    var left = 100 - out.reduce(function(a, b) { return a + b; }, 0);
    raw.map(function(v, i) { return { i: i, r: v - out[i] }; })
      .sort(function(a, b) { return b.r - a.r; })
      .slice(0, left).forEach(function(x) { out[x.i]++; });
    return out;
  }
  MOS_Charts.roundShares = roundShares;

  /** Round tick values that cover lo..hi. The plot uses the same first and last tick. */
  function niceTicks(lo, hi, count) {
    if (lo === hi) { lo -= 1; hi += 1; }
    var rough = (hi - lo) / Math.max(1, count || 4);
    var mag = Math.pow(10, Math.floor(Math.log(rough) / Math.LN10 + 1e-9));
    var f = rough / mag;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
    var first = Math.floor(lo / step + 1e-9), last = Math.ceil(hi / step - 1e-9);
    var ticks = [];
    for (var i = first; i <= last; i++) ticks.push(Number((i * step).toPrecision(12)));
    return { ticks: ticks, min: ticks[0], max: ticks[ticks.length - 1], decimals: Math.max(0, -Math.floor(Math.log(step) / Math.LN10 + 1e-9)) };
  }
  MOS_Charts.niceTicks = niceTicks;

  // Dates are calendar days in the reader's own time zone, so no toISOString here.
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function mondayOf(d) { return addDays(d, -((d.getDay() + 6) % 7)); }
  function shortDay(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  MOS_Charts.dates = { key: dateKey, parse: parseDay, mondayOf: mondayOf, addDays: addDays, shortDay: shortDay };

  // ───────────────────────── Mounting ─────────────────────────
  var live = [];

  function unmount(container) {
    if (container.__mosChart) container.__mosChart.destroy();
    container.innerHTML = '';
  }

  function emptyState(container, text) {
    unmount(container);
    container.appendChild(el('div', 'padding:28px 16px;width:100%;box-sizing:border-box;text-align:center;font:400 13px/1.5 ' + FONT +
      ';color:var(--mos-text-secondary,#94A3B8)', text));
    return null;
  }

  /**
   * spec.size(width) -> {w, h}; spec.draw(ctx, w, h, progress, theme, active); spec.label: text alternative;
   * spec.after(wrap): extra DOM under the canvas; spec.points(): hover targets (see attachTooltip).
   */
  function mount(container, spec) {
    unmount(container);
    var wrap = el('div', 'position:relative;width:100%;min-width:0');
    var stage = el('div', 'position:relative;width:100%');
    var canvas = el('canvas', 'display:block;margin:0 auto;max-width:100%');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', spec.label);
    stage.appendChild(canvas);
    wrap.appendChild(stage);
    container.appendChild(wrap);
    if (spec.after) spec.after(wrap);

    var ctx = canvas.getContext('2d');
    var chart = { canvas: canvas, h: 0, active: -1 };
    var raf = 0, progress = 1, observer = null, lastW = 0;

    function draw() {
      lastW = stage.clientWidth;
      var s = spec.size(lastW || spec.fallbackWidth || 320);
      var dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(s.w * dpr);
      canvas.height = Math.round(s.h * dpr);
      canvas.style.width = s.w + 'px';
      canvas.style.height = s.h + 'px';
      chart.h = s.h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textBaseline = 'middle';
      spec.draw(ctx, s.w, s.h, progress, theme(), chart.active);
    }
    function onResize() {
      if (!container.isConnected) { chart.destroy(); return; }
      if (stage.clientWidth && stage.clientWidth !== lastW) {
        if (chart.hideTip) chart.hideTip();
        draw();
      }
    }

    chart.refresh = draw;
    chart.finish = function() { window.cancelAnimationFrame(raf); progress = 1; draw(); };
    chart.destroy = function() {
      window.cancelAnimationFrame(raf);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', onResize);
      live = live.filter(function(c) { return c !== chart; });
      if (container.__mosChart === chart) container.__mosChart = null;
    };
    container.__mosChart = chart;
    live.push(chart);

    if (spec.animate && !reducedMotion() && !document.hidden) {
      var start = null;
      progress = 0;
      var tick = function(now) {
        if (start === null) start = now;
        var x = Math.min((now - start) / 600, 1);
        progress = 1 - Math.pow(1 - x, 3);
        draw();
        if (x < 1) raf = window.requestAnimationFrame(tick);
      };
      raf = window.requestAnimationFrame(tick);
    }
    draw();

    if (window.ResizeObserver) { observer = new window.ResizeObserver(onResize); observer.observe(stage); }
    else window.addEventListener('resize', onResize);

    if (spec.points) attachTooltip(chart, stage, spec);
    return chart;
  }

  window.addEventListener('beforeprint', function() { printing = true; live.forEach(function(c) { c.finish(); }); });
  window.addEventListener('afterprint', function() { printing = false; live.forEach(function(c) { c.refresh(); }); });

  /**
   * One tooltip for mouse, touch and keyboard. spec.points() returns [{x, y, title, value}] in canvas
   * pixels; spec.hit(x, y) returns an index or -1; spec.step maps an arrow key to a change of index.
   */
  function attachTooltip(chart, stage, spec) {
    var canvas = chart.canvas;
    var tip = el('div', 'position:absolute;left:0;top:0;display:none;pointer-events:none;z-index:2;box-sizing:border-box;max-width:100%;' +
      'padding:6px 10px;border-radius:8px;text-align:left;font:400 12px/1.4 ' + FONT + ';background:var(--mos-card-elevated,#1E212B);' +
      'border:1px solid var(--mos-viz-axis,#4A5266);color:var(--mos-text,#F8FAFC)');
    tip.setAttribute('role', 'status');
    var strong = el('strong', 'display:block;font-size:13px;font-weight:600');
    var sub = el('span', 'display:block;color:var(--mos-text-secondary,#94A3B8)');
    tip.appendChild(strong);
    tip.appendChild(sub);
    stage.appendChild(tip);
    canvas.tabIndex = 0;
    canvas.style.touchAction = 'pan-y'; // sideways drag reads values, vertical drag scrolls the page
    canvas.setAttribute('aria-label', spec.label + ' Use the arrow keys to read each value.');

    function show(i) {
      var p = spec.points()[i];
      if (!p) { hide(); return; }
      if (chart.active !== i) { chart.active = i; chart.finish(); }
      strong.textContent = p.value;
      sub.textContent = p.title;
      tip.style.display = 'block';
      tip.style.left = '0px'; // measure at full width, not squeezed against the right edge
      tip.style.left = clamp(canvas.offsetLeft + p.x - tip.offsetWidth / 2, 0, Math.max(0, stage.clientWidth - tip.offsetWidth)) + 'px';
      var above = p.y - tip.offsetHeight - 12;
      tip.style.top = (above >= 0 ? above : clamp(p.y + 14, 0, Math.max(0, chart.h - tip.offsetHeight))) + 'px';
    }
    function hide() {
      tip.style.display = 'none';
      if (chart.active !== -1) { chart.active = -1; chart.refresh(); }
    }
    chart.hideTip = hide;
    function onPoint(e) {
      var r = canvas.getBoundingClientRect();
      show(spec.hit(e.clientX - r.left, e.clientY - r.top));
    }
    canvas.addEventListener('pointerdown', onPoint);
    canvas.addEventListener('pointermove', onPoint);
    canvas.addEventListener('pointerleave', function(e) { if (e.pointerType === 'mouse') hide(); });
    canvas.addEventListener('pointercancel', hide);
    canvas.addEventListener('blur', hide);
    canvas.addEventListener('keydown', function(e) {
      var n = spec.points().length, i = chart.active;
      var steps = spec.step || { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 };
      if (e.key === 'Escape') { hide(); return; }
      if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = n - 1;
      else if (steps[e.key]) i = i < 0 ? n - 1 : clamp(i + steps[e.key], 0, n - 1); // start at the newest value
      else return;
      e.preventDefault();
      show(i);
    });
  }

  function swatch(color) {
    return el('span', 'flex:none;width:10px;height:10px;border-radius:3px;background:' + color +
      ';-webkit-print-color-adjust:exact;print-color-adjust:exact');
  }
  /** rows: [{label, value, color}] -> list with a swatch, a name and a value in text ink. */
  function legend(rows, note) {
    var box = el('div', 'max-width:300px;margin:14px auto 0;font:400 13px/1.5 ' + FONT);
    box.className = 'mos-chart-legend';
    var list = el('ul', 'list-style:none;margin:0;padding:0');
    rows.forEach(function(r) {
      var li = el('li', 'display:flex;align-items:center;gap:8px;padding:3px 0');
      li.appendChild(swatch(r.color));
      li.appendChild(el('span', 'flex:1;min-width:0;text-align:start;color:var(--mos-text-secondary,#94A3B8)', r.label));
      li.appendChild(el('span', 'font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap;color:var(--mos-text,#F8FAFC)', r.value));
      list.appendChild(li);
    });
    box.appendChild(list);
    if (note) box.appendChild(el('div', 'margin-top:4px;font-size:12px;text-align:start;color:var(--mos-text-secondary,#94A3B8)', note));
    return box;
  }
  function arc(ctx, x, y, r, from, to, color, width, cap) {
    if (to <= from) return;
    ctx.beginPath();
    ctx.arc(x, y, r, from, to, false);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = cap || 'round';
    ctx.stroke();
  }
  function centreText(ctx, text, x, y, f, color, maxW) {
    ctx.font = f;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y, maxW);
  }
  function square(max) {
    return function(avail) { var s = Math.min(max, avail); return { w: s, h: s }; };
  }

  // ───────────────────────── 1. Activity rings ─────────────────────────
  // rings: [{label, value, max = 100, unit, color}]. A missing value leaves the track empty and shows a dash.
  MOS_Charts.createRings = function(container, options) {
    var opts = options || {};
    var rings = (opts.rings || []).map(function(r, i) {
      var v = num(r.value), max = num(r.max) || 100;
      return { label: r.label || 'Ring ' + (i + 1), pct: v === null ? null : Math.round(v / max * 100),
        text: v === null ? DASH : max === 100 && !r.unit ? Math.round(v) + '%' : trim(v) + ' / ' + trim(max) + (r.unit ? ' ' + r.unit : ''),
        color: r.color, slot: 'series' + (i % 7 + 1) };
    });
    if (!rings.some(function(r) { return r.pct !== null; })) return emptyState(container, opts.emptyText || 'No activity data yet');
    var first = rings[0];

    return mount(container, {
      animate: true,
      label: 'Activity rings. ' + rings.map(function(r) { return r.label + ': ' + (r.pct === null ? 'no data' : r.text); }).join(', ') + '.',
      size: square(opts.size || 180),
      draw: function(ctx, w, h, p, t) {
        var c = w / 2, width = opts.ringWidth || w * 0.08, gap = opts.ringGap || w * 0.025;
        rings.forEach(function(r, i) {
          var radius = c - width / 2 - i * (width + gap) - 2;
          arc(ctx, c, c, radius, 0, Math.PI * 2, t.track, width);
          if (r.pct) arc(ctx, c, c, radius, -Math.PI / 2, -Math.PI / 2 + Math.min(r.pct / 100, 1) * Math.PI * 2 * p, pick(t, r.color, r.slot), width);
        });
        if (opts.centerText !== false) {
          var inner = 2 * (c - rings.length * (width + gap) - 4);
          centreText(ctx, first.pct === null ? DASH : first.pct + '%', c, c - w * 0.035, font(w * 0.12, 600), t.text, inner);
          centreText(ctx, opts.centerLabel || first.label, c, c + w * 0.07, font(w * 0.06, 500), t.muted, inner);
        }
      },
      after: function(wrap) {
        var t = theme();
        wrap.appendChild(legend(rings.map(function(r) { return { label: r.label, value: r.text, color: pick(t, r.color, r.slot) }; })));
      }
    });
  };

  // ───────────────────────── Dials (gauge, recovery, strain) ─────────────────────────
  function dial(container, d) {
    return mount(container, {
      animate: true, label: d.label, size: d.size,
      draw: function(ctx, w, h, p, t) {
        var cx = w / 2, cy = d.cy(h), r = d.radius(w, h), lw = d.width(w);
        arc(ctx, cx, cy, r, d.from, d.from + d.sweep, t.track, lw);
        // The target band sits outside the dial, so it never hides or recolours the value.
        if (d.band) arc(ctx, cx, cy, r + lw / 2 + 5, d.from + d.sweep * d.band[0], d.from + d.sweep * d.band[1], t.muted, 3, 'butt');
        if (d.fraction > 0) arc(ctx, cx, cy, r, d.from, d.from + d.sweep * d.fraction * p, pick(t, d.color, 'series1'), lw);
        d.lines(w, h).forEach(function(l) { centreText(ctx, l.text, cx, l.y, font(l.px, l.weight), l.strong ? t.text : t.muted, l.max || w - 8); });
      }
    });
  }

  // ───────────────────────── 2. Readiness gauge ─────────────────────────
  // One colour. The status is written out, so the arc only has to show "how much".
  MOS_Charts.createGauge = function(container, options) {
    var opts = options || {};
    var raw = num(opts.value);
    var v = raw === null ? null : clamp(raw, 0, 100);
    var status = v === null ? 'No data yet' : (opts.status || (v >= 85 ? 'Optimal' : v >= 70 ? 'Good' : v >= 50 ? 'Moderate' : 'Rest'));
    var title = opts.title || 'Readiness score';
    var W = opts.width || 240, H = opts.height || 160;
    return dial(container, {
      label: title + ': ' + (v === null ? 'no data.' : Math.round(v) + ' out of 100, ' + status + '.'),
      size: function(avail) { var w = Math.min(W, avail); return { w: w, h: H * w / W }; },
      cy: function(h) { return h * 0.66; },
      radius: function(w, h) { return Math.min(w * 0.42, h * 0.56); },
      width: function() { return opts.arcWidth || 14; },
      from: Math.PI * 0.9, sweep: Math.PI * 1.2,
      fraction: v === null ? 0 : v / 100, color: opts.color,
      lines: function(w, h) {
        return [
          { text: v === null ? DASH : String(Math.round(v)), y: h * 0.48, px: h * 0.26, weight: 700, strong: true },
          { text: status, y: h * 0.69, px: h * 0.09, weight: 600, strong: true, max: w * 0.5 },
          { text: title, y: h * 0.95, px: h * 0.075, weight: 500 }
        ];
      }
    });
  };

  // ───────────────────────── 3. Line chart ─────────────────────────
  // data: numbers, or {value, label} or {value, date}. When every date is YYYY-MM-DD the x-axis is a true
  // time scale. Options: unit, target, targetLabel, xLabel, yLabel, title, height, min, max, lineColor.
  MOS_Charts.createLineChart = function(container, options) {
    var opts = options || {};
    var rows = (opts.data || []).map(function(d, i) {
      var obj = d !== null && typeof d === 'object';
      var day = obj && d.date ? parseDay(d.date) : null;
      return { i: i, value: num(obj ? d.value : d), day: day,
        label: obj && d.label ? String(d.label) : day ? shortDay(day) : obj && d.date ? String(d.date) : '#' + (i + 1) };
    }).filter(function(d) { return d.value !== null; });
    if (rows.length < 2) return emptyState(container, opts.emptyText || 'Log at least 2 entries to display trend');

    var timed = rows.every(function(d) { return d.day; });
    if (timed) rows.sort(function(a, b) { return a.day - b.day; });
    var pos = rows.map(function(d) { return timed ? d.day.getTime() : d.i; });
    if (pos[0] === pos[pos.length - 1]) pos = rows.map(function(d, i) { return i; });
    var x0 = pos[0], x1 = pos[pos.length - 1];

    var values = rows.map(function(d) { return d.value; });
    var target = num(opts.target);
    var all = values.concat([target, num(opts.min), num(opts.max)].filter(function(v) { return v !== null; }));
    var scale = niceTicks(Math.min.apply(null, all), Math.max.apply(null, all), 4);
    var unit = opts.unit ? (opts.unit === '%' ? '%' : ' ' + opts.unit) : '';
    var fmt = function(v) { return trim(v) + unit; };
    var H = opts.height || 180;
    var pts = [], plot = {};

    function yOf(v) { return plot.b - (v - scale.min) / (scale.max - scale.min) * (plot.b - plot.t); }
    function layout(ctx, w, h) {
      ctx.font = font(11);
      var tickW = Math.max.apply(null, scale.ticks.map(function(v) { return ctx.measureText(v.toFixed(scale.decimals)).width; }));
      plot = { l: Math.ceil(tickW) + 10, r: w - 14, t: opts.yLabel ? 28 : 12, b: h - (opts.xLabel ? 42 : 24) };
      pts = rows.map(function(d, i) {
        return { x: plot.l + 8 + (pos[i] - x0) / (x1 - x0) * (plot.r - plot.l - 8), y: yOf(d.value), title: d.label, value: fmt(d.value) };
      });
    }

    // Monotone curve: it never rises above or dips below the real points.
    function curve(ctx) {
      var n = pts.length, m = [], d = [], i;
      for (i = 0; i < n - 1; i++) d[i] = (pts[i + 1].y - pts[i].y) / ((pts[i + 1].x - pts[i].x) || 1);
      m[0] = d[0];
      m[n - 1] = d[n - 2];
      for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
      ctx.moveTo(pts[0].x, pts[0].y);
      for (i = 0; i < n - 1; i++) {
        var dx = (pts[i + 1].x - pts[i].x) / 3;
        ctx.bezierCurveTo(pts[i].x + dx, pts[i].y + m[i] * dx, pts[i + 1].x - dx, pts[i + 1].y - m[i + 1] * dx, pts[i + 1].x, pts[i + 1].y);
      }
    }

    return mount(container, {
      label: (opts.title || opts.yLabel || 'Value') + ', line chart. ' + (rows.length <= 12
        ? rows.map(function(d) { return d.label + ': ' + fmt(d.value); }).join(', ')
        : rows.length + ' points from ' + rows[0].label + ' (' + fmt(values[0]) + ') to ' + rows[rows.length - 1].label + ' (' + fmt(values[values.length - 1]) +
          '), lowest ' + fmt(Math.min.apply(null, values)) + ', highest ' + fmt(Math.max.apply(null, values))) +
        (target === null ? '' : ', target ' + fmt(target)) + '.',
      size: function(avail) { return { w: avail, h: H }; },
      fallbackWidth: opts.width || 400,
      points: function() { return pts; },
      hit: function(x) {
        var best = -1, dist = Infinity;
        pts.forEach(function(p, i) { if (Math.abs(p.x - x) < dist) { dist = Math.abs(p.x - x); best = i; } });
        return best;
      },
      draw: function(ctx, w, h, p, t, active) {
        layout(ctx, w, h);
        var color = pick(t, opts.lineColor, 'series1');
        ctx.lineWidth = 1;
        ctx.fillStyle = t.muted;
        scale.ticks.forEach(function(v, i) {
          var y = Math.round(yOf(v)) + 0.5;
          ctx.strokeStyle = i === 0 ? t.axis : t.grid;
          ctx.beginPath();
          ctx.moveTo(plot.l, y);
          ctx.lineTo(plot.r, y);
          ctx.stroke();
          ctx.textAlign = 'right';
          ctx.fillText(v.toFixed(scale.decimals), plot.l - 6, y);
        });
        if (opts.yLabel) { ctx.textAlign = 'left'; ctx.fillText(opts.yLabel, 0, 8, w); }
        if (opts.xLabel) { ctx.textAlign = 'center'; ctx.fillText(opts.xLabel, (plot.l + plot.r) / 2, h - 8, w); }

        // Draw the last label first, then every earlier label that still has room.
        var free = Infinity;
        ctx.textAlign = 'left';
        for (var i = pts.length - 1; i >= 0; i--) {
          var lw = ctx.measureText(rows[i].label).width;
          var lx = clamp(pts[i].x - lw / 2, 0, w - lw);
          if (lx + lw + 10 <= free) { ctx.fillText(rows[i].label, lx, plot.b + 13); free = lx; }
        }
        if (pts[active]) {
          var ax = Math.round(pts[active].x) + 0.5;
          ctx.strokeStyle = t.axis;
          ctx.beginPath();
          ctx.moveTo(ax, plot.t);
          ctx.lineTo(ax, plot.b);
          ctx.stroke();
        }
        if (target !== null) {
          var ty = yOf(target);
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = t.muted;
          ctx.beginPath();
          ctx.moveTo(plot.l, ty);
          ctx.lineTo(plot.r, ty);
          ctx.stroke();
          ctx.restore();
          ctx.font = font(11, 600);
          ctx.fillStyle = t.text;
          ctx.fillText((opts.targetLabel || 'Target') + ' ' + fmt(target), plot.l + 4, ty + (ty - plot.t < 18 ? 10 : -9));
        }
        ctx.beginPath();
        curve(ctx);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.stroke();
        var dense = (plot.r - plot.l) / pts.length < 14;
        pts.forEach(function(q, k) {
          if (dense && k !== active && k !== pts.length - 1) return;
          ctx.beginPath();
          ctx.arc(q.x, q.y, k === active ? 6 : 4, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = t.card;
          ctx.stroke();
        });
      }
    });
  };

  // ───────────────────────── 4. Donut ─────────────────────────
  // segments: [{label, value, weight, color}]. `value` is shown in the legend; the arc and the percentage
  // use `weight` when given (for macros: grams are shown, calories decide the share).
  MOS_Charts.createDonutChart = function(container, options) {
    var opts = options || {};
    var segs = (opts.segments || []).map(function(s, i) {
      var v = num(s.value), w = num(s.weight);
      return { label: s.label, value: v, weight: Math.max(0, w === null ? v || 0 : w), color: s.color, slot: 'series' + (i % 7 + 1) };
    });
    var total = segs.reduce(function(a, s) { return a + s.weight; }, 0);
    if (total <= 0) return emptyState(container, opts.emptyText || 'No data yet');
    var pct = roundShares(segs.map(function(s) { return s.weight; }));
    var unit = opts.unit ? ' ' + opts.unit : '';
    var show = function(s, i) { return (s.value === null ? DASH : trim(s.value) + unit) + ' \u00B7 ' + pct[i] + '%'; };
    var hasCentre = opts.centerVal !== undefined && opts.centerVal !== null;
    var centre = hasCentre ? String(opts.centerVal) : trim(segs.reduce(function(a, s) { return a + (s.value || 0); }, 0));
    var centreLabel = opts.centerLabel || 'Total' + unit;

    return mount(container, {
      animate: true,
      label: (opts.title || 'Breakdown') + '. ' + centre + ' ' + centreLabel + '. ' + segs.map(function(s, i) { return s.label + ': ' + show(s, i); }).join(', ') + '.',
      size: square(opts.size || 190),
      draw: function(ctx, w, h, p, t) {
        var c = w / 2, outer = w * 0.47, thick = w * 0.13, r = outer - thick / 2;
        var drawn = segs.filter(function(s) { return s.weight > 0; });
        var gap = drawn.length > 1 ? 2 / r : 0; // 2px between slices
        var a = -Math.PI / 2;
        drawn.forEach(function(s) {
          var span = s.weight / total * Math.PI * 2 * p;
          arc(ctx, c, c, r, a + gap / 2, a + Math.max(span - gap / 2, gap / 2 + 0.005), pick(t, s.color, s.slot), thick, 'butt');
          a += span;
        });
        var inner = (outer - thick) * 2 - 14;
        centreText(ctx, centre, c, c - w * 0.03, font(w * 0.15, 700), t.text, inner);
        centreText(ctx, centreLabel, c, c + w * 0.1, font(w * 0.058, 500), t.muted, inner);
      },
      after: function(wrap) {
        var t = theme();
        wrap.appendChild(legend(segs.map(function(s, i) { return { label: s.label, value: show(s, i), color: pick(t, s.color, s.slot) }; }), opts.note));
      }
    });
  };

  // ───────────────────────── 5. Consistency heatmap ─────────────────────────
  // Columns are Monday-based weeks, ending with the current week. logs: 'YYYY-MM-DD' or {date, intensity}.
  MOS_Charts.createHeatmap = function(container, options) {
    var opts = options || {};
    var weeks = opts.weeks || 12;
    var map = {};
    (opts.logs || []).forEach(function(l) {
      var obj = l !== null && typeof l === 'object';
      var d = parseDay(obj ? l.date : l);
      if (!d) return;
      map[dateKey(d)] = (map[dateKey(d)] || 0) + (obj && l.intensity !== undefined ? num(l.intensity) || 0 : 1);
    });
    var now = new Date(), today = addDays(now, 0);
    var start = addDays(mondayOf(today), -7 * (weeks - 1));
    var cells = [];
    for (var d = start; d <= today; d = addDays(d, 1)) cells.push({ day: d, level: map[dateKey(d)] || 0 });
    var active = cells.filter(function(c) { return c.level > 0; }).length;
    if (!active) return emptyState(container, opts.emptyText || 'No sessions logged in the last ' + weeks + ' weeks');

    var gap = opts.gap || 3, left = 34, top = 20, cell = 11;
    var unit = opts.unit || 'session';
    var pts = [];
    function ink(t, level) { return level >= 3 ? t.heatHigh : level >= 2 ? t.heatMid : level > 0 ? t.heatLow : t.track; }

    return mount(container, {
      label: 'Training days from ' + shortDay(start) + ' to ' + shortDay(today) + ': ' + active + ' of ' + cells.length + ' days active.',
      size: function(avail) {
        cell = opts.cellSize || clamp(Math.floor((avail - left) / weeks) - gap, 6, 18);
        return { w: left + weeks * (cell + gap), h: top + 7 * (cell + gap) };
      },
      step: { ArrowDown: 1, ArrowUp: -1, ArrowRight: 7, ArrowLeft: -7 },
      points: function() { return pts; },
      hit: function(x, y) {
        var col = Math.floor((x - left) / (cell + gap)), row = Math.floor((y - top) / (cell + gap));
        return col < 0 || row < 0 || row > 6 ? -1 : col * 7 + row;
      },
      draw: function(ctx, w, h, p, t, on) {
        ctx.font = font(11);
        ctx.fillStyle = t.muted;
        ctx.textAlign = 'left';
        [0, 2, 4].forEach(function(r) { ctx.fillText(DAYS[r], 0, top + r * (cell + gap) + cell / 2); });
        // Skip the first month name when the next month starts too soon to fit beside it
        var free = -1, month = cells[14] && cells[14].day.getMonth() !== start.getMonth() ? start.getMonth() : -1;
        pts = cells.map(function(c, i) {
          var x = left + Math.floor(i / 7) * (cell + gap), y = top + (i % 7) * (cell + gap);
          if (i % 7 === 0 && c.day.getMonth() !== month) {
            month = c.day.getMonth();
            var mw = ctx.measureText(MONTHS[month]).width;
            if (x > free && x + mw <= w) { ctx.fillStyle = t.muted; ctx.fillText(MONTHS[month], x, 8); free = x + mw + 6; }
          }
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x, y, cell, cell, 2);
          else ctx.rect(x, y, cell, cell);
          ctx.fillStyle = ink(t, c.level);
          ctx.fill();
          if (i === on) { ctx.strokeStyle = t.text; ctx.lineWidth = 1.5; ctx.stroke(); }
          return { x: x + cell / 2, y: y + cell / 2, title: DAYS[i % 7] + ' ' + shortDay(c.day),
            value: c.level ? trim(c.level) + ' ' + unit + (c.level === 1 ? '' : 's') : 'Nothing logged' };
        });
      },
      after: function(wrap) {
        var t = theme();
        var key = el('div', 'display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;margin-top:10px;font:400 12px/1.5 ' + FONT + ';color:var(--mos-text-secondary,#94A3B8)');
        [['None', 0], ['1 ' + unit, 1], ['2', 2], ['3 or more', 3]].forEach(function(k) {
          var item = el('span', 'display:inline-flex;align-items:center;gap:6px');
          item.appendChild(swatch(ink(t, k[1])));
          item.appendChild(el('span', '', k[0]));
          key.appendChild(item);
        });
        wrap.appendChild(key);
      }
    });
  };

  // ───────────────────────── 6. Recovery dial (0–100%) ─────────────────────────
  MOS_Charts.createWhoopRecovery = function(container, options) {
    var opts = options || {};
    var raw = num(opts.score), hrv = num(opts.hrv), rhr = num(opts.rhr);
    var v = raw === null ? null : clamp(raw, 0, 100);
    var zone = v === null ? { color: null, label: 'No data yet', desc: 'Log a check-in to see recovery' }
      : v < 34 ? { color: 'strained', label: 'Low recovery', desc: 'Impaired \u00B7 active rest' }
      : v < 67 ? { color: 'fatigued', label: 'Moderate recovery', desc: 'Baseline \u00B7 moderate strain' }
      : { color: 'ready', label: 'High recovery', desc: 'Primed for high strain' };
    var ms = hrv === null ? null : trim(hrv) + ' ms', bpm = rhr === null ? null : trim(rhr) + ' bpm';
    var chart = dial(container, {
      label: 'Recovery: ' + (v === null ? 'no data' : Math.round(v) + '%, ' + zone.label) + '. HRV ' + (ms || 'no data') + ', resting heart rate ' + (bpm || 'no data') + '.',
      size: square(opts.size || 220),
      cy: function(h) { return h * 0.44; },
      radius: function(w) { return w * 0.38; },
      width: function(w) { return Math.max(w * 0.075, 10); },
      from: Math.PI * 0.75, sweep: Math.PI * 1.5, fraction: v === null ? 0 : v / 100, color: zone.color,
      lines: function(w, h) {
        return [
          { text: v === null ? DASH : Math.round(v) + '%', y: h * 0.4, px: w * 0.2, weight: 700, strong: true },
          { text: zone.label, y: h * 0.55, px: w * 0.055, weight: 600, strong: true, max: w * 0.6 },
          { text: 'HRV ' + (ms || DASH) + ' \u00B7 RHR ' + (bpm || DASH), y: h * 0.86, px: w * 0.055, weight: 500, strong: true },
          { text: zone.desc, y: h * 0.95, px: w * 0.052, weight: 400 }
        ];
      }
    });
    chart.zone = zone;
    return chart;
  };

  // ───────────────────────── 7. Strain dial (0–21) ─────────────────────────
  // The target band is drawn only when both targetMin and targetMax are given.
  MOS_Charts.createWhoopStrain = function(container, options) {
    var opts = options || {};
    var raw = num(opts.strain), lo = num(opts.targetMin), hi = num(opts.targetMax);
    var v = raw === null ? null : clamp(raw, 0, 21);
    var cat = v === null ? 'No data yet' : v >= 18 ? 'All-out' : v >= 14 ? 'Strenuous' : v >= 10 ? 'Moderate' : 'Light';
    var band = lo !== null && hi !== null && lo < hi ? [clamp(lo / 21, 0, 1), clamp(hi / 21, 0, 1)] : null;
    var where = !band ? 'No target set' : 'Target ' + lo.toFixed(1) + ' \u2013 ' + hi.toFixed(1);
    if (band && v !== null) where += v < lo ? ' (below)' : v > hi ? ' (above)' : ' (on target)';
    return dial(container, {
      label: 'Strain: ' + (v === null ? 'no data' : v.toFixed(1) + ' out of 21, ' + cat) + '. ' + where + '.',
      size: square(opts.size || 220),
      cy: function(h) { return h * 0.47; },
      radius: function(w) { return w * 0.38; },
      width: function(w) { return Math.max(w * 0.075, 10); },
      from: Math.PI * 0.75, sweep: Math.PI * 1.5, fraction: v === null ? 0 : v / 21, color: opts.color, band: band,
      lines: function(w, h) {
        return [
          { text: v === null ? DASH : v.toFixed(1), y: h * 0.41, px: w * 0.2, weight: 700, strong: true },
          { text: 'of 21 strain', y: h * 0.55, px: w * 0.052, weight: 500 },
          { text: cat, y: h * 0.63, px: w * 0.055, weight: 600, strong: true, max: w * 0.6 },
          { text: where, y: h * 0.94, px: w * 0.055, weight: 500, strong: true }
        ];
      }
    });
  };

  // ───────────────────────── 8. Sleep performance and stages ─────────────────────────
  // Stage colours are series 1–4 in order (validated as neighbours on the dark card).
  MOS_Charts.createSleepTimeline = function(container, options) {
    var opts = options || {};
    var actual = num(opts.actualHours), need = num(opts.needHours);
    var given = opts.stages || {};
    var stages = [['Deep', 'deep', 'series1'], ['REM', 'rem', 'series2'], ['Light', 'light', 'series3'], ['Awake', 'awake', 'series4']]
      .map(function(s) { return { name: s[0], hours: num(given[s[1]]), color: s[2] }; });
    var total = stages.reduce(function(a, s) { return a + (s.hours || 0); }, 0);
    if (actual === null && total <= 0) return emptyState(container, opts.emptyText || 'No sleep logged yet');

    unmount(container);
    var t = theme();
    var known = actual !== null && need !== null && need > 0;
    var diff = known ? Math.round((actual - need) * 60) : null;
    var box = el('div', 'background:var(--mos-card-elevated,#1E212B);border:1px solid var(--mos-border,#2A2F40);border-radius:12px;padding:16px;font:400 13px/1.5 ' + FONT + ';color:var(--mos-text,#F8FAFC)');
    var row = function(css) { return el('div', 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;' + css); };
    var head = row('margin-bottom:4px');
    head.appendChild(el('span', 'font-weight:600', 'Sleep performance'));
    head.appendChild(el('span', 'font-size:20px;font-weight:700', known ? Math.min(100, Math.round(actual / need * 100)) + '%' : DASH));
    box.appendChild(head);
    var sub = row('margin-bottom:12px;color:var(--mos-text-secondary,#94A3B8);font-variant-numeric:tabular-nums');
    sub.appendChild(el('span', '', 'Slept ' + (actual === null ? DASH : actual.toFixed(1) + ' h') + ' of ' + (need === null ? DASH : need.toFixed(1) + ' h') + ' needed'));
    sub.appendChild(el('span', 'color:var(--mos-text,#F8FAFC);font-weight:600',
      diff === null ? DASH : diff === 0 ? 'On target' : Math.abs(diff) + ' min ' + (diff > 0 ? 'surplus' : 'debt')));
    box.appendChild(sub);

    if (total > 0) {
      var pct = roundShares(stages.map(function(s) { return s.hours; }));
      var text = function(s, i) { return s.hours === null ? DASH : trim(s.hours) + ' h \u00B7 ' + pct[i] + '%'; };
      var bar = el('div', 'display:flex;gap:2px;height:14px;border-radius:4px;overflow:hidden');
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', 'Sleep stages. ' + stages.map(function(s, i) { return s.name + ': ' + (s.hours === null ? 'no data' : text(s, i)); }).join(', ') + '.');
      stages.forEach(function(s, i) {
        if (!s.hours) return;
        var part = el('div', 'flex:' + s.hours + ' 1 0;min-width:2px;background:' + t[s.color]);
        part.title = s.name + ': ' + text(s, i);
        bar.appendChild(part);
      });
      box.appendChild(bar);
      var key = legend(stages.map(function(s, i) { return { label: s.name, value: text(s, i), color: t[s.color] }; }));
      key.style.maxWidth = 'none';
      key.firstChild.style.cssText += ';display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));column-gap:24px';
      box.appendChild(key);
    } else {
      box.appendChild(el('div', 'color:var(--mos-text-secondary,#94A3B8)', 'No sleep stage data'));
    }
    container.appendChild(box);
    return { element: box };
  };

  // ───────────────────────── 9. Journal tags ─────────────────────────
  // tags: [{id, label, delta, active}]. The sign and the tick carry the meaning, not the colour.
  MOS_Charts.createJournalTags = function(container, options) {
    var opts = options || {};
    var tags = opts.tags || [];
    if (!tags.length) return emptyState(container, opts.emptyText || 'No habits to show yet');
    unmount(container);
    var wrap = el('div', 'display:flex;flex-wrap:wrap;gap:8px;margin:10px 0');
    tags.forEach(function(tag) {
      var delta = num(tag.delta);
      var effect = delta === null ? DASH : (delta > 0 ? '+' : delta < 0 ? '\u2212' : '') + Math.abs(delta) + '%';
      var btn = el('button');
      btn.type = 'button';
      function paint() {
        btn.setAttribute('aria-pressed', String(!!tag.active));
        btn.style.cssText = 'min-height:44px;padding:8px 14px;border-radius:999px;cursor:pointer;font:600 13px/1.3 ' + FONT + ';color:var(--mos-text,#F8FAFC);' +
          (tag.active ? 'background:var(--mos-card-elevated,#1E212B);border:1px solid var(--mos-accent,#E2E8F0)' : 'background:transparent;border:1px solid var(--mos-viz-axis,#4A5266)');
        btn.textContent = (tag.active ? '\u2713 ' : '+ ') + tag.label + ' (' + effect + ')';
      }
      paint();
      btn.addEventListener('click', function() {
        tag.active = !tag.active;
        paint();
        if (typeof opts.onChange === 'function') {
          opts.onChange(tags, tags.reduce(function(s, x) { return s + (x.active ? num(x.delta) || 0 : 0); }, 0));
        }
      });
      wrap.appendChild(btn);
    });
    container.appendChild(wrap);
    return { element: wrap };
  };

  window.MOS_Charts = MOS_Charts;
})(window);
