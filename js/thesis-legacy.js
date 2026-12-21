/* ==========================================================================
   Module 1: Why the legacy metric misleads (synthetic toy model, weekly)
   --------------------------------------------------------------------------
   Circulation time ~ lognormal(μ=3.023, σ=0.408): mean 22.3 wk, sd 9.5 wk,
   the thesis' calibration to the Bottle X33 sample. Delay kernel β_k truncated at K weeks.
   BrewCo returns:   R_t = (1−L) Σ_k β_k S_{t−k}   (+ small noise)
   60% of them arrive sorted; 40% arrive in unsorted mixed crates that also contain
   foreign bottles (share φ of the crate volume).
   Legacy metric:    1 − Σ(sorted + ALL unsorted) / ΣS        over a trailing window
   Model (simplified point version of the thesis estimator, trailing 52 weeks):
                     1 − Σ(sorted + α̂·unsorted) / Σ_t Σ_k β_k S_{t−k},  α̂ = 1 − φ̂
   ========================================================================== */
(function () {
  'use strict';
  const root = document.getElementById('mod-legacy');
  if (!root || !window.Viz) return;
  const { lineChart, legend, autoRender, css, fmt } = window.Viz;

  const MU = 3.023, SIG = 0.408, K = 78, BURN = 156, T = 156, BASE = 100000, SORTED = 0.6, SEED = 7;

  const erf = (x) => { // Abramowitz–Stegun 7.1.26
    const s = Math.sign(x); x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496735) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  };
  const lnCdf = (x) => (x <= 0 ? 0 : 0.5 * (1 + erf((Math.log(x) - MU) / (SIG * Math.SQRT2))));
  const BETA = (() => {
    const b = new Float64Array(K + 1), FK = lnCdf(K);
    for (let k = 1; k <= K; k++) b[k] = (lnCdf(k) - lnCdf(k - 1)) / FK;
    return b;
  })();

  function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

  const PATTERNS = {
    stable:   { label: 'Stable market', f: () => 1 },
    growing:  { label: 'Growing (+20%/yr)', f: (t) => Math.pow(1.2, t / 52) },
    declining:{ label: 'Declining (−20%/yr)', f: (t) => Math.pow(0.8, t / 52) },
    boomdrop: { label: 'Boom, then drop', f: (t) => (t < 0 ? 1 : t < 52 ? 1 + 0.3 * t / 52 : t < 64 ? 1.3 - 0.4 * (t - 52) / 12 : 0.9) },
  };

  function simulate(p) {
    const r = rng(SEED), N = BURN + T, L = p.loss / 100, phi = p.foreign / 100, phiHat = p.assumed / 100;
    const S = new Float64Array(N), Rb = new Float64Array(N), E = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const season = p.season ? 1 + 0.2 * Math.sin((2 * Math.PI * ((i % 52) - 13)) / 52) : 1;
      S[i] = BASE * PATTERNS[p.pattern].f(i - BURN) * season * (1 + 0.04 * gauss(r));
    }
    for (let i = 0; i < N; i++) {
      let e = 0;
      for (let k = 1; k <= Math.min(K, i); k++) e += BETA[k] * S[i - k];
      E[i] = e;
      Rb[i] = (1 - L) * e * (1 + 0.03 * gauss(r));
    }
    const out = { week: [], ship: [], retLegacy: [], legacy: [], model: [], truth: [] };
    for (let i = BURN; i < N; i++) {
      let sS = 0, sRL = 0;
      for (let j = i - p.window + 1; j <= i; j++) {
        const uns = (1 - SORTED) * Rb[j] / (1 - phi);
        sS += S[j]; sRL += SORTED * Rb[j] + uns;
      }
      let sE = 0, sRM = 0;
      for (let j = i - 51; j <= i; j++) {
        const uns = (1 - SORTED) * Rb[j] / (1 - phi);
        sE += E[j]; sRM += SORTED * Rb[j] + (1 - phiHat) * uns;
      }
      const unsNow = (1 - SORTED) * Rb[i] / (1 - phi);
      out.week.push(i - BURN + 1);
      out.ship.push(S[i]);
      out.retLegacy.push(SORTED * Rb[i] + unsNow);
      out.legacy.push((1 - sRL / sS) * 100);
      out.model.push((1 - sRM / sE) * 100);
      out.truth.push(p.loss);
    }
    return out;
  }

  // ---------- wiring ----------
  const $ = (s) => root.querySelector(s);
  const inp = { loss: $('#lg-loss'), foreign: $('#lg-foreign'), assumed: $('#lg-assumed'), season: $('#lg-season'), lock: $('#lg-lock') };
  const state = { pattern: 'boomdrop', window: 52 };

  root.querySelectorAll('[data-pattern]').forEach((b) => b.addEventListener('click', () => {
    state.pattern = b.dataset.pattern;
    root.querySelectorAll('[data-pattern]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    render();
  }));
  root.querySelectorAll('[data-window]').forEach((b) => b.addEventListener('click', () => {
    state.window = +b.dataset.window;
    root.querySelectorAll('[data-window]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    render();
  }));
  inp.foreign.addEventListener('input', () => { if (inp.lock.checked) inp.assumed.value = inp.foreign.value; });
  inp.lock.addEventListener('change', () => { inp.assumed.disabled = inp.lock.checked; if (inp.lock.checked) inp.assumed.value = inp.foreign.value; render(); });
  [inp.loss, inp.foreign, inp.assumed, inp.season].forEach((i) => i.addEventListener('input', render));

  const yearOf = (w) => Math.ceil(w / 52);
  const xTick = (w) => (w % 52 === 26 ? 'Year ' + yearOf(w) : null);

  function render() {
    const p = { ...state, loss: +inp.loss.value, foreign: +inp.foreign.value, assumed: +inp.assumed.value, season: inp.season.checked };
    $('output[for="lg-loss"]').textContent = p.loss + '%';
    $('output[for="lg-foreign"]').textContent = p.foreign + '%';
    $('output[for="lg-assumed"]').textContent = p.assumed + '%';
    const r = simulate(p);
    const n = r.week.length - 1;
    const c1 = css('--series-1'), c2 = css('--series-2'), ref = css('--text-2');
    const lmin = Math.min(...r.legacy), lmax = Math.max(...r.legacy);

    $('#lg-kpi-true').textContent = fmt.pct(p.loss);
    $('#lg-kpi-legacy').textContent = fmt.pct(r.legacy[n]);
    $('#lg-kpi-legacy-sub').textContent = `Ranged ${fmt.pct(lmin)} to ${fmt.pct(lmax)} over 3 years`;
    $('#lg-kpi-model').textContent = fmt.pct(r.model[n]);
    $('#lg-kpi-model-sub').textContent = `${fmt.pp(r.model[n] - p.loss)} vs true`;

    const series = [
      { name: 'True loss (planted)', values: r.truth, color: ref, dashed: true, ref: true },
      { name: `Legacy metric (${state.window}-week window)`, values: r.legacy, color: c2 },
      { name: 'Lag-adjusted model (52-week)', values: r.model, color: c1 },
    ];
    legend($('#lg-leg-loss'), series);
    lineChart($('#lg-viz-loss'), {
      x: r.week, series, xTick, yFormat: (v) => Math.round(v) + '%', tipFormat: (v) => fmt.pct(v),
      tipTitle: (i) => `Week ${r.week[i]} (Year ${yearOf(r.week[i])})`, zeroLine: true, negativeZone: 'Below 0: impossible',
    });

    const fSeries = [
      { name: 'Full bottles shipped', values: r.ship, color: c1 },
      { name: 'Returns counted by legacy metric', values: r.retLegacy, color: c2 },
    ];
    legend($('#lg-leg-flow'), fSeries);
    lineChart($('#lg-viz-flow'), {
      x: r.week, series: fSeries, xTick, yFormat: fmt.compact, tipFormat: fmt.int, yZero: true, endLabels: false,
      tipTitle: (i) => `Week ${r.week[i]} (Year ${yearOf(r.week[i])})`, height: 220,
    });

    // narrative
    const story = [];
    if (lmin < 0) story.push(`The legacy metric even goes <strong>negative</strong> (${fmt.pct(lmin)}), reporting more bottles back than were shipped.`);
    if (state.pattern === 'growing' || state.pattern === 'boomdrop') story.push('When volumes rise, recent shipments are still in the market and get counted as lost.');
    if (state.pattern === 'declining' || state.pattern === 'boomdrop') story.push('When volumes fall, returns from earlier, larger cohorts make loss look smaller than it is.');
    if (p.foreign > 0) story.push(`Foreign bottles in mixed crates are counted as returns, which pulls the legacy figure <strong>down</strong>.`);
    if (p.foreign !== p.assumed) story.push(`The model assumes ${p.assumed}% foreign bottles, but the truth is ${p.foreign}%. Its estimate drifts too, which is why measuring this share was the thesis' top data recommendation.`);
    if (!story.length) story.push('In a perfectly stable market with clean returns, both measures agree. That is the only case where the legacy metric works.');
    $('#lg-story').innerHTML = story.join(' ');

    // table
    $('#lg-table tbody').innerHTML = r.week.map((w, i) => `<tr><td>${w}</td><td>${fmt.int(r.ship[i])}</td><td>${fmt.int(r.retLegacy[i])}</td><td>${fmt.pct(r.legacy[i])}</td><td>${fmt.pct(r.model[i])}</td><td>${fmt.pct(r.truth[i])}</td></tr>`).join('');
  }

  autoRender($('#lg-viz-loss'), render);
  render();
  window.__legacySim = simulate;
})();
