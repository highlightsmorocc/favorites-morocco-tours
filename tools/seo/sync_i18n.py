#!/usr/bin/env python3
"""Keep the four language versions of the site (EN / ES / PT / IT) consistent for Google.

What it does, on every index.html of the site:

1. Builds the translation sets (one page per language) from the hreflang tags the
   pages already carry. A link counts when both pages point at each other; a one-way
   link is then accepted only if it does not clash with a set already built.
   tools/seo/i18n-overrides.json holds the manual decisions that win over the pages.
2. Rewrites the <link rel="alternate" hreflang> block in <head> so every page lists
   the same, reciprocal set, itself included, plus x-default (the English page).
3. Points the language links of each page (header switcher and footer "Languages") at
   its real translation (a plain <a href>, so crawlers follow it) instead of the
   language's blog or home. A page with no translation links to the closest page listed
   under "nearest" in i18n-overrides.json, and the header menu says it is a similar page.
4. Removes leftover WordPress documents pasted inside the article body
   (<!DOCTYPE>, <html>, <head> with a second canonical, <body>).
5. Writes one sitemap per language (sitemap-en.xml, sitemap-es.xml, sitemap-pt.xml,
   sitemap-it.xml) with hreflang alternates, and sitemap.xml as their sitemap index.
   sitemap_index.xml is a copy of it: Google still knows the site by that address.
6. Points links inside a page at the version in the page's own language, when the target
   has one, so a reader of a Spanish article is not sent to an English page.

Redirect stubs (meta refresh), noindex pages and pages whose canonical points to
another URL are left out of the sets and the sitemaps.

Usage:
    python3 tools/seo/sync_i18n.py           # apply changes
    python3 tools/seo/sync_i18n.py --check   # report only, exit 1 if something would change
"""
import collections, json, os, re, subprocess, sys
from datetime import date
from urllib.parse import urljoin
from xml.etree import ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = "https://favoritesmoroccotours.com"
LANGS = ("en", "es", "pt", "it")
SKIP_DIRS = {".git", ".github", "assets", "migration", "tools", "node_modules"}
SM_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
XH_NS = "http://www.w3.org/1999/xhtml"

ALT_RE = re.compile(r'[ \t]*<link\b[^>]*\bhreflang="([^"]+)"[^>]*>[ \t]*\n?', re.I)
HREF_RE = re.compile(r'\bhref="([^"]*)"', re.I)


def lang_of(path):
    first = path.strip("/").split("/")[0]
    return first if first in ("es", "pt", "it") else "en"


def norm(href):
    """Absolute site URL -> site path ('/x/'), or None for anything else."""
    if not href:
        return None
    if href.startswith(SITE):
        href = href[len(SITE):] or "/"
    if not href.startswith("/"):
        return None
    href = href.split("#")[0].split("?")[0]
    if not href.endswith("/") and "." not in href.rsplit("/", 1)[-1]:
        href += "/"
    return href


def file_of(path):
    return os.path.join(ROOT, path.strip("/"), "index.html") if path != "/" else os.path.join(ROOT, "index.html")


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def write(p, s):
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


# ---------------------------------------------------------------- scan pages
def scan():
    pages = {}
    for dp, dns, fns in os.walk(ROOT):
        rel = os.path.relpath(dp, ROOT)
        if rel != "." and rel.split(os.sep)[0] in SKIP_DIRS:
            dns[:] = []
            continue
        if "index.html" not in fns:
            continue
        path = "/" if rel == "." else "/" + rel.replace(os.sep, "/") + "/"
        s = read(os.path.join(dp, "index.html"))
        head = s[: s.find("</head>")] if "</head>" in s else s
        canon = re.findall(r'<link\b[^>]*rel="canonical"[^>]*>', head, re.I)
        canon = norm(HREF_RE.search(canon[0]).group(1)) if canon else None
        robots = " ".join(re.findall(r'<meta\b[^>]*name="robots"[^>]*content="([^"]*)"', head, re.I))
        refresh = bool(re.search(r'http-equiv="refresh"', head, re.I))
        alts = {}
        for m in ALT_RE.finditer(head):
            h = m.group(1).lower()
            href = HREF_RE.search(m.group(0))
            if href and h not in alts:
                alts[h] = norm(href.group(1))
        indexable = not refresh and "noindex" not in robots and (canon in (None, path))
        pages[path] = dict(src=s, alts=alts, indexable=indexable)
    return pages


