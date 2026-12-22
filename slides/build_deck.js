// «Сколько стоит борщ» — презентация в стиле сайта: белый и красный, вышивка-орнамент,
// заголовки Ruslan Display, текст Golos Text. Цифры — из slides/data.json (slides/facts.py).
// Сборка: NODE_PATH=~/.cache/claude-scratch/pw/node_modules node slides/build_deck.js
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');
const D = require('./data.json');

const OUT = path.join(__dirname, 'skolko-stoit-borsch.pptx');
const IMG = f => path.join(__dirname, 'img', f);
const W = 13.333, H = 7.5, M = 0.6;
const URL = 'http://46.8.114.86:8093/', URL_SHORT = '46.8.114.86:8093';
const AUTHORS = ['Гребенюк Николай', 'Добротворский Николай', 'Ефремова Полина'];

const THEME = {
  name: 'Борщ', headFontFace: 'Ruslan Display', bodyFontFace: 'Golos Text',
  colors: { dk1: '2A1A17', lt1: 'FFFFFF', dk2: '7A1712', lt2: 'FBF3F1', accent1: 'B3261E', accent2: 'E07F72',
    accent3: 'C9B8B3', accent4: '6E1410', accent5: 'EEB0A6', accent6: '7A6A66', hlink: 'B3261E', folHlink: '7A1712' },
};
const HEX = { red: 'B3261E', ink: '2A1A17', muted: '7A6A66', grid: 'EFE4E0', gray: 'C9B8B3' };
const RAMP = ['F7D9D4', 'EEB0A6', 'E07F72', 'C94B3F', 'A32A20', '6E1410'];

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.title = 'Сколько стоит борщ';
pres.author = AUTHORS.join(', ');
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const nf = n => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ');
const rub = n => nf(n) + ' ₽';

// ---------- раскладки ----------
pres.defineSlideMaster({
  title: 'ОБЛОЖКА', background: { color: 'FFFFFF' },
  objects: [
    { image: { path: IMG('ornament-band-big.png'), x: 0, y: 0.32, w: W, h: W / (3200 / 120), altText: 'Орнамент — вышивка крестиком' } },
    { image: { path: IMG('ornament-band-big.png'), x: 0, y: H - 0.32 - W / (3200 / 120), w: W, h: W / (3200 / 120), altText: 'Орнамент — вышивка крестиком' } },
  ],
});
pres.defineSlideMaster({
  title: 'СЛАЙД', background: { color: 'FFFFFF' },
  objects: [
    { image: { path: IMG('ornament-band.png'), x: 0, y: 0.22, w: W, h: W / 40, altText: 'Орнамент — вышивка крестиком' } },
    { text: { text: 'Сколько стоит борщ', options: { x: M, y: H - 0.48, w: 4, h: 0.3, fontSize: 11, color: C.accent6, margin: 0 } } },
    { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.72, w: W - 2 * M, h: 0.95, fontSize: 32, color: C.accent1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
  ],
  slideNumber: { x: W - M - 0.6, y: H - 0.48, w: 0.6, h: 0.3, fontSize: 11, color: HEX.muted, align: 'right' },
});

['Начало', 'Что мы нашли', 'Итоги'].forEach(title => pres.addSection({ title }));

// ---------- помощники ----------
const SPEECH = [];
function slide(section, master, title, notes) {
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  if (title) s.addText(title, { placeholder: 'title' });
  s.addNotes(notes);
  SPEECH.push({ title: title || 'Обложка', notes });
  return s;
}
const T = (s, text, o) => s.addText(text, { isTextBox: true, color: C.text1, margin: 0, valign: 'top', ...o });
const card = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
  x, y, w, h, rectRadius: 0.08, fill: { color: o.fill || C.background2 }, line: { type: 'none' }, objectName: o.name || 'Карточка' });
