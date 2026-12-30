"""Paints two explosions (16 pictures of 128 pixels, 4 x 4) and a puff of smoke.
Usage: python art/blast.py <output folder>"""
import sys, pathlib
import numpy as np
from PIL import Image
args = sys.argv
from space import fbm, clamp, step

S, N = 128, 16
Y, X = (np.mgrid[0:S, 0:S].astype(np.float32) + 0.5) / S * 2 - 1
R, A = np.hypot(X, Y), np.arctan2(Y, X)
# Colour by heat: smoke, deep orange, gold, white. No red or pink: those belong to enemy shots
STOPS = [(0, (52, 46, 54)), (.18, (84, 58, 50)), (.36, (196, 84, 24)), (.58, (255, 152, 42)), (.78, (255, 218, 110)), (1, (255, 252, 236))]
ramp = lambda h: np.stack([np.interp(h, [s[0] for s in STOPS], [s[1][c] for s in STOPS]) for c in range(3)], -1)


def blast(seed, rays):
    sheet = np.zeros((S * 4, S * 4, 4), np.float32)
    # The edge is different in every direction: long tongues and gaps
    even = lambda v: clamp((v - 0.28) / 0.44)  # noise stays near the middle; this uses the whole range
    edge = even(fbm(np.cos(A) * rays + 9, np.sin(A) * rays + 9, 3.3, seed, 4))
    for k in range(N):
        t = (k + 0.6) / N
        grow = 1 - np.exp(-5.2 * t)
        out = 0.14 + grow * (0.36 + 0.4 * edge)
        n = fbm(X * 2.6 / (0.45 + grow) + 7, Y * 2.6 / (0.45 + grow) + 7, 2 + t * 1.6, seed + 5, 5)
        n = even(n)
        fine = fbm(X * 6 / (0.5 + grow) + 3, Y * 6 / (0.5 + grow) + 3, 5 + t * 2, seed + 9, 4)
        fine = even(fine)
        body = clamp((out - R + (n - 0.5) * 0.3 + (fine - 0.5) * 0.12) * 9)
        hole = step(t * 1.25 - 0.55, t * 1.25 - 0.25, n * 0.6 + fine * 0.4 + 0.12 * R)  # it breaks up into flakes
        alpha = body * hole * (1 - step(0.72, 1.0, t)) * step(1.0, 0.86, R)
        heat = clamp((1.3 - t * 1.5) * (0.4 + 0.75 * n) - R * 0.3 * grow + 0.3 * (fine - 0.5) + 0.08)
        if k == 0: heat = clamp(heat + 0.35)
        for j in range(int(rays * 4)):  # sparks fly ahead of the cloud
            a, v = j * 2.4 + seed, 0.62 + 0.36 * ((j * 7 % 10) / 10)
            px, py = np.cos(a) * v * (0.12 + 0.88 * grow), np.sin(a) * v * (0.12 + 0.88 * grow)
            along, side = (X - px) * np.cos(a) + (Y - py) * np.sin(a), (Y - py) * np.cos(a) - (X - px) * np.sin(a)
            dot = clamp(1.4 - np.hypot(along / (0.03 + 0.1 * (1 - t)), side / 0.022)) * step(0.75, 0.3, t)
            alpha, heat = np.maximum(alpha, dot), np.maximum(heat, dot * (1 - t * 0.5))
        light = 0.85 + 0.3 * clamp((-X - Y) * 0.5) * t  # the smoke is lit from the upper left, like the ships
        y, x = divmod(k, 4)
        sheet[y * S:y * S + S, x * S:x * S + S] = np.dstack([np.clip(ramp(heat) * light[..., None], 0, 255), alpha * 255])
    return sheet


def puff():
    n, d = fbm(X * 1.8 + 5, Y * 1.8 + 5, 1.5, 41, 5), fbm(X * 1.8 + 5.18, Y * 1.8 + 5.18, 1.5, 41, 5)
    alpha = step(0.0, 0.55, 0.98 - R + (n - 0.5) * 0.75) * step(1.0, 0.8, R)
    tone = clamp(0.62 + (n - d) * 5 - (X + Y) * 0.12, 0.3, 1)
    return np.dstack([tone * 178, tone * 184, tone * 200, alpha * 235])


if __name__ == "__main__":
    out = pathlib.Path(args[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, img in (("blast_1", blast(3, 1.5)), ("blast_2", blast(17, 4.0)), ("puff", puff())):
        Image.fromarray(img.astype(np.uint8), "RGBA").save(out / f"{name}.png")
        print(name)
