#!/usr/bin/env python3
"""Tell Bing and the other IndexNow search engines which pages changed.

Only pages listed in the sitemaps are sent. The key is public by design: the
search engine checks it against https://favoritesmoroccotours.com/<key>.txt.

Usage:
    python3 tools/seo/indexnow.py --changed          # pages changed by the last commit on main
    python3 tools/seo/indexnow.py --all              # every page in the sitemaps
    add --dry-run to list the URLs without sending them
"""
import json, pathlib, re, subprocess, sys, urllib.error, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
HOST = "favoritesmoroccotours.com"
SITE = f"https://{HOST}"
KEY = "9c6e26e98582f91b6430efe8c8212041"
ENDPOINT = "https://api.indexnow.org/indexnow"


def sitemap_urls():
    urls = []
    for f in sorted(ROOT.glob("sitemap-*.xml")):
        urls += re.findall(r"<loc>\s*(.*?)\s*</loc>", f.read_text(encoding="utf-8"))
    return urls


def changed_urls():
    # First parent, so a merge commit covers the whole pull request.
    out = subprocess.run(["git", "diff", "--name-only", "HEAD^1", "HEAD"],
                         cwd=ROOT, check=True, capture_output=True, text=True).stdout
    pages = {f"{SITE}/{f[:-len('index.html')]}" for f in out.splitlines()
             if f == "index.html" or f.endswith("/index.html")}
    return [u for u in sitemap_urls() if u in pages]


def main():
    urls = sitemap_urls() if "--all" in sys.argv else changed_urls()
    print(f"{len(urls)} pages to submit")
    if "--dry-run" in sys.argv:
        print("\n".join(urls))
        return
    if not urls:
        return
    body = {"host": HOST, "key": KEY, "keyLocation": f"{SITE}/{KEY}.txt", "urlList": urls}
    req = urllib.request.Request(ENDPOINT, json.dumps(body).encode(),
                                 {"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print("IndexNow answered", r.status)
    except urllib.error.HTTPError as e:
        sys.exit(f"::error::IndexNow answered {e.code}: {e.read().decode(errors='replace')[:300]}")


if __name__ == "__main__":
    main()
