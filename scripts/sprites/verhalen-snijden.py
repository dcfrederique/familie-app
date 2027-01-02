"""Knipt de bladen met prenten (prototypes/verhalen/bron/verhaal-45.png) in losse prenten van 768 x 480 in public/prenten.
Gebruik: python3 scripts/sprites/verhalen-snijden.py [verhaal-45 ...]   Nodig: Pillow en numpy."""
import glob, json, os, sys
import numpy as np
from PIL import Image

BRON = 'prototypes/verhalen/bron'


def goten(wit, lengte):
    """Zoekt de vier witte banen (rand, twee goten, rand) en geeft de drie vakken ertussen."""
    def baan(midden):
        m = int(midden); ver = lengte // 14
        k = [i for i in range(max(0, m - ver), min(lengte, m + ver)) if wit[i] > 0.9]
        if not k: return None
        dicht = min(k, key=lambda i: abs(i - m)); a = b = dicht
        while a - 1 >= 0 and wit[a - 1] > 0.9: a -= 1
        while b + 1 < lengte and wit[b + 1] > 0.9: b += 1
        return a, b + 1
    g1, g2 = baan(lengte / 3), baan(2 * lengte / 3)
    if not g1 or not g2: return None
    a = 0
    while wit[a] > 0.9: a += 1
    b = lengte
    while wit[b - 1] > 0.9: b -= 1
    return [(a, g1[0]), (g1[1], g2[0]), (g2[1], b)]


verhalen = {}
for f in glob.glob('src/data/verhalen/*.json'):
    v = json.load(open(f)); verhalen[v['nr']] = f, len(v['bladzijden'])
namen = sys.argv[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(f'{BRON}/verhaal-*.png'))]
for naam in namen:
    im = Image.open(f'{BRON}/{naam}.png').convert('RGB'); b, h = im.size
    wit = (np.asarray(im).min(axis=2) > 235)
    kol, rij = goten(wit.mean(axis=0), b), goten(wit.mean(axis=1), h)
    if not kol or not rij: print(naam, 'GEEN GOTEN GEVONDEN'); continue
    vakken = [(x0, y0, x1, y1) for y0, y1 in rij for x0, x1 in kol]; i = 0
    for nr in map(int, naam.split('-')[1:]):
        bestand, aantal = verhalen[nr]; stam = os.path.basename(bestand)[3:-5]
        for blz in range(1, aantal + 1):
            x0, y0, x1, y1 = vakken[i]; i += 1
            x0 += 4; y0 += 4; x1 -= 4; y1 -= 4; w, k = x1 - x0, y1 - y0
            if w / k > 1.6: s = w - k * 1.6; x0 += s / 2; x1 -= s / 2
            else: s = k - w / 1.6; y0 += s / 2; y1 -= s / 2
            im.crop((round(x0), round(y0), round(x1), round(y1))).resize((768, 480), Image.LANCZOS).save(f'public/prenten/{stam}-{blz}.webp', quality=86, method=6)
    print(naam, im.size, kol, rij)