const num = (s, n, x, y, d = 0.46) => {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: 'Номер ' + n });
  T(s, String(n), { x, y, w: d, h: d, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle' });
};
const frame = (s, img, x, y, w, h, alt) => {
  s.addShape(pres.shapes.RECTANGLE, { x: x - 0.03, y: y - 0.03, w: w + 0.06, h: h + 0.06, fill: { color: C.background1 }, line: { color: HEX.gray, width: 0.75 }, objectName: 'Рамка' });
  s.addImage({ path: IMG(img), x, y, w, h, altText: alt });
};
const source = (s, text) => T(s, text, { x: M + 3.2, y: H - 0.48, w: W - 2 * M - 4, h: 0.3, fontSize: 10, color: C.accent6, align: 'right' });
const label = (s, text, o) => T(s, text.toUpperCase(), { fontSize: 11, bold: true, color: C.accent1, charSpacing: 1.5, ...o });

const CH = {
  catAxisLabelColor: HEX.muted, valAxisLabelColor: HEX.muted, catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt',
  dataLabelFontFace: '+mn-lt', titleFontFace: '+mn-lt', catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
  valGridLine: { color: HEX.grid, size: 0.75 }, catGridLine: { style: 'none' }, showLegend: false,
  catAxisLineShow: false, valAxisLineShow: false, showTitle: true, titleFontSize: 13, titleColor: HEX.ink,
};
const MON = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
// подписи оси — только годы (у января), остальные месяцы без подписи
const monthLabels = D.months.map(m => m.endsWith('-01') ? m.slice(0, 4) : '');
const monthName = m => { const n = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']; return `${n[+m.slice(5) - 1]} ${m.slice(0, 4)}`; };

const peak = D.russia.indexOf(Math.max(...D.russia));
const beef = D.contrib.find(c => c.k === 'beef'), cabbage = D.contrib.find(c => c.k === 'cabbage');
const rise = D.ru_last - D.ru_first;
const V = D.variants;
const potsRatio = (D.pots_high[0].pots / D.pots_low[0].pots).toFixed(1).replace('.', ',');
const ratio = String(D.ratio).replace('.', ',');
const vegLo = D.veg_low, vegHi = D.veg_peak;
const PY = D.pots_years;

// ========== 1. Обложка ==========
{
  const s = slide('Начало', 'ОБЛОЖКА', null, `Здравствуйте! Мы — Николай Гребенюк, Николай Добротворский и Полина Ефремова. Наш проект называется «Сколько стоит борщ».

Это интерактивная карта: сколько стоит сварить кастрюлю борща в ${D.n_cities} городах России и как эта цена менялась каждый месяц с января 2022-го по декабрь 2025 года. Справа — так выглядит сайт.

Ссылка — внизу слайда, а в конце будет QR-код: карту можно открыть с телефона прямо сейчас.`);
  T(s, 'НИУ ВШЭ · Креативная визуализация данных · 2026', { x: M, y: 1.3, w: 6.2, h: 0.3, fontSize: 12, color: C.accent6, charSpacing: 1 });
  T(s, 'Сколько\nстоит борщ', { x: M, y: 1.75, w: 6.2, h: 2.25, fontFace: '+mj-lt', fontSize: 58, color: C.accent1, lineSpacingMultiple: 0.95 });
  T(s, `Цена кастрюли борща в ${D.n_cities} городах России\nкаждый месяц с 2022 по 2025 год`, { x: M, y: 4.1, w: 6.2, h: 0.85, fontSize: 19, color: C.text1, lineSpacingMultiple: 1.1 });
  T(s, [
    { text: AUTHORS.slice(0, 2).join(' · ') + ' ·', options: { bold: true, breakLine: true } },
    { text: AUTHORS[2], options: { bold: true, breakLine: true } },
    { text: URL_SHORT, options: { color: C.accent1, hyperlink: { url: URL } } },
  ], { x: M, y: 5.2, w: 6.4, h: 1.1, fontSize: 15, lineSpacingMultiple: 1.25 });
  frame(s, 'site.png', 7.05, 1.45, 5.68, 5.68 / 1.6667, 'Сайт «Сколько стоит борщ»: карта городов и панель с ценой и рейтингами');
}

// ========== 2. Почему борщ ==========
{
  const s = slide('Начало', 'СЛАЙД', 'Почему борщ', `Почему именно борщ. Его варят почти в каждой семье, а в кастрюле — десять продуктов из разных отделов магазина: мясо, овощи, сметана, томатная паста, зелень. Получается маленькая продуктовая корзина, понятная каждому: не «индекс потребительских цен», а «сколько стоит кастрюля борща».

Мы хотели ответить на три вопроса: сколько стоит кастрюля в конкретном городе, как цена менялась за четыре года и почему, и на сколько кастрюль хватает зарплаты.

Сразу про аналоги: «индексы борща» уже публикуют СМИ и аналитики, но обычно раз в квартал и по нескольким крупным городам. Мы сделали карту: каждый месяц, ${D.n_cities} городов, плюс зарплаты и возможность поменять рецепт.`);
  T(s, 'Борщ варят почти в каждой семье. В кастрюле — продукты из разных отделов магазина: мясо, овощи, сметана, томатная паста, зелень.\n\nЦена кастрюли — понятная мера того, сколько стоит обычная домашняя еда.',
    { x: M, y: 1.95, w: 5.6, h: 2.5, fontSize: 18, lineSpacingMultiple: 1.15 });
  T(s, '10', { x: M, y: 4.55, w: 1.6, h: 1.1, fontSize: 72, bold: true, color: C.accent1 });
  T(s, 'продуктов\nв кастрюле', { x: M + 1.65, y: 4.8, w: 3, h: 0.8, fontSize: 18, color: C.accent6 });
  const qs = ['Сколько стоит кастрюля в моём городе?', 'Как цена менялась за четыре года и почему?', 'На сколько кастрюль хватает зарплаты?'];
  qs.forEach((q, i) => {
    const y = 1.95 + i * 1.25;
    card(s, 6.9, y, W - M - 6.9, 1.05, { name: 'Вопрос ' + (i + 1) });
    num(s, i + 1, 7.15, y + 0.3);
    T(s, q, { x: 7.85, y, w: W - M - 7.85 - 0.2, h: 1.05, fontSize: 18, valign: 'middle' });
  });
  card(s, M, 5.85, W - 2 * M, 0.95, { name: 'Аналоги', fill: C.background1 });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.85, w: W - 2 * M, h: 0.95, rectRadius: 0.08, fill: { type: 'none' }, line: { color: HEX.gray, width: 0.75 }, objectName: 'Рамка аналогов' });
  T(s, [
    { text: 'Похожее уже есть: ', options: { bold: true } },
    { text: `«индексы борща» публикуют СМИ и аналитики — обычно раз в квартал и по нескольким крупным городам. У нас — карта: каждый месяц, ${D.n_cities} городов, зарплаты и свой рецепт.` },
  ], { x: M + 0.25, y: 5.85, w: W - 2 * M - 0.5, h: 0.95, fontSize: 14, valign: 'middle', lineSpacingMultiple: 1.1 });
}

