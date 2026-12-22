"""Координаты городов из таблиц Росстата через Nominatim (OpenStreetMap), с кэшем в data/geo.json.
Не чаще 1 запроса в секунду — по правилам Nominatim."""
import json, os, re, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'data', 'geo.json')
AO = {11100000000, 71100000000, 71140000000}
PARTS = {11001000000, 71001000000}
FED = {'Город Москва столица Российской Федерации город федерального значения': 'Москва',
       'Город Санкт-Петербург город федерального значения': 'Санкт-Петербург',
       'Город федерального значения Севастополь': 'Севастополь'}


def clean_region(n):
    n = re.sub(r'\s*\(.*?\)', '', n)
    n = re.sub(r' - (Чувашия|Кузбасс|Югра|Алания)$', '', n)
    return n.strip()


def region_of(c):
    """Регион по коду ОКАТО (11 цифр): первые две цифры — субъект.
    Автономные округа внутри областей: 111.. — Ненецкий, 7116./7117. — Ямало-Ненецкий, прочие 711.. — Ханты-Мансийский."""
    s = str(c).zfill(11)
    if s.startswith('111'):
        return 11100000000
    if s.startswith(('7116', '7117')):
        return 71140000000
    if s.startswith('711'):
        return 71100000000
    return c // 1000000000 * 1000000000


def points(places):
    """Точки карты: все города + три города федерального значения. Возвращает (код, имя, (код региона, имя региона))."""
    out = []
    for code, p in places.items():
        c = int(code)
        if c < 1000 or c in PARTS:
            continue
        if c % 1000000000 == 0 or c in AO:
            if p['name'] in FED:
                out.append((c, FED[p['name']], (c, p['name'])))
            continue
        r = region_of(c)
        out.append((c, p['name'], (r, places[str(r)]['name'])))
    return out


def query(name, region):
    q = f'{name}, {clean_region(region)}' if region and name not in FED.values() else name
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode(
        {'q': q + ', Россия', 'format': 'jsonv2', 'limit': 5, 'accept-language': 'ru'})
    req = urllib.request.Request(url, headers={'User-Agent': 'borsch-price-map/1.0 (student data visualization project)'})
    res = json.load(urllib.request.urlopen(req, timeout=30))
    good = [r for r in res if r.get('category') in ('place', 'boundary')] or res
    good.sort(key=lambda r: (r.get('addresstype') not in ('city', 'town', 'village', 'hamlet'), -float(r.get('importance') or 0)))
    return (q, good[0]) if good else (q, None)


if __name__ == '__main__':
    places = json.load(open(os.path.join(ROOT, 'data', 'prices.json')))['places']
    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    miss = []
    for c, name, region in points(places):
        if str(c) in cache:
            continue
        q, r = query(name, region[1] if region else '')
        time.sleep(1.1)
        if r is None:
            miss.append(q); continue
        cache[str(c)] = {'name': name, 'q': q, 'lat': round(float(r['lat']), 4), 'lon': round(float(r['lon']), 4),
                         'found': r.get('display_name', '')[:120], 'type': r.get('addresstype')}
        json.dump(cache, open(CACHE, 'w'), ensure_ascii=False, indent=0)
    print('всего', len(cache), '| не найдено:', miss)
