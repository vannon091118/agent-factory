# Jenova rebuild: portrait, six states, docs states, sheet and banner.
# Run from the repository root:
#   python docs/agent-assets/build-jenova.py
#   node docs/agent-assets/quantize-jenova.mjs
# Source references are in docs/agent-assets/raw/; the male coat reference is
# kept there for provenance but is not used for this cast.
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps, ImageChops, ImageFont
import numpy as np
from collections import deque
from pathlib import Path

ROOT = Path('.')
REF = ROOT / 'docs/agent-assets/raw/jenova-portrait.webp'
SHEET = ROOT / 'docs/agent-assets/raw/jenova-faces.webp'
BG = (12, 10, 13)
SIZE = 384
CUT_DIR = ROOT / 'factory/ui'
DOC_STATES = ROOT / 'docs/agent-assets/states'
DOC_SHEETS = ROOT / 'docs/agent-assets/sheets'
CUT_DIR.mkdir(parents=True, exist_ok=True)
DOC_STATES.mkdir(parents=True, exist_ok=True)
DOC_SHEETS.mkdir(parents=True, exist_ok=True)


def trim(im):
    box = im.getchannel('A').getbbox()
    return im.crop(box) if box else im


def head_center_x(im):
    """Mitte des oberen Drittels, gewichtet nach sichtbaren Pixeln."""
    alpha = np.asarray(im.getchannel('A')) > 8
    rows = np.nonzero(alpha.any(axis=1))[0]
    top = rows.min()
    height = rows.max() - top + 1
    band = alpha[top:top + max(1, int(height * 0.35))]
    return float(np.nonzero(band)[1].mean())


def normalize_set(images, size=SIZE):
    """Ein Massstab und eine Kopfachse fuer den ganzen Satz.

    Vorher bekam jedes Bild seinen eigenen Massstab, weil `contain_bottom`
    jeden Ausschnitt einzeln auf die 384er-Box zog. Der Kopf sprang dadurch
    beim Zustandswechsel um bis zu 39 px und 13 % Breite. Jetzt gilt der
    kleinste gemeinsame Massstab, und die Kopfdrittelmitte liegt auf
    derselben x-Position.
    """
    trimmed = [trim(im) for im in images]
    scale = min(min(size / im.width, size / im.height) for im in trimmed)
    out = []
    for im in trimmed:
        nw, nh = max(1, round(im.width * scale)), max(1, round(im.height * scale))
        resized = im.resize((nw, nh), Image.LANCZOS)
        canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        x = int(round(size / 2 - head_center_x(im) * scale))
        x = min(max(x, 0), size - nw)
        canvas.paste(resized, (x, size - nh), resized)
        out.append(canvas)
    return out


def border_flood(candidate):
    h, w = candidate.shape
    seen = np.zeros_like(candidate, dtype=bool)
    queue = deque()
    for x in range(w):
        for y in (0, h - 1):
            if candidate[y, x]: queue.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if candidate[y, x]: queue.append((y, x))
    while queue:
        y, x = queue.popleft()
        if seen[y, x]:
            continue
        seen[y, x] = True
        if y > 0 and candidate[y - 1, x] and not seen[y - 1, x]: queue.append((y - 1, x))
        if y + 1 < h and candidate[y + 1, x] and not seen[y + 1, x]: queue.append((y + 1, x))
        if x > 0 and candidate[y, x - 1] and not seen[y, x - 1]: queue.append((y, x - 1))
        if x + 1 < w and candidate[y, x + 1] and not seen[y, x + 1]: queue.append((y, x + 1))
    return seen


def remove_gray(im):
    im = im.convert('RGBA')
    arr = np.asarray(im.convert('RGB')).astype(np.int16)
    bg = np.array([206, 206, 206])
    dist = np.max(np.abs(arr - bg), axis=2)
    # Only the flat plate is keyed. Silver hair, grey irises and the soft
    # drop shadow are not flat 206 grey and stay in the matte.
    candidate = dist < 10
    plate = border_flood(candidate)
    alpha_arr = np.where(plate, 0, 255).astype(np.uint8)
    # Close transparent holes inside the figure, but keep the real
    # background connected to the border.
    transparent = alpha_arr == 0
    outside = border_flood(transparent)
    alpha_arr[transparent & ~outside] = 255
    alpha = Image.fromarray(alpha_arr, 'L')
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.55))
    im.putalpha(alpha)
    return trim(im)


