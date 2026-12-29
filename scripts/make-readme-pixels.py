#!/usr/bin/env python3
"""Draws the moving pixel sea in the profile README, from the art the site uses
and a few pieces of the weather pack kept in images/pixels/art.

    python3 scripts/make-readme-pixels.py      (needs Pillow)

It is one SVG in images/pixels with its pictures inside, so GitHub shows
it without loading anything else. It holds still for visitors who ask
their device for less motion.
"""
import base64
import io
import random
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "portfolio/public/forest"
OUT = ROOT / "images/pixels"
EXTRA = OUT / "art"
WIDE = 1200

STYLE = """
.a{transform-box:fill-box;transform-origin:50% 100%;animation-timing-function:ease-in-out;animation-iteration-count:infinite}
.cross{animation:cross linear infinite}.back{animation:back linear infinite}
.sway{animation-name:sway}
.float{animation-name:float}.rise{animation:rise linear infinite}
@keyframes cross{from{transform:translateX(-720px)}to{transform:translateX(720px)}}
@keyframes back{from{transform:translateX(720px)}to{transform:translateX(-720px)}}
@keyframes sway{0%,100%{transform:rotate(-1.4deg)}50%{transform:rotate(1.4deg)}}
@keyframes float{0%,100%{transform:translateY(-7px)}50%{transform:translateY(7px)}}
@keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:.8}100%{transform:translateY(-190px);opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
"""


class Scene:
    def __init__(self, tall: int, label: str, seed: int):
        self.tall, self.label, self.defs, self.body = tall, label, {}, []
        self.random = random.Random(seed)

    def add(self, svg: str):
        self.body.append(svg)

    def picture(self, name: str, high: float) -> tuple[str, float]:
        """The id of a picture kept once per scene, and its width at this height."""
        found = next(d / f"{name}.webp" for d in (EXTRA, ART) if (d / f"{name}.webp").exists())
        img = Image.open(found).convert("RGBA")
        img = img.crop(img.getbbox())
        wide = img.width * high / img.height
        if name not in self.defs:
            most = max(150, round(high * 1.7))
            img.thumbnail((most, most))
            raw = io.BytesIO()
            img.save(raw, "WEBP", quality=88, method=6)
            data = base64.b64encode(raw.getvalue()).decode()
            self.defs[name] = f'<image id="{name}" width="{img.width}" height="{img.height}" href="data:image/webp;base64,{data}"/>'
            self.defs[name + "/size"] = img.size
        return name, wide

    def put(self, name, x, ground, high, move="", secs=4.0, flip=False, cross="", lap=60.0, at=0.5, upended=False):
        """Stand a picture at x with its feet on the ground. `cross` sends it over the whole scene."""
        _, wide = self.picture(name, high)
        scale = high / self.defs[name + "/size"][1]
        turn = f"translate({wide:.1f} 0) scale(-1 1) " if flip else ""
        if upended:  # a hanging vine becomes seaweed
            turn += f"translate(0 {high:.1f}) scale(1 -1) "
        inner = f'<use href="#{name}" transform="{turn}scale({scale:.4f})"/>'
        if move:
            wait = -self.random.uniform(0, secs)
            inner = f'<g class="a {move}" style="animation-duration:{secs}s;animation-delay:{wait:.1f}s">{inner}</g>'
        if cross:
            # `at` is how far along its lap it already is
            inner = f'<g class="{cross}" style="animation-duration:{lap}s;animation-delay:{-lap * at:.1f}s">{inner}</g>'
        self.add(f'<g transform="translate({x - wide / 2:.1f} {ground - high:.1f})">{inner}</g>')

    def swim(self, name, y, high, lap, at, faces, left=False):
        self.put(name, WIDE / 2, y, high, "float", 3 + self.random.random() * 2, (faces == 1) == left, "back" if left else "cross", lap, at)

    def steps(self, base: float, rise: float, colour: str, size: int = 12):
        """Ground with a pixel edge."""
        y, path = base, f"M0 {self.tall}V{base}"
        for x in range(0, WIDE, size * 2):
            y = min(base + rise, max(base - rise, y + self.random.choice((-size / 2, 0, 0, size / 2))))
            path += f"V{y:g}H{x + size * 2}"
        self.add(f'<path d="{path}V{self.tall}Z" fill="{colour}"/>')

    def save(self, name: str, sky: tuple[str, ...] = ()):
        defs = "".join(v for k, v in self.defs.items() if not k.endswith("/size"))
        body = "".join(self.body)
        if sky:
            stops = "".join(f'<stop offset="{i / (len(sky) - 1):g}" stop-color="{c}"/>' for i, c in enumerate(sky))
            defs += f'<linearGradient id="sky" x2="0" y2="1">{stops}</linearGradient><clipPath id="card"><rect width="{WIDE}" height="{self.tall}" rx="28"/></clipPath>'
            body = f'<g clip-path="url(#card)"><rect width="{WIDE}" height="{self.tall}" fill="url(#sky)"/>{body}</g>'
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDE} {self.tall}" width="{WIDE}" height="{self.tall}" role="img" aria-label="{self.label}">'
            f"<style>{STYLE}</style><defs>{defs}</defs>{body}</svg>\n"
        )
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"{name}.svg").write_text(svg)
        print(f"{name}.svg {len(svg) // 1024} KB")