# ---------------------------------------------------------- translation sets
def build_groups(pages, overrides):
    real = sorted(p for p, d in pages.items() if d["indexable"])
    realset = set(real)
    parent = {p: p for p in real}
    members = {p: {lang_of(p): p} for p in real}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra == rb:
            return True
        if set(members[ra]) & set(members[rb]):
            return False
        parent[ra] = rb
        members[rb].update(members.pop(ra))
        return True

    locked = set()
    for g in overrides.get("groups", []):
        ps = [p for p in g.values() if p in realset]
        for p in ps[1:]:
            union(ps[0], p)
        locked.update(ps)
    locked.update(p for p in overrides.get("standalone", []) if p in realset)

    def claim(p, h):
        t = pages[p]["alts"].get(h)
        return t if t in realset and lang_of(t) == h and t not in locked else None

    free = [p for p in real if p not in locked]
    # pass 1: links both pages agree on
    for p in free:
        for h in LANGS:
            if h != lang_of(p):
                t = claim(p, h)
                if t and claim(t, lang_of(p)) == p:
                    union(p, t)
    # pass 2: one-way links, translated pages first (their tags are generated together)
    order = {"pt": 0, "it": 1, "es": 2, "en": 3}
    for p in sorted(free, key=lambda x: (order[lang_of(x)], x)):
        for h in LANGS:
            if h != lang_of(p):
                t = claim(p, h)
                if t:
                    union(p, t)
    return {p: members[find(p)] for p in real}


# ------------------------------------------------------------- page rewrite
SWITCH_RE = re.compile(r'(<ul class="fh-langmenu".*?</ul>)', re.S)
FOOTER_LANGS_RE = re.compile(r'<ul>(?:<li><a href="[^"]*" hreflang="[a-z]{2}"[^>]*>[^<]*</a></li>)+</ul>')
ITEM_RE = re.compile(r'<li><a href="[^"]*" hreflang="([a-z]{2})".*?</li>', re.S)
LINK_RE = re.compile(r'(<a\b[^>]*?\bhref=")([^"]*)("[^>]*>)', re.I)
VERSION_NOTE = {"en": "English version · EN", "es": "Versión en español · ES",
                "pt": "Versão em português · PT", "it": "Versione italiana · IT"}
SIMILAR_NOTE = {"en": "Similar page · EN", "es": "Página similar · ES",
                "pt": "Página semelhante · PT", "it": "Pagina simile · IT"}


def alt_block(group):
    xdef = group.get("en") or next(group[l] for l in LANGS if l in group)
    lines = [f'<link rel="alternate" hreflang="{l}" href="{SITE}{group[l]}">' for l in LANGS if l in group]
    lines.append(f'<link rel="alternate" hreflang="x-default" href="{SITE}{xdef}">')
    return "\n".join(lines) + "\n"


def clean_nested_documents(s):
    """Drop a WordPress document pasted inside <body> (second <html>/<head>/<body>)."""
    cut = s.find("</head>")
    if cut < 0:
        return s
    head, body = s[:cut], s[cut:]

    def keep_assets(m):
        inner = m.group(1)
        kept = re.findall(r'<style\b.*?</style>|<script\b.*?</script>', inner, re.S | re.I)
        return "\n".join(kept)

    body = re.sub(r'(?:<!DOCTYPE html>\s*)?<html\b[^>]*>\s*<head>(.*?)</head>\s*<body\b[^>]*>',
                  keep_assets, body, flags=re.S | re.I)
    body = re.sub(r'<!DOCTYPE html>\s*', '', body, flags=re.I)
    # SEO tags that ended up in <body> are ignored or confusing for crawlers
    body = re.sub(r'[ \t]*<link\b[^>]*rel="?(?:canonical|alternate)"?[^>]*>\s*', '', body, flags=re.I)
    body = re.sub(r'[ \t]*<meta\b[^>]*name="robots"[^>]*>\s*', '', body, flags=re.I)
    # keep only the last </body></html> (the real one)
    closings = list(re.finditer(r'</body>\s*</html>', body, re.I))
    for m in reversed(closings[:-1]):
        body = body[: m.start()] + body[m.end():]
    return head + body


def rewrite(path, page, group, groups, nearest):
    s = page["src"]
    cut = s.find("</head>")
    head, rest = s[:cut], s[cut:]
    block = alt_block(group)
    want = dict(re.findall(r'hreflang="([^"]+)" href="' + re.escape(SITE) + r'([^"]*)"', block))
    first = ALT_RE.search(head)
    if page["alts"] == want and len(ALT_RE.findall(head)) == len(want):
        pass  # already right: leave the head untouched
    elif first:
        head = head[: first.start()] + "\x00" + ALT_RE.sub("", head[first.start():])
        head = head.replace("\x00", block, 1)
    else:
        canon = re.search(r'<link\b[^>]*rel="canonical"[^>]*>\n?', head, re.I)
        at = canon.end() if canon else len(head)
        head = head[:at] + ("" if head[:at].endswith("\n") else "\n") + block + head[at:]
    s = head + rest

    def fix_langs(m):
        def item(li):
            h, out = li.group(1), li.group(0)
            target = group.get(h) or nearest.get(h)
            if not target:
                return out
            out = re.sub(r'<a href="[^"]*"', f'<a href="{target}"', out, count=1)
            old, new = VERSION_NOTE[h], SIMILAR_NOTE[h]
            return out.replace(new, old) if h in group else out.replace(old, new)
        return ITEM_RE.sub(item, m.group(0))

    def fix_link(m):
        if "hreflang=" in m.group(0):
            return m.group(0)
        url = urljoin(SITE + path, m.group(2))
        target = groups.get(norm(url))
        own = target and target.get(lang_of(path))
        if not own or norm(url) == own:
            return m.group(0)
        tail = re.search(r"[?#].*$", url)
        return m.group(1) + own + (tail.group(0) if tail else "") + m.group(3)

    s = SWITCH_RE.sub(fix_langs, s, count=1)
    s = FOOTER_LANGS_RE.sub(fix_langs, s)
    cut = s.find("</head>")
    s = s[:cut] + LINK_RE.sub(fix_link, s[cut:])
    return clean_nested_documents(s)


