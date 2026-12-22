"""Вышивка крестиком: полоса из ромбов (как на рушниках) — SVG для бордюров сайта и слайдов."""
import os
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'web')
RED = '#b3261e'
def motif():
    H, W = 11, 16                      # клетки: ромб 11×11 + 5 клеток «ёлочки» между ромбами
    cells = set(); c = 5
    for y in range(H):
        for x in range(11):
            d = abs(x - c) + abs(y - c)
            if d == 5 or d <= 1 or (d == 3 and (x == c or y == c)): cells.add((x, y))
    for y in (3, 5, 7): cells.add((13, y))   # точки-«зёрна» между ромбами
    cells |= {(12, 5), (14, 5)}
    return W, H, cells
def svg(name, s=6, pad=1):
    W, H, cells = motif(); w, h = W * s, (H + 2 * pad) * s
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">',
           f'<g stroke="{RED}" stroke-width="{s*0.28:.2f}" stroke-linecap="round">']
    for x, y in sorted(cells):
        x0, y0, m = x * s, (y + pad) * s, s * 0.18
        out.append(f'<path d="M{x0+m:.1f} {y0+m:.1f}L{x0+s-m:.1f} {y0+s-m:.1f}M{x0+s-m:.1f} {y0+m:.1f}L{x0+m:.1f} {y0+s-m:.1f}"/>')
    out.append('</g></svg>')
    open(os.path.join(D, name), 'w').write(''.join(out))
svg('ornament.svg', 6)
svg('ornament-big.svg', 14)
print('ok')
