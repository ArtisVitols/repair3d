"""PNG from Blender -> JPEG for the web: textures.py <src> <dst>.  Normals keep full chroma resolution (4:4:4)."""
import glob, os, sys
from PIL import Image
src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True); total = 0
for f in sorted(glob.glob(src + '/*.png')):
    k = os.path.basename(f)[:-4]; o = f'{dst}/{k}.jpg'; im = Image.open(f).convert('RGB'); n = k.endswith('_n')
    if not n: im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    im.save(o, quality=86 if n else 80, subsampling=0 if n else 2, optimize=True); total += os.path.getsize(o)
print(f'{dst}: {total / 1e6:.2f} MB')
