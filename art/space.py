"""Paints the skies of the game: Earth and one sky per sector. Used by the story scenes and behind the action.
Usage: python art/space.py <output folder>"""
import sys, pathlib
import numpy as np
from PIL import Image

W, H = 720, 1280
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
smooth = lambda t: t * t * (3 - 2 * t)
clamp = lambda v, a=0.0, b=1.0: np.clip(v, a, b)
step = lambda a, b, v: smooth(clamp((v - a) / (b - a)))
rgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32) ** 2.2


def noise(x, y, z, seed):
    table = np.random.default_rng(seed).random((64, 64, 64), np.float32)
    xi, yi, zi = (np.floor(v).astype(int) for v in (x, y, z))
    u, v, w = smooth(x - xi), smooth(y - yi), smooth(z - zi)
    at = lambda i, j, k: table[(xi + i) & 63, (yi + j) & 63, (zi + k) & 63]
    mix = lambda a, b, t: a + (b - a) * t
    return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v),
               mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w)


def fbm(x, y, z=0.5, seed=1, octaves=6, ridge=False):
    z = np.broadcast_to(np.float32(z), x.shape) if np.isscalar(z) else z
    total, amp, size = 0, 0.5, 1.0
    for i in range(octaves):
        n = noise(x * size + i * 7.3, y * size + i * 3.1, z * size + i * 5.7, seed + i)
        total = total + amp * (1 - np.abs(n * 2 - 1) if ridge else n)
        amp *= 0.5
        size *= 2.03
    return total / (1 - 0.5 ** octaves)


def stars(img, seed, count=1500, band=None):
    r = np.random.default_rng(seed)
    for i in range(count):
        x, y, m = r.random() * W, r.random() * H, r.random() ** 9
        tint = np.array([[1, .82, .62], [1, .95, .86], [.72, .84, 1], [.9, .95, 1]][r.integers(4)], np.float32)
        rad = 0.55 + m * 1.9
        n = int(rad * 6) + 1
        x0, x1, y0, y1 = max(0, int(x) - n), min(W, int(x) + n + 1), max(0, int(y) - n), min(H, int(y) + n + 1)
        d2 = (X[y0:y1, x0:x1] - x) ** 2 + (Y[y0:y1, x0:x1] - y) ** 2
        glow = np.exp(-d2 / (2 * rad * rad * 0.35)) * (0.25 + m * 5) + (m > .25) * 0.12 * m / (1 + d2 / 5)
        if m > .55:  # a few bright stars get thin rays
            dx, dy = np.abs(X[y0:y1, x0:x1] - x), np.abs(Y[y0:y1, x0:x1] - y)
            glow += m * (np.exp(-dy * 2.5 - dx * .28) + np.exp(-dx * 2.5 - dy * .28))
        img[y0:y1, x0:x1] += glow[..., None] * tint
    return img


def nebula(seed, dark, mid, bright, scale=2.4, amount=1.0, focus=(.5, .45), spread=.62):
    u, v = X / W * scale, Y / W * scale
    a, b = fbm(u, v, .3, seed), fbm(u + 4, v + 9, .6, seed + 20)
    n = fbm(u + 2.1 * a, v + 2.1 * b, .2, seed + 40, 7)
    veins = fbm(u * 1.3 + 1.6 * b, v * 1.3 + 1.6 * a, .8, seed + 60, 7, ridge=True)
    place = np.exp(-(((X / W - focus[0]) / spread) ** 2 + ((Y / H - focus[1]) / spread) ** 2))
    d = step(.36, .78, n) * (.25 + place)
    glow = step(.62, .95, veins) * step(.45, .7, n) * place
    dust = step(.5, .72, fbm(u * 1.7 + a, v * 1.7 + 3, .1, seed + 80))
    img = d[..., None] * (rgb(dark) * (1 - n[..., None]) + rgb(mid) * n[..., None]) * 1.5 * amount
    return img * (1 - .72 * dust[..., None]) + glow[..., None] * rgb(bright) * 1.3 * amount


