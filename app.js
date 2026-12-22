'use strict';
/* Сколько стоит борщ — цены Росстата на продукты для борща в городах России, 2022–2025. */

const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('ru-RU');
const rub = n => fmt(n) + ' ₽';
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_GEN = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const RAMP = ['#f7d9d4', '#eeb0a6', '#e07f72', '#c94b3f', '#a32a20', '#6e1410'];

// кастрюля на 6 тарелок, кг
const RECIPE = { beef: .5, pork: .5, chicken: .6, potato: .4, cabbage: .3, beet: .3, carrot: .15, onion: .15, tomato: .1, garlic: .02, greens: .03, sourcream: .2, bread: .3 };
const NAMES = { beef: 'Говядина', pork: 'Свинина', chicken: 'Курица', potato: 'Картофель', cabbage: 'Капуста', beet: 'Свёкла', carrot: 'Морковь',
  onion: 'Лук', tomato: 'Томаты', garlic: 'Чеснок', greens: 'Зелень', sourcream: 'Сметана', bread: 'Хлеб' };
const VEG = ['potato', 'cabbage', 'beet', 'carrot', 'onion', 'tomato', 'garlic', 'greens'];

const state = { mode: 'price', m: 47, meat: 'beef', sourcream: true, bread: false, sel: null };
let D = null, byId = new Map(), ranked = [];

const boot = fetch('data/borsch.json').then(r => r.json());

function parts(p, m) {
  const list = [];
  if (state.meat !== 'none') list.push(state.meat);
  list.push(...VEG);
  if (state.sourcream) list.push('sourcream');
  if (state.bread) list.push('bread');
  return list.map(k => [k, p[k][m] * RECIPE[k]]);
}
const cost = (p, m) => parts(p, m).reduce((s, [, v]) => s + v, 0);
// зарплата — средняя за год, к которому относится месяц (2022–2025)
const yearIdx = m => D.wageYears.indexOf(+D.months[m].slice(0, 4));
const wageOf = (c, m) => D.regions[c.r] && D.regions[c.r].wage && D.regions[c.r].wage[yearIdx(m)];
const wageYear = m => D.months[m].slice(0, 4);
const monthName = m => { const [y, mm] = D.months[m].split('-'); return `${MONTHS[+mm - 1]} ${y}`; };
const monthIn = m => { const [y, mm] = D.months[m].split('-'); return `в ${MONTHS_GEN[+mm - 1]} ${y}`; };
const potsWord = n => { const k = Math.round(n) % 100, d = k % 10; return (k > 10 && k < 20) || d > 4 || d === 0 ? 'кастрюль' : d === 1 ? 'кастрюля' : 'кастрюли'; };

// ---------- карта ----------
const RUSSIA = [[27, 41.5], [180, 77.5]];
const PAD = () => innerWidth > 760 ? { left: 400, right: 30, top: 30, bottom: 30 } : { left: 10, right: 10, top: 10, bottom: innerHeight * 0.48 };
const map = new maplibregl.Map({ container: 'map', style: 'basemap/style.json', bounds: RUSSIA, fitBoundsOptions: { padding: PAD() },
  minZoom: innerWidth > 760 ? 2 : 0.5, maxZoom: 12, attributionControl: { compact: true }, fadeDuration: 0 });
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

function recompute() {
  const m = state.m, pots = state.mode === 'pots';
  ranked = D.cities.map(c => {
    const v = cost(c.p, m), w = wageOf(c, m);
    return { c, v, pots: w ? w / v : null };
  }).filter(r => !pots || r.pots);
  ranked.sort((a, b) => b.v - a.v);
  ranked.forEach((r, i) => { r.rank = i + 1; });
  // цвет — по месту в ряду: темнее = хуже для кошелька
  const metric = pots ? (r => -r.pots) : (r => r.v);
  const sorted = ranked.map(metric).sort((a, b) => a - b);
  const pos = x => { let lo = 0, hi = sorted.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < x) lo = mid + 1; else hi = mid; } return lo / Math.max(1, sorted.length - 1); };
  const feats = ranked.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.c.lon, r.c.lat] },
    properties: { id: r.c.id, t: pos(metric(r)), sel: state.sel === r.c.id ? 1 : 0 } }));
  map.getSource('cities').setData({ type: 'FeatureCollection', features: feats });
  return pots;
}

