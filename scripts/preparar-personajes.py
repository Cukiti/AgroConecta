"""Recorta las cuatro poses a un lienzo transparente de 800×1200."""

from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "apps" / "web" / "public" / "personajes"
SOURCES = {
    "productor-idle": ROOT / "apps" / "web" / "public" / "figuras" / "productor.jpg",
    "cliente-idle": ROOT / "apps" / "web" / "public" / "figuras" / "cliente.jpg",
    "productor-selected": ROOT / "design" / "auth" / "productor-selected.jpg",
    "cliente-selected": ROOT / "design" / "auth" / "cliente-selected.jpg",
}
CANVAS = (800, 1200)
FOOT_Y = 1136
MAX_BYTES = 150 * 1024


def background_color(rgb: np.ndarray) -> np.ndarray:
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]], axis=0)
    return np.median(border, axis=0)


def flood_background(dist: np.ndarray, thresh: float) -> np.ndarray:
    height, width = dist.shape
    seen = np.zeros((height, width), dtype=bool)
    bg = np.zeros((height, width), dtype=bool)
    queue: deque[tuple[int, int]] = deque()
    for x in range(width):
        queue.append((0, x))
        queue.append((height - 1, x))
    for y in range(height):
        queue.append((y, 0))
        queue.append((y, width - 1))
    while queue:
        y, x = queue.popleft()
        if y < 0 or x < 0 or y >= height or x >= width or seen[y, x]:
            continue
        seen[y, x] = True
        if dist[y, x] > thresh:
            continue
        bg[y, x] = True
        queue.append((y - 1, x))
        queue.append((y + 1, x))
        queue.append((y, x - 1))
        queue.append((y, x + 1))
    return bg


def cutout(path: Path) -> Image.Image:
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
    bg = background_color(rgb)
    dist = np.linalg.norm(rgb - bg, axis=2)
    mask = flood_background(dist, 46)
    # Solo la mancha clara del suelo, debajo de las rodillas. No toca sombrero ni camisa.
    value = rgb.max(axis=2)
    sat = value - rgb.min(axis=2)
    lower = np.zeros(dist.shape, dtype=bool)
    lower[int(rgb.shape[0] * 0.72) :] = True
    light = lower & (value > 168) & (sat < 62) & (dist < 140)
    removable = np.where(light, np.minimum(dist, 20), dist)
    mask = flood_background(removable, 46)
    # Islas de crema encerradas entre los pies, que no tocan el borde.
    mask |= lower & (dist < 128)
    fringe = mask.copy()
    fringe[1:] |= mask[:-1]
    fringe[:-1] |= mask[1:]
    fringe[:, 1:] |= mask[:, :-1]
    fringe[:, :-1] |= mask[:, 1:]
    soft = fringe & (dist < 64)
    alpha = np.where(mask, 0, 255).astype(np.float32)
    alpha[soft] = np.clip((dist[soft] - 46) / 18 * 255, 0, 255)
    # Quita el color de fondo que queda mezclado en el borde.
    mix = (alpha / 255)[:, :, None]
    safe = np.maximum(mix, 1 / 255)
    cleaned = np.clip((rgb - bg * (1 - safe)) / safe, 0, 255)
    out = np.dstack([cleaned, alpha]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def largest_component(alpha: np.ndarray) -> np.ndarray:
    seen = np.zeros(alpha.shape, dtype=bool)
    height, width = alpha.shape
    best: list[tuple[int, int]] = []
    ys, xs = np.nonzero(alpha > 20)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if seen[y0, x0]:
            continue
        queue = deque([(y0, x0)])
        seen[y0, x0] = True
        cells: list[tuple[int, int]] = []
        while queue:
            y, x = queue.popleft()
            cells.append((y, x))
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if ny < 0 or nx < 0 or ny >= height or nx >= width or seen[ny, nx]:
                    continue
                if alpha[ny, nx] <= 20:
                    continue
                seen[ny, nx] = True
                queue.append((ny, nx))
        if len(cells) > len(best):
            best = cells
    mask = np.zeros(alpha.shape, dtype=bool)
    for y, x in best:
        mask[y, x] = True
    return mask


def place(cut: Image.Image) -> Image.Image:
    arr = np.asarray(cut)
    alpha = arr[:, :, 3]
    body = largest_component(alpha)
    ys, xs = np.nonzero(body)
    top, bottom = int(ys.min()), int(ys.max())
    body_h = max(1, bottom - top)
    all_y, all_x = np.nonzero(alpha > 20)
    left, right = int(all_x.min()), int(all_x.max())
    content_w = max(1, right - left)
    scale = min(1040 / body_h, 740 / content_w)
    resized = cut.resize(
        (max(1, round(cut.width * scale)), max(1, round(cut.height * scale))),
        Image.Resampling.LANCZOS,
    )
    arr = np.asarray(resized)
    alpha = arr[:, :, 3]
    body = largest_component(alpha)
    ys, xs = np.nonzero(body)
    foot = int(ys.max())
    all_y, all_x = np.nonzero(alpha > 20)
    cx = (int(all_x.min()) + int(all_x.max())) / 2
    canvas = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    origin_x = round(CANVAS[0] / 2 - cx)
    origin_y = FOOT_Y - foot
    canvas.alpha_composite(resized, (origin_x, origin_y))
    return canvas


def save_webp(image: Image.Image, path: Path) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    for quality in (82, 74, 66, 58, 50, 42):
        image.save(path, "WEBP", quality=quality, method=6, exact=True)
        size = path.stat().st_size
        if size <= MAX_BYTES:
            return size
    return path.stat().st_size


def main() -> None:
    for name, source in SOURCES.items():
        placed = place(cutout(source))
        target = OUT / f"{name}.webp"
        size = save_webp(placed, target)
        print(f"{name}: {placed.size[0]}x{placed.size[1]} {size} bytes")


if __name__ == "__main__":
    main()