def grade(im, color=1.0, brightness=1.0, contrast=1.0, overlay=None, opacity=0.0):
    rgb = im.convert('RGB')
    rgb = ImageEnhance.Color(rgb).enhance(color)
    rgb = ImageEnhance.Brightness(rgb).enhance(brightness)
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    if overlay is not None and opacity:
        layer = Image.new('RGB', rgb.size, overlay)
        rgb = Image.blend(rgb, layer, opacity)
    out = rgb.convert('RGBA')
    out.putalpha(im.getchannel('A'))
    return out


def background(size=SIZE):
    """Warmes Werkstattlicht wie im uebrigen Cast.

    Die frueheren zwei Lampen (rot und kalt) ergaben einen Magenta-Stich:
    Ringmittel (61, 28, 38), Gruen weit unter Rot. Der Cast liegt bei
    (55-71, 49-63, 37-49), also Ocker mit Gruen nahe Rot. Diese Fassung zieht
    den Verlauf von (58, 54, 40) nach (30, 28, 24), legt eine warme Lampe oben
    links darueber und haelt den Rest flach. Fester Seed, kein Zufall.
    """
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    t = np.clip((x + 0.55 * y) / (1.55 * (size - 1)), 0, 1)
    left = np.array([58, 54, 40], dtype=np.float32)
    right = np.array([30, 28, 24], dtype=np.float32)
    arr = left * (1 - t[..., None]) + right * t[..., None]
    # Eine warme Lampe oben links, eine gedaempfte Fuellung unten rechts.
    # Beide liegen hinter der Figur, nie davor.
    for cx, cy, radius, color, strength in [(64, 74, 150, (126, 104, 70), 0.30), (318, 300, 160, (34, 34, 30), 0.25)]:
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / radius
        glow = np.clip(1 - d, 0, 1)[..., None] ** 2
        arr = arr * (1 - glow * strength) + np.array(color, dtype=np.float32) * glow * strength
    # Holzmaserung: flache horizontale Baender. Kein Raster, keine Scanlines.
    grain = 0.5 + 0.5 * np.sin(y * 0.32 + np.sin(x * 0.018) * 2.2)
    arr *= 1 + 0.045 * (grain[..., None] - 0.5)
    rng = np.random.default_rng(1209)
    arr += rng.normal(0, 2.4, (size, size, 1))
    # Vignette, schwacher als vorher: das Licht soll bleiben, wo es faellt.
    cx = cy = (size - 1) / 2
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / (size * 0.72)
    arr *= np.clip(1.06 - 0.22 * d[..., None] ** 2, 0, 1)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')


# 1. Master portrait from the supplied transparent reference.
ref = trim(Image.open(REF).convert('RGBA'))
# Keep head and upper chest, not the whole 537 px torso.
cw, ch = ref.width, min(ref.height, round(ref.width * 1.2))
ref = ref.crop((0, 0, cw, ch))

# 2. The four supplied expressions. `remove_gray` keys only the flat plate.
# Portraet und Gesichter werden zusammen normalisiert: ein Massstab, eine
# Kopfachse. Die Erosion gegen den grauen Schatten passiert nach dem Skalieren.
sheet = Image.open(SHEET).convert('RGBA')
boxes = [
    (12, 64, 318, 494),
    (350, 64, 656, 494),
    (700, 64, 1006, 494),
    (1050, 64, 1366, 494),
]
master, *faces = normalize_set([ref, *(remove_gray(sheet.crop(box)) for box in boxes)])
for face in faces:
    face.putalpha(face.getchannel('A').filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(0.6)))

# Close tiny transparent pinholes inside the supplied alpha; keep the real
# silhouette and its soft edge.
master_alpha = np.asarray(master.getchannel('A'))
master_holes = (master_alpha == 0) & ~border_flood(master_alpha == 0)
master_alpha = master_alpha.copy()
master_alpha[master_holes] = 255
master.putalpha(Image.fromarray(master_alpha, 'L'))
master.save(CUT_DIR / 'agent-jenova-cut.png', optimize=True)
full = background()
full.alpha_composite(master)
full.convert('RGB').save(CUT_DIR / 'agent-jenova.png', optimize=True)