function render() {
  if (!D) return;
  const pots = recompute(), m = state.m;
  const ru = cost(D.russia, m);
  $('heroPrice').textContent = rub(ru);
  $('heroCap').textContent = `в среднем по России ${monthIn(m)}`;
  $('heroPots').textContent = fmt(D.wageRussia[yearIdx(m)] / ru);
  $('mLbl').textContent = monthName(m);
  // топы
  const list = pots ? [...ranked].sort((a, b) => a.pots - b.pots) : ranked;
  const val = r => pots ? `${fmt(r.pots)}` : rub(r.v);
  const fill = (el, arr) => { el.innerHTML = ''; arr.forEach(r => { const li = document.createElement('li');
    li.innerHTML = `<span></span><b>${val(r)}</b>`; li.firstChild.textContent = r.c.name; li.onclick = () => select(r.c.id, true); el.appendChild(li); }); };
  if (pots) { $('topHi').previousElementSibling.textContent = 'Меньше всего'; $('topLo').previousElementSibling.textContent = 'Больше всего'; }
  else { $('topHi').previousElementSibling.textContent = 'Дороже всего'; $('topLo').previousElementSibling.textContent = 'Дешевле всего'; }
  fill($('topHi'), list.slice(0, 5));
  fill($('topLo'), list.slice(-5).reverse());
  // легенда
  if (pots) {
    const ps = ranked.map(r => r.pots).sort((a, b) => b - a);
    $('legLo').textContent = fmt(ps[0]); $('legHi').textContent = fmt(ps[ps.length - 1]);
    $('legCap').textContent = `Кастрюль на среднюю зарплату региона за ${wageYear(m)} год. Чем темнее, тем меньше`;
  } else {
    $('legLo').textContent = rub(ranked[ranked.length - 1].v); $('legHi').textContent = rub(ranked[0].v);
    $('legCap').textContent = 'Чем темнее, тем дороже кастрюля борща';
  }
  if (state.sel) renderCard();
}

// ---------- карточка города ----------
function select(id, fly) {
  state.sel = id; document.body.classList.add('has-card'); render();
  const c = byId.get(id);
  if (fly) map.flyTo({ center: [c.lon, c.lat], zoom: Math.max(map.getZoom(), 5), padding: PAD(), duration: 900 });
}
$('cardClose').onclick = () => { state.sel = null; $('card').hidden = true; document.body.classList.remove('has-card'); render(); };

function renderCard() {
  const c = byId.get(state.sel), m = state.m, r = ranked.find(x => x.c.id === c.id);
  $('card').hidden = false;
  $('cName').textContent = c.name;
  const reg = D.regions[c.r] ? D.regions[c.r].name : '';
  $('cRegion').textContent = reg === c.name ? 'город федерального значения' : reg;
  const v = cost(c.p, m), ru = cost(D.russia, m), d = (v / ru - 1) * 100;
  $('cPrice').textContent = rub(v);
  $('cRank').textContent = `${r ? r.rank : '—'}-е место по дороговизне из ${ranked.length} · ${d >= 0 ? 'на ' + fmt(d) + '% дороже' : 'на ' + fmt(-d) + '% дешевле'} средней`;
  const w = wageOf(c, m);
  $('cPots').textContent = w ? `Средняя зарплата в регионе за ${wageYear(m)} год — ${fmt(w / 1000)} тыс. ₽ в месяц: это ${fmt(w / v)} ${potsWord(w / v)} борща` : '';
  const ps = parts(c.p, m).sort((a, b) => b[1] - a[1]), max = ps[0][1];
  $('cItems').innerHTML = '';
  ps.forEach(([k, x]) => { const li = document.createElement('li');
    li.innerHTML = `<span>${NAMES[k]}</span><i style="width:${(x / max * 100).toFixed(1)}%"></i><span>${rub(x)}</span>`; $('cItems').appendChild(li); });
  lineChart($('cChart'), D.months.map((_, i) => cost(c.p, i)), D.months.map((_, i) => cost(D.russia, i)));
}

