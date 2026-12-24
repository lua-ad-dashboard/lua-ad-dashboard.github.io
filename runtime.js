// 대시보드 화면 코드(page.html)를 GitHub 사이트에서 그대로 돌리기 위한 작은 실행기. 데이터는 이미 받아 둔 스냅샷(S)이다.
window.startSite = (S, d3) => {
  const params = {}, calcs = {}, drawers = {}, hooks = []; let cache = {}, queued = false;
  const N = (v) => v || 0, sum = (rows, k) => rows.reduce((a, r) => a + N(r[k]), 0);
  const total = (a, since, until) => {
    const d = a.daily.filter((r) => r.date >= since && r.date <= until); if (!d.length) return [];
    const spend = sum(d, 'spend'), impressions = sum(d, 'impressions'), clicks = sum(d, 'clicks'), pv = sum(d, 'purchase_value');
    return [{ currency: a.daily[0].currency, spend, impressions, clicks, ctr: impressions ? clicks / impressions * 100 : null, cpc: clicks ? spend / clicks : null,
      cpm: impressions ? spend / impressions * 1000 : null, purchases: d.some((r) => r.purchases != null) ? sum(d, 'purchases') : null, purchase_value: pv, roas: pv && spend ? pv / spend : null }];
  };
  const meta = (id) => {
    if (id === 'accounts') return S.accounts;
    const a = S.meta[params.account]; if (!a) return null;
    if (id === 'daily') return a.daily.filter((r) => r.date >= params.since && r.date <= params.until);
    if (id === 'totals') return total(a, params.since, params.until);
    if (id === 'prev') return total(a, params.prev_since, params.prev_until);
    if (id === 'ads') return a.ads[params.days] || [];
    return a[id];
  };
  const META = ['accounts', 'daily', 'totals', 'prev', 'campaigns', 'ads', 'ads14', 'ads90', 'creatives'];
  const data = (id) => {
    if (cache[id]) return cache[id];
    let v = null;
    if (calcs[id]) {
      const inp = calcs[id].inputs.map((i) => data(i));
      if (inp.some((d) => d.status !== 'ok')) return cache[id] = { status: 'missing', data: null };
      try { v = calcs[id].fn(...inp.map((d) => d.data)); } catch (e) { console.error(id, e); return cache[id] = { status: 'error', data: null, message: String(e) }; }
    } else v = META.includes(id) ? meta(id) : S.files[id];
    return cache[id] = v == null ? { status: 'missing', data: [] } : { status: 'ok', data: v, refreshing: false };
  };
  const drawOne = (name) => { const fn = drawers[name]; if (fn) document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
    if (el.closest('[hidden]')) return; el.classList.remove('dash-skeleton'); try { fn(el); } catch (e) { console.error('draw', name, e); } }); };
  const render = () => { queued = false; cache = {}; hooks.forEach((f) => { try { f(); } catch (e) { console.error('hook', e); } }); if (!queued) Object.keys(drawers).forEach(drawOne); };
  const later = () => { if (!queued) { queued = true; setTimeout(render, 0); } };
  const dash = {
    params: () => ({ ...params }), setParams: (p) => { let ch = false; for (const k in p) if (String(params[k]) !== String(p[k])) { params[k] = p[k]; ch = true; } if (ch) { cache = {}; later(); } },
    data, loader() {}, refresh() {}, calc: (id, c) => { calcs[id] = c; cache = {}; }, onData: (f) => { hooks.push(f); later(); },
    draw: (name, fn) => { if (fn) { drawers[name] = fn; later(); } else drawOne(name); },
    setLink: (id) => { history.replaceState(null, '', '#' + id); later(); },
  };
  const claude = { use: async () => null };
  const root = document.getElementById('dash-root'); root.innerHTML = S.page;
  const codes = [...root.querySelectorAll('script')].map((s) => { const t = s.textContent; s.remove(); return t; });
  for (const c of codes) new Function('dash', 'd3', 'claude', c)(dash, d3, claude);
  let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; later(); } });
  later();
};