# ----------------------------------------------------------------- sitemaps
def old_lastmods():
    out = {}
    for fn in ["sitemap.xml"] + [f"sitemap-{l}.xml" for l in LANGS]:
        p = os.path.join(ROOT, fn)
        if not os.path.exists(p):
            continue
        try:
            root = ET.parse(p).getroot()
        except ET.ParseError:
            continue
        for u in root.findall(f"{{{SM_NS}}}url"):
            loc, lm = u.find(f"{{{SM_NS}}}loc"), u.find(f"{{{SM_NS}}}lastmod")
            if loc is not None and lm is not None:
                out[norm(loc.text.strip())] = lm.text.strip()
    return out


def git_date(path):
    try:
        r = subprocess.run(["git", "log", "-1", "--format=%cs", "--", file_of(path)],
                           cwd=ROOT, capture_output=True, text=True, timeout=30)
        return r.stdout.strip() or None
    except Exception:
        return None


def sitemaps(groups, lastmod_hint=None):
    prev = old_lastmods()
    hint = lastmod_hint or {}
    files, lms = {}, {}
    for l in LANGS:
        urls = sorted(p for p in groups if lang_of(p) == l)
        out = ['<?xml version="1.0" encoding="UTF-8"?>',
               f'<urlset xmlns="{SM_NS}" xmlns:xhtml="{XH_NS}">']
        for p in urls:
            g = groups[p]
            lm = hint.get(p) or prev.get(p) or git_date(p) or date.today().isoformat()
            out.append("  <url>")
            out.append(f"    <loc>{SITE}{p}</loc>")
            out.append(f"    <lastmod>{lm}</lastmod>")
            if len(g) > 1:
                for h in LANGS:
                    if h in g:
                        out.append(f'    <xhtml:link rel="alternate" hreflang="{h}" href="{SITE}{g[h]}"/>')
                out.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{g.get("en") or g[min(g, key=LANGS.index)]}"/>')
            out.append("  </url>")
            lms.setdefault(l, []).append(lm)
        out.append("</urlset>")
        files[f"sitemap-{l}.xml"] = "\n".join(out) + "\n"
    idx = ['<?xml version="1.0" encoding="UTF-8"?>', f'<sitemapindex xmlns="{SM_NS}">']
    for l in LANGS:
        idx += ["  <sitemap>", f"    <loc>{SITE}/sitemap-{l}.xml</loc>",
                f"    <lastmod>{max(lms[l])}</lastmod>", "  </sitemap>"]
    idx.append("</sitemapindex>")
    files["sitemap.xml"] = "\n".join(idx) + "\n"
    # Same index under the address the old WordPress site gave to Google.
    files["sitemap_index.xml"] = files["sitemap.xml"]
    return files


# --------------------------------------------------------------------- main
def run(check=False, lastmod_hint=None):
    ov_path = os.path.join(ROOT, "tools", "seo", "i18n-overrides.json")
    overrides = json.load(open(ov_path, encoding="utf-8")) if os.path.exists(ov_path) else {}
    pages = scan()
    groups = build_groups(pages, overrides)

    nearest = overrides.get("nearest", {})
    for p, targets in nearest.items():
        for h, t in targets.items():
            if p not in groups or t not in groups or lang_of(t) != h:
                sys.exit(f"i18n-overrides.json: 'nearest' {p} -> {h} {t} is not a live page in that language")
    for p, g in groups.items():
        missing = [h for h in LANGS if h not in g and h not in nearest.get(p, {})]
        if missing:
            print(f"warning: {p} has no {'/'.join(missing)} version; add it to 'nearest' in i18n-overrides.json")

    changed = []
    for p, g in groups.items():
        new = rewrite(p, pages[p], g, groups, nearest.get(p, {}))
        if new != pages[p]["src"]:
            changed.append(p)
            if not check:
                write(file_of(p), new)
    for fn, content in sitemaps(groups, lastmod_hint).items():
        fp = os.path.join(ROOT, fn)
        if not os.path.exists(fp) or read(fp) != content:
            changed.append("/" + fn)
            if not check:
                write(fp, content)

    sizes = collections.Counter(len(g) for g in {id(g): g for g in groups.values()}.values())
    per_lang = collections.Counter(lang_of(p) for p in groups)
    print(f"indexable pages: {dict(per_lang)}; translation sets by size: {dict(sorted(sizes.items()))}")
    print(f"{'would change' if check else 'changed'}: {len(changed)} files")
    return changed


if __name__ == "__main__":
    check = "--check" in sys.argv
    changed = run(check=check)
    if check and changed:
        for c in changed[:50]:
            print("  ", c)
        sys.exit(1)