def planet(sky, cx, cy, r, sun, surface, air, air_size=.05, ring=None):
    """surface(x, y, z, light) gives the colour of the ground. The sun is a direction (x right, y up, z to us)."""
    sun = np.array(sun, np.float32) / np.linalg.norm(sun)
    far = r * (2.4 if ring else 1 + air_size * 7) + 3  # paint only the part of the sky that changes
    part = np.s_[max(0, int(cy - far)):max(0, min(H, int(cy + far))), max(0, int(cx - far)):max(0, min(W, int(cx + far)))]
    img = sky[part]
    if not img.size:
        return sky
    px, py = (X[part] - cx) / r, -(Y[part] - cy) / r
    d = np.sqrt(px * px + py * py)
    inside = d < 1.004
    z = np.sqrt(clamp(1 - d * d))
    light = px * sun[0] + py * sun[1] + z * sun[2]
    cover = clamp((1 - d) * r / 1.6 + .5)[..., None]
    if ring:
        img[:] = ring(img, px, py, front=False)
    if inside.any():
        ground = surface(px, py, z, light)
        haze = (1 - z)[..., None] ** 3 * clamp(light * .9 + .25)[..., None] * rgb(air) * 2.4
        img[:] = img * (1 - cover) + (ground + haze) * cover
    edge_light = clamp((px * sun[0] + py * sun[1]) / np.maximum(d, .001) + .35 + sun[2] * .4) / 1.2
    halo = np.exp(-clamp(d - 1, 0) / air_size) * (d >= 1) * edge_light ** 1.4
    img += (halo * (1 - cover[..., 0]))[..., None] * rgb(air) * 1.3
    if ring:
        img[:] = ring(img, px, py, front=True)
    return sky


def earth(dawn):
    sun = (.35, .9, .12) if dawn else (-.72, .62, -.62)
    def ground(x, y, z, light):
        land = fbm(x * 2.2 + 5, y * 2.2 + 1, z * 2.2, 11, 7)
        rough = fbm(x * 9, y * 9, z * 9, 14, 5)
        isl = step(.50, .535, land)[..., None]
        sea = rgb('#0b2f63') * (.7 + .5 * rough[..., None])
        soil = rgb('#47603a') * (.5 + rough[..., None]) * (1 - step(.45, .7, rough)[..., None]) + rgb('#9a8458') * step(.45, .7, rough)[..., None]
        q = fbm(x * 3 + 2, y * 5, z * 3, 21, 4)
        cloud = step(.52, .74, fbm(x * 3.2 + 2.4 * q, y * 4.6 + 1.5 * q, z * 3.2, 25, 7))[..., None]
        day = step(-.08, .35, light)[..., None]
        base = sea * (1 - isl) + soil * isl
        lit = (base * (1 - cloud * .9) + cloud * .85) * day * (light.clip(0)[..., None] * (.8 if dawn else 1.4) + .04)
        spark = step(.60, .76, fbm(x * 85, y * 85, z * 85, 31, 3)) * step(.47, .62, fbm(x * 7, y * 7, z * 7, 35, 4))
        lights = (spark[..., None] * isl * (1 - cloud * .8) * (1 - day)) * rgb('#ffb45e') * 3.2
        warm = np.exp(-((light - .03) / .045) ** 2)[..., None] * rgb('#ff7a3c') * .16
        return lit + lights + warm + rgb('#0a1430') * .35
    img = stars(np.zeros((H, W, 3), np.float32) + rgb('#050817'), 3, 1300) + nebula(5, '#12204a', '#1c3a78', '#4878c0', 2, .22, (.6, .2))
    planet(img, W * .5, H * 1.36, H * .72, sun, ground, '#4f9dff', .035)
    if dawn:
        glow = np.exp(-(((X - W * .62) / 230) ** 2 + ((Y - H * .645) / 60) ** 2)) + .5 * np.exp(-(((X - W * .62) / 420) ** 2 + ((Y - H * .64) / 190) ** 2))
        img += glow[..., None] * rgb('#ffc98a') * .8
    return img


