#!/usr/bin/env python3
"""Photo tool for the Ladoo and Lights website. Run from anywhere:

  python3 .claude/skills/ladoo-lights-website/scripts/photos.py COMMAND ...

  look   PHOTOS...            numbered contact sheet + size report, to review uploads
  prep   PHOTO --name NAME    straighten, crop, shrink, watermark, save as AVIF
  add    FILE --alt TEXT      put a prepared photo in the gallery (top by default)
  list   [--limit N]          gallery order
  move   FILE --to N          change position (1 = top)
  edit   FILE [--alt] [--category]
  remove FILE                 take out of the gallery (file is kept unless --delete-file)
  sheet  [--start N]          contact sheet of the current gallery, to compare quality
  check                       validate the gallery before publishing
  stamp                       run after editing site.css or site.js, so visitors get the new version

The first run creates a private Python environment in ~/.cache/ladoo-lights.
"""
import argparse, hashlib, html, os, re, subprocess, sys, tempfile
from pathlib import Path

ENV = Path.home() / '.cache' / 'ladoo-lights' / 'venv'


def bootstrap():
    try:
        import pillow_heif  # noqa: F401
        from PIL import features
        if features.check('avif'):
            return
    except ImportError:
        pass
    py = ENV / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
    if os.environ.get('LL_BOOT'):
        sys.exit('Could not set up the image tools (Pillow with AVIF, pillow-heif).')
    if not py.exists():
        import venv
        print('Setting up image tools (first run only)...', file=sys.stderr)
        venv.create(ENV, with_pip=True)
    ok = subprocess.run([str(py), '-c', 'import pillow_heif'], capture_output=True).returncode == 0
    if not ok:
        subprocess.check_call([str(py), '-m', 'pip', 'install', '-q', '--disable-pip-version-check',
                               'pillow>=11.3', 'pillow-heif'])
    sys.exit(subprocess.call([str(py), __file__] + sys.argv[1:], env=dict(os.environ, LL_BOOT='1')))


bootstrap()
import io
from PIL import Image, ImageCms, ImageDraw, ImageFilter, ImageFont, ImageOps
import pillow_heif

pillow_heif.register_heif_opener()
ROOT = Path(__file__).resolve().parents[4]
GALLERY = ROOT / 'gallery.html'
START, END = '<!-- AUTOGALLERY:START -->', '<!-- AUTOGALLERY:END -->'
CATEGORIES = ['weddings', 'home-functions', 'pujas',
              'stages-and-backdrops', 'garlands', 'tables-and-welcome',
              'outdoor-events', 'cultural-events', 'birthdays-and-graduations']
WATERMARK = 'Ladoo and Lights'
CARD = re.compile(r'<div class="break-inside-avoid".*?</div>', re.S)


def load(path):
    """Open a photo upright (phone rotation applied) and in sRGB."""
    im = Image.open(path)
    icc = im.info.get('icc_profile')
    im = ImageOps.exif_transpose(im)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        flat = Image.new('RGB', im.size, 'white')
        flat.paste(im, mask=im.getchannel('A'))
        im, icc = flat, None
    if icc and im.mode == 'RGB':
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                           ImageCms.createProfile('sRGB'), outputMode='RGB')
        except ImageCms.PyCMSError:
            pass
    return im.convert('RGB')


def dhash(im):
    p = list(im.convert('L').resize((9, 8), Image.LANCZOS).getdata())
    return sum((p[r * 9 + c] > p[r * 9 + c + 1]) << (r * 8 + c) for r in range(8) for c in range(8))


def font(size):
    return ImageFont.load_default(size=size)


def contact_sheet(items, out, cols=5, cell=300):
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cell, rows * (cell + 26)), 'white')
    d = ImageDraw.Draw(sheet)
    for i, (label, im) in enumerate(items):
        x, y = i % cols * cell, i // cols * (cell + 26)
        t = ImageOps.contain(im, (cell - 8, cell - 8))
        sheet.paste(t, (x + 4, y + 24))
        d.text((x + 6, y + 3), label, fill='black', font=font(16))
    sheet.save(out, quality=85)
    return out


def tmp(name):
    p = Path(tempfile.gettempdir()) / 'ladoo-lights'
    p.mkdir(exist_ok=True)
    return p / name


def read_cards():
    s = GALLERY.read_text('utf-8')
    if s.count(START) != 1 or s.count(END) != 1:
        sys.exit('gallery.html is missing its AUTOGALLERY markers. Stop and restore the file.')
    a, b = s.index(START) + len(START), s.index(END)
    return s, a, b, CARD.findall(s[a:b])


