"""Светлая подложка в цветах сайта: льняной белый, бледно-красная вода, подписи по-русски."""
import json, os, sys
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'web', 'basemap')
s = json.load(open(os.path.join(D, 'positron.json')))
LAND, WATER, LINE, INK = '#fbf8f3', '#eee1db', '#d9bfb8', '#6e2a24'
# Подпись: русское имя, иначе английское, иначе местное (в России местное и есть русское).
LABEL = ['coalesce', ['get', 'name:ru'], ['get', 'name_ru'], ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']]
keep = []
for l in s['layers']:
    t, p, lay = l['type'], l.setdefault('paint', {}), l.get('layout', {})
    if l['id'] == 'background': p['background-color'] = LAND
    elif l['id'] in ('water', 'water_shadow'): p['fill-color'] = WATER; p.pop('fill-translate', None)
    elif l['id'] == 'waterway': p['line-color'] = WATER
    elif t == 'fill' and l['id'] in ('landcover', 'park_national_park', 'park_nature_reserve', 'landuse_residential', 'landuse'): p['fill-color'] = '#f6f0e9'; p['fill-opacity'] = 0.6
    elif t == 'fill' and l['id'].startswith('building'): p['fill-color'] = '#f1e8e0'
    elif t == 'line' and 'boundary' in l['id']: p['line-color'] = LINE
    elif t == 'line': p['line-color'] = '#efe6df' if 'case' not in l['id'] else '#e7dcd4'
    if t == 'symbol':
        if 'text-field' in lay: lay['text-field'] = LABEL
        p['text-color'] = INK; p['text-halo-color'] = LAND; p['text-halo-width'] = 1.4
        if any(k in l['id'] for k in ('poi', 'housenumber', 'road', 'waterway_label', 'roadname')): continue
    keep.append(l)
s['layers'] = keep
json.dump(s, open(os.path.join(D, 'style.json'), 'w'), ensure_ascii=False)
print(len(keep), 'layers')