def rocky(colors, seed, sea=None, scale=2.6, cracks=None):
    def ground(x, y, z, light):
        q = fbm(x * scale, y * scale, z * scale, seed, 6)
        n = fbm(x * scale + q * 2, y * scale + q * 2, z * scale, seed + 9, 7)
        bump = fbm(x * scale * 5, y * scale * 5, z * scale * 5, seed + 3, 4)
        t = step(.32, .68, n)[..., None]
        base = (rgb(colors[0]) * (1 - t) + rgb(colors[1]) * t) * (.55 + .9 * bump[..., None])
        out = base * (clamp(light + (bump - .5) * .35)[..., None] ** .9 * 1.7 + .015)
        if cracks:
            c = step(.86, .97, fbm(x * scale * 1.6 + q, y * scale * 1.6, z * scale * 1.6, seed + 30, 6, ridge=True))
            out = out + c[..., None] * rgb(cracks) * 2.4
        return out
    return ground


def gas(colors, seed, tilt=.25):
    def ground(x, y, z, light):
        lat = y * np.cos(tilt) + x * np.sin(tilt)
        q = fbm(x * 2.5, lat * 7, z * 2.5, seed, 6)
        t = (lat * 5.5 + (q - .5) * 1.5) % 1 * len(colors)
        i, k = np.floor(t).astype(int) % len(colors), smooth(t - np.floor(t))[..., None]
        pal = np.stack([rgb(c) for c in colors])
        base = pal[i] * (1 - k) + pal[(i + 1) % len(colors)] * k
        return base * (clamp(light)[..., None] * 1.5 + .012) * (.75 + .5 * q[..., None])
    return ground


def rings(color, inner, outer, flat, tilt, seed):
    bands = np.random.default_rng(seed).random(400)
    def draw(img, px, py, front):
        u, v = px * np.cos(tilt) + py * np.sin(tilt), (-px * np.sin(tilt) + py * np.cos(tilt)) / flat
        d = np.sqrt(u * u + v * v)
        half = (v < 0) if front else (v >= 0)
        t = clamp((d - inner) / (outer - inner), 0, .9999)
        tone = np.interp(t * 398, np.arange(400), np.convolve(bands, np.ones(5) / 5, 'same'))
        a = (step(inner, inner + .03, d) * (1 - step(outer - .06, outer, d)) * half * (.15 + .8 * tone))[..., None]
        return img * (1 - a * .85) + a * rgb(color) * .85
    return draw


