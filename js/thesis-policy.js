/* ==========================================================================
   Module 6: Inventory policy impact (thesis Chapter 7, final run, Table 24)
   Same periodic-review policy (Buchanan & Abad, 1998), same demand & costs;
   only the loss measurement differs. Volumes indexed: starting stock = 100.
   ========================================================================== */
(function () {
  'use strict';
  const root = document.getElementById('mod-policy');
  if (!root || !window.Viz || !window.THESIS_DATA) return;
  const { lineChart, legend, autoRender, css, fmt } = window.Viz;
  const P = window.THESIS_DATA.policy;
  const $ = (s) => root.querySelector(s);
  const scrub = $('#pl-week'), play = $('#pl-play');
  const R = P.reviews;
  const reviewOf = (w) => { let m = 0; R.week.forEach((rw, i) => { if (w >= rw) m = i; }); return m; };
  const idx1 = (v) => Math.round(v).toLocaleString('en-US');

  // static tiles
  $('#pl-kpi-unserved').textContent = P.summary.unservedRatio + '×';
  $('#pl-kpi-cost').textContent = P.summary.costRatio + '×';
  $('#pl-kpi-bought').textContent = '+' + P.summary.purchasedMorePct + '%';
  $('#pl-kpi-loss').textContent = `${P.summary.lossA}% vs ${P.summary.lossB}%`;

  // stock-out bands for scenario B
  const bands = [];
  P.B.onHand.forEach((v, i) => {
    if (v < 0.5) { const last = bands[bands.length - 1]; if (last && last.to === i - 1) last.to = i; else bands.push({ from: i, to: i }); }
  });

  let charts = {};
  function render() {
    const c1 = css('--series-1'), c2 = css('--series-2'), ref = css('--text-2');
    const wk = P.weeks;
    const xTickW = (w) => (w === 1 || w % 13 === 0 ? 'W' + w : null);
    const sync = (i) => { if (i == null) return; scrub.value = i + 1; update(i + 1, 'weekly'); };

    const stock = [
      { name: 'Scenario A: validated model', values: P.A.onHand, color: c1 },
      { name: 'Scenario B: legacy metric', values: P.B.onHand, color: c2 },
    ];
    legend($('#pl-leg-weekly'), [...stock, { name: 'Weeks Scenario B is out of stock', color: 'var(--band-key)', kind: 'band' }]);
    charts.stock = lineChart($('#pl-viz-stock'), {
      x: wk, series: stock, bands, xTick: xTickW, yFormat: idx1, yZero: true, endLabels: false,
      tipTitle: (i) => `Week ${wk[i]}`, onHover: sync, height: 230,
    });
    const unserved = [
      { name: 'Scenario A', values: P.A.cumUnserved, color: c1 },
      { name: 'Scenario B', values: P.B.cumUnserved, color: c2 },
    ];
    charts.unserved = lineChart($('#pl-viz-unserved'), {
      x: wk, series: unserved, bands, xTick: xTickW, yFormat: idx1, yZero: true,
      tipTitle: (i) => `Week ${wk[i]}: cumulative unserved demand`, onHover: sync, height: 230,
    });

    const xTickR = (w, i) => (i % 3 === 0 ? 'R' + (i + 1) : null);
    const syncR = (i) => { if (i == null) return; scrub.value = R.week[i]; update(R.week[i], 'review'); };
    const loss = [
      { name: 'Planted loss (24%)', values: R.week.map(() => P.plantedLoss), color: ref, dashed: true, ref: true },
      { name: 'Loss used by A (model)', values: R.lossA, color: c1, markers: true },
      { name: 'Loss used by B (legacy)', values: R.lossB, color: c2, markers: true },
    ];
    legend($('#pl-leg-loss'), loss);
    charts.loss = lineChart($('#pl-viz-loss'), {
      x: R.week, series: loss, xTick: xTickR, yFormat: (v) => Math.round(v) + '%', tipFormat: (v) => fmt.pct(v), yZero: true,
      tipTitle: (i) => `Review ${i + 1} (week ${R.week[i]})`, onHover: syncR, height: 230,
    });
    const ret = [
      { name: 'Actual returns (Scenario A)', values: R.realizedA, color: ref, dashed: true },
      { name: 'Expected by A (lag model)', values: R.gA, color: c1, markers: true },
      { name: 'Expected by B (same-window ratio)', values: R.gB, color: c2, markers: true },
    ];
    legend($('#pl-leg-ret'), ret);
    charts.ret = lineChart($('#pl-viz-ret'), {
      x: R.week, series: ret, xTick: xTickR, yFormat: idx1,
      tipTitle: (i) => `Review ${i + 1}: returns over next 4 weeks`, onHover: syncR, height: 230,
    });
    update(+scrub.value, null);
  }

  function update(w, source) {
    const i = w - 1, m = reviewOf(w);
    $('output[for="pl-week"]').textContent = `Week ${w} · review ${m + 1}`;
    if (source !== 'weekly') { charts.stock && charts.stock.show(i); charts.unserved && charts.unserved.show(i); }
    if (source !== 'review') { charts.loss && charts.loss.show(m); charts.ret && charts.ret.show(m); }
    const outB = P.B.onHand[i] < 0.5;
    $('#pl-status').innerHTML =
      `<span><b>Stock</b> A ${idx1(P.A.onHand[i])} · B ${outB ? '<strong>0 (stock-out)</strong>' : idx1(P.B.onHand[i])}</span>` +
      `<span><b>Unserved so far</b> A ${idx1(P.A.cumUnserved[i])} · B ${idx1(P.B.cumUnserved[i])}</span>` +
      `<span><b>Loss in use</b> A ${fmt.pct(R.lossA[m])} · B ${fmt.pct(R.lossB[m])}</span>`;
  }

  scrub.addEventListener('input', () => update(+scrub.value, null));
  let timer = null;
  const stop = () => { clearInterval(timer); timer = null; play.textContent = '▶ Play the year'; play.setAttribute('aria-pressed', 'false'); };
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (+scrub.value >= 52) scrub.value = 1;
    play.textContent = '❚❚ Pause'; play.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => {
      const w = +scrub.value + 1;
      if (w > 52) return stop();
      scrub.value = w; update(w, null);
    }, 160);
  });

  autoRender($('#pl-viz-stock'), render);
  render();
})();
