"""Builds the booklet: inlines the layout-ready SVGs into the template, adds page footers, then prints the PDF and
page previews with headless Chrome. Run from this folder: python3 build.py [--no-pdf]
- booklet.html                    the built page (images by relative path, diagrams inline)
- residual-ecology-booklet.pdf    the PDF (13.333 x 7.5 in, 16 pages)
- preview/page-NN.png             one image per page (screen render), and contact-sheet.jpg
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DIAG = os.path.join(HERE, '..', 'diagrams', 'layout')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'


def inline_svg(name):
    s = open(os.path.join(DIAG, f'{name}.svg'), encoding='utf-8').read()
    s = re.sub(r'<\?xml[^>]*\?>\s*', '', s)
    s = re.sub(r'<!DOCTYPE[^>]*>\s*', '', s)
    s = re.sub(r'<metadata>.*?</metadata>', '', s, flags=re.S)
    s = re.sub(r'<style[^>]*>.*?</style>', '', s, flags=re.S)  # matplotlib's global `*` rule would restyle every diagram
    # Let CSS size the drawing: drop the root's width/height, keep its viewBox.
    s = re.sub(r'(<svg\b[^>]*?)\s+width="[^"]*"', r'\1', s, count=1)
    s = re.sub(r'(<svg\b[^>]*?)\s+height="[^"]*"', r'\1', s, count=1)
    return s


def build():
    t = open(os.path.join(HERE, 'booklet.template.html'), encoding='utf-8').read()
    t = re.sub(r'\{\{svg:([\w-]+)\}\}', lambda m: inline_svg(m.group(1)), t)
    # A footer on every page but the cover.
    def foot(m):
        sec = m.group(0)
        n = int(re.search(r'id="p(\d+)"', sec).group(1))
        if n == 1 or 'class="foot"' in sec:
            return sec
        return sec.replace('</section>', f'  <div class="foot"><span>Residual Ecology · Gloria Zhu</span><span>{n:02d} / 16</span></div>\n</section>')
    t = re.sub(r'<section class="page" id="p\d+">.*?</section>', foot, t, flags=re.S)
    t = t.replace('</style>', '.shot html, .shot body, html.shot, html.shot body { background: none; } html.shot .page { margin: 0; }\n</style>', 1)
    t = t.replace('<body>', '<body>\n<script>if (location.search.includes("shot")) document.documentElement.classList.add("shot")</script>', 1)
    out = os.path.join(HERE, 'booklet.html')
    open(out, 'w', encoding='utf-8').write(t)
    return out


def chrome(*args):
    return subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
                           '--virtual-time-budget=20000', *args], capture_output=True, text=True, timeout=240)


if __name__ == '__main__':
    html = build()
    url = 'file://' + html
    dom = chrome('--window-size=1280,800', '--dump-dom', url).stdout
    m = re.search(r'data-layout-issues="([^"]*)"', dom)
    issues = json.loads(m.group(1).replace('&quot;', '"')) if m else ['layout check did not run']
    print('layout issues:', json.dumps(issues, indent=1))
    m = re.search(r'data-label-sizes="([^"]*)"', dom)
    if m:
        for pg, r in json.loads(m.group(1).replace('&quot;', '"')).items():
            print(f"labels {pg}: {r['n']} texts, smallest {r['min']} pt, {r['under8']} under 8 pt {r['small']}")
    os.makedirs(os.path.join(HERE, 'preview'), exist_ok=True)
    shot = os.path.join(HERE, 'preview', '_all.png')
    chrome(f'--screenshot={shot}', '--window-size=1280,11520', url + '?shot')
    from PIL import Image
    im = Image.open(shot).convert('RGB')
    pages = []
    for k in range(16):
        p = im.crop((0, k * 720, 1280, (k + 1) * 720))
        p.save(os.path.join(HERE, 'preview', f'page-{k + 1:02d}.png'))
        pages.append(p)
    os.remove(shot)
    sheet = Image.new('RGB', (2 * 640 + 30, 8 * 360 + 9 * 10), (60, 56, 84))
    for k, p in enumerate(pages):
        sheet.paste(p.resize((640, 360), Image.LANCZOS), (10 + (k % 2) * 650, 10 + (k // 2) * 370))
    sheet.save(os.path.join(HERE, 'preview', 'contact-sheet.jpg'), quality=88)
    if '--no-pdf' not in sys.argv:
        pdf = os.path.join(HERE, 'residual-ecology-booklet.pdf')
        r = chrome(f'--print-to-pdf={pdf}', '--no-pdf-header-footer', url)
        print('pdf:', os.path.exists(pdf) and os.path.getsize(pdf), r.stderr.strip()[-200:])