def sector(n):
    base = lambda c, seed, count=1500: stars(np.zeros((H, W, 3), np.float32) + rgb(c), seed, count)
    if n == 1:  # Outer Rim: a cold blue world and its moon
        img = base('#040817', 101) + nebula(110, '#0d2350', '#1d5088', '#58b8e8', 2.1, .75, (.25, .3))
        planet(img, W * .86, H * .24, 215, (-.75, .45, .35), gas(['#2a5fa8', '#7db4dd', '#1c3f7c', '#a9d3ea'], 120), '#69b7ff', .06)
        planet(img, W * .30, H * .40, 38, (-.75, .45, .35), rocky(['#6d7686', '#b9c0cb'], 130, scale=3), '#8090a8', .01)
    elif n == 2:  # Asteroid Belt: a broken amber world
        img = base('#070709', 201) + nebula(210, '#3b2a18', '#5c5a4e', '#d9a45c', 2.3, .6, (.7, .35))
        planet(img, W * .16, H * .30, 190, (.8, .5, .25), rocky(['#4a3626', '#b98a55'], 220, scale=2.3), '#e0a562', .035,
               rings('#c9a877', 1.35, 2.25, .24, .5, 6))
        r = np.random.default_rng(8)
        for _ in range(70):
            x, k = r.random() * W, r.random()
            y = H * .47 + (x - W / 2) * -.38 + r.normal() * 70
            planet(img, x, y, 1.5 + k ** 5 * 8, (.8, .5, .25), rocky(['#3d342c', '#94806a'], int(r.integers(900)), scale=2), '#000000', .001)
    elif n == 3:  # Nebula Core: the beautiful one
        img = base('#080517', 301, 1100) + nebula(310, '#3a1f86', '#2560b8', '#8fe0ff', 2.0, 1.7, (.5, .38), .5) + nebula(350, '#4a2478', '#7a3fb0', '#e8b8ff', 2.7, .8, (.6, .6), .45)
        core = np.exp(-(((X - W * .52) / 150) ** 2 + ((Y - H * .36) / 190) ** 2))
        img += core[..., None] * rgb('#7fa8ff') * .22
        img = stars(img, 302, 500)
    elif n == 4:  # Dark Matter: a dead world, lit from behind
        img = base('#030608', 401, 700) + nebula(410, '#0b3a34', '#12504c', '#3fd0a8', 1.8, .5, (.5, .3), .55)
        planet(img, W * .60, H * .30, 235, (-.4, .72, -.62), rocky(['#0f1a1c', '#25383a'], 420, scale=2.4, cracks='#25c79a'), '#48e0b4', .045)
    else:  # Singularity: light that bends around nothing
        img = base('#040410', 501, 1400) + nebula(510, '#1c2070', '#2a4a9c', '#8fb0ff', 2.0, .55, (.5, .3), .6)
        cx, cy, r = W * .5, H * .31, 118
        dx, dy = (X - cx) / r, (Y - cy) / r
        d = np.sqrt(dx * dx + dy * dy)
        c, s = np.cos(-.32), np.sin(-.32)
        u, v = dx * c + dy * s, (-dx * s + dy * c) / .13
        disc = np.sqrt(u * u + v * v)
        ang = np.arctan2(v, u)
        swirl = fbm(disc * 3.2, np.cos(ang + disc * .5) * 1.6 + 5, np.sin(ang + disc * .5) * 1.6 + 5, 530, 5)
        heat = (step(1.25, 1.6, disc) * (1 - step(2.3, 3.6, disc)) * (.35 + 1.3 * swirl) * (1.25 - .75 * u / np.maximum(disc, .01)))[..., None]
        color = rgb('#fff0d0') * (1 - step(1.4, 2.6, disc))[..., None] + rgb('#6a8cff') * step(1.4, 2.6, disc)[..., None]
        bent = np.exp(-((d - 1.32) / .13) ** 2) * (.55 + .8 * step(-1, 1.2, -dy))
        img = img * step(.95, 2.0, d)[..., None] + bent[..., None] * rgb('#dbe4ff') * 1.7 + np.exp(-((d - 1.07) / .018) ** 2)[..., None] * 1.6
        img[d < 1.04] = 0
        front = (v > 0)[..., None]
        img = img * (1 - clamp(heat * front, 0, 1) * .9) + heat * color * 2.2 * (front | (d > 1.04)[..., None])
        img += np.exp(-d / 2.2)[..., None] * rgb('#4060c0') * .35 * (d > 1.05)[..., None]
    return img


def save(img, path):
    glow = np.maximum(img - .8, 0)
    for axis in (0, 1):  # light spills over bright parts
        k = np.exp(-(np.arange(-30, 31) ** 2) / 200)
        glow = np.apply_along_axis(lambda m: np.convolve(m, k / k.sum(), 'same'), axis, glow)
    img = img + glow * .8
    img = clamp(img * (2.51 * img + .03) / (img * (2.43 * img + .59) + .14)) ** (1 / 2.2)
    img += (np.random.default_rng(1).random(img.shape) - .5) / 90  # hides banding
    Image.fromarray((clamp(img) * 255).astype(np.uint8)).save(path)


def paint(name, out):
    save(earth(name == 'dawn') if name in ('earth', 'dawn') else sector(int(name[-1])), out / f'{name}.png')


if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    from concurrent.futures import ProcessPoolExecutor
    jobs = ['earth', 'dawn', 'sector1', 'sector2', 'sector3', 'sector4', 'sector5']
    with ProcessPoolExecutor(7) as pool:
        list(pool.map(paint, jobs, [out] * 7))