# 3. Six runtime states. The sheet already carries the red and black jacket
# variants; reuse them with a clear grade.
states = {
    'idle': grade(faces[2], color=0.82, brightness=0.9, contrast=1.02, overlay=(8, 16, 22), opacity=0.08),
    'active': grade(faces[3], color=1.04, brightness=1.0, contrast=1.1, overlay=(18, 6, 8), opacity=0.04),
    'review': grade(faces[1], color=0.98, brightness=0.98, contrast=1.04, overlay=(12, 48, 62), opacity=0.10),
    'waiting': grade(faces[0], color=0.62, brightness=0.84, contrast=1.03, overlay=(20, 14, 18), opacity=0.10),
    'failed': grade(faces[0], color=0.42, brightness=0.72, contrast=1.08, overlay=(56, 6, 14), opacity=0.18),
    'done': grade(faces[1], color=1.08, brightness=1.06, contrast=1.02, overlay=(34, 96, 76), opacity=0.06),
}
def close_holes(im):
    alpha = np.asarray(im.getchannel('A'))
    holes = (alpha == 0) & ~border_flood(alpha == 0)
    alpha = alpha.copy()
    alpha[holes] = 255
    im.putalpha(Image.fromarray(alpha, 'L'))
    return im


for name, cut in states.items():
    cut = close_holes(cut)
    cut.save(CUT_DIR / f'state-jenova-{name}-cut.png', optimize=True)
    full = background()
    full.alpha_composite(cut)
    full.convert('RGB').save(DOC_STATES / f'jenova-{name}.png', optimize=True)

# 4. Animation sheet: 4 x 2 cells, same 660 x 332 contract as before.
cell, gutter = 160, 4
sheet_out = Image.new('RGB', (4 * cell + 5 * gutter, 2 * cell + 3 * gutter), (15, 10, 7))
sequence = ['idle', 'review', 'waiting', 'done', 'active', 'failed', 'review', 'idle']
for index, name in enumerate(sequence):
    col, row = index % 4, index // 4
    frame = ImageOps.fit(states[name].convert('RGB'), (cell, cell), Image.LANCZOS, centering=(0.5, 0.28))
    sheet_out.paste(frame, (gutter + col * (cell + gutter), gutter + row * (cell + gutter)))
sheet_out.save(DOC_SHEETS / 'jenova-anim.png', optimize=True)

# 5. Banner: keep the typographic frame, replace the old dark-elf art window.
banner = Image.open(ROOT / 'docs/agent-assets/raw/jenova-banner-base.webp').convert('RGB')
panel = Image.new('RGBA', (230, 58), (0, 0, 0, 0))
pdraw = ImageDraw.Draw(panel)
for x in range(230):
    alpha = int(255 * min(1, x / 20) * min(1, (229 - x) / 20))
    col = (44 + int(18 * (1 - x / 229)), 8, 14) if x < 115 else (8, 9, 13)
    pdraw.line((x, 0, x, 57), fill=(*col, alpha))
banner_rgba = banner.convert('RGBA')
banner_rgba.alpha_composite(panel, (165, 0))
art = ImageOps.fit(states['done'].convert('RGBA'), (150, 58), Image.LANCZOS, centering=(0.5, 0.16))
fade = Image.new('L', (150, 58), 255)
for x in range(16):
    for y in range(58):
        fade.putpixel((x, y), int(255 * x / 16))
        fade.putpixel((149 - x, y), int(255 * x / 16))
art.putalpha(ImageChops.multiply(art.getchannel('A'), fade))
banner_rgba.alpha_composite(art, (214, 0))
# The supplied title was male-coded. Replace the subtitle on a clean plate.
sub = ImageDraw.Draw(banner_rgba)
sub.rectangle((24, 40, 208, 55), fill=(8, 15, 30, 255))
font_path = next((p for p in [
    'C:/Windows/Fonts/arialbi.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf',
] if Path(p).exists()), None)
# Kein stiller Ausfall: ein Banner ohne Untertitel ist ein anderes Bild.
if font_path is None:
    raise SystemExit('Banner-Schrift fehlt: arialbi.ttf oder DejaVuSans-BoldOblique.ttf')
sub.text((31, 40), 'Die Crosscheckerin', font=ImageFont.truetype(font_path, 12), fill=(205, 225, 245, 255))
banner_rgba.convert('RGB').save(ROOT / 'docs/banners/characters/jenova.webp', 'WEBP', quality=92, method=6)

print('portrait', master.size)
print('states', ', '.join(states))
print('banner', Image.open(ROOT / 'docs/banners/characters/jenova.webp').size)
print('sheet', sheet_out.size)
