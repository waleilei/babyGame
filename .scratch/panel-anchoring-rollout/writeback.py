#!/usr/bin/env python3
"""把 .scratch/panel-anchoring-rollout/ch08-r1/<key>-pass.png 回写到双仓。

用法：python3 writeback.py <key>
- 书稿仓 panel/<key>.png：1152×768 PNG
- 两仓 panel_web/<key>.jpg：900×600 JPG q90
竖图先 center-crop 成 3:2。
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path('/home/wall/vibe/babyGame')
BOOK = Path('/home/wall/vibe/books/0-3-game-book')
SRC = ROOT / '.scratch/panel-anchoring-rollout/ch08-r1'

key = sys.argv[1]
src = SRC / f'{key}-pass.png'
im = Image.open(src).convert('RGB')

w, h = im.size
if h > w:
    target_h = int(w * 2 / 3)
    top = (h - target_h) // 2
    im = im.crop((0, top, w, top + target_h))

big = im.resize((1152, 768), Image.LANCZOS)
big.save(BOOK / 'assets/art/panel' / f'{key}.png')

web = im.resize((900, 600), Image.LANCZOS)
web.save(ROOT / 'assets/art/panel_web' / f'{key}.jpg', quality=90)
web.save(BOOK / 'assets/art/panel_web' / f'{key}.jpg', quality=90)
print(f'{key} 回写完成')