// ========== 3. Данные и рецепт ==========
{
  const s = slide('Начало', 'СЛАЙД', 'Данные и рецепт', `Все цены — из официальной статистики Росстата: это средние потребительские цены на продукты, которые Росстат собирает каждый месяц по регионам и городам. Мы взяли 48 месяцев, с января 2022 по декабрь 2025 года, — это ${D.n_cities} городов в 85 регионах.

Зарплаты — тоже Росстат: средняя начисленная зарплата по регионам за каждый год, с 2022 по 2025. Координаты городов — из OpenStreetMap.

Рецепт — справа: кастрюля на шесть тарелок, полкило говядины, картошка, капуста, свёкла и остальное. Цена кастрюли — это просто сумма: цена каждого продукта, умноженная на его количество.

Если в таблицах Росстата для города нет цены какого-то продукта за месяц, мы берём цену по его региону. Так заполнено около четырёх процентов значений.`);
  const rows = [
    ['Цены — Росстат', `Средние потребительские цены на продукты: 48 месяцев (январь 2022 — декабрь 2025), ${D.n_cities} городов в 85 регионах`],
    ['Зарплаты — Росстат', 'Средняя начисленная зарплата по регионам за 2022–2025 годы'],
    ['Координаты — OpenStreetMap', 'Где находится каждый город'],
    ['Пропуски', 'Если в городе нет цены продукта за месяц, берём цену по региону — так заполнено около 4% цен'],
  ];
  rows.forEach(([a, b], i) => {
    const y = 1.95 + i * 1.2;
    T(s, [{ text: a, options: { bold: true, color: C.accent1, fontSize: 17, breakLine: true } }, { text: b, options: { fontSize: 15 } }],
      { x: M, y, w: 6.2, h: 1.1, lineSpacingMultiple: 1.1 });
  });
  const R = [['Говядина', '500 г'], ['Картофель', '400 г'], ['Капуста', '300 г'], ['Свёкла', '300 г'], ['Морковь', '150 г'], ['Лук', '150 г'],
    ['Томатная паста', '100 г'], ['Зелень', '30 г'], ['Чеснок', '20 г'], ['Сметана', '200 г']];
  const X = 7.45, TW = W - M - X;
  const cell = (text, o = {}) => ({ text, options: { fontSize: 15, color: C.text1, border: [{ type: 'none' }, { type: 'none' }, { pt: 0.75, color: 'EADCD7' }, { type: 'none' }], margin: [0, 0.12, 0, 0.12], valign: 'middle', ...o } });
  s.addTable([
    [cell('Кастрюля на 6 тарелок', { bold: true, color: C.background1, fill: { color: C.accent1 }, colspan: 2, fontSize: 16 })],
    ...R.map(([a, b]) => [cell(a), cell(b, { align: 'right', bold: true })]),
  ], { x: X, y: 1.95, w: TW, colW: [TW - 1.3, 1.3], rowH: 0.4, fill: { color: C.background2 }, objectName: 'Рецепт' });
  T(s, 'На сайте можно выбрать свинину, курицу или постный борщ, убрать сметану и добавить хлеб',
    { x: X, y: 6.45, w: TW, h: 0.55, fontSize: 11, color: C.accent6 });
}