def ocean():
    s = Scene(260, "pixel fish swimming over a coral garden", 11)
    for x in range(0, WIDE, 150):
        s.add(f'<path d="M{x + 30} 0h54l-68 260h-54Z" fill="#fff" opacity=".13"/>')
    # tall seaweed at the back, its feet in the sand
    for name, x, high in (("vines-15", 36, 150), ("vines-1", 214, 128), ("vines-15", 372, 96), ("vines-1", 598, 112), ("vines-15", 776, 132), ("vines-1", 905, 98), ("vines-15", 1168, 156), ("vines-1", 1060, 120)):
        s.put(name, x, 244, high, "sway", 7, upended=True)
    # the big ones, behind everyone
    s.swim("fish-ocean-5", 100, 72, 52, .10, 1)
    s.swim("fish-ocean-20", 170, 84, 68, .22, -1, True)
    s.swim("fish-ocean-2", 66, 50, 46, .62, 1)
    s.steps(230, 6, "#f4e3cb")
    for name, x, high, flip in (("rock-grey", 150, 56, False), ("rock-warm", 470, 40, False), ("rock-grey", 660, 48, True), ("rock-warm", 985, 58, True), ("rock-grey", 1190, 36, False)):
        s.put(name, x, 246, high, flip=flip)
    reef = (
        ("mushrooms-14", 84, 72), ("grass-6", 196, 44), ("coral-pink", 262, 50), ("grass-17", 336, 44), ("grass-7", 404, 48),
        ("mushrooms-9", 520, 50), ("coral-gold", 566, 44), ("grass-16", 712, 42), ("coral-violet", 752, 56), ("grass-20", 846, 52),
        ("mushrooms-14", 905, 50), ("magical-12", 948, 46), ("coral-pink", 1040, 46), ("magical-7", 1110, 84), ("grass-10", 1160, 46), ("grass-6", 24, 40),
    )
    for name, x, high in reef:
        s.put(name, x, 248, high, "" if name.startswith(("coral", "mush")) else "sway", 5)
    # small things in front
    for name, x, high in (("grass-4", 130, 26), ("rock-warm", 232, 22), ("grass-17", 448, 26), ("rock-grey", 604, 20), ("grass-10", 800, 26), ("rock-grey", 880, 22), ("grass-16", 1008, 26), ("rock-warm", 1076, 20)):
        s.put(name, x, 256, high, "" if name.startswith("rock") else "sway", 4)
    s.put("shell", 300, 250, 26)
    s.put("shell", 836, 252, 20)
    # evenly spread along the lap, each in its own lane, so the sea never empties
    right = (
        ("tropical-1", 42), ("fantasy-10", 46), ("tropical-2", 44), ("fantasy-1", 40), ("tropical-6", 54), ("fantasy-18", 46),
        ("tropical-16", 44), ("fantasy-5", 42), ("tropical-1", 32), ("fantasy-12", 42), ("tropical-20", 40), ("fantasy-3", 44),
        ("ocean-10", 42), ("fantasy-14", 42), ("tropical-12", 38), ("fantasy-20", 40),
    )
    left = (
        ("freshwater-2", 46), ("deep-12", 54), ("freshwater-1", 38), ("freshwater-8", 58), ("freshwater-6", 38),
        ("deep-16", 34), ("freshwater-5", 40), ("freshwater-9", 50), ("deep-11", 38), ("freshwater-7", 32),
    )
    lanes = (54, 140, 206, 96, 176, 72, 218, 120)
    for group, lap, faces, away in ((right, 58, 1, False), (left, 72, -1, True)):
        for i, (name, high) in enumerate(group):
            s.swim(f"fish-{name}", lanes[(i * 3 + away) % 8] + s.random.uniform(-6, 6), high, lap, i / len(group), faces, away)
    for x in (130, 300, 512, 745, 960, 1090):
        size, secs = s.random.choice((6, 8, 10)), s.random.uniform(5, 9)
        s.add(f'<rect class="rise" x="{x}" y="226" width="{size}" height="{size}" rx="2" fill="#fff" opacity=".7" style="animation-duration:{secs:.1f}s;animation-delay:{-s.random.uniform(0, secs):.1f}s"/>')
    s.save("ocean", ("#e8e0f4", "#cfe3f6", "#acd3ee"))


ocean()
