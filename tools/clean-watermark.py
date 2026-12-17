#!/usr/bin/env python3
"""去除生成器右下角「AI生成 / WORKBUDDY」水印。

原理：水印位置固定，用 40 张图的中值差提取字形掩膜（存 /home/wall/_mask900.npy，
对应 900x600 坐标 (817,557)-(900,600)），再按目标尺寸缩放掩膜做 cv2.inpaint。
只重绘字形像素，不动整块角落，尽量保留纸纹与线条。

用法：
  python3 tools/clean-watermark.py <图片或目录> [...] [--dry]
"""
import sys
import glob
import os
import numpy as np
import cv2
from PIL import Image

MASK_BOX = (817, 557, 900, 600)      # 900x600 基准坐标
MASK_SRC = '/home/wall/_mask900.npy'


def load_mask():
    m = np.load(MASK_SRC)
    return m


def mask_for(size, base_mask):
    w, h = size
    x0, y0, x1, y1 = MASK_BOX
    sx, sy = w / 900.0, h / 600.0
    box = (int(x0 * sx), int(y0 * sy), int(x1 * sx), int(y1 * sy))
    bw, bh = box[2] - box[0], box[3] - box[1]
    m = cv2.resize(base_mask, (bw, bh), interpolation=cv2.INTER_NEAREST)
    full = np.zeros((h, w), np.uint8)
    full[box[1]:box[3], box[0]:box[2]] = m
    return full


def clean(path, base_mask, dry=False):
    im = Image.open(path).convert('RGB')
    arr = np.array(im)
    m = mask_for(im.size, base_mask)
    if (m > 0).sum() == 0:
        return None
    out = cv2.inpaint(cv2.cvtColor(arr, cv2.COLOR_RGB2BGR), m, 3, cv2.INPAINT_TELEA)
    out = cv2.cvtColor(out, cv2.COLOR_BGR2RGB)
    if dry:
        return out
    Image.fromarray(out).save(path, quality=92)
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry' in sys.argv
    files = []
    for a in args:
        if os.path.isdir(a):
            files += sorted(glob.glob(os.path.join(a, '*.jpg')) + glob.glob(os.path.join(a, '*.png')))
        else:
            files.append(a)
    base = load_mask()
    n = 0
    for f in files:
        r = clean(f, base, dry=dry)
        if r is None:
            continue
        n += 1
        print(('dry ' if dry else '') + f)
    print(f'done {n} file(s)')


if __name__ == '__main__':
    main()
