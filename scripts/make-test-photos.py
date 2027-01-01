# Synthetic test photos (gradient, grid, ring) for the M1 web-preview evidence. Usage: make-test-photos.py <landscape.png> <portrait.png>
import struct, zlib, sys, math
def png(path, w, h, hue):
    rows = []
    for y in range(h):
        row = bytearray([0])
        for x in range(w):
            r = int(60 + 150 * x / w); g = int(60 + 150 * y / h); b = hue
            if x % 100 < 4 or y % 100 < 4: r, g, b = 250, 250, 250
            cx, cy = w / 2, h / 2
            if abs(math.hypot(x - cx, y - cy) - min(w, h) * 0.3) < 6: r, g, b = 200, 30, 40
            row += bytes((r, g, b))
        rows.append(bytes(row))
    raw = b''.join(rows)
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b'')
    open(path, 'wb').write(data)
png(sys.argv[1], 1600, 1200, 90); png(sys.argv[2], 900, 1600, 180)