// ========== 4. Сайт ==========
{
  const msk = D.moscow;
  const s = slide('Начало', 'СЛАЙД', 'Как устроен сайт', `Так выглядит сайт. Каждая точка — город, и чем она темнее, тем дороже кастрюля. Ползунок переключает месяцы, а кнопка «плей» проигрывает все четыре года как анимацию — видно, как карта темнеет.

Рецепт можно поменять: вместо говядины выбрать свинину, курицу или постный борщ, убрать сметану, добавить хлеб — цены и рейтинги пересчитываются сразу.

Если нажать на город, откроется карточка: сколько стоит кастрюля, из каких продуктов складывается цена, график по месяцам в сравнении со средней по России и сколько кастрюль можно сварить на среднюю зарплату региона. Здесь — Москва: ${rub(msk.v)}, на ${Math.round((msk.v / D.ru_last - 1) * 100)}% дороже средней по стране.

[Если есть время, 2–3 минуты показываем сайт вживую: нажимаем «плей» — карта темнеет с 2022 по 2025 год; переключаем рецепт на курицу — точки светлеют; открываем Анадырь и Элисту и сравниваем, из чего складывается цена.]`);
  frame(s, 'site-moscow.png', M, 1.95, 7.95, 7.95 / 1.6667, 'Сайт с открытой карточкой Москвы: цена кастрюли, состав цены и график по месяцам');
  const items = [['Цвет — цена', 'Чем темнее точка, тем дороже кастрюля'], ['Ползунок', 'Любой месяц с 2022 по 2025, кнопка ▶ — анимация'],
    ['Рецепт', 'Говядина, свинина, курица или постный; сметана и хлеб'], ['Карточка города', 'Из чего цена, график, место в рейтинге']];
  items.forEach(([a, b], i) => {
    const y = 1.95 + i * 1.2;
    num(s, i + 1, 8.95, y + 0.02, 0.42);
    T(s, [{ text: a, options: { bold: true, fontSize: 17, breakLine: true } }, { text: b, options: { fontSize: 14, color: C.accent6 } }],
      { x: 9.55, y, w: W - M - 9.55, h: 1.1, lineSpacingMultiple: 1.1 });
  });
}

// ========== 5. Рост ==========
{
  const s = slide('Что мы нашли', 'СЛАЙД', `За четыре года борщ подорожал на ${D.ru_growth}%`, `Теперь — что мы нашли. В январе 2022 года кастрюля борща в среднем по России стоила ${D.ru_first} рублей, а в декабре 2025-го — ${D.ru_last}. Это плюс ${D.ru_growth} процента за четыре года.

Рост шёл не ровно. Весной 2022 года — резкий скачок, к осени цена откатилась, весь 2023 год держалась около 400–430 рублей, а с начала 2024 года пошла вверх. Пик — ${D.russia[peak]} рублей в мае 2025 года, после этого цена немного снизилась.`);
  T(s, rub(D.ru_first), { x: M, y: 2.05, w: 3.6, h: 0.8, fontSize: 40, bold: true, color: C.accent6 });
  T(s, 'январь 2022', { x: M, y: 2.85, w: 3.6, h: 0.35, fontSize: 15, color: C.accent6 });
  T(s, '↓', { x: M, y: 3.3, w: 1, h: 0.6, fontSize: 28, color: C.accent3 });
  T(s, rub(D.ru_last), { x: M, y: 3.95, w: 3.6, h: 0.95, fontSize: 54, bold: true, color: C.accent1 });
  T(s, 'декабрь 2025', { x: M, y: 4.9, w: 3.6, h: 0.35, fontSize: 15, color: C.accent6 });
  T(s, `Пик — ${rub(D.russia[peak])} в ${['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'][+D.months[peak].slice(5) - 1]} ${D.months[peak].slice(0, 4)}`,
    { x: M, y: 5.6, w: 3.6, h: 0.6, fontSize: 15 });
  s.addChart(pres.charts.LINE, [{ name: 'Россия', labels: monthLabels, values: D.russia }], {
    x: 4.55, y: 1.85, w: W - M - 4.55, h: 4.95, ...CH, title: 'Цена кастрюли в среднем по России, ₽',
    chartColors: [HEX.red], lineSize: 2.5, lineDataSymbol: 'none', catAxisLabelFrequency: 12, catAxisLabelRotate: 0,
    valAxisMinVal: 300, valAxisMaxVal: 600, valAxisMajorUnit: 100, valAxisLabelFormatCode: '#,##0', objectName: 'График цены кастрюли',
  });
  source(s, 'Росстат, средние потребительские цены; рецепт с говядиной и сметаной');
}

