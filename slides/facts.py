"""Цифры для презентации — из того же web/data/borsch.json, что и сайт, с рецептом сайта по умолчанию
(говядина, сметана, без хлеба). Пишет slides/data.json и печатает сводку."""
import json, os, statistics as st

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, 'web', 'data', 'borsch.json')))
M = D['months']
RECIPE = {'beef': .5, 'potato': .4, 'cabbage': .3, 'beet': .3, 'carrot': .15, 'onion': .15, 'tomato': .1,
          'garlic': .02, 'greens': .03, 'sourcream': .2}
VEG = ['potato', 'cabbage', 'beet', 'carrot', 'onion']
NAMES = {'beef': 'Говядина', 'pork': 'Свинина', 'chicken': 'Курица', 'potato': 'Картофель', 'cabbage': 'Капуста',
         'beet': 'Свёкла', 'carrot': 'Морковь', 'onion': 'Лук', 'tomato': 'Томатная паста', 'garlic': 'Чеснок',
         'greens': 'Зелень', 'sourcream': 'Сметана', 'bread': 'Хлеб'}


def cost(p, m, r=RECIPE):
    return sum(p[k][m] * w for k, w in r.items())


L = len(M) - 1
ru = D['russia']
series = [round(cost(ru, i)) for i in range(len(M))]
out = {'months': M, 'russia': series}
out['ru_first'], out['ru_last'] = series[0], series[L]
out['ru_growth'] = round((series[L] / series[0] - 1) * 100)

# вклад продуктов в рост
contrib = []
for k, w in RECIPE.items():
    a, b = ru[k][0] * w, ru[k][L] * w
    contrib.append({'k': k, 'name': NAMES[k], 'from': round(a), 'to': round(b), 'delta': round(b - a),
                    'pct': round((ru[k][L] / ru[k][0] - 1) * 100)})
contrib.sort(key=lambda x: -x['delta'])
out['contrib'] = contrib
out['beef_share'] = round(ru['beef'][L] * .5 / cost(ru, L) * 100)

# овощной «борщевой набор» по месяцам
veg = [round(sum(ru[k][i] * RECIPE[k] for k in VEG)) for i in range(len(M))]
out['veg'] = veg
out['veg_peak'] = max(range(len(M)), key=lambda i: veg[i])
out['veg_low'] = min(range(len(M)), key=lambda i: veg[i])
# по годам: самый дорогой и самый дешёвый месяц
out['veg_by_year'] = {}
for y in ('2022', '2023', '2024', '2025'):
    idx = [i for i, m in enumerate(M) if m.startswith(y)]
    hi, lo = max(idx, key=lambda i: veg[i]), min(idx, key=lambda i: veg[i])
    out['veg_by_year'][y] = {'hi': M[hi], 'hiv': veg[hi], 'lo': M[lo], 'lov': veg[lo]}

# варианты рецепта, Россия, декабрь 2025
base = {k: w for k, w in RECIPE.items() if k != 'beef'}
out['variants'] = {
    'Говядина': round(cost(ru, L)),
    'Свинина': round(cost(ru, L, {**base, 'pork': .5})),
    'Курица': round(cost(ru, L, {**base, 'chicken': .6})),
    'Постный': round(cost(ru, L, {k: w for k, w in base.items() if k != 'sourcream'})),
}

# города, декабрь 2025
reg = D['regions']
rows = []
for c in D['cities']:
    v = cost(c['p'], L)
    w = reg[c['r']]['wage'][-1]  # зарплата 2025 года — к ценам декабря 2025
    rows.append({'name': c['name'], 'region': reg[c['r']]['name'], 'v': round(v), 'v0': round(cost(c['p'], 0)),
                 'pots': round(w / v) if w else None, 'wage': w})
rows.sort(key=lambda r: r['v'])
vals = [r['v'] for r in rows]
out['n_cities'] = len(rows)
out['cheap'], out['dear'] = rows[:5], rows[-5:][::-1]
out['median'] = round(st.median(vals))
out['ratio'] = round(rows[-1]['v'] / rows[0]['v'], 1)
out['above_700'] = sum(v > 700 for v in vals)
p = sorted([r for r in rows if r['pots']], key=lambda r: r['pots'])
out['pots_low'], out['pots_high'] = p[:5], p[-5:][::-1]
out['ru_pots'] = round(D['wageRussia'][-1] / cost(ru, L))
# кастрюль на среднюю зарплату по России по годам: средняя зарплата года / средняя цена кастрюли за год
out['pots_years'] = []
for yi, y in enumerate(D['wageYears']):
    idx = [i for i, m in enumerate(M) if m.startswith(str(y))]
    avg = sum(cost(ru, i) for i in idx) / len(idx)
    out['pots_years'].append({'year': y, 'wage': D['wageRussia'][yi], 'pot': round(avg), 'pots': round(D['wageRussia'][yi] / avg)})
out['wage_growth'] = round((D['wageRussia'][-1] / D['wageRussia'][0] - 1) * 100)
msk = next(r for r in rows if r['name'] == 'Москва')
out['moscow'] = msk
for r in rows:
    r['growth'] = round((r['v'] / r['v0'] - 1) * 100)
g = sorted(rows, key=lambda r: r['growth'])
out['growth_low'], out['growth_high'] = g[:5], g[-5:][::-1]
out['far_east_top10'] = sum(1 for r in rows[-10:] if r['region'] in (
    'Чукотский автономный округ', 'Камчатский край', 'Республика Саха', 'Магаданская область',
    'Сахалинская область', 'Хабаровский край'))

json.dump(out, open(os.path.join(ROOT, 'slides', 'data.json'), 'w'), ensure_ascii=False, indent=1)
summary = {k: v for k, v in out.items() if k not in ('months', 'russia', 'veg')}
print(json.dumps(summary, ensure_ascii=False, indent=1))
print('russia', series)
print('veg', veg)
