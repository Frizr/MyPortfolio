# Paints the sewn panels laid out by build.py: colour, relief and roughness, in millimetres.
#   python paint.py <work folder> <materials folder>
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

WORK, OUT = sys.argv[1:3]
plan = json.load(open(WORK + '/panels.json'))
N, SCALE = plan['size'], plan['scale']
rng = np.random.default_rng(47)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def field(cells):
    """Smooth noise over the whole sheet, 0..1."""
    small = Image.fromarray((rng.random((cells, cells)) * 255).astype('uint8'))
    return np.asarray(small.resize((N, N), Image.BICUBIC), 'float32') / 255


def cloud(*cells):
    out = sum(field(c) * .5 ** i for i, c in enumerate(cells))
    return (out - out.mean()) / (out.std() * 5) + .5


# Leather grain: cells of a jittered grid, seen as the distance to the nearest border.
def grain(cells):
    y, x = np.mgrid[0:N, 0:N].astype('float32') * cells / N
    jx, jy = rng.random((cells, cells), 'float32'), rng.random((cells, cells), 'float32')
    a = np.full((N, N), 9, 'float32')
    b = a.copy()
    ix, iy = x.astype(int), y.astype(int)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx, cy = (ix + dx) % cells, (iy + dy) % cells
            d = np.hypot(ix + dx + jx[cy, cx] - x, iy + dy + jy[cy, cx] - y)
            b = np.where(d < a, a, np.minimum(b, d))
            a = np.minimum(a, d)
    return np.clip(b - a, 0, .5) * 2


hide, crackle = grain(430), grain(72)
broad, mid, fine = cloud(5, 11, 23), cloud(31, 63, 127), cloud(255, 511)
ao = np.asarray(Image.open(WORK + '/ao.png').convert('L'), 'float32') / 255
color = np.zeros((N, N, 3), 'float32')
height = np.zeros((N, N), 'float32')  # millimetres
rough = np.full((N, N), .8, 'float32')
hexa = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'float32')
font = lambda file, size: ImageFont.truetype('C:/Windows/Fonts/' + file, int(size))

