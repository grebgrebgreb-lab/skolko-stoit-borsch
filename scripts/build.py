"""Собирает web/data/borsch.json: точки городов, цены продуктов по месяцам (с подстановкой
цены региона, если в городе её нет), средняя зарплата региона по годам 2022–2025."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
from geocode import points, clean_region, FED  # noqa: E402

D = json.load(open(os.path.join(ROOT, 'data', 'prices.json')))
GEO = json.load(open(os.path.join(ROOT, 'data', 'geo.json')))
# Росстат, среднемесячная номинальная начисленная зарплата по регионам, через statbase.ru: {год: {ISO: {name, v}}}
WAGE = json.load(open(os.path.join(ROOT, 'raw', 'wages_statbase_2022-2025.json')))
YEARS = ['2022', '2023', '2024', '2025']
ITEMS, MONTHS, PR = D['items'], D['months'], D['prices']


def key(n):
    n = n.lower().replace('ё', 'е')
    n = re.sub(r'\(.*?\)', ' ', n)
    n = re.sub(r'столица российской федерации|город федерального значения|город|г\.|республика|область|край|автономный округ|автономная|ао\b|-|–|—', ' ', n)
    n = re.sub(r'\b(югра|кузбасс|чувашия|алания|якутия)\b', ' ', n)
    return ' '.join(sorted(n.split()))


wage_by_key = {key(v['name']): [WAGE[y][iso]['v'] for y in YEARS]
               for iso, v in WAGE['2025'].items() if iso != 'RU'}
ALIAS = {key('Ханты-Мансийский автономный округ - Югра (Тюменская область)'): key('Ханты-Мансийский АО'),
         key('Ямало-Ненецкий автономный округ (Тюменская область)'): key('Ямало-Ненецкий АО'),
         key('Ненецкий автономный округ (Архангельская область)'): key('Ненецкий автономный округ'),
         key('Чувашская Республика - Чувашия'): key('Чувашская Республика'),
         key('Кемеровская область - Кузбасс'): key('Кемеровская область-Кузбасс')}

regions, missing_wage = {}, []
for c, p in D['places'].items():
    if p['kind'] != 'region':
        continue
    k = key(p['name']); k = ALIAS.get(k, k)
    w = wage_by_key.get(k)
    if w is None:
        missing_wage.append(p['name'])
    regions[c] = {'name': FED.get(p['name'], clean_region(p['name'])), 'wage': w}
print('регионы без зарплаты:', missing_wage, file=sys.stderr)


def filled(code, region_code):
    """Цены города; дыры закрываем ценой региона, затем России. Считаем, сколько подставили."""
    own, reg, ru = PR[str(code)], PR.get(str(region_code), {}), PR['643']
    out, sub = {}, 0
    for k in ITEMS:
        row = []
        for i in range(len(MONTHS)):
            v = own[k][i]
            if v is None:
                v = (reg.get(k) or [None] * len(MONTHS))[i]
                if v is None:
                    v = ru[k][i]
                sub += 1
            row.append(v)
        out[k] = row
    return out, sub


cities, subs = [], 0
for c, name, region in points(D['places']):
    g = GEO.get(str(c))
    if not g:
        print('нет координат:', name, file=sys.stderr); continue
    prices, s = filled(c, region[0]); subs += s
    cities.append({'id': c, 'name': name, 'r': str(region[0]), 'lat': g['lat'], 'lon': g['lon'], 'p': prices})
ru, _ = filled(643, 643)
out = {'months': MONTHS, 'items': ITEMS, 'regions': regions, 'cities': cities, 'russia': ru,
       'wageYears': [int(y) for y in YEARS], 'wageRussia': [WAGE[y]['RU']['v'] for y in YEARS]}
os.makedirs(os.path.join(ROOT, 'web', 'data'), exist_ok=True)
json.dump(out, open(os.path.join(ROOT, 'web', 'data', 'borsch.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
total = len(cities) * len(ITEMS) * len(MONTHS)
print(f'городов {len(cities)}, подставлено цен {subs} из {total} ({subs / total * 100:.1f}%)', file=sys.stderr)
