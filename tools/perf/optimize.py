#!/usr/bin/env python3
"""Keep every page fast on phones. Run it after adding or editing a page or a photo.

What it does, on every page of the site that uses assets/style.css:

1. Photos: makes smaller WebP copies in assets/opt/ (the originals stay as they are) and
   lists them in srcset, so a phone downloads a phone-sized photo. The big photo at the
   top of a page also gets an upright crop for phones, through <picture>.
2. Logo: uses the WebP file, with its size, and without competing with the main photo.
   The browser tab uses the small assets/favicon-96.png.
3. Fonts: uses the copies in assets/fonts/ (declared at the top of assets/style.css)
   instead of asking Google's servers for them.
4. Google Tag Manager: loads at the visitor's first touch, scroll or key, or 3 seconds
   after the page has loaded. Events fired before that wait in dataLayer.

It can run any number of times: it only writes what changed.

Usage (needs Pillow: pip install pillow):
    python3 tools/perf/optimize.py           # apply changes
    python3 tools/perf/optimize.py --check   # report only, exit 1 if something would change
"""
import io, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from html import escape, unescape
from urllib.parse import quote, unquote

from PIL import Image, ImageCms, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = "https://favoritesmoroccotours.com/"
SKIP_DIRS = {".git", ".github", "assets", "migration", "tools", "node_modules"}
WIDTHS = (480, 800, 1280)
MAX_WIDTH = 1600
PHONE_RATIO = 0.62          # width / height of the upright crop
PHONE_WIDTH = 720
PHONE_BYTES = 85000
PHONE_MEDIA = "(max-width:600px) and (orientation:portrait)"
LOGO = "assets/logo-favorites"

GTM_OLD = re.compile(
    r"<script>\(function\(w,d,s,l,i\)\{w\[l\]=w\[l\]\|\|\[\];.*?"
    r"\}\)\(window,document,'script','dataLayer','(GTM-\w+)'\);</script>", re.S)
GTM_NEW = (
    "<script>(function(w,d,i){{w.dataLayer=w.dataLayer||[];"
    "w.dataLayer.push({{'gtm.start':new Date().getTime(),event:'gtm.js'}});"
    "var ev=['pointerdown','touchstart','keydown','scroll'],done;"
    "function go(){{if(done)return;done=1;ev.forEach(function(e){{w.removeEventListener(e,go)}});"
    "var j=d.createElement('script');j.async=true;"
    "j.src='https://www.googletagmanager.com/gtm.js?id='+i;d.head.appendChild(j)}}"
    "ev.forEach(function(e){{w.addEventListener(e,go,{{passive:true}})}});"
    "w.addEventListener('load',function(){{setTimeout(go,3000)}})}})(window,document,'{0}');</script>")

IMG = re.compile(r"<img\b[^>]*>")
PICTURE = re.compile(r'<picture class="opt">.*?(<img\b[^>]*>)</picture>', re.S)


def attr(tag, name):
    m = re.search(r'\s%s="([^"]*)"' % name, tag)
    return unescape(m.group(1)) if m else None


def drop(tag, name):
    return re.sub(r'\s%s="[^"]*"' % name, "", tag)


def size_of(path, cache={}):
    if path not in cache:
        with Image.open(path) as im:
            w, h = im.size
            if im.getexif().get(0x0112, 1) >= 5:
                w, h = h, w
        cache[path] = (w, h)
    return cache[path]


def local(src, page_dir):
    """Repository path of an image address, or None when it is not ours."""
    src = src.split("?")[0].split("#")[0]
    if src.startswith(SITE):
        path = src[len(SITE):]
    elif re.match(r"(?:[a-z]+:|//)", src):
        return None
    elif src.startswith("/"):
        path = src[1:]
    else:
        path = os.path.normpath(os.path.join(page_dir, src))
    path = unquote(path)
    if not re.search(r"\.(jpe?g|png|webp)$", path, re.I):
        return None
    return path if os.path.isfile(os.path.join(ROOT, path)) else None


def base_name(path):
    stem = os.path.splitext(path)[0]
    stem = stem[len("assets/"):] if stem.startswith("assets/") else stem
    return re.sub(r"[^A-Za-z0-9]+", "-", stem).strip("-").lower()


def variants(path):
    full = min(size_of(os.path.join(ROOT, path))[0], MAX_WIDTH)
    return [w for w in WIDTHS if w < full * 0.95] + [full]