for p in plan['panels']:
    px, py, w, h = p['px']
    pad = 4
    box = np.s_[max(0, py - pad):py + h + pad, max(0, px - pad):px + w + pad]
    yy, xx = np.mgrid[box[0], box[1]].astype('float32')
    mm = 1000 / (SCALE * p['k'])
    u, v = np.clip(xx - px, 0, w) * mm, np.clip(yy - py, 0, h) * mm  # from the top left corner
    W, H = p['w'] * 1000, p['h'] * 1000
    edge = np.minimum(np.minimum(u, W - u), np.minimum(v, H - v))
    along = np.where(np.minimum(v, H - v) < np.minimum(u, W - u), u, v)
    g, c, b, m, f = (a[box] for a in (hide, crackle, broad, mid, fine))
    ones = np.ones_like(u)
    style = p['style']
    face = p['side'] in ('front', 'top')
    if p['side'] == 'cord':
        tone = {'piping': '#3a2320', 'cordred': '#a01f22', 'cordblack': '#15161b'}[style]
        color[box] = hexa(tone) * (.8 + .4 * m[..., None])
        rough[box] = .5 + .25 * f
        height[box] = .25 * np.sin(u * 1.6 + v * .9)
        continue
    if style in ('leather', 'patched'):
        # Dark hide: brown where hands and knees polished it, pale where it cracked.
        base = hexa('#231f22') * ones[..., None] * (.72 + .62 * b[..., None])
        patch = np.zeros_like(u)
        if style == 'patched' and face:
            # One panel was replaced with whatever leather was left.
            patch = smooth(W * .60 - .6, W * .60 + .6, u)
            base = base * (1 - patch[..., None]) + hexa('#7d3016') * (.62 + .75 * b[..., None]) * patch[..., None]
        worn = smooth(26, 2, edge + 34 * (m - .5)) * .8
        if p['side'] == 'top':
            sit = np.exp(-((u / W - .5) / .3) ** 2 - ((v / H - .5) / .3) ** 2)
            worn = np.maximum(worn, sit * smooth(.38, .72, b * .5 + m * .5) * .75)
        base = base * (1 - .55 * worn[..., None]) + hexa('#5b3a2b') * .55 * worn[..., None]
        crack = smooth(.13, .02, c) * smooth(.46, .7, m * .5 + worn * .55)
        base = base * (1 - .5 * crack[..., None]) + hexa('#8a7462') * .5 * crack[..., None]
        base *= (.86 + .2 * g)[..., None]
        relief = .16 * smooth(0, .5, g) - .4 * crack + .35 * (m - .5)
        gloss = .47 + .2 * (b - .5) - .13 * worn + .28 * crack + .08 * (f - .5)
        # Creases run away from every seam.
        relief += .55 * np.sin(along * .33 + 7 * m + 3 * b) * smooth(42, 4, edge) * smooth(0, 5, edge)
        thread, double = '#7c4a30', face
        if patch.any():
            line = np.abs(u - W * .60)
            relief -= 1.4 * np.exp(-(line / 1.5) ** 2)
            on = (np.abs(line - 6) < .9) & ((v % 9) < 6)
            base[on] = hexa('#c79a5b')
            relief += .55 * on - .5 * np.exp(-((line - 6) / 1.8) ** 2)
    elif style == 'mesh':
        # Spacer mesh in the middle, hide on the bolsters.
        base = hexa('#17191f') * (.75 + .5 * b[..., None])
        centre = smooth(.31, .33, u / W) * smooth(.69, .67, u / W) if face else 0 * u
        hx, hy = u / 9, v / 7.8
        hole = np.hypot((hx + .5 * (np.floor(hy) % 2)) % 1 - .5, hy % 1 - .5)
        holes = smooth(.36, .24, hole) * centre
        base = base * (1 - centre[..., None]) + hexa('#23262d') * centre[..., None]
        base *= (1 - .75 * holes)[..., None]
        relief = .14 * g * (1 - centre) - .7 * holes
        gloss = .5 + .3 * centre + .1 * (f - .5)
        thread, double = '#c02a2c', False
        for x in (.32, .68):
            if face:
                d = np.abs(u - W * x)
                relief -= 1.3 * np.exp(-(d / 1.6) ** 2)
                base[(np.abs(d - 5) < .9) & ((v % 8) < 5.4)] = hexa(thread)
    else:
        # Woven cloth: warp over weft.
        pitch = {'kuro': 6, 'roll': 6.4, 'throw': 7.5}[style]
        a, d = u / pitch, v / pitch
        over = (np.floor(a) + np.floor(d)) % 2
        weave = np.where(over, np.sin(np.pi * (a % 1)), np.sin(np.pi * (d % 1)))
        relief = {'kuro': .16, 'roll': .3, 'throw': .75}[style] * weave + .3 * (m - .5)
        gloss = .86 + .1 * (f - .5)
        thread, double = '#101217', False
        if style == 'kuro':
            base = hexa('#17191f') * ones[..., None]
            if p['side'] == 'front':
                K = 3
                art = Image.new('RGB', (w * K, h * K), '#c9a417')
                q = ImageDraw.Draw(art)
                s = h * K / 360
                q.rectangle((0, 0, w * K, 44 * s), fill='#121419')
                q.rectangle((0, 300 * s, w * K, h * K), fill='#121419')
                for i in range(14):
                    x = (-30 + i * 44) * s
                    q.polygon([(x, 340 * s), (x + 20 * s, 316 * s), (x + 42 * s, 316 * s), (x + 22 * s, 340 * s)], fill='#c9a417')
                q.text((250 * s, 158 * s), 'KURO', font=font('ariblk.ttf', 104 * s), fill='#121419', anchor='mm')
                q.text((250 * s, 246 * s), 'TRANSIT LOST PROPERTY 04', font=font('consolab.ttf', 21 * s), anchor='mm', fill='#121419')
                q.text((250 * s, 24 * s), 'LINE 9  /  SECTOR 047', font=font('consolab.ttf', 21 * s), anchor='mm', fill='#c9a417')
                art = np.asarray(art.resize((w, h), Image.LANCZOS), 'float32') / 255
                pic = art[np.clip((yy - py).astype(int), 0, h - 1), np.clip((xx - px).astype(int), 0, w - 1)]
                # Screen print breaks on the raised threads and washes out where a head rests.
                hold = smooth(.2, .46, m * .7 + b * .55 - .14 * weave)
                base = pic * hold[..., None] + hexa('#2a2a2a') * (1 - hold[..., None])
                gloss = gloss - .22 * hold
            base = base * (.7 + .5 * b[..., None])
        elif style == 'roll':
            base = hexa('#9c3c12') * (.55 + .8 * b[..., None])
            faded = smooth(.5, .8, m)[..., None]
            base = base * (1 - .3 * faded) + hexa('#c98d5c') * .3 * faded
            gloss = gloss - .25
        else:
            t = v / H
            base = hexa('#6a8c92') * ones[..., None]
            for at, size, tone in ((.07, .012, '#c8562a'), (.1, .03, '#8f2f1e'), (.14, .008, '#c9b48a'), (.86, .03, '#8f2f1e'), (.9, .012, '#c8562a'), (.93, .008, '#c9b48a'),
                                   (.5, .05, '#141c20'), (.42, .006, '#3f8f92'), (.58, .006, '#3f8f92')):
                base[np.abs(t - at) < size] = hexa(tone)
            base[(np.abs(t - .5) < .05) & (np.abs((u % 48) - 24) / 24 + np.abs(t - .5) / .05 < .8)] = hexa('#c8562a')
            base = base * (.65 + .55 * b[..., None])
        base = base * (.8 + .32 * weave[..., None])
    if style != 'throw':
        # Every seam: the panel dives under, thread sits in its own groove.
        relief -= 1.6 * np.exp(-(edge / 2.6) ** 2)
        for off in ((7, 12.5) if double else (7,)):
            on = (np.abs(edge - off) < .95) & ((along % 8) < 5.6)
            relief += .7 * on - .55 * np.exp(-((edge - off) / 1.7) ** 2)
            base[on] = hexa(thread) * .9
        # Quilting lines hold the padding down.
        for k in p['channels']:
            d = np.abs(v - H * (1 - k))
            relief += .6 * np.sin(u * .42 + 9 * m) * np.exp(-((d - 12) / 11) ** 2) - 1.9 * np.exp(-(d / 3.2) ** 2)
            base[(d < .9) & ((u % 8) < 5.6)] = hexa(thread)
    dirt = smooth(.56, .8, b * .6 + m * .4)
    color[box], height[box], rough[box] = base * (1 - .3 * dirt[..., None]), relief, gloss + .12 * dirt

# Grime settles where the shadow map says air does not move.
shade = np.asarray(Image.fromarray((ao * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)), 'float32') / 255
shade = np.where(shade < .02, 1, shade)
color *= (.34 + .66 * smooth(0, .95, shade))[..., None]
rough = np.clip(rough + .16 * (1 - shade), .16, 1)
step = 1000 / SCALE
dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * step)
dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * step)
normal = np.dstack([-dx, dy, np.ones_like(dx)])
normal /= np.linalg.norm(normal, axis=2, keepdims=True)


def save(a, name, quality, size=N):
    picture = Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8'))
    picture.resize((size, size), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=quality, method=6)


save(color, 'sofa_diff', 84)
save(normal * .5 + .5, 'sofa_nor_gl', 82)
save(np.dstack([shade, rough, np.zeros_like(rough)]), 'sofa_rough', 78, N // 2)