// ========== 6. Мясо ==========
{
  const s = slide('Что мы нашли', 'СЛАЙД', 'Дорожает мясо, а не овощи', `Почему подорожало? Главное в кастрюле — мясо: говядина даёт ${D.beef_share}% её цены. И именно говядина подорожала сильнее всего — на ${beef.pct}%. Из ${rise} рублей прибавки ${beef.delta} пришлись на говядину.

Сметана и томатная паста добавили ещё почти 40 рублей. А овощи за четыре года не подорожали: картошка, свёкла и морковь стоят даже чуть меньше, чем в начале 2022-го, а капуста подешевела на ${-cabbage.pct}%. То есть борщ дорожает из-за мяса, а не из-за «борщевого набора».`);
  T(s, `${D.beef_share}%`, { x: M, y: 1.95, w: 4, h: 1.1, fontSize: 66, bold: true, color: C.accent1 });
  T(s, 'цены кастрюли — говядина', { x: M, y: 3.05, w: 4, h: 0.4, fontSize: 17 });
  T(s, `${beef.delta} ₽ из ${rise} ₽`, { x: M, y: 3.85, w: 4, h: 0.7, fontSize: 34, bold: true });
  T(s, 'прибавки за четыре года пришлись на говядину', { x: M, y: 4.55, w: 3.9, h: 0.7, fontSize: 17 });
  T(s, `Капуста за это время подешевела на\u00a0${-cabbage.pct}%`, { x: M, y: 5.6, w: 4.1, h: 0.7, fontSize: 15, color: C.accent6 });
  s.addChart(pres.charts.BAR, [{ name: 'Изменение, ₽', labels: D.contrib.map(c => c.name), values: D.contrib.map(c => c.delta) }], {
    x: 4.9, y: 1.85, w: W - M - 4.9, h: 4.95, ...CH, barDir: 'bar', title: 'Сколько добавил каждый продукт, ₽: январь 2022 → декабрь 2025', catAxisLabelPos: 'low', valAxisMinVal: -30, valAxisMaxVal: 150,
    chartColors: [HEX.red], invertedColors: [HEX.gray], catAxisOrientation: 'maxMin', barGapWidthPct: 45,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: HEX.ink, dataLabelFontSize: 12, dataLabelFormatCode: '+#,##0;−#,##0;0',
    valAxisHidden: true, valGridLine: { style: 'none' }, objectName: 'Вклад продуктов в рост цены',
  });
  source(s, 'Росстат, средние потребительские цены по России');
}

