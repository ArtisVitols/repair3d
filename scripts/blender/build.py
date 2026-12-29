"""blender -b -P scripts/blender/build.py -- <target> <out.glb>"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import importlib
from lib.core import Scene
target, out = sys.argv[sys.argv.index('--') + 1:][:2]
t = time.time(); sc = Scene(); importlib.import_module(target).build(sc); os.makedirs(os.path.dirname(out), exist_ok=True); sc.write(out); print(f'{target}: {time.time() - t:.1f}s')
