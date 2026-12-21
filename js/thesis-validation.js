/* ==========================================================================
   Module 4: Validation explorer (thesis Chapter 5, Tables 11–16)
   Planted vs recovered loss on synthetic data (DES, 100 replications),
   model vs legacy metric, per experiment × circulation-time scenario.
   ========================================================================== */
(function () {
  'use strict';
  const root = document.getElementById('mod-validation');
  if (!root || !window.Viz || !window.THESIS_DATA) return;
  const { intervalChart, legend, autoRender, css, fmt } = window.Viz;
  const V = window.THESIS_DATA.validation;
  const $ = (s) => root.querySelector(s);
  const state = { exp: '3', ct: 'CT1', config: 'cohort' };

  const bind = (attr, key) => root.querySelectorAll(`[data-${attr}]`).forEach((b) => b.addEventListener('click', () => {
    state[key] = b.dataset[attr];
    root.querySelectorAll(`[data-${attr}]`).forEach((x) => x.setAttribute('aria-pressed', x === b));
    render();
  }));
  bind('exp', 'exp'); bind('ct', 'ct'); bind('config', 'config');

  const range = (a) => `[${a[0].toFixed(1)}, ${a[1].toFixed(1)}]`;

  function render() {
    const E = V.experiments[state.exp], C = V.ctScenarios[state.ct];
    const rows = state.config === 'cohort' ? E.cohort[state.ct] : [E.global[state.ct]];
    const cats = state.config === 'cohort' ? rows.map((_, i) => 'Year ' + (i + 1)) : ['Whole window'];
    const c1 = css('--series-1'), c2 = css('--series-2'), ref = css('--text-2');

    $('#vl-exp-desc').textContent = E.desc;
    $('#vl-ct-desc').textContent = `${C.name}: ${C.desc} (mean ${C.mean} wk, sd ${C.sd} wk)`;

    legend($('#vl-leg'), [
      { name: 'Planted (true) loss', color: ref, dashed: true },
      { name: 'Model estimate, avg. 94% HDI', color: c1, kind: 'interval' },
      { name: 'Legacy metric, lowest–highest of 100 runs', color: c2, kind: 'interval' },
    ]);

    intervalChart($('#vl-viz'), {
      cats, truth: rows.map((r) => r.true),
      groups: [
        { name: 'Model', color: c1, points: rows.map((r) => ({ v: r.model, lo: r.hdi[0], hi: r.hdi[1] })) },
        { name: 'Legacy', color: c2, points: rows.map((r) => ({ v: r.legacy, lo: r.range[0], hi: r.range[1] })) },
      ],
      yFormat: (v) => Math.round(v) + '%',
      tip: (i) => {
        const r = rows[i];
        return `<strong>${cats[i]} · planted ${fmt.pct(r.true)}</strong>
          <div class="viz-tip__row"><span class="viz-key" style="--c:${c1}"></span>Model<b>${fmt.pct(r.model)}</b></div>
          <div class="viz-tip__sub">bias ${fmt.pp(r.bias)} · 94% HDI ${range(r.hdi)}</div>
          <div class="viz-tip__row"><span class="viz-key" style="--c:${c2}"></span>Legacy (mean)<b>${fmt.pct(r.legacy)}</b></div>
          <div class="viz-tip__sub">bias ${fmt.pp(r.legacy - r.true)} · range ${range(r.range)}</div>`;
      },
    });

    // KPI tiles
    const worstModel = rows.reduce((a, r) => (Math.abs(r.bias) > Math.abs(a) ? r.bias : a), 0);
    const covered = rows.filter((r) => r.true >= r.hdi[0] && r.true <= r.hdi[1]).length;
    const widest = Math.max(...rows.map((r) => r.range[1] - r.range[0]));
    const negYears = rows.filter((r) => r.range[0] < 0).length;
    $('#vl-kpi-bias').textContent = fmt.pp(worstModel);
    $('#vl-kpi-cover').textContent = `${covered} of ${rows.length}`;
    $('#vl-kpi-range').textContent = widest.toFixed(1) + ' pp';
    $('#vl-kpi-neg').textContent = `${negYears} of ${rows.length}`;

    // narrative
    const notes = [];
    if (state.ct === 'CT1') notes.push('With the correct circulation-time assumption, the model lands within a fraction of a percentage point of the planted loss.');
    else notes.push(`Here the model's circulation-time assumption is deliberately <strong>wrong</strong>. Its error grows, but its estimates stay far tighter than the legacy metric's.`);
    if (state.exp === '3' && state.config === 'cohort') {
      const y4 = rows[3], y5 = rows[4];
      notes.push(`The Year 4 spike (45%): model ${fmt.pct(y4.model)}, legacy ${fmt.pct(y4.legacy)} on average, which spills into Year 5 (${fmt.pct(y5.legacy)}).`);
      if (state.ct === 'CT3') notes.push('Under a slower real cycle, part of the spike shifts to the next year for the model too: the limitation the thesis reports.');
    }
    if (state.config === 'global') notes.push('Over the whole 5-year window the legacy mean is close to the truth. Its problem is the spread between single runs, and a company only ever has one run.');
    $('#vl-story').innerHTML = notes.join(' ');

    $('#vl-table tbody').innerHTML = rows.map((r, i) => `<tr><td>${cats[i]}</td><td>${fmt.pct(r.true)}</td><td>${fmt.pct(r.model)}</td><td>${range(r.hdi)}</td><td>${fmt.pp(r.bias)}</td><td>${fmt.pct(r.legacy)}</td><td>${range(r.range)}</td></tr>`).join('');
  }

  autoRender($('#vl-viz'), render);
  render();
})();