// ========== 7. Сезонность ==========
{
  const lo = D.months[vegLo], hi = D.months[vegHi];
  const s = slide('Что мы нашли', 'СЛАЙД', 'Овощи дешевле всего осенью', `Но у овощей есть другая особенность — сезонность. На графике — сколько стоят овощи для одной кастрюли: картошка, капуста, свёкла, морковь и лук.

Каждый год картина повторяется: весной и в начале лета овощи дорожают — старый урожай заканчивается, а новый ещё не собран. К сентябрю–октябрю они дешевеют почти вдвое.

Самая низкая цена — ${D.veg[vegLo]} рублей в сентябре 2022 года, самая высокая — ${D.veg[vegHi]} рублей в мае 2025-го: разница почти в три раза. Практический вывод: овощи для борща выгоднее всего покупать осенью.`);
  s.addChart(pres.charts.LINE, [{ name: 'Овощи', labels: monthLabels, values: D.veg }], {
    x: M, y: 1.85, w: 8.1, h: 4.95, ...CH, title: 'Картофель, капуста, свёкла, морковь и лук для одной кастрюли, ₽',
    chartColors: [HEX.red], lineSize: 2.5, lineDataSymbol: 'none', catAxisLabelFrequency: 12, catAxisLabelRotate: 0,
    valAxisMinVal: 0, valAxisMaxVal: 120, valAxisMajorUnit: 20, valAxisLabelFormatCode: '#,##0', objectName: 'График цены овощей',
  });
  const X = 9.15, TW = W - M - X;
  T(s, rub(D.veg[vegLo]), { x: X, y: 1.95, w: TW, h: 0.75, fontSize: 40, bold: true, color: C.accent6 });
  T(s, monthName(lo), { x: X, y: 2.7, w: TW, h: 0.35, fontSize: 15, color: C.accent6 });
  T(s, rub(D.veg[vegHi]), { x: X, y: 3.3, w: TW, h: 0.75, fontSize: 40, bold: true, color: C.accent1 });
  T(s, monthName(hi), { x: X, y: 4.05, w: TW, h: 0.35, fontSize: 15, color: C.accent6 });
  T(s, 'Каждый год овощи дорожают весной и в начале лета, а к сентябрю–октябрю дешевеют почти вдвое', { x: X, y: 4.75, w: TW, h: 1.5, fontSize: 15, lineSpacingMultiple: 1.1 });
  source(s, 'Росстат, средние потребительские цены по России');
}

// ========== 8. География ==========
{
  const dear = D.dear, cheap = D.cheap;
  const s = slide('Что мы нашли', 'СЛАЙД', 'Дороже всего — Дальний Восток', `Теперь география. Самая дешёвая кастрюля в декабре 2025 года — в ${cheap[0].name === 'Элиста' ? 'Элисте' : cheap[0].name}, ${cheap[0].v} рубля, самая дорогая — в Анадыре на Чукотке, ${nf(dear[0].v)} рублей. Разница в ${ratio} раза.

На карте это хорошо видно: европейская часть России светлая, а чем дальше на восток, тем темнее точки. Все десять самых дорогих городов — на Дальнем Востоке: Чукотка, Камчатка, Якутия, Магаданская область. Продукты туда везут издалека, и доставка ложится в цену.

Самые дешёвые — на юге, в сельскохозяйственных регионах: Калмыкия, Дагестан, Чечня, Воронежская область.`);
  frame(s, 'map-russia.png', M, 1.95, 7.95, 7.95 / 2, 'Карта цены кастрюли борща в городах России, декабрь 2025: на востоке точки темнее');
  // легенда
  const ly = 6.25;
  T(s, 'Цена кастрюли, декабрь 2025:', { x: M, y: ly, w: 2.8, h: 0.3, fontSize: 12, color: C.accent6, valign: 'middle' });
  T(s, 'дешевле', { x: M + 2.85, y: ly, w: 0.75, h: 0.3, fontSize: 12, color: C.accent6, valign: 'middle' });
  RAMP.forEach((c, i) => s.addShape(pres.shapes.OVAL, { x: M + 3.65 + i * 0.32, y: ly + 0.04, w: 0.22, h: 0.22, fill: { color: c }, line: { type: 'none' }, objectName: 'Легенда ' + (i + 1) }));
  T(s, 'дороже', { x: M + 3.65 + 6 * 0.32 + 0.05, y: ly, w: 0.8, h: 0.3, fontSize: 12, color: C.accent6, valign: 'middle' });

  const X = 8.95, TW = W - M - X;
  T(s, `в ${ratio} раза`, { x: X, y: 1.9, w: TW, h: 0.7, fontSize: 36, bold: true, color: C.accent1 });
  T(s, 'разница между самым дешёвым и самым дорогим городом', { x: X, y: 2.55, w: TW, h: 0.6, fontSize: 14 });
  const list = (rows, y, head) => {
    label(s, head, { x: X, y, w: TW, h: 0.3 });
    const cell = (t, o = {}) => ({ text: t, options: { fontSize: 13, color: C.text1, margin: [0, 0, 0, 0], valign: 'middle', border: { type: 'none' }, ...o } });
    s.addTable(rows.map(r => [cell(r.name), cell(rub(r.v), { align: 'right', bold: true })]),
      { x: X, y: y + 0.33, w: TW, colW: [TW - 1.0, 1.0], rowH: 0.27, objectName: head });
  };
  list(dear, 3.25, 'Дороже всего');
  list(cheap, 5.03, 'Дешевле всего');
}