def write_cards(s, a, b, cards):
    out = s[:a] + '\n' + '\n'.join(cards) + '\n' + s[b:]
    # admin.html reads this file with atob(), so it has to stay plain ASCII.
    GALLERY.write_bytes(out.encode('ascii', 'xmlcharrefreplace'))


def src(card):
    return html.unescape(re.search(r'<img[^>]* src="([^"]+)"', card).group(1))


def find(cards, name):
    hits = [i for i, c in enumerate(cards) if Path(src(c)).name == Path(name).name]
    if len(hits) != 1:
        sys.exit(f'{name}: found {len(hits)} times in the gallery.')
    return hits[0]


def cats(value):
    names = [c for c in re.split(r'[\s,]+', value or '') if c and c != 'all']
    bad = [c for c in names if c not in CATEGORIES]
    if bad:
        sys.exit(f'Unknown category {bad}. Use: {", ".join(CATEGORIES)}')
    return ' '.join(['all'] + names)


def look(a):
    items, seen = [], []
    for i, p in enumerate(a.photos, 1):
        im = load(p)
        h = dhash(im)
        note = []
        if max(im.size) < 1000:
            note.append('SMALL: gallery only, ask for the original')
        elif im.width >= 2000 and im.width > im.height:
            note.append('large enough for the homepage or a banner')
        dup = [n for n, o in seen if bin(h ^ o).count('1') <= 6]
        if dup:
            note.append(f'looks like #{dup[0]}')
        seen.append((i, h))
        items.append((f'#{i}  {im.width}x{im.height}', im))
        print(f'#{i} {p}  {im.width}x{im.height}  {os.path.getsize(p) / 1e6:.1f} MB  {"; ".join(note)}')
    print('Sheet:', contact_sheet(items, tmp('uploads.jpg'), cols=min(4, len(items)), cell=380))


