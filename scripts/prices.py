"""Цены Росстата на продукты для борща: по месяцам 2022–2025, по регионам и городам.

Источник: «Средние потребительские цены (тарифы) на товары и услуги по РФ, федеральным
округам, субъектам РФ и обследуемым городам» (rosstat.gov.ru/statistics/price),
файлы sred_potreb_cen_12-2024.xlsx (2022–2024) и sred_potreb_cen_2025.xlsx (2025),
взяты из копии web.archive.org — сайт Росстата недоступен из-за рубежа.
Пишет data/prices.json.
"""
import json, os, re, sys
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'raw')
FILES = ['sred_potreb_cen_12-2024.xlsx', 'sred_potreb_cen_2025.xlsx']

# ключ продукта -> начало названия столбца у Росстата
ITEMS = {
    'beef': 'Говядина (кроме бескостного мяса)',
    'pork': 'Свинина (кроме бескостного мяса)',
    'chicken': 'Куры охлажденные и мороженые',
    'potato': 'Картофель',
    'cabbage': 'Капуста белокочанная свежая',
    'beet': 'Свёкла столовая',
    'carrot': 'Морковь',
    'onion': 'Лук репчатый',
    'tomato': 'Консервы томатные',
    'garlic': 'Чеснок',
    'greens': 'Зелень свежая',
    'sourcream': 'Сметана',
    'bread': 'Хлеб из ржаной муки',
}


# автономные округа Росстат пишет внутри «своих» областей, у них коды не круглые
AO = {11100000000, 71100000000, 71140000000}
PARTS = {11001000000, 71001000000}


def norm(s):
    return re.sub(r'\s+', ' ', str(s or '')).strip().replace('ё', 'е').replace('Ё', 'Е').lower()


def num(v):
    return round(float(v), 2) if isinstance(v, (int, float)) else None


places = {}   # код -> {name, kind, region}
series = {}   # код -> {item -> {месяц -> цена}}
months = []
for fn in FILES:
    wb = openpyxl.load_workbook(os.path.join(RAW, fn), read_only=True)
    for ws in wb.worksheets[1:]:
        m = re.match(r'(\d\d)\((\d{4})\)', ws.title)
        if not m:
            continue
        month = f'{m.group(2)}-{m.group(1)}'
        rows = list(ws.iter_rows(values_only=True))
        hi = next(i for i, r in enumerate(rows) if any(norm(c).startswith('картофель') for c in r))
        hdr = [norm(c) for c in rows[hi]]
        col = {}
        for k, title in ITEMS.items():
            cands = [i for i, h in enumerate(hdr) if h.startswith(norm(title))]
            if not cands:
                sys.exit(f'{fn} {ws.title}: нет столбца «{title}»')
            col[k] = cands[0]
        if month not in months:
            months.append(month)
        region = None
        for r in rows[hi + 1:]:
            code, name = r[0], r[1]
            if not isinstance(code, (int, float)) or not name:
                continue
            code = int(code)
            if code < 1000:            # Россия и федеральные округа
                kind = 'country' if code == 643 else 'fo'
            elif code % 1000000000 == 0 or code in AO:   # субъект РФ: код вида 14000000000
                kind = 'region'
            elif code in PARTS:            # «Архангельская область кроме НАО» и т. п. — пропускаем
                continue
            else:
                kind = 'city'
            if kind == 'region':
                region = code
            p = places.setdefault(code, {'name': str(name).strip(), 'kind': kind})
            if kind == 'city':
                p['region'] = region
            s = series.setdefault(code, {})
            for k, c in col.items():
                v = num(r[c]) if c < len(r) else None
                if v is not None:
                    s.setdefault(k, {})[month] = v
    print(fn, 'ok', len(months), 'месяцев', file=sys.stderr)

months.sort()
out = {'months': months, 'items': list(ITEMS), 'itemNames': ITEMS, 'places': {}, 'prices': {}}
for code, p in places.items():
    out['places'][code] = p
    out['prices'][code] = {k: [series[code].get(k, {}).get(mo) for mo in months] for k in ITEMS}
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
json.dump(out, open(os.path.join(ROOT, 'data', 'prices.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
kinds = {}
for p in places.values():
    kinds[p['kind']] = kinds.get(p['kind'], 0) + 1
print('места:', kinds, '| месяцы:', months[0], '…', months[-1], len(months))