// ========== 9. Рецепт ==========
{
  const s = slide('Что мы нашли', 'СЛАЙД', 'Без мяса борщ в 4 раза дешевле', `На сайте можно поменять рецепт, и это сильно меняет цену. Кастрюля на говядине в среднем по России стоит ${V['Говядина']} рублей, на свинине — ${V['Свинина']}, на курице — ${V['Курица']}: курица экономит почти 200 рублей, минус ${Math.round((1 - V['Курица'] / V['Говядина']) * 100)} процентов.

А постный борщ, без мяса и сметаны, стоит всего ${V['Постный']} рублей — в четыре раза дешевле. Это ещё раз показывает: цену борща определяет мясо.`);
  const names = Object.keys(V);
  s.addChart(pres.charts.BAR, [{ name: 'Цена кастрюли', labels: names, values: names.map(n => V[n]) }], {
    x: M, y: 1.85, w: 7.3, h: 4.95, ...CH, barDir: 'col', title: 'Цена кастрюли в среднем по России, декабрь 2025, ₽',
    chartColors: [HEX.red], barGapWidthPct: 60, catAxisLabelFontSize: 14,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: HEX.ink, dataLabelFontSize: 14, dataLabelFormatCode: '#,##0" ₽"',
    valAxisHidden: true, valGridLine: { style: 'none' }, valAxisMinVal: 0, valAxisMaxVal: 620, objectName: 'Цена кастрюли по рецептам',
  });
  const X = 8.45, TW = W - M - X;
  T(s, `−${V['Говядина'] - V['Курица']} ₽`, { x: X, y: 2.0, w: TW, h: 0.85, fontSize: 48, bold: true, color: C.accent1 });
  T(s, `если варить на курице вместо говядины (−${Math.round((1 - V['Курица'] / V['Говядина']) * 100)}%)`, { x: X, y: 2.85, w: TW, h: 0.7, fontSize: 16 });
  T(s, rub(V['Постный']), { x: X, y: 3.95, w: TW, h: 0.85, fontSize: 48, bold: true, color: C.accent6 });
  T(s, 'постный борщ — без мяса и сметаны', { x: X, y: 4.8, w: TW, h: 0.4, fontSize: 16 });
  source(s, 'Росстат, средние потребительские цены по России');
}

// ========== 10. Зарплата ==========
{
  const rows = [...D.pots_high, { name: 'Россия в среднем', pots: D.ru_pots }, ...[...D.pots_low].reverse()];
  const s = slide('Что мы нашли', 'СЛАЙД', 'Дешёвый борщ — не значит доступный', `Цена — это ещё не всё. Важно, сколько кастрюль можно сварить на зарплату. В среднем по России на среднюю зарплату — ${D.ru_pots} кастрюль.

Больше всего — на Ямале: в Новом Уренгое ${D.pots_high[0].pots} кастрюль, в Москве — ${D.moscow.pots}. А меньше всего — на Северном Кавказе: в Назрани и Дербенте около ${D.pots_low[0].pots} кастрюль, в ${potsRatio} раза меньше, чем в Новом Уренгое.

Получается парадокс: на Кавказе борщ один из самых дешёвых в стране, но зарплаты там одни из самых низких, поэтому доступен он хуже всего. А на Чукотке наоборот: самый дорогой борщ, но высокие зарплаты дают ${D.dear[0].pots} кастрюль — столько же, сколько в среднем по России.

И хорошая новость: зарплаты за эти четыре года росли быстрее борща. С 2022 по 2025 год средняя зарплата по России выросла на ${D.wage_growth}%, а средняя за год цена кастрюли — на ${Math.round((PY[PY.length - 1].pot / PY[0].pot - 1) * 100)}%. В 2022 году на среднюю зарплату можно было сварить ${PY[0].pots} кастрюль, а в 2025-м — уже ${PY[PY.length - 1].pots}.`);
  s.addChart(pres.charts.BAR, [{ name: 'Кастрюль', labels: rows.map(r => r.name), values: rows.map(r => r.pots) }], {
    x: M, y: 1.85, w: 7.5, h: 4.95, ...CH, barDir: 'bar', title: 'Кастрюль на среднюю зарплату региона за 2025 год, по ценам декабря 2025',
    chartColors: [HEX.red], catAxisOrientation: 'maxMin', barGapWidthPct: 40, catAxisLabelFontSize: 12,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: HEX.ink, dataLabelFontSize: 12, dataLabelFormatCode: '#,##0',
    valAxisHidden: true, valGridLine: { style: 'none' }, valAxisMinVal: 0, valAxisMaxVal: 360, objectName: 'Кастрюль на зарплату',
  });
  const X = 8.55, TW = W - M - X;
  T(s, `в ${potsRatio} раза`, { x: X, y: 1.95, w: TW, h: 0.8, fontSize: 40, bold: true, color: C.accent1 });
  T(s, 'больше кастрюль на зарплату в Новом Уренгое, чем в Назрани', { x: X, y: 2.75, w: TW, h: 0.7, fontSize: 15 });
  T(s, [
    { text: 'Северный Кавказ', options: { bold: true } },
    { text: ` — один из самых дешёвых регионов для борща (Хасавюрт — ${rub(D.cheap[1].v)}), но зарплаты там одни из самых низких.`, options: { breakLine: true } },
    { text: ' ', options: { fontSize: 8, breakLine: true } },
    { text: 'Зарплаты росли быстрее борща', options: { bold: true } },
    { text: `: в среднем по России на зарплату — ${PY[0].pots} кастрюль в 2022 году и ${PY[PY.length - 1].pots} в 2025-м (по средней цене за год)` },
  ], { x: X, y: 3.7, w: TW, h: 2.6, fontSize: 14, lineSpacingMultiple: 1.1 });
  source(s, 'Зарплаты — Росстат через statbase.ru');
}

