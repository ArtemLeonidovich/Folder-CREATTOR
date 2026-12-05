import struct

def draw_icon_pixels(size: int) -> bytearray:
    # Returns top-down RGBA pixels
    pixels = bytearray(size * size * 4)

    def set_px(x: int, y: int, r: int, g: int, b: int, a: int = 255):
        if 0 <= x < size and 0 <= y < size:
            idx = (y * size + x) * 4
            pixels[idx] = r
            pixels[idx + 1] = g
            pixels[idx + 2] = b
            pixels[idx + 3] = a

    pad = max(1, size // 16)
    rad = max(2, size // 6)
    for y in range(size):
        for x in range(size):
            if not (pad <= x < size - pad and pad <= y < size - pad):
                continue
            dx = 0
            dy = 0
            if x < pad + rad:
                dx = (pad + rad) - x
            elif x >= size - pad - rad:
                dx = x - (size - pad - rad - 1)
            if y < pad + rad:
                dy = (pad + rad) - y
            elif y >= size - pad - rad:
                dy = y - (size - pad - rad - 1)
            if dx * dx + dy * dy <= rad * rad:
                set_px(x, y, 23, 26, 33, 255)

    f_left = int(size * 0.16)
    f_right = int(size * 0.84)
    f_top = int(size * 0.26)
    f_bot = int(size * 0.78)
    tab_right = int(size * 0.46)
    tab_top = int(size * 0.20)

    for y in range(tab_top, f_top + 1):
        for x in range(f_left, tab_right):
            set_px(x, y, 42, 118, 175, 255)

    for y in range(f_top, f_bot):
        for x in range(f_left, f_right):
            if y < f_top + max(2, size // 12):
                set_px(x, y, 102, 192, 244, 255)
            else:
                set_px(x, y, 26, 159, 255, 255)

    cx = int(size * 0.72)
    cy = int(size * 0.70)
    br = max(3, int(size * 0.18))
    for y in range(cy - br, cy + br + 1):
        for x in range(cx - br, cx + br + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= br ** 2:
                set_px(x, y, 91, 163, 43, 255)

    arm = max(2, int(br * 0.58))
    thick = max(1, size // 24)
    for y in range(cy - thick, cy + thick + 1):
        for x in range(cx - arm, cx + arm + 1):
            set_px(x, y, 255, 255, 255, 255)
    for y in range(cy - arm, cy + arm + 1):
        for x in range(cx - thick, cx + thick + 1):
            set_px(x, y, 255, 255, 255, 255)

    return pixels

def make_bmp_dib(size: int) -> bytes:
    rgba = draw_icon_pixels(size)
    # BITMAPINFOHEADER: 40 bytes (height is 2 * size for XOR + AND masks)
    bih = struct.pack('<IiiHHIIiiII', 40, size, size * 2, 1, 32, 0, size * size * 4, 0, 0, 0, 0)

    # Bottom-up BGRA pixel rows
    xor_mask = bytearray()
    for y in range(size - 1, -1, -1):
        for x in range(size):
            idx = (y * size + x) * 4
            r, g, b, a = rgba[idx], rgba[idx + 1], rgba[idx + 2], rgba[idx + 3]
            xor_mask.extend((b, g, r, a))

    # 1-bpp AND mask (padded to 4-byte row boundary, bottom-up)
    and_row_bytes = ((size + 31) // 32) * 4
    and_mask = bytearray(and_row_bytes * size)
    for y in range(size - 1, -1, -1):
        row_offset = (size - 1 - y) * and_row_bytes
        for x in range(size):
            a = rgba[(y * size + x) * 4 + 3]
            if a == 0:
                and_mask[row_offset + (x // 8)] |= (0x80 >> (x % 8))

    return bih + bytes(xor_mask) + bytes(and_mask)

def build_ico(path: str):
    sizes = [16, 32, 48]
    images = [make_bmp_dib(s) for s in sizes]
    header = struct.pack('<HHH', 0, 1, len(sizes))
    offset = 6 + 16 * len(sizes)
    entries = bytearray()
    for s, img in zip(sizes, images):
        entries.extend(struct.pack('<BBBBHHII', s, s, 0, 0, 1, 32, len(img), offset))
        offset += len(img)
    with open(path, 'wb') as f:
        f.write(header)
        f.write(entries)
        for img in images:
            f.write(img)

if __name__ == '__main__':
    build_ico('native-win/app.ico')
    print('Generated standard BMP DIB native-win/app.ico')
