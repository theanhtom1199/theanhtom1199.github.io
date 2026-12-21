/* ==========================================================================
   Accessible tabs for Power BI-style dashboards.
   Markup: <div data-tabs> <div role="tablist"> <button role="tab" aria-controls="ID"> …
           <div role="tabpanel" id="ID"> …
   - Arrow keys / Home / End move between tabs (WAI-ARIA tabs pattern).
   - Deep link: page.html#tab=ID opens that tab.
   - Charts re-render on show through Viz.autoRender's ResizeObserver.
   ========================================================================== */
(function () {
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        select(t);
        history.replaceState(null, '', '#tab=' + t.getAttribute('aria-controls'));
      });
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        select(tabs[(k + tabs.length) % tabs.length], true);
      });
    });
    const m = location.hash.match(/^#tab=(.+)$/);
    const start = (m && tabs.find((t) => t.getAttribute('aria-controls') === m[1])) || tabs[0];
    select(start);
  });
})();