function lineChart(el, ys, ref) {
  const W = 282, H = 120, L = 34, B = 18, T = 6;
  const all = ys.concat(ref), lo = Math.min(...all) * .95, hi = Math.max(...all) * 1.03;
  const x = i => L + i / (ys.length - 1) * (W - L - 4), y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const path = a => a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const ticks = [lo, (lo + hi) / 2, hi].map(v => Math.round(v / 50) * 50);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Цена кастрюли по месяцам">`;
  ticks.forEach(v => { s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#f0e6e1"/><text x="${L - 4}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; });
  D.months.forEach((mo, i) => { if (mo.endsWith('-01')) s += `<text x="${x(i)}" y="${H - 4}">${mo.slice(0, 4)}</text>`; });
  s += `<path d="${path(ref)}" fill="none" stroke="#c9b8b3" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  s += `<path d="${path(ys)}" fill="none" stroke="#b3261e" stroke-width="2"/>`;
  s += `<circle cx="${x(state.m)}" cy="${y(ys[state.m])}" r="4" fill="#b3261e" stroke="#fff" stroke-width="1.5"/>`;
  s += `<rect x="${L}" y="0" width="${W - L}" height="${H}" fill="transparent" class="hit"/></svg>`;
  s += `<p class="legCap"><span style="color:#b3261e">━</span> этот город &nbsp; <span style="color:#c9b8b3">┅</span> в среднем по России</p>`;
  el.innerHTML = s;
  const svg = el.querySelector('svg');
  svg.querySelector('.hit').addEventListener('mousemove', ev => {
    const b = svg.getBoundingClientRect(), i = Math.max(0, Math.min(ys.length - 1, Math.round(((ev.clientX - b.left) / b.width * W - L) / (W - L - 4) * (ys.length - 1))));
    showTip(`<b>${rub(ys[i])}</b> <span class="m">· ${monthName(i)} · Россия ${rub(ref[i])}</span>`, ev);
  });
  svg.querySelector('.hit').addEventListener('mouseleave', hideTip);
}

// ---------- подсказки ----------
const tip = $('tip');
function showTip(html, ev) {
  tip.innerHTML = html; tip.classList.add('on');
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(ev.clientX + 14, innerWidth - w - 8) + 'px';
  tip.style.top = Math.min(ev.clientY + 14, innerHeight - h - 8) + 'px';
}
function hideTip() { tip.classList.remove('on'); }

// ---------- управление ----------
function seg(id, key, after) {
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    state[key] = b.dataset.v; if (after) after(); render();
  });
}
seg('meat', 'meat');
$('sourcream').onchange = e => { state.sourcream = e.target.checked; render(); };
$('bread').onchange = e => { state.bread = e.target.checked; render(); };
$('month').oninput = e => { stopPlay(); state.m = +e.target.value; render(); };
let playTimer = 0;
function stopPlay() { clearInterval(playTimer); playTimer = 0; $('play').classList.remove('on'); }
$('play').onclick = () => {
  if (playTimer) return stopPlay();
  $('play').classList.add('on');
  const min = +$('month').min;
  if (state.m >= 47) state.m = min - 1;
  playTimer = setInterval(() => {
    if (state.m >= 47) return stopPlay();
    state.m++; $('month').value = state.m; render();
  }, 450);
};

// ---------- старт ----------
map.on('load', async () => {
  D = await boot;
  D.cities.forEach(c => byId.set(c.id, c));
  $('nCities').textContent = D.cities.length;
  map.addSource('cities', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  const color = ['interpolate', ['linear'], ['get', 't'], ...RAMP.flatMap((c, i) => [i / (RAMP.length - 1), c])];
  // точки — под подписями подложки, чтобы названия городов не обрезались кружками
  const firstLabel = map.getStyle().layers.find(l => l.type === 'symbol');
  map.addLayer({ id: 'cities', type: 'circle', source: 'cities', layout: { 'circle-sort-key': ['get', 'sel'] }, paint: {
    'circle-color': color,
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, ['case', ['==', ['get', 'sel'], 1], 7, 4.5], 6, ['case', ['==', ['get', 'sel'], 1], 12, 8], 10, 14],
    'circle-stroke-color': ['case', ['==', ['get', 'sel'], 1], '#2a1a17', '#ffffff'],
    'circle-stroke-width': ['case', ['==', ['get', 'sel'], 1], 2, 1.2],
  } }, firstLabel && firstLabel.id);
  map.on('mousemove', 'cities', e => {
    map.getCanvas().style.cursor = 'pointer';
    const r = ranked.find(x => x.c.id === e.features[0].properties.id); if (!r) return;
    const reg = D.regions[r.c.r] ? D.regions[r.c.r].name : '';
    showTip(`<b>${r.c.name}</b><br>${rub(r.v)} за кастрюлю${r.pots ? ` · ${fmt(r.pots)} ${potsWord(r.pots)} на зарплату` : ''}<br><span class="m">${reg === r.c.name ? '' : reg}</span>`, e.originalEvent);
  });
  map.on('mouseleave', 'cities', () => { map.getCanvas().style.cursor = ''; hideTip(); });
  map.on('click', 'cities', e => select(e.features[0].properties.id, false));
  map.on('movestart', hideTip);
  render();
  map.once('idle', reveal);
  setTimeout(reveal, 6000);
});
function reveal() { document.body.classList.remove('loading'); }