def render(job):
    path, kind, width = job
    with Image.open(os.path.join(ROOT, path)) as im:
        icc = im.info.get("icc_profile")
        im = ImageOps.exif_transpose(im)
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        if icc:
            try:
                im = ImageCms.profileToProfile(
                    im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"))
            except ImageCms.PyCMSError:
                pass
        if kind == "phone":
            w, h = im.size
            cw = min(w, round(h * PHONE_RATIO))
            im = im.crop(((w - cw) // 2, 0, (w - cw) // 2 + cw, h))
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        out = os.path.join(ROOT, target(path, kind, width))
        # Busy photos (crowds, tiles) get heavier compression so the top photo stays light.
        for quality in ((58, 50, 42, 34) if kind == "phone" else (74,)):
            im.save(out, "WEBP", quality=quality, method=6)
            if os.path.getsize(out) <= PHONE_BYTES:
                break


def target(path, kind, width):
    return "assets/opt/%s-%s.webp" % (base_name(path), "phone" if kind == "phone" else width)


def sizes_for(before):
    """Width the photo takes on screen, from the element around it."""
    near = before[-260:]
    if re.search(r'class="(?:bl-img|am-place|bx-card)[^"]*"[^>]*>\s*$', near):
        return "(max-width:640px) 100vw, 400px"
    if re.search(r'class="[^"]*fc-has-img', near):
        return "(max-width:640px) 100vw, 400px"
    if 'class="tp-hl"' in before[-1600:] and re.search(r"<figure>\s*$", near):
        return "(max-width:640px) 100vw, 260px"
    if re.search(r'class="mz-media"[^>]*>\s*$', near):
        return "(max-width:1000px) 100vw, 600px"
    return "(max-width:820px) 100vw, 800px"


def convert(html, page_dir, jobs):
    prefix = os.path.relpath(".", page_dir) + "/" if page_dir else ""
    html = PICTURE.sub(r"\1", html)

    def url(path):
        return prefix + quote(path)

    def fix(m):
        tag = m.group(0)
        src = attr(tag, "src")
        path = local(src, page_dir) if src else None
        if not path:
            return tag
        if path.startswith(LOGO):
            tag = tag.replace("logo-favorites.png", "logo-favorites.webp").replace(' fetchpriority="high"', "")
            height = attr(tag, "height")
            if height and height.isdigit() and not attr(tag, "width"):
                w, h = size_of(os.path.join(ROOT, path))
                tag = tag.replace(' height="', ' width="%d" height="' % round(int(height) * w / h), 1)
            return tag
        if "assets/opt/" in (attr(tag, "srcset") or ""):
            tag = drop(drop(tag, "srcset"), "sizes")
        if attr(tag, "srcset"):
            return tag
        hero = attr(tag, "fetchpriority") == "high"
        widths = variants(path)
        for w in widths:
            jobs.add((path, "std", w))
        sizes = "100vw" if hero else sizes_for(html[max(0, m.start() - 1600):m.start()])
        srcset = ", ".join("%s %dw" % (url(target(path, "std", w)), w) for w in widths)
        tag = tag.replace(" src=", ' srcset="%s" sizes="%s" src=' % (escape(srcset), sizes), 1)
        if hero:
            jobs.add((path, "phone", PHONE_WIDTH))
            tag = '<picture class="opt"><source media="%s" srcset="%s" type="image/webp">%s</picture>' % (
                PHONE_MEDIA, url(target(path, "phone", PHONE_WIDTH)), tag)
        return tag

    html = IMG.sub(fix, html)
    # A small tab icon instead of the full logo.
    html = html.replace('<link rel="icon" href="%sassets/logo-favorites.png">' % SITE,
                        '<link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96.png">')
    # The main photo is in the page itself, so the browser finds it without a preload.
    html = re.sub(r'[ \t]*<link rel="preload" as="image"[^>]*>\n?', "", html)
    html = re.sub(r'[ \t]*<link rel="preconnect" href="https://fonts\.g[^>]*>\n?', "", html)
    fonts = "".join('<link rel="preload" as="font" type="font/woff2" href="%sassets/fonts/%s.woff2" crossorigin>\n'
                    % (prefix, f) for f in ("oswald", "plus-jakarta-sans"))
    html = re.sub(r'[ \t]*<link href="https://fonts\.googleapis\.com/[^>]*>\n?', lambda m: fonts, html, count=1)
    return GTM_OLD.sub(lambda m: GTM_NEW.format(m.group(1)), html)


def pages():
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in files:
            if f.endswith(".html"):
                yield os.path.relpath(os.path.join(folder, f), ROOT)


def main():
    check = "--check" in sys.argv
    jobs, changed = set(), 0
    for page in sorted(pages()):
        full = os.path.join(ROOT, page)
        with open(full, encoding="utf-8", newline="") as fh:
            old = fh.read()
        if "assets/style.css" not in old:
            continue
        new = convert(old, os.path.dirname(page), jobs)
        if new != old:
            changed += 1
            if not check:
                with open(full, "w", encoding="utf-8", newline="") as fh:
                    fh.write(new)
    clash = {}
    for path, kind, width in jobs:
        out = target(path, kind, width)
        if clash.setdefault(out, path) != path:
            sys.exit("Two photos share the name %s: %s and %s" % (out, clash[out], path))
    todo = [j for j in sorted(jobs) if not os.path.isfile(os.path.join(ROOT, target(*j)))]
    if todo and not check:
        os.makedirs(os.path.join(ROOT, "assets/opt"), exist_ok=True)
        with ProcessPoolExecutor() as pool:
            list(pool.map(render, todo))
    print("%s: %d pages, %d photo copies" % ("Would change" if check else "Changed", changed, len(todo)))
    sys.exit(1 if check and (changed or todo) else 0)


if __name__ == "__main__":
    main()
