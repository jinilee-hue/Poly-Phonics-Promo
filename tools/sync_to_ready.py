#!/usr/bin/env python3
"""Copy the chosen promo page (concept C) into the Phonics Ready repo as With-Ready/promo/.

Source of truth stays here (Poly-Phonics-Promo/concept-c.html); run this after each change, then commit With-Ready/promo only.
Copies index.html (= concept-c.html) plus every asset it uses: static refs in the HTML (src/href/poster/data-*/url()),
url() refs in its CSS, and the folders the scripts build paths into at run time. Files no longer used are removed from promo/.
Usage: python3 tools/sync_to_ready.py [--dry-run]
"""
import re, shutil, sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent
DST = SRC.parent / 'With-Ready' / 'promo'
DRY = '--dry-run' in sys.argv
# folders the JS fills in at run time (site.js sounds/word pictures, survey.js + feedback.js emoji)
DYNAMIC_DIRS = ['assets/audio', 'assets/img/words', 'assets/img/emoji3d']

html = (SRC / 'concept-c.html').read_text(encoding='utf-8')
need = set()
for m in re.finditer(r'''(?:src|href|poster|data-src|data-poster|content)=["'](assets/[^"'?#]+)''', html):
    need.add(m.group(1))
for m in re.finditer(r'''url\(\s*['"]?(assets/[^'")?#]+)''', html):
    need.add(m.group(1))
for css in [p for p in need if p.endswith('.css')]:
    text = (SRC / css).read_text(encoding='utf-8')
    for m in re.finditer(r'''url\(\s*['"]?([^'")?#]+)''', text):
        u = m.group(1)
        if u.startswith(('data:', 'http')):
            continue
        need.add(str((Path(css).parent / u)).replace('\\', '/'))
for js in [p for p in need if p.endswith('.js')]:
    text = (SRC / js).read_text(encoding='utf-8')
    for m in re.finditer(r'''["'`](assets/[^"'`?$]+\.(?:webp|png|jpg|svg|mp3|mp4))''', text):
        need.add(m.group(1))
for d in DYNAMIC_DIRS:
    need.update(str(p.relative_to(SRC)) for p in (SRC / d).rglob('*') if p.is_file())
need = {str(Path(p)) for p in need}   # normalise ../

files = {'index.html': SRC / 'concept-c.html'}
PUBLIC = 'https://jinilee-hue.github.io/With-Ready/promo/'
def public_html(text):
    # the live page has no "시안 C" in its tab title, and share previews need absolute URLs
    text = re.sub(r'<title>[^<]*</title>', '<title>POLY Phonics · 영어의 첫 시작부터 다르게!</title>', text, count=1)
    text = text.replace('<meta property="og:image" content="assets/img/og.jpg">',
                        f'<meta property="og:image" content="{PUBLIC}assets/img/og.jpg">\n<meta property="og:url" content="{PUBLIC}">')
    return text
missing = []
for rel in sorted(need):
    p = (SRC / rel).resolve()
    if p.is_file():
        files[str(p.relative_to(SRC))] = p
    else:
        missing.append(rel)
# the font licence travels with the fonts
lic = SRC / 'assets/fonts/poly-teachers/OFL.txt'
if lic.exists():
    files['assets/fonts/poly-teachers/OFL.txt'] = lic

stale = [p for p in DST.rglob('*') if p.is_file() and str(p.relative_to(DST)) not in files] if DST.exists() else []
size = sum(p.stat().st_size for p in files.values())
print(f'{len(files)} files, {size/1e6:.1f} MB -> {DST}')
if missing:
    print('MISSING (referenced but not found):', *missing, sep='\n  ')
if stale:
    print('remove (no longer used):', *[str(p.relative_to(DST)) for p in stale], sep='\n  ')
if DRY:
    sys.exit(0)
for rel, p in files.items():
    out = DST / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    if rel == 'index.html':
        out.write_text(public_html(p.read_text(encoding='utf-8')), encoding='utf-8')
    elif not out.exists() or out.stat().st_size != p.stat().st_size or out.read_bytes() != p.read_bytes():
        shutil.copy2(p, out)
for p in stale:
    p.unlink()
for d in sorted((p for p in DST.rglob('*') if p.is_dir()), key=lambda x: -len(x.parts)):
    if not any(d.iterdir()):
        d.rmdir()
print('done')
