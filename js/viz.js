/* ==========================================================================
   viz.js: tiny dependency-free SVG chart kit shared by the project pages
   - lineChart: lines, reference lines, shaded bands, crosshair tooltip,
                keyboard navigation, external sync (show/hide)
   - intervalChart: per-category point + interval (estimate with HDI/range),
                    with a "true value" tick
   Colours come from CSS custom properties so light/dark mode just works.
   ========================================================================== */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const txt = (parent, x, y, s, cls, anchor = 'middle') => {
    const t = el('text', { x, y, 'text-anchor': anchor, class: cls }, parent);
    t.textContent = s;
    return t;
  };
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function niceTicks(min, max, count = 5) {
    const span = max - min || 1;
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const n = step0 / mag;
    const step = (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
    const lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step;
    const out = [];
    for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(10));
    return out;
  }

  function legend(ul, items) {
    if (!ul) return;
    ul.innerHTML = '';
    items.forEach((it) => {
      const li = document.createElement('li');
      const key = document.createElement('span');
      key.className = 'viz-key' + (it.dashed ? ' viz-key--dashed' : '') + (it.kind ? ' viz-key--' + it.kind : '');
      key.style.setProperty('--c', it.color);
      li.append(key, document.createTextNode(it.name));
      ul.appendChild(li);
    });
  }

  function placeTip(tip, x, W, top) {
    tip.hidden = false;
    const tw = tip.offsetWidth;
    tip.style.left = (x + 14 + tw > W ? Math.max(0, x - 14 - tw) : x + 14) + 'px';
    tip.style.top = top + 'px';
  }

  /**
   * lineChart(wrap, opts) → { show(i), hide() }
   * wrap must contain .viz-plot and .viz-tip
   * opts: x[], series[{name, values, color, dashed, ref, markers}], yFormat, tipFormat,
   *       xTick(x,i)→label|null, tipTitle(i), yZero, yMin, yMax, bands[{from,to}],
   *       bandLabel, zeroLine, endLabels (default true), height, onHover(i|null)
   */
  function lineChart(wrap, o) {
    const host = wrap.querySelector('.viz-plot');
    const tip = wrap.querySelector('.viz-tip');
    host.innerHTML = '';
    const W = host.clientWidth || 600;
    const H = o.height || Math.max(220, Math.min(320, W * 0.48));
    const m = { t: 14, r: o.endLabels === false ? 16 : 62, b: 30, l: 50 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const n = o.x.length;

    let lo = Infinity, hi = -Infinity;
    o.series.forEach((s) => s.values.forEach((v) => { if (v == null) return; if (v < lo) lo = v; if (v > hi) hi = v; }));
    if (o.yZero) lo = Math.min(0, lo);
    if (o.yMin != null) lo = Math.min(lo, o.yMin);
    if (o.yMax != null) hi = Math.max(hi, o.yMax);
    const pad = (hi - lo) * 0.06 || 1;
    const ticks = niceTicks(o.yZero && lo >= 0 ? 0 : lo - pad, hi + pad, 5);
    lo = ticks[0]; hi = ticks[ticks.length - 1];

    const X = (i) => m.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
    const Y = (v) => m.t + ih - ((v - lo) / (hi - lo)) * ih;
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': wrap.dataset.label || '' }, host);

    // shaded bands (e.g. stock-out weeks) and negative zone
    (o.bands || []).forEach((b) => {
      el('rect', { x: X(b.from) - iw / (2 * (n - 1)), y: m.t, width: Math.max(2, X(b.to) - X(b.from) + iw / (n - 1)), height: ih, fill: 'var(--band)' }, svg);
    });
    if (o.negativeZone && lo < 0) {
      el('rect', { x: m.l, y: Y(0), width: iw, height: Y(lo) - Y(0), fill: 'var(--band)' }, svg);
      txt(svg, m.l + 6, Y(lo) - 6, o.negativeZone, 'viz-bandlabel', 'start');
    }

    ticks.forEach((t) => {
      el('line', { x1: m.l, x2: m.l + iw, y1: Y(t), y2: Y(t), stroke: t === 0 && o.zeroLine ? css('--axis') : css('--grid'), 'stroke-width': 1 }, svg);
      txt(svg, m.l - 8, Y(t) + 4, o.yFormat(t), 'viz-tick', 'end');
    });
    el('line', { x1: m.l, x2: m.l + iw, y1: m.t + ih, y2: m.t + ih, stroke: css('--axis'), 'stroke-width': 1 }, svg);
    o.x.forEach((xv, i) => { const lab = o.xTick ? o.xTick(xv, i) : null; if (lab != null) txt(svg, X(i), H - 9, lab, 'viz-tick'); });

    const ordered = [...o.series.filter((s) => s.ref), ...o.series.filter((s) => !s.ref)];
    ordered.forEach((s) => {
      let d = '', pen = false;
      s.values.forEach((v, i) => {
        if (v == null) { pen = false; return; }
        d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); pen = true;
      });
      el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.ref ? 1.5 : 2, 'stroke-dasharray': s.dashed ? '6 4' : 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      if (s.markers) s.values.forEach((v, i) => { if (v != null) el('circle', { cx: X(i), cy: Y(v), r: 4, fill: s.color, stroke: css('--surface'), 'stroke-width': 2 }, svg); });
    });

    if (o.endLabels !== false) {
      const ends = o.series.map((s) => ({ s, v: s.values[n - 1] })).filter((e) => e.v != null).map((e) => ({ ...e, y: Y(e.v) })).sort((a, b) => a.y - b.y);
      const collide = ends.some((e, i) => i && e.y - ends[i - 1].y < 14);
      if (!collide) ends.forEach(({ s, v, y }) => {
        if (!s.ref && !s.markers) el('circle', { cx: X(n - 1), cy: y, r: 4, fill: s.color, stroke: css('--surface'), 'stroke-width': 2 }, svg);
        txt(svg, X(n - 1) + 8, y + 4, o.yFormat(v), 'viz-endlabel', 'start');
      });
    }

    // hover layer
    const cross = el('line', { y1: m.t, y2: m.t + ih, stroke: css('--axis'), 'stroke-width': 1, visibility: 'hidden' }, svg);
    const dots = o.series.map((s) => el('circle', { r: 4.5, fill: s.ref ? css('--text-2') : s.color, stroke: css('--surface'), 'stroke-width': 2, visibility: 'hidden' }, svg));
    const hit = el('rect', { x: m.l, y: m.t, width: iw, height: ih, fill: 'transparent' }, svg);

    let cur = null;
    const show = (i, fromUser) => {
      i = Math.max(0, Math.min(n - 1, i));
      cur = i;
      const cx = X(i);
      cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
      o.series.forEach((s, j) => {
        const v = s.values[i];
        if (v == null) { dots[j].setAttribute('visibility', 'hidden'); return; }
        dots[j].setAttribute('cx', cx); dots[j].setAttribute('cy', Y(v)); dots[j].setAttribute('visibility', 'visible');
      });
      if (tip && !fromUser) tip.hidden = true;
      if (tip && fromUser) {
        tip.innerHTML = `<strong>${o.tipTitle ? o.tipTitle(i) : o.x[i]}</strong>` + o.series.map((s) => s.values[i] == null ? '' :
          `<div class="viz-tip__row"><span class="viz-key${s.dashed ? ' viz-key--dashed' : ''}" style="--c:${s.color}"></span>${s.name}<b>${(o.tipFormat || o.yFormat)(s.values[i])}</b></div>`).join('') +
          (o.tipExtra ? o.tipExtra(i) : '');
        placeTip(tip, cx, W, m.t);
      }
      if (fromUser && o.onHover) o.onHover(i);
    };
    const hide = (fromUser) => {
      cur = null;
      cross.setAttribute('visibility', 'hidden'); dots.forEach((d) => d.setAttribute('visibility', 'hidden'));
      if (tip) tip.hidden = true;
      if (fromUser && o.onHover) o.onHover(null);
    };
    const idx = (ev) => Math.round(((ev.clientX - svg.getBoundingClientRect().left - m.l) / iw) * (n - 1));
    hit.addEventListener('pointermove', (ev) => show(idx(ev), true));
    hit.addEventListener('pointerleave', () => hide(true));
    host.tabIndex = 0;
    host.onkeydown = (ev) => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); show((cur ?? n - 1) + (ev.key === 'ArrowRight' ? 1 : -1), true); }
      else if (ev.key === 'Escape') hide(true);
    };
    host.onblur = () => hide(true);
    return { show: (i) => show(i, false), hide: () => hide(false) };
  }

  /**
   * intervalChart(wrap, opts)
   * opts: cats[], truth[] (per cat), groups[{name,color,points[{v,lo,hi}]}], yFormat, tip(i)→html
   */
  function intervalChart(wrap, o) {
    const host = wrap.querySelector('.viz-plot');
    const tip = wrap.querySelector('.viz-tip');
    host.innerHTML = '';
    const W = host.clientWidth || 600, H = o.height || Math.max(240, Math.min(340, W * 0.5));
    const m = { t: 14, r: 16, b: 34, l: 50 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const nc = o.cats.length, ng = o.groups.length;

    let lo = Math.min(0, ...o.truth), hi = Math.max(...o.truth);
    o.groups.forEach((g) => g.points.forEach((p) => { lo = Math.min(lo, p.lo, p.v); hi = Math.max(hi, p.hi, p.v); }));
    const ticks = niceTicks(lo, hi, 6);
    lo = ticks[0]; hi = ticks[ticks.length - 1];
    const Y = (v) => m.t + ih - ((v - lo) / (hi - lo)) * ih;
    const band = iw / nc;
    const CX = (c) => m.l + band * (c + 0.5);
    const off = (g) => (g - (ng - 1) / 2) * Math.min(28, band / (ng + 1.5));

    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': wrap.dataset.label || '' }, host);
    if (lo < 0) {
      el('rect', { x: m.l, y: Y(0), width: iw, height: Y(lo) - Y(0), fill: 'var(--band)' }, svg);
      txt(svg, m.l + 6, Y(lo) - 6, o.negativeZone || 'Negative loss: physically impossible', 'viz-bandlabel', 'start');
    }
    ticks.forEach((t) => {
      el('line', { x1: m.l, x2: m.l + iw, y1: Y(t), y2: Y(t), stroke: t === 0 ? css('--axis') : css('--grid'), 'stroke-width': 1 }, svg);
      txt(svg, m.l - 8, Y(t) + 4, o.yFormat(t), 'viz-tick', 'end');
    });
    o.cats.forEach((c, i) => txt(svg, CX(i), H - 12, c, 'viz-tick viz-tick--cat'));

    const hl = el('rect', { x: 0, y: m.t, width: band, height: ih, fill: 'var(--band)', visibility: 'hidden' }, svg);
    o.cats.forEach((_, i) => {
      const half = Math.min(band * 0.42, 40);
      el('line', { x1: CX(i) - half, x2: CX(i) + half, y1: Y(o.truth[i]), y2: Y(o.truth[i]), stroke: css('--text-2'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, svg);
      o.groups.forEach((g, gi) => {
        const p = g.points[i], x = CX(i) + off(gi);
        el('line', { x1: x, x2: x, y1: Y(p.lo), y2: Y(p.hi), stroke: g.color, 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
        [p.lo, p.hi].forEach((v) => el('line', { x1: x - 5, x2: x + 5, y1: Y(v), y2: Y(v), stroke: g.color, 'stroke-width': 2, 'stroke-linecap': 'round' }, svg));
        el('circle', { cx: x, cy: Y(p.v), r: 5, fill: g.color, stroke: css('--surface'), 'stroke-width': 2 }, svg);
      });
    });
    o.cats.forEach((_, i) => {
      const r = el('rect', { x: m.l + band * i, y: m.t, width: band, height: ih, fill: 'transparent' }, svg);
      const on = () => {
        hl.setAttribute('x', m.l + band * i); hl.setAttribute('visibility', 'visible');
        if (tip) { tip.innerHTML = o.tip(i); placeTip(tip, CX(i) + band * 0.3, W, m.t); }
      };
      r.addEventListener('pointerenter', on);
      r.addEventListener('pointerleave', () => { hl.setAttribute('visibility', 'hidden'); if (tip) tip.hidden = true; });
    });
    // keyboard: arrows step through categories
    let cur = -1;
    host.tabIndex = 0;
    host.onkeydown = (ev) => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      cur = Math.max(0, Math.min(nc - 1, cur + (ev.key === 'ArrowRight' ? 1 : -1)));
      hl.setAttribute('x', m.l + band * cur); hl.setAttribute('visibility', 'visible');
      if (tip) { tip.innerHTML = o.tip(cur); placeTip(tip, CX(cur) + band * 0.3, W, m.t); }
    };
    host.onblur = () => { hl.setAttribute('visibility', 'hidden'); if (tip) tip.hidden = true; cur = -1; };
  }

  // Re-render helper: re-runs fn on resize and colour-scheme change
  function autoRender(target, fn) {
    let raf;
    new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fn); }).observe(target);
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fn);
  }

  const fmt = {
    pct: (v, d = 1) => (v == null ? '–' : v.toFixed(d) + '%'),
    pp: (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + ' pp',
    int: (v) => Math.round(v).toLocaleString('en-US'),
    compact: (v) => {
      const a = Math.abs(v);
      if (a >= 1e6) return (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
      if (a >= 1e4) return Math.round(v / 1e3) + 'K';
      return Math.round(v).toLocaleString('en-US');
    },
  };

  window.Viz = { lineChart, intervalChart, legend, autoRender, css, fmt, niceTicks };
})();