def prep(a):
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.name):
        sys.exit('--name must be lowercase words joined by hyphens, like gold-mandap-roses')
    out = ROOT / a.folder / f'{a.name}.avif'
    if out.exists() and not a.overwrite:
        sys.exit(f'{out.relative_to(ROOT)} already exists. Pick another name, or pass --overwrite.')
    im = load(a.photo)
    if a.rotate:
        w, h = im.size
        im = im.rotate(-a.rotate, expand=True, resample=Image.BICUBIC, fillcolor='white')
        if a.rotate % 90:  # small straightening: trim the empty corners
            import math
            t = abs(math.radians(a.rotate))
            if t > math.radians(15):
                sys.exit('Use 90, 180 or 270, or a small straightening angle up to 15.')
            long_, short = max(w, h), min(w, h)
            if short <= 2 * math.sin(t) * math.cos(t) * long_:
                x = .5 * short
                cw, ch = (x / math.sin(t), x / math.cos(t)) if w >= h else (x / math.cos(t), x / math.sin(t))
            else:
                k = math.cos(2 * t)
                cw = (w * math.cos(t) - h * math.sin(t)) / k
                ch = (h * math.cos(t) - w * math.sin(t)) / k
            im = im.crop([round(v) for v in ((im.width - cw) / 2, (im.height - ch) / 2,
                                            (im.width + cw) / 2, (im.height + ch) / 2)])
    if a.crop:
        l, t, r, b = [float(x) / 100 for x in a.crop.split(',')]
        if min(l, t, r, b) < 0 or l + r >= .9 or t + b >= .9:
            sys.exit('--crop is LEFT,TOP,RIGHT,BOTTOM: the percent to trim from each side')
        im = im.crop((round(im.width * l), round(im.height * t),
                      round(im.width * (1 - r)), round(im.height * (1 - b))))
    before = im.size
    im.thumbnail((a.max, a.max), Image.LANCZOS)
    # Chrome draws some odd-sized AVIF files as a blank box, so keep both sides even.
    im = im.crop((0, 0, im.width // 2 * 2, im.height // 2 * 2))
    if not a.no_watermark:
        size = max(16, round(min(im.width, im.height * 1.3) / 24))
        pad = round(size * .8)
        pos = (im.width - pad, im.height - pad)
        shade = Image.new('RGBA', im.size, (0, 0, 0, 0))
        ImageDraw.Draw(shade).text(pos, WATERMARK, font=font(size), anchor='rs', fill=(0, 0, 0, 170))
        shade = shade.filter(ImageFilter.GaussianBlur(max(1, size / 9)))
        ImageDraw.Draw(shade).text(pos, WATERMARK, font=font(size), anchor='rs', fill=(255, 255, 255, 205))
        im = Image.alpha_composite(im.convert('RGBA'), shade).convert('RGB')
    out.parent.mkdir(parents=True, exist_ok=True)
    q = 65
    while True:  # saved without EXIF, so phone GPS location never reaches the website
        im.save(out, quality=q, speed=5)
        if out.stat().st_size <= a.max_kb * 1024 or q <= 40:
            break
        q -= 8
    chk = Image.open(out)
    chk.load()
    if chk.size != im.size or chk.getexif():
        sys.exit('The saved photo failed verification.')
    preview = tmp(f'{a.name}.jpg')
    chk.convert('RGB').save(preview, quality=88)
    print(f'{out.relative_to(ROOT)}  {before[0]}x{before[1]} -> {im.width}x{im.height}  '
          f'{os.path.getsize(a.photo) / 1024:.0f} KB -> {out.stat().st_size / 1024:.0f} KB')
    print('Preview:', preview)


def add(a):
    s, x, y, cards = read_cards()
    f = ROOT / 'assets/gallery' / Path(a.file).name
    if not f.exists():
        sys.exit(f'{f.relative_to(ROOT)} not found. Run prep first.')
    if any(Path(src(c)).name == f.name for c in cards):
        sys.exit(f'{f.name} is already in the gallery. Use move or edit.')
    with Image.open(f) as im:
        w, h = im.size
    card = (f'<div class="break-inside-avoid" data-category="{cats(a.category)}">'
            f'<img src="assets/gallery/{f.name}" alt="{html.escape(a.alt)}" width="{w}" height="{h}" decoding="async"></div>')
    pos = len(cards) if a.at == 0 else min(max(a.at, 1), len(cards) + 1) - 1
    cards.insert(pos, card)
    write_cards(s, x, y, cards)
    print(f'{f.name} added at position {pos + 1} of {len(cards)}')


def listing(a):
    for i, c in enumerate(read_cards()[3][:a.limit], 1):
        print(i, Path(src(c)).name, '|', re.search(r'data-category="([^"]*)"', c).group(1), '|',
              html.unescape(re.search(r' alt="([^"]*)"', c).group(1)))


def move(a):
    s, x, y, cards = read_cards()
    c = cards.pop(find(cards, a.file))
    pos = min(max(a.to, 1), len(cards) + 1)
    cards.insert(pos - 1, c)
    write_cards(s, x, y, cards)
    print(f'{Path(a.file).name} is now number {pos}')


def edit(a):
    s, x, y, cards = read_cards()
    i = find(cards, a.file)
    if a.alt is not None:
        cards[i] = re.sub(r' alt="[^"]*"', lambda m: f' alt="{html.escape(a.alt)}"', cards[i], count=1)
    if a.category is not None:
        cards[i] = re.sub(r'data-category="[^"]*"', f'data-category="{cats(a.category)}"', cards[i], count=1)
    write_cards(s, x, y, cards)
    print(cards[i])


def remove(a):
    s, x, y, cards = read_cards()
    c = cards.pop(find(cards, a.file))
    write_cards(s, x, y, cards)
    path = src(c)
    print(f'Removed {path} from the gallery ({len(cards)} left)')
    used = [p.name for p in ROOT.glob('*.html') if Path(path).name in p.read_text('utf-8')]
    if a.delete_file:
        if used:
            sys.exit(f'File kept: still used by {", ".join(used)}')
        (ROOT / path).unlink()
        print('File deleted')


def sheet(a):
    cards = read_cards()[3]
    part = list(enumerate(cards, 1))[a.start - 1:a.start - 1 + a.limit]
    print('Sheet:', contact_sheet([(f'{i}', load(ROOT / src(c))) for i, c in part], tmp('gallery.jpg'), cols=8, cell=190))


def published(f):
    """Published name of site.css or site.js: the name changes with the contents, because
    the web host keeps serving old copies of a file whose name stays the same."""
    data = (ROOT / f).read_bytes()
    stem, ext = f.split('.')
    return f'v/{stem}-{hashlib.sha256(data).hexdigest()[:8]}.{ext}', data


def stamped():
    """Each page as it should be, linking to the current published names."""
    for p in ROOT.glob('*.html'):
        old = p.read_bytes().decode('utf-8')
        new = old
        for f in ('site.css', 'site.js'):
            stem, ext = f.split('.')
            new = re.sub(rf'(?<=")(?:{stem}\.{ext}(?:\?v=\w+)?|v/{stem}-\w+\.{ext})(?=")', published(f)[0], new)
        yield p, old, new


def stamp(a):
    n = 0
    for p, old, new in stamped():
        if new != old:
            p.write_bytes(new.encode('utf-8'))
            n += 1
    # Keep the version that is live now, since visitors may still have those pages open.
    live = subprocess.run(['git', 'show', 'HEAD:index.html'], cwd=ROOT, capture_output=True, text=True).stdout
    keep = set(re.findall(r'"(v/site-\w+\.(?:css|js))"', live))
    (ROOT / 'v').mkdir(exist_ok=True)
    for f in ('site.css', 'site.js'):
        name, data = published(f)
        (ROOT / name).write_bytes(data)
        keep.add(name)
    for f in (ROOT / 'v').glob('site-*'):
        if f'v/{f.name}' not in keep:
            f.unlink()
    print(f'{n} pages updated')


def check(a):
    s, x, y, cards = read_cards()
    bad = []
    if not s.isascii():
        bad.append('gallery.html has non-ASCII characters (breaks admin.html)')
    if 'id="autoGalleryGrid"' not in s:
        bad.append('gallery.html lost id="autoGalleryGrid"')
    if s[x:y].count('<div') != len(cards):
        bad.append('something other than photo cards is between the gallery markers')
    names = [Path(src(c)).name for c in cards]
    bad += [f'duplicate: {n}' for n in sorted({n for n in names if names.count(n) > 1})]
    for c in cards:
        f = ROOT / src(c)
        if not f.exists():
            bad.append(f'missing file: {src(c)}')
            continue
        with Image.open(f) as im:
            m = re.search(r'width="(\d+)" height="(\d+)"', c)
            if not m or abs(int(m[1]) - im.width) > 1 or abs(int(m[2]) - im.height) > 1:
                bad.append(f'wrong width/height: {f.name}')
            if f.suffix == '.avif' and (im.width % 2 or im.height % 2):
                bad.append(f'odd dimensions, may show blank: {f.name}')
        if f.stat().st_size > 900 * 1024:
            bad.append(f'over 900 KB: {f.name}')
        if not re.search(r' alt="[^"]+"', c):
            bad.append(f'no description: {f.name}')
    for p in ROOT.glob('*.html'):
        if p.name in ('admin.html', 'upload.html', 'holder.html'):
            continue
        for m in set(re.findall(r'(?:src|href)="((?:assets/)?[\w./-]+\.(?:avif|jpe?g|png|css|js))"', p.read_text('utf-8'))):
            if not (ROOT / m).exists():
                bad.append(f'{p.name}: missing {m}')
    for f in ('site.css', 'site.js'):
        name, data = published(f)
        if not (ROOT / name).exists() or (ROOT / name).read_bytes() != data:
            bad.append(f'{name} is missing or out of date, run stamp')
    bad += [f'{p.name}: old site.css/site.js version, run stamp' for p, old, new in stamped() if old != new]
    print('\n'.join(bad) if bad else f'OK: {len(cards)} photos, no problems')
    sys.exit(bool(bad))


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sub = p.add_subparsers(dest='cmd', required=True)
c = sub.add_parser('look'); c.add_argument('photos', nargs='+'); c.set_defaults(f=look)
c = sub.add_parser('prep'); c.add_argument('photo'); c.add_argument('--name', required=True)
c.add_argument('--rotate', type=float, default=0, help='degrees clockwise: 90, 180, 270, or a small tilt like 2.5')
c.add_argument('--crop', help='percent to trim: LEFT,TOP,RIGHT,BOTTOM')
c.add_argument('--max', type=int, default=1600, help='longest side in pixels (2400 for homepage slides and banners)')
c.add_argument('--max-kb', type=int, default=500)
c.add_argument('--folder', default='assets/gallery', choices=['assets/gallery', 'assets/hero', 'assets/site'])
c.add_argument('--no-watermark', action='store_true', help='only if the photo already has one')
c.add_argument('--overwrite', action='store_true'); c.set_defaults(f=prep)
c = sub.add_parser('add'); c.add_argument('file'); c.add_argument('--alt', required=True)
c.add_argument('--category', default=''); c.add_argument('--at', type=int, default=1, help='position, 1 = top, 0 = end'); c.set_defaults(f=add)
c = sub.add_parser('list'); c.add_argument('--limit', type=int, default=30); c.set_defaults(f=listing)
c = sub.add_parser('move'); c.add_argument('file'); c.add_argument('--to', type=int, required=True); c.set_defaults(f=move)
c = sub.add_parser('edit'); c.add_argument('file'); c.add_argument('--alt'); c.add_argument('--category'); c.set_defaults(f=edit)
c = sub.add_parser('remove'); c.add_argument('file'); c.add_argument('--delete-file', action='store_true'); c.set_defaults(f=remove)
c = sub.add_parser('sheet'); c.add_argument('--start', type=int, default=1); c.add_argument('--limit', type=int, default=48); c.set_defaults(f=sheet)
c = sub.add_parser('stamp'); c.set_defaults(f=stamp)
c = sub.add_parser('check'); c.set_defaults(f=check)
a = p.parse_args()
a.f(a)
