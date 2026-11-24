"""Validate the review assets without connecting to the application or cloud."""
import hashlib
import json
import struct
from pathlib import Path
from PIL import Image, ImageSequence

base = Path(__file__).resolve().parent
manifest = json.loads((base / 'manifest.json').read_text(encoding='utf-8'))
results = []
for asset in manifest['assets']:
    source = base / asset['source']
    raw = source.read_bytes()
    magic, count, width, height, depth = struct.unpack_from('<5H', raw, 4)
    assert magic == 0xA5E0 and depth == 32, asset['id']
    assert (count, width, height) == (asset['frames'], asset['width'], asset['height'])
    meta = json.loads((base / asset['metadata']).read_text())
    frames = list(meta['frames'].values())
    assert len(frames) == count
    sheet = Image.open(base / asset['sheet']).convert('RGBA')
    hashes = set()
    durations = 0
    for frame in frames:
        box = frame['frame']
        assert box['w'] == width and box['h'] == height
        assert not frame['rotated'] and not frame['trimmed']
        image = sheet.crop((box['x'], box['y'], box['x'] + width, box['y'] + height))
        alpha = image.getchannel('A')
        assert alpha.getextrema() == (0, 255), (asset['id'], 'alpha')
        assert image.getbbox(), (asset['id'], 'empty frame')
        hashes.add(hashlib.sha256(image.tobytes()).hexdigest())
        durations += frame['duration']
    assert len(hashes) > 1 and durations == asset['durationMs']
    if asset['id'] == 'tree-corner' and manifest['version'] >= 2:
        roots = sheet.crop((0, 112, width, height)).tobytes()
        for frame in frames:
            x = frame['frame']['x']
            assert sheet.crop((x, 112, x + width, height)).tobytes() == roots, 'Trunk/roots moved'
    for tag in asset['tags']:
        assert 1 <= tag['fromFrame'] <= tag['toFrame'] <= count
    tags = json.loads((base / f"exports/{asset['id']}.tags.json").read_text())
    assert tags['frameTags'] == [dict(name=t['name'], **{'from': t['fromFrame'] - 1}, to=t['toFrame'] - 1, direction='forward') for t in asset['tags']]
    static = Image.open(base / asset['static']).convert('RGBA')
    idle = next(t for t in asset['tags'] if t['name'] == 'idle')['fromFrame'] - 1
    box = frames[idle]['frame']
    idle_image = sheet.crop((box['x'], box['y'], box['x'] + width, box['y'] + height))
    assert static.tobytes() == idle_image.tobytes()
    gif = Image.open(base / asset['gif'])
    gif_ms = sum(frame.info.get('duration', 0) for frame in ImageSequence.Iterator(gif))
    assert gif_ms == durations, (asset['id'], gif_ms, durations)
    results.append(dict(id=asset['id'], frames=count, uniquePoses=len(hashes), durationMs=durations, sourceSha256=hashlib.sha256(raw).hexdigest(), sheetBytes=(base / asset['sheet']).stat().st_size))
print(json.dumps(dict(status='passed', assets=results), indent=2))
