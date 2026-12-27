#!/usr/bin/env python3
"""Write the "from" price of every tour on its page and on its cards (EN / ES / PT / IT).

Prices live in prices.json, in euros per person, and must come from the owner:
  group_size  travellers sharing the tour for that price (required once any price is set)
  by_days     price for every tour of that length
  by_tour     price for one tour, by its English address; wins over by_days. Day trips go here.
              null here keeps that one tour on "Price on request".
A tour without a price keeps "Price on request", and removing a price restores that text.

    python3 tools/prices/sync_prices.py
    python3 tools/prices/sync_prices.py --check   # report only, exit 1 if out of date

The styles are .tp-from, .tp-price[data-from] and .card .from in assets/style.css.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SITE = "https://favoritesmoroccotours.com"
TEXT = {
    "en": {"camp": "Luxury desert camp at extra cost.",
           "from": "From", "pp": "per person", "ask": "Price on request",
           "note": "For {n} people sharing, standard category. Final quote for your dates, group size and hotel category.",
           "note_day": "For {n} people sharing, standard category. Final quote for your dates, group size and pick-up point.",
           "ask_note": "Tailored to your dates, group size and hotel category.",
           "ask_day": "Tailored to your dates, group size and pick-up point."},
    "es": {"camp": "El campamento de lujo cuesta más.",
           "from": "Desde", "pp": "por persona", "ask": "Precio a consultar",
           "note": "Para {n} personas compartiendo, categoría estándar. Presupuesto final según fechas, tamaño del grupo y hotel.",
           "note_day": "Para {n} personas compartiendo, categoría estándar. Presupuesto final según fechas, tamaño del grupo y punto de recogida.",
           "ask_note": "Adaptado a tus fechas, al tamaño del grupo y a la categoría de hotel.",
           "ask_day": "Adaptado a tus fechas, tamaño del grupo y punto de recogida."},
    "pt": {"camp": "O acampamento de luxo custa mais.",
           "from": "A partir de", "pp": "por pessoa", "ask": "Preço sob consulta",
           "note": "Para {n} pessoas compartilhando, categoria padrão. Orçamento final conforme datas, tamanho do grupo e hotel.",
           "note_day": "Para {n} pessoas compartilhando, categoria padrão. Orçamento final conforme datas, tamanho do grupo e local de busca.",
           "ask_note": "Sob medida para suas datas, tamanho do grupo e categoria de hotel.",
           "ask_day": "Sob medida para suas datas, tamanho do grupo e local de busca."},
    "it": {"camp": "Il campo di lusso costa di più.",
           "from": "Da", "pp": "a persona", "ask": "Prezzo su richiesta",
           "note": "Per {n} persone in condivisione, categoria standard. Preventivo finale in base a date, dimensione del gruppo e hotel.",
           "note_day": "Per {n} persone in condivisione, categoria standard. Preventivo finale in base a date, dimensione del gruppo e punto di ritiro.",
           "ask_note": "Su misura per le tue date, la dimensione del gruppo e la categoria di hotel.",
           "ask_day": "Su misura per le tue date, la dimensione del gruppo e il punto di ritiro."},
}
BOX = re.compile(r'<p class="tp-price"([^>]*)>.*?</p><p class="tp-note">.*?</p>', re.S)
CARD = re.compile(r'<a class="card.*?</a>', re.S)
DESERT = re.compile("Merzouga|Erg Chebbi|Erg Chigaga|Zagora")
SPEC = re.compile(r'"priceSpecification": \{[^{}]*\}, (?="availability")')


def lang_of(path):
    first = path.strip("/").split("/")[0]
    return first if first in ("es", "pt", "it") else "en"


def money(value, lang):
    s = "{:,}".format(value)
    return "€" + s if lang == "en" else s.replace(",", ".") + "\u00a0€"


def label(value, lang):
    t = TEXT[lang]
    return "%s <b>%s</b> %s" % (t["from"], money(value, lang), t["pp"])


def load():
    with open(os.path.join(HERE, "prices.json"), encoding="utf-8") as f:
        data = json.load(f)
    values = [v for part in ("by_days", "by_tour") for v in data[part].values() if v is not None]
    if any(type(v) is not int or v <= 0 for v in values):
        sys.exit("prices.json: prices must be whole euros above 0")
    if values and (type(data["group_size"]) is not int or data["group_size"] < 1):
        sys.exit("prices.json: set group_size, the price is only true for that number of people")
    return data


def pages():
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("assets", "tools")]
        if "index.html" in files:
            rel = os.path.relpath(folder, ROOT).replace(os.sep, "/")
            with open(os.path.join(folder, "index.html"), encoding="utf-8", newline="") as f:
                yield "/" if rel == "." else "/%s/" % rel, f.read()


def tour_prices(docs, data):
    """{address of a tour page in any language: (price or None, is it a day trip, does it sleep in the desert)}"""
    out, english = {}, set()
    for url, page in docs.items():
        if 'class="tp-price"' not in page:
            continue
        en = re.search(r'hreflang="en" href="%s(/[^"]*)"' % re.escape(SITE), page).group(1)
        english.add(en)
        days = re.match(r"/(\d+)-days?-", en)
        price = data["by_days"].get(days.group(1)) if days else None
        route = re.search(r'class="tp-route.*?</[ou]l>', docs[en], re.S).group(0) if days else ""
        out[url] = (data["by_tour"].get(en, price), not days, bool(DESERT.search(route)))
    unknown = set(data["by_tour"]) - english
    if unknown:
        sys.exit("prices.json: not a tour page: %s" % ", ".join(sorted(unknown)))
    return out


def update_tour(page, url, price, day, desert, group):
    lang = lang_of(url)
    t = TEXT[lang]
    if price is None:
        if "data-from" in page:
            page = BOX.sub('<p class="tp-price">%s</p><p class="tp-note">%s</p>'
                           % (t["ask"], t["ask_day" if day else "ask_note"]), page)
    else:
        note = t["note_day" if day else "note"].format(n=group) + (" " + t["camp"] if desert else "")
        page = BOX.sub(lambda m: '<p class="tp-price" data-from="%d">%s</p><p class="tp-note">%s</p>'
                       % (price, label(price, lang), note), page)
    page = re.sub(r'<li class="tp-from">.*?</li>', "", page)
    page = SPEC.sub("", page)
    if price is not None:
        page, chips = re.subn(r'(<ul class="dp-chips">)',
                              lambda m: m.group(1) + '<li class="tp-from"><span>%s</span></li>' % label(price, lang), page, count=1)
        spec = '"priceSpecification": {"@type": "UnitPriceSpecification", "minPrice": %d, "priceCurrency": "EUR", "unitText": "person"}, ' % price
        page, offers = re.subn(r'("offers": \{"@type": "Offer", "url": "[^"]*", )(?="availability")',
                               lambda m: m.group(1) + spec, page, count=1)
        if chips != 1 or offers != 1:
            sys.exit("%s: price chip or Offer block not found" % url)
    return page


def update_cards(page, url, prices):
    lang = lang_of(url)

    def one(m):
        card = re.sub(r'<p class="from">.*?</p>\s*', "", m.group(0))
        href = re.search(r'href="([^"#?]*)', card).group(1).replace(SITE, "")
        target = os.path.normpath(os.path.join(url, href)).replace(os.sep, "/").rstrip("/") + "/"
        price = prices.get(target, (None,))[0]
        if price is not None:
            card = card.replace('<span class="more">', '<p class="from">%s</p>\n  <span class="more">' % label(price, lang), 1)
        return card
    return CARD.sub(one, page)


def main():
    check, data = "--check" in sys.argv, load()
    docs = dict(pages())
    prices, changed = tour_prices(docs, data), []
    for url, old in docs.items():
        new = old
        if url in prices:
            new = update_tour(new, url, *prices[url], data["group_size"])
        new = update_cards(new, url, prices)
        if new != old:
            changed.append(url)
            if not check:
                with open(os.path.join(ROOT, url.strip("/"), "index.html"), "w", encoding="utf-8", newline="") as f:
                    f.write(new)
    priced = sum(p[0] is not None for p in prices.values())
    print("%d of %d tour pages have a price; %d pages %s"
          % (priced, len(prices), len(changed), "out of date" if check else "updated"))
    if check and changed:
        sys.exit(1)


if __name__ == "__main__":
    main()