// ========== 11. Выводы ==========
{
  const s = slide('Итоги', 'СЛАЙД', 'Что мы узнали', `Итак, что мы узнали.

Первое: за четыре года кастрюля борща подорожала на ${D.ru_growth} процента, и почти весь рост — из-за говядины.

Второе: овощи для борща выгоднее всего покупать осенью — весной они стоят почти вдвое дороже.

Третье: самый дорогой борщ — на Дальнем Востоке, а меньше всего кастрюль на зарплату — на Северном Кавказе.

Карту можно открыть по QR-коду и найти свой город. Спасибо за внимание! Готовы ответить на вопросы.`);
  const items = [
    `За четыре года кастрюля подорожала на ${D.ru_growth}% — почти целиком из-за говядины`,
    'Овощи для борща выгоднее всего покупать осенью: весной они стоят почти вдвое дороже',
    'Самый дорогой борщ — на Дальнем Востоке, а меньше всего кастрюль на зарплату — на Северном Кавказе',
  ];
  items.forEach((t, i) => {
    const y = 2.0 + i * 1.35;
    num(s, i + 1, M, y + 0.05);
    T(s, t, { x: M + 0.75, y, w: 7.0, h: 1.15, fontSize: 19, lineSpacingMultiple: 1.1 });
  });
  const X = 9.3, Q = 2.6;
  card(s, X - 0.35, 1.95, Q + 0.7, 4.55, { name: 'QR-код' });
  s.addImage({ path: IMG('qr.png'), x: X, y: 2.3, w: Q, h: Q, altText: 'QR-код со ссылкой на карту ' + URL });
  T(s, 'Откройте карту\nи найдите свой город', { x: X - 0.2, y: 5.05, w: Q + 0.4, h: 0.7, fontSize: 15, bold: true, align: 'center' });
  T(s, URL_SHORT, { x: X - 0.2, y: 5.8, w: Q + 0.4, h: 0.35, fontSize: 14, color: C.accent1, align: 'center', hyperlink: { url: URL } });
  T(s, 'Спасибо!', { x: M, y: 6.0, w: 6, h: 0.7, fontFace: '+mj-lt', fontSize: 30, color: C.accent1 });
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  const text = ['«Сколько стоит борщ» — текст выступления', AUTHORS.join(', '), '']
    .concat(SPEECH.map((x, i) => `Слайд ${i + 1}. ${x.title}\n\n${x.notes}\n`)).join('\n');
  fs.writeFileSync(path.join(__dirname, 'skolko-stoit-borsch-speech.txt'), text);
  const words = SPEECH.map(x => x.notes).join(' ').split(/\s+/).length;
  console.log('ok', OUT, 'слов в речи:', words, '≈', Math.round(words / 130), 'мин');
})();
