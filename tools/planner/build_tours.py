#!/usr/bin/env python3
"""Refresh the tour list used by the trip planner pages (EN / ES / PT / IT).

The city hubs (/tours-from-marrakech/ and so on) are the source of truth: this script reads
their tour cards in each language, takes the start, end and stops from the English tour page,
and rewrites the <script id="pl-tours"> block of each planner page.

Run it after adding, renaming or removing a tour:
    python3 tools/planner/build_tours.py
    python3 tools/planner/build_tours.py --check   # report only, exit 1 if out of date
"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = "https://favoritesmoroccotours.com"
HUBS = ["marrakech", "fes", "casablanca", "tangier", "errachidia"]
PAGES = {
    "en": "/morocco-trip-planner/",
    "es": "/es/planificador-de-viaje-a-marruecos/",
    "pt": "/pt/planejador-de-viagem-ao-marrocos/",
    "it": "/it/pianifica-il-tuo-viaggio-in-marocco/",
}
# Tours whose card on a hub is not the hreflang translation of the English page.
SAME_TOUR = {"/7-days-private-tour-from-casablanca/": {"es": "/es/marruecos-en-7-dias-desde-casablanca/"}}
IMPERIAL = {"Fes", "Marrakech", "Rabat", "Meknes", "Volubilis"}
STOPS = {
    "desert": {"Merzouga", "Erg Chebbi", "Zagora", "Erg Chigaga"},
    "north": {"Chefchaouen"},
    "coast": {"Essaouira", "Agadir", "Oualidia", "Asilah", "El Jadida"},
    "nature": {"Imlil", "Ouzoud", "Akchour", "Todra Gorge", "Dades Gorge", "Dades Valley", "Dades", "Todra", "Ifrane"},
}
# Photo for tours that have none in the IMG list of assets/main.js: first stop that matches.
PHOTOS = [("Merzouga", "cards/merzouga-dunes.jpg"), ("Erg Chigaga", "cards/caravan-shadows.jpg"),
          ("Imlil", "cards/imlil-atlas.jpg"), ("Chefchaouen", "cards/chefchaouen.jpg"),
          ("Essaouira", "cards/essaouira.jpg"), ("Rabat", "cards/rabat-kasbah-udayas.jpg"),
          ("Todra Gorge", "ait-ben-haddou-kasbah-morocco.jpg")]


def read(path):
    with open(os.path.join(ROOT, path.strip("/"), "index.html"), encoding="utf-8") as f:
        return f.read()


def text(fragment):
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", fragment))).strip()


def alternates(page):
    return dict(re.findall(r'hreflang="(\w\w)" href="%s(/[^"]*)"' % re.escape(SITE), page.split("</head>")[0]))


def cards(hub_path):
    """Tour cards of a hub page: {site path: (days, title, route)} in page order."""
    page = read(hub_path)
    section = page[page.index('id="tours"'):]
    section = section[:section.index("</section>")]
    out = {}
    for card in re.findall(r'<a class="card.*?</a>', section, re.S):
        get = lambda rx: re.search(rx, card, re.S).group(1)
        url = "/" + re.sub(r"^(\.\./)+", "", get(r'href="([^"]+)"'))
        lang = hub_path.strip("/").split("/")[0]
        if lang in ("es", "pt", "it") and not url.startswith("/%s/" % lang):
            url = "/%s%s" % (lang, url)
        out[url] = (int(re.search(r"\d+", get(r'class="days">([^<]*)')).group()),
                    text(get(r"<h3[^>]*>(.*?)</h3>")), text(get(r'class="route"[^>]*>(.*?)</')))
    return out


def stops_of(page):
    block = re.search(r'class="tp-route.*?</[ou]l>', page, re.S).group(0)
    return [text(re.sub(r"<svg.*?</svg>", "", li, flags=re.S)) for li in re.findall(r"<li[^>]*>(.*?)</li>", block, re.S)]


def interests(stops, days):
    s = set(stops)
    found = [k for k, names in STOPS.items() if s & names]
    if len(s & IMPERIAL) >= (2 if days >= 6 else 3):
        found.insert(0, "cities")
    return found


def build():
    images = dict(re.findall(r'"([a-z0-9-]+)": "([^"]+\.jpg)"', open(os.path.join(ROOT, "assets/main.js"), encoding="utf-8").read()))
    tours = {lang: [] for lang in PAGES}
    for city in HUBS:
        hub = "/tours-from-%s/" % city
        hub_urls = alternates(read(hub))
        by_lang = {lang: cards(hub_urls[lang]) for lang in PAGES}
        for url, (days, _, _) in by_lang["en"].items():
            page = read(url)
            alt, stops = {**alternates(page), **SAME_TOUR.get(url, {})}, stops_of(page)
            ends = stops[-1].lower()
            if ends not in HUBS or stops[0].lower() != city:
                sys.exit("%s: unexpected route %s" % (url, stops))
            slug = url.strip("/")
            photo = images.get(slug) or next(p for s, p in PHOTOS if s in stops)
            for lang in PAGES:
                if alt[lang] not in by_lang[lang]:
                    sys.exit("%s: %s is not on the %s hub" % (url, alt[lang], lang))
                d, title, route = by_lang[lang][alt[lang]]
                if d != days:
                    sys.exit("%s: %s days in %s, %s in English" % (alt[lang], d, lang, days))
                tours[lang].append({"u": alt[lang], "t": title, "r": route, "d": days, "f": city, "e": ends,
                                    "i": interests(stops, days), "p": photo})
    return tours


def main():
    check, stale = "--check" in sys.argv, []
    for lang, tours in build().items():
        path = os.path.join(ROOT, PAGES[lang].strip("/"), "index.html")
        old = open(path, encoding="utf-8").read()
        data = "[\n" + ",\n".join(json.dumps(t, ensure_ascii=False) for t in tours).replace("</", "<\\/") + "\n]"
        new, n = re.subn(r'(<script type="application/json" id="pl-tours">).*?(</script>)',
                         lambda m: m.group(1) + data + m.group(2), old, flags=re.S)
        if n != 1:
            sys.exit("%s: tour block not found" % path)
        if new != old:
            stale.append(PAGES[lang])
            if not check:
                with open(path, "w", encoding="utf-8") as f:
                    f.write(new)
        print("%s: %d tours" % (PAGES[lang], len(tours)))
    if stale:
        print("%s: %s" % ("out of date" if check else "updated", ", ".join(stale)))
        if check:
            sys.exit(1)


if __name__ == "__main__":
    main()
