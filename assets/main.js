
/* Google Tag Manager / GA4 events (dataLayer) */
window.dataLayer = window.dataLayer || [];
function fmtTrack(ev, params) { var o = { event: ev }; for (var k in params) o[k] = params[k]; window.dataLayer.push(o); }
document.addEventListener("click", function (e) {
  var a = e.target.closest ? e.target.closest("a[href]") : null; if (!a) return;
  var h = a.getAttribute("href");
  if (h.indexOf("wa.me/") > -1 || h.indexOf("whatsapp.com") > -1) fmtTrack("whatsapp_click", { link_url: h.split("?")[0], page_path: location.pathname });
  else if (h.indexOf("tel:") === 0) fmtTrack("phone_click", { page_path: location.pathname });
  else if (h.indexOf("mailto:") === 0) fmtTrack("email_click", { page_path: location.pathname });
}, true);
/* Every form of the site is sent by email with this function (service: Web3Forms).
   The key is public by design: it can only send to the owner's inbox. To change service, change it here only.
   Before, FormSubmit sent the emails; its domain went offline on 30 Dec 2026. */
var FMT_FORM_KEY = "WEB3FORMS_ACCESS_KEY";
function fmtSend(subject, replyTo, fields) {
  var d = { access_key: FMT_FORM_KEY, subject: subject, replyto: replyTo, from_name: "Favorites Morocco Tours web" };
  for (var k in fields) d[k] = fields[k];
  var late = new Promise(function (_, no) { setTimeout(function () { no(new Error("timeout")); }, 15000); });
  return Promise.race([late, fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(d) })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.success !== true) throw new Error("fail"); }); })])
    .catch(function (e) { fmtTrack("form_error", { reason: e.message, page_path: location.pathname }); throw e; });
}
(function () {
  var WA = "212786278943";
  var header = document.querySelector("header.site");
  window.addEventListener("scroll", function () {
    header.classList.toggle("scrolled", window.scrollY > 40);
  });

  // Mobile menu
  var burger = document.querySelector(".burger");
  var menu = document.querySelector(".menu");
  burger.addEventListener("click", function () {
    var open = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
  });
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { menu.classList.remove("open"); });
  });

  // Tour filters
  var chips = document.querySelectorAll(".chip");
  var cards = document.querySelectorAll(".card[data-cat]");
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      chips.forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      c.classList.add("on"); c.setAttribute("aria-pressed", "true");
      var f = c.dataset.filter;
      cards.forEach(function (card) {
        card.classList.toggle("hide", f !== "all" && card.dataset.cat.indexOf(f) === -1);
      });
    });
  });

  // Group calculator (30% off from 16 travellers)
  var range = document.getElementById("pax");
  if (range) {
    var paxOut = document.getElementById("paxOut");
    var discOut = document.getElementById("discOut");
    var upd = function () {
      paxOut.textContent = range.value;
      discOut.textContent = range.value >= 16 ? "-30%" : (16 - range.value) + " " + discOut.dataset.more;
    };
    range.addEventListener("input", upd); upd();
  }

  // Forms -> WhatsApp message (no server needed on GitHub Pages)
  document.querySelectorAll("form[data-wa]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var lines = [];
      new FormData(form).forEach(function (v, k) { if (v) lines.push(k + ": " + v); });
      var msg = form.dataset.intro + "\n" + lines.join("\n");
      window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    });
  });

  // Reveal on scroll
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  /* Footer copyright: always the current year */
  document.querySelectorAll(".ff-bottom p").forEach(function (p) {
    if (/^© \d{4} /.test(p.textContent)) p.textContent = p.textContent.replace(/\d{4}/, new Date().getFullYear());
  });
})();

/* Favorites Morocco Tours - trip planner link in the Tours menu, in the page's language */
(function () {
  var L = {
    en: ["/morocco-trip-planner/", "Trip planner", "Find the tour that fits you"],
    es: ["/es/planificador-de-viaje-a-marruecos/", "Planificador de viaje", "Encuentra el tour ideal para ti"],
    pt: ["/pt/planejador-de-viagem-ao-marrocos/", "Planejador de viagem", "Encontre o tour ideal para você"],
    it: ["/it/pianifica-il-tuo-viaggio-in-marocco/", "Pianifica il viaggio", "Trova il tour adatto a te"]
  }[(document.documentElement.lang || "en").slice(0, 2)];
  var more = document.querySelector("#fh-nav .fh-more");
  if (!L || !more) return;
  var li = document.createElement("li");
  li.innerHTML = '<a href="' + L[0] + '"' + (location.pathname === L[0] ? ' aria-current="page"' : "") + '><span class="fh-ico"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"></rect><path d="M8 3v4M16 3v4M3.5 10h17M9 15l2 2 4-4"></path></svg></span><span><strong>' + L[1] + "</strong><small>" + L[2] + "</small></span></a>";
  more.parentNode.insertBefore(li, more);
})();

/* Favorites Morocco Tours - mega menu (fm-): photo panel, headings and extra links, in the page's language.
   Builds on the plain menu that is in the HTML, so the menu still works without this block. Photos: assets/menu/ */
(function () {
  var nav = document.getElementById("fh-nav");
  if (!nav) return;
  var subs = nav.querySelectorAll(".fh-menu > .has-sub");
  if (subs.length !== 4) return;
  var src = document.currentScript && document.currentScript.src;
  var pics = src ? src.replace(/main\.js.*$/, "menu/") : "/assets/menu/";
  var CHEV = '<svg class="s fh-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>';
  /* heads: About, Tours, Day trips, Activities. tour: featured tour. all: prefix of the "all day trips" links.
     guides and trips: [link, title, text] */
  var T = {
    en: {
      heads: ["Get to know us and Morocco", "Choose your starting city", "Private day trips", "Things to do in Morocco"],
      all: "All trips",
      tour: ["/3-days-tour-from-marrakech-to-desert/", "3 days from Marrakech to Merzouga", "A night in the desert and a camel ride"],
      guides: [["/private-tours-in-morocco/", "Private tours", "Your own driver, your route"], ["/best-time-to-visit-morocco/", "Best time to visit", "Morocco month by month"]],
      trips: [["/essaouira-on-a-full-day-trip-from-marrakech/", "Essaouira", "Atlantic port and medina"], ["/ouzoud-waterfalls-day-trip-from-marrakech/", "Ouzoud waterfalls", "The falls and their wild monkeys"], ["/ourika-valley-day-trip-from-marrakech/", "Ourika Valley", "Berber villages in the Atlas"], ["/imlil-valley-day-trip-from-marrakech/", "Imlil Valley", "At the foot of Mount Toubkal"], ["/ait-ben-haddou-day-trip-from-marrakech/", "Ait Ben Haddou", "UNESCO World Heritage kasbah"], ["/volubilis-day-trip-from-fes/", "Volubilis and Meknes", "Roman ruins, from Fes"]]
    },
    es: {
      heads: ["Conócenos y conoce Marruecos", "Elige tu ciudad de salida", "Excursiones privadas de un día", "Qué hacer en Marruecos"],
      all: "Todas",
      tour: ["/es/tour-de-3-dias-por-el-desierto-desde-marrakech/", "3 días de Marrakech a Merzouga", "Noche en el desierto y paseo en camello"],
      guides: [["/es/tours-privados-por-marruecos/", "Tours privados", "Tu conductor, tu ruta"], ["/es/mejor-epoca-para-visitar-marruecos/", "Mejor época para viajar", "Marruecos mes a mes"]],
      trips: [["/es/excursion-de-un-dia-a-essaouira-desde-marrakech/", "Essaouira", "Puerto atlántico y medina"], ["/es/excursion-a-las-cascadas-de-ouzoud-desde-marrakech/", "Cascadas de Ouzoud", "Saltos de agua y monos en libertad"], ["/es/excursion-al-valle-del-ourika-desde-marrakech/", "Valle del Ourika", "Pueblos bereberes del Atlas"], ["/es/excursion-al-valle-de-imlil-desde-marrakech/", "Valle de Imlil", "A los pies del monte Toubkal"], ["/es/excursion-de-un-dia-a-ait-ben-haddou-desde-marrakech/", "Ait Ben Haddou", "Kasbah Patrimonio de la Humanidad"], ["/es/excursion-a-volubilis-desde-fez/", "Volubilis y Meknes", "Ruinas romanas, desde Fez"]]
    },
    pt: {
      heads: ["Conheça a gente e o Marrocos", "Escolha sua cidade de partida", "Passeios privados de um dia", "O que fazer no Marrocos"],
      all: "Todos",
      tour: ["/pt/tour-de-3-dias-de-marrakech-ao-deserto/", "3 dias de Marrakech a Merzouga", "Noite no deserto e passeio de camelo"],
      guides: [["/pt/tours-privados-pelo-marrocos/", "Tours privados", "Seu motorista, seu roteiro"], ["/pt/melhor-epoca-para-visitar-o-marrocos/", "Melhor época para viajar", "Marrocos mês a mês"]],
      trips: [["/pt/passeio-de-um-dia-a-essaouira-saindo-de-marrakech/", "Essaouira", "Porto atlântico e medina"], ["/pt/passeio-as-cachoeiras-de-ouzoud-saindo-de-marrakech/", "Cachoeiras de Ouzoud", "Quedas d’água e macacos em liberdade"], ["/pt/passeio-ao-vale-do-ourika-saindo-de-marrakech/", "Vale do Ourika", "Aldeias berberes do Atlas"], ["/pt/passeio-ao-vale-de-imlil-saindo-de-marrakech/", "Vale de Imlil", "Aos pés do monte Toubkal"], ["/pt/passeio-de-um-dia-a-ait-ben-haddou-saindo-de-marrakech/", "Ait Ben Haddou", "Kasbah Patrimônio da Humanidade"], ["/pt/passeio-a-volubilis-saindo-de-fez/", "Volubilis e Meknes", "Ruínas romanas, saindo de Fez"]]
    },
    it: {
      heads: ["Scopri noi e il Marocco", "Scegli la città di partenza", "Escursioni private di un giorno", "Cosa fare in Marocco"],
      all: "Tutte",
      tour: ["/it/tour-di-3-giorni-da-marrakech-al-deserto/", "3 giorni da Marrakech a Merzouga", "Notte nel deserto e giro in cammello"],
      guides: [["/it/tour-privati-in-marocco/", "Tour privati", "Il tuo autista, il tuo itinerario"], ["/it/periodo-migliore-per-visitare-il-marocco/", "Quando andare", "Il Marocco mese per mese"]],
      trips: [["/it/escursione-a-essaouira-da-marrakech/", "Essaouira", "Porto atlantico e medina"], ["/it/escursione-alle-cascate-di-ouzoud-da-marrakech/", "Cascate di Ouzoud", "Salti d’acqua e scimmie in libertà"], ["/it/escursione-valle-ourika-da-marrakech/", "Valle dell’Ourika", "Villaggi berberi dell’Atlante"], ["/it/escursione-valle-di-imlil-da-marrakech/", "Valle di Imlil", "Ai piedi del monte Toubkal"], ["/it/escursione-ad-ait-ben-haddou-da-marrakech/", "Ait Ben Haddou", "Kasbah Patrimonio dell’Umanità"], ["/it/escursione-a-volubilis-da-fes/", "Volubilis e Meknes", "Rovine romane, da Fes"]]
    }
  };
  var t = T[(document.documentElement.lang || "en").slice(0, 2)] || T.en;
  /* Photo of each link, in the order shown. The city links change order between languages: matched by name. */
  var PICS = [["caravan", "kasbah", "dunes", "ourika"], null, ["essaouira", "ouzoud", "ourika", "imlil", "kasbah", "volubilis", "marrakech", "fes"], ["imlil", "agafay", "marrakech", "marrakech", "merzouga", "camp", "dunes", "caravan"]];
  var START = [0, -1, 4, 5]; /* photo shown first; -1 = the featured tour */
  var CITY = [[/marrakech/, "marrakech"], [/fe[sz]/, "fes"], [/casablanca/, "casablanca"], [/tang/, "tangier"], [/errachidia/, "errachidia"], [/plan/, "planner"]];

  function item(d) {
    var li = document.createElement("li");
    li.innerHTML = '<a href="' + d[0] + '"><span class="fh-ico"></span><span><strong>' + d[1] + "</strong><small>" + d[2] + "</small></span></a>";
    return li;
  }

  subs.forEach(function (li, i) {
    var ul = li.querySelector(".fh-sub"), link = li.querySelector(".fh-link");
    if (!link.querySelector(".fh-chev")) link.insertAdjacentHTML("beforeend", CHEV);

    if (i === 0) t.guides.forEach(function (d) { ul.appendChild(item(d)); });
    if (i === 2) {
      var first = ul.firstElementChild;
      ul.querySelectorAll("li").forEach(function (x) {
        var s = x.querySelector("strong"), n = s.textContent;
        s.textContent = t.all + " " + n.charAt(0).toLowerCase() + n.slice(1);
        x.classList.add("fm-foot");
      });
      t.trips.forEach(function (d) { ul.insertBefore(item(d), first); });
    }
    var more = ul.querySelector(".fh-more");
    if (more) more.classList.add("fm-foot");

    var head = document.createElement("li");
    head.className = "fm-head";
    head.textContent = t.heads[i];
    ul.insertBefore(head, ul.firstChild);

    /* Photo panel (computers): repeats the link being pointed at, so it is hidden from screen readers and the Tab key */
    var box = document.createElement("li");
    box.className = "fm-pic";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<a tabindex="-1"><span class="fm-imgs"></span><span class="fm-cap"><strong></strong><small></small></span></a>';
    ul.appendChild(box);
    ul.classList.add("fm");
    var imgs = box.querySelector(".fm-imgs"), now = "";

    function label(d) {
      box.firstChild.href = d.href;
      box.querySelector("strong").textContent = d.title;
      box.querySelector("small").textContent = d.text;
    }

    function show(d) {
      label(d);
      if (d.pic === now) return;
      now = d.pic;
      var im = new Image();
      im.alt = "";
      im.onload = function () {
        if (now !== d.pic) return;
        imgs.appendChild(im);
        setTimeout(function () { while (im.parentNode && im.previousSibling) imgs.removeChild(im.previousSibling); }, 450);
      };
      im.src = pics + d.pic + ".webp";
    }

    var list = [];
    ul.querySelectorAll("li:not(.fm-pic) > a:not(.fh-gl)").forEach(function (a, n) {
      var href = a.getAttribute("href"), slug = href.replace(/\/+$/, "").split("/").pop(), pic = "all";
      if (PICS[i]) pic = PICS[i][n] || "dunes";
      else CITY.some(function (c) { if (c[0].test(slug)) { pic = c[1]; return true; } return false; });
      var d = { href: href, title: a.querySelector("strong").textContent, text: a.querySelector("small").textContent, pic: pic };
      list.push(d);
      a.addEventListener("mouseenter", function () { show(d); });
      a.addEventListener("focus", function () { show(d); });
      /* small photo instead of the icon in the phone menu; lazy, so it loads only when the section is opened */
      var ico = a.querySelector(".fh-ico");
      if (ico && !a.parentNode.classList.contains("fm-foot") && pic !== "planner") {
        ico.classList.add("fm-thumb");
        ico.innerHTML = '<img src="' + pics + pic + '-s.webp" alt="" width="52" height="52" loading="lazy" decoding="async">';
      }
    });
    var start = START[i] < 0 ? { href: t.tour[0], title: t.tour[1], text: t.tour[2], pic: "merzouga" } : list[START[i]];
    /* Link and text from the start (the photo waits for the first hover): Google counts a link without href as an error */
    label(start);

    var ready = false;
    function open() {
      if (window.innerWidth <= 1100) return;
      if (!ready) {
        ready = true;
        show(start);
        list.forEach(function (d) { new Image().src = pics + d.pic + ".webp"; });
      }
    }
    li.addEventListener("mouseenter", open);
    li.addEventListener("focusin", open);
    li.addEventListener("mouseleave", function () { li.classList.remove("fm-off"); if (ready) show(start); });
    li.addEventListener("focusout", function (e) { if (!li.contains(e.relatedTarget)) li.classList.remove("fm-off"); });
  });

  /* Escape closes the open panel */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    subs.forEach(function (li) { if (li.matches(":hover, :focus-within")) li.classList.add("fm-off"); });
  });
})();

/* Favorites Morocco Tours — premium header (fh-) */
(function () {
  var h = document.getElementById('fh');
  if (!h) return;
  var nav = document.getElementById('fh-nav');
  var burger = h.querySelector('.fh-burger');
  var overlay = h.querySelector('.fh-overlay');
  var openLabel = burger.getAttribute('aria-label');
  var closeLabel = burger.getAttribute('data-close') || openLabel;

  function onScroll() { h.classList.toggle('is-scrolled', window.scrollY > 30); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    overlay.classList.toggle('is-open', open);
    document.body.classList.toggle('fh-lock', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? closeLabel : openLabel);
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  overlay.addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1100) setMenu(false); });

  h.querySelectorAll('.fh-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var li = btn.parentElement;
      var open = !li.classList.contains('is-open');
      li.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });


  h.querySelectorAll('.fh-gl').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (window.innerWidth > 1100) return;
      e.preventDefault();
      var g = a.parentElement, open = !g.classList.contains('is-open');
      g.classList.toggle('is-open', open);
      a.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      var f = a.getAttribute('data-filter');
      if (f) {
        var b = document.querySelector('#tours [data-filter="' + f + '"]');
        if (b) b.click();
      }
      if ((a.getAttribute('href') || '').charAt(0) === '#') setMenu(false);
    });
  });

  var links = Array.prototype.slice.call(h.querySelectorAll('.fh-menu > li > .fh-link[href^="#"]'));
  if ('IntersectionObserver' in window && links.length) {
    var map = {};
    links.forEach(function (l) {
      var id = l.getAttribute('href').slice(1);
      if (document.getElementById(id)) map[id] = l;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var l = map[en.target.id];
        if (!l) return;
        links.forEach(function (x) { x.classList.remove('is-active'); });
        l.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }
})();

/* Favorites Morocco Tours — hero search (fhh-) */
(function () {
  var f = document.querySelector('form[data-fhh]');
  if (!f) return;
  var out = f.querySelector('output'), n = 2;
  function render() { out.textContent = n + ' ' + (n === 1 ? out.getAttribute('data-one') : out.getAttribute('data-many')); }
  f.querySelectorAll('.fhh-step').forEach(function (b) {
    b.addEventListener('click', function () { n = Math.min(60, Math.max(1, n + Number(b.getAttribute('data-step')))); render(); });
  });
  var d = f.querySelector('input[type="date"]');
  if (d) d.min = new Date().toISOString().slice(0, 10);
  function go(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var c = document.getElementById('contact');
    if (c) {
      var cd = c.querySelector('input[type="date"]'); if (cd && d && d.value) cd.value = d.value;
      var cn = c.querySelector('input[type="number"]'); if (cn) cn.value = n;
    }
    var dest = f.elements.dest.value, exp = f.elements.exp.value;
    if (exp === 'daytrip') { go('day-trips'); return; }
    var ok = { marrakech: 1, fes: 1, casablanca: 1, errachidia: 1 };
    var key = ok[dest] ? dest : (exp === 'imperial' ? 'fes' : 'all');
    var chip = document.querySelector('#tours [data-filter="' + key + '"]');
    if (chip) chip.click();
    go('tours');
  });
  render();
})();

/* Favorites Morocco Tours - language dropdown */
(function () {
  var dd = document.querySelector(".fh-langdd");
  if (!dd) return;
  var btn = dd.querySelector(".fh-langbtn");
  function set(open) {
    dd.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  btn.addEventListener("click", function (e) { e.stopPropagation(); set(!dd.classList.contains("is-open")); });
  document.addEventListener("click", function (e) { if (!dd.contains(e.target)) set(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
})();

/* Favorites Morocco Tours - tour & day-trip cards (fc-) */
(function () {
  var T = {
    en: ["Night in a Merzouga desert camp","Camel ride in the Erg Chebbi dunes","One-way trip ending in Fes","One-way trip ending in Marrakech","Round trip back to Fes","Private 4x4 with your driver","A night in the Sahara desert","Private driver for the whole trip","Flexible, tailor-made itinerary","Night in a Zagora desert camp","Camel ride at sunset","Ait Ben Haddou & the Draa Valley","Hotel or riad pick-up","Private driver","Back the same evening","Day trip","Ends in Fes","Ends in Marrakech","Round trip","Private tour","View tour","View day trip"],
    es: ["Noche en un campamento en Merzouga","Paseo en camello por las dunas de Erg Chebbi","Ruta de ida que termina en Fez","Ruta de ida que termina en Marrakech","Ida y vuelta a Fez","4x4 privado con tu conductor","Una noche en el desierto del Sáhara","Conductor privado todo el viaje","Itinerario flexible y a medida","Noche en un campamento en Zagora","Paseo en camello al atardecer","Ait Ben Haddou y el valle del Draa","Recogida en tu hotel o riad","Conductor privado","Vuelta el mismo día","Excursión de un día","Termina en Fez","Termina en Marrakech","Ida y vuelta","Tour privado","Ver tour","Ver excursión"],
    pt: ["Noite em acampamento em Merzouga","Passeio de camelo nas dunas de Erg Chebbi","Roteiro só de ida terminando em Fez","Roteiro só de ida terminando em Marrakech","Ida e volta a Fez","4x4 privado com seu motorista","Uma noite no deserto do Saara","Motorista particular a viagem toda","Roteiro flexível e sob medida","Noite em acampamento em Zagora","Passeio de camelo ao pôr do sol","Ait Ben Haddou e o Vale do Draa","Busca no hotel ou riad","Motorista particular","Volta no mesmo dia","Passeio de um dia","Termina em Fez","Termina em Marrakech","Ida e volta","Tour privado","Ver tour","Ver passeio"],
    it: ["Notte in un campo tendato a Merzouga","Escursione in cammello sulle dune di Erg Chebbi","Viaggio di sola andata fino a Fes","Viaggio di sola andata fino a Marrakech","Andata e ritorno a Fes","4x4 privato con il tuo autista","Una notte nel deserto del Sahara","Autista privato per tutto il viaggio","Itinerario flessibile e su misura","Notte in un campo tendato a Zagora","Escursione in cammello al tramonto","Ait Ben Haddou e la Valle del Draa","Partenza dal tuo hotel o riad","Autista privato","Rientro in giornata","Escursione","Fine a Fes","Fine a Marrakech","Andata e ritorno","Tour privato","Vedi tour","Vedi escursione"]
  };
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var t = T[lang] || T.en;
  var me = document.currentScript && document.currentScript.src;
  var assets = me ? me.replace(/main.js.*$/, "") : "";
  /* Photos stored in this repository (assets/). Add more: "part-of-tour-url": "file.jpg" */
  /* Fallbacks: by city + number of days, and day trips by place name (works in every language) */
  var BYCAT = {
      "marrakech-2": "cards/zagora-oasis.jpg",
      "marrakech-3": "cards/camels-merzouga.jpg",
      "marrakech-4": "cards/caravan-sunset.jpg",
      "marrakech-5": "cards/merzouga-dunes.jpg",
      "marrakech-6": "cards/caravan-shadows.jpg",
      "marrakech-7": "cards/sahara-camp-night.jpg",
      "marrakech fes-3": "cards/marrakech-jemaa-el-fna.jpg",
      "marrakech fes-4": "cards/fes-tannery.jpg",
      "marrakech fes-5": "cards/fes-medina.jpg",
      "marrakech-12": "cards/chefchaouen.jpg",
      "casablanca-6": "cards/casablanca-hassan-ii-mosque.jpg",
      "casablanca-7": "cards/fes-medina.jpg",
      "casablanca-8": "cards/chefchaouen.jpg",
      "casablanca-10": "cards/rabat-kasbah-udayas.jpg",
      "casablanca-15": "cards/essaouira.jpg",
      "errachidia-3": "cards/errachidia-oasis.jpg",
      "errachidia-4": "cards/caravan-shadows.jpg",
      "tangier-15": "cards/tangier.jpg",
      "tangier-12": "cards/tangier-harbor.jpg",
      "tangier-10": "cards/chefchaouen-blue-alley.jpg",
      "tangier-7": "cards/rabat-kasbah-udayas.jpg",
      "tangier-6": "cards/chefchaouen.jpg",
      "fes-6": "cards/chefchaouen-blue-alley.jpg",
      "fes-5": "cards/merzouga-dunes.jpg"
  };
  var DAYIMG = [["Ait Ben Haddou","ait-ben-haddou-kasbah-morocco.jpg"],["Agafay","cards/agafay-desert.jpg"],["Ouzoud","cards/ouzoud-waterfalls.jpg"],["Ourika","cards/ourika-valley.jpg"],["Imlil","cards/imlil-atlas.jpg"],["Essaouira","cards/essaouira.jpg"],["Volubilis","cards/volubilis.jpg"]];
  var IMG = {
      "2-days-tour-from-marrakech-to-zagora": "cards/zagora-oasis.jpg",
      "3-days-tour-from-marrakech-to-desert": "cards/camels-merzouga.jpg",
      "4-days-tour-from-marrakech-to-the-sahara-desert": "cards/caravan-sunset.jpg",
      "5-days-tour-from-marrakech-to-the-sahara-desert": "cards/merzouga-dunes.jpg",
      "6-days-tour-from-marrakech-to-the-sahara-desert": "cards/caravan-shadows.jpg",
      "7-days-private-tour-from-marrakech-to-the-sahara-desert": "cards/sahara-camp-night.jpg",
      "3-days-tour-from-marrakech-to-fes": "cards/marrakech-jemaa-el-fna.jpg",
      "4-days-tour-from-marrakech-to-fes": "cards/fes-tannery.jpg",
      "5-days-tour-from-marrakech-to-fes": "cards/fes-medina.jpg",
      "12-day-tour-marrakech-to-sahara": "cards/chefchaouen.jpg",
      "6-days-fes-to-marrakech-tour-mountains-desert-imperial-cities": "cards/chefchaouen-blue-alley.jpg",
      "5-days-fes-to-merzouga-marrakech-tour": "cards/merzouga-dunes.jpg",
      "4-days-desert-tour-from-fes-to-marrakech": "cards/caravan-sunset.jpg",
      "4-days-desert-tour-from-fes-to-fes": "cards/fes-tannery.jpg",
      "3-days-tour-from-fes-to-marrakech": "cards/sahara-camp-night.jpg",
      "3-days-tour-from-fes-to-merzouga-sahara": "cards/camels-merzouga.jpg",
      "6-days-tour-from-casablanca": "cards/casablanca-hassan-ii-mosque.jpg",
      "7-days-private-tour-from-casablanca": "cards/fes-medina.jpg",
      "8-days-private-tour-from-casablanca": "cards/chefchaouen.jpg",
      "10-days-morocco-itinerary-from-casablanca": "cards/rabat-kasbah-udayas.jpg",
      "15-days-tour-through-morocco-from-casablanca": "cards/essaouira.jpg",
      "15-days-morocco-tour-from-tangier": "cards/tangier.jpg",
      "12-days-tour-from-tangier": "cards/tangier-harbor.jpg",
      "10-days-tour-from-tangier": "cards/chefchaouen-blue-alley.jpg",
      "7-days-tour-from-tangier": "cards/rabat-kasbah-udayas.jpg",
      "6-days-tour-from-tangier-to-marrakech": "cards/chefchaouen.jpg",
      "3-days-desert-tour-from-errachidia": "cards/errachidia-oasis.jpg",
      "4-days-tour-from-errachidia-to-marrakech": "cards/caravan-shadows.jpg",
      "agafay-desert-quad-bike-and-camel-ride": "cards/agafay-desert.jpg",
      "ouzoud-waterfalls-day-trip-from-marrakech": "cards/ouzoud-waterfalls.jpg",
      "ourika-valley-day-trip-from-marrakech": "cards/ourika-valley.jpg",
      "imlil-valley-day-trip-from-marrakech": "cards/imlil-atlas.jpg",
      "essaouira-on-a-full-day-trip-from-marrakech": "cards/essaouira.jpg",
      "volubilis-day-trip-from-fes": "cards/volubilis.jpg",
      "ait-ben-haddou-day-trip-from-marrakech": "ait-ben-haddou-kasbah-morocco.jpg"
  };
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  document.querySelectorAll("a.card").forEach(function (c) {
    if (c.classList.contains("fc")) return;
    var h = c.getAttribute("href") || "";
    var routeEl = c.querySelector(".route"), daysEl = c.querySelector(".days"), thumb = c.querySelector(".thumb"), more = c.querySelector(".more");
    if (!thumb || !daysEl || !more) return;
    var route = routeEl ? routeEl.textContent : "";
    var n = parseInt(daysEl.textContent, 10) || 1;
    var word = daysEl.textContent.replace(/[0-9]+/, "").trim();
    var day = !!c.closest("#day-trips") || n === 1 || /day-trip|quad-bike|essaouira-on/.test(h);
    var round = /fes-to-fes/.test(h);
    var endFes = !round && (/marrakech-to-fes/.test(h) || /-to-fes.?$/.test(h));
    var endMar = /-to-marrakech/.test(h);
    var pts, chip = endFes ? t[16] : endMar ? t[17] : round ? t[18] : t[19];
    if (day) { pts = [t[12], t[13], t[14]]; chip = t[15]; }
    else if (/zagora/.test(h)) { pts = [t[9], t[10], t[11]]; }
    else if (/Merzouga|Erg Chebbi/.test(route) && n < 7) { pts = [t[0], t[1], endFes ? t[2] : endMar ? t[3] : round ? t[4] : t[5]]; }
    else { pts = [t[6], t[7], t[8]]; }
    daysEl.innerHTML = "<b>" + n + "</b><small>" + word + "</small>";
    var chipEl = document.createElement("span"); chipEl.className = "fc-chip"; chipEl.textContent = chip; thumb.appendChild(chipEl);
    var slug = h.split("/").filter(Boolean).pop() || "";
    var ttl = (c.querySelector("h3") || {}).textContent || "";
    var file = "";
    if (day) {
      DAYIMG.forEach(function (d) { if (!file && ttl.indexOf(d[0]) > -1) file = d[1]; });
    }
    if (!file) file = IMG[slug] || BYCAT[(c.getAttribute("data-cat") || "") + "-" + n] || "";
    if (file && assets) {
      var im = document.createElement("img"); im.className = "fc-img"; im.loading = "lazy"; im.decoding = "async"; im.width = 900; im.height = 675;
      /* Phone-sized copies made by tools/perf/optimize.py */
      var opt = assets + "opt/" + file.replace(/\.\w+$/, "").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
      im.sizes = "(max-width:640px) 100vw, 400px"; im.srcset = opt + "-480.webp 480w, " + opt + "-800.webp 800w";
      im.src = assets + file; im.alt = ttl;
      thumb.insertBefore(im, thumb.firstChild.nextSibling); thumb.classList.add("fc-has-img");
    }
    var ul = document.createElement("ul"); ul.className = "fc-pts";
    pts.forEach(function (p) { var li = document.createElement("li"); li.textContent = p; ul.appendChild(li); });
    if (routeEl) routeEl.after(ul); else more.before(ul);
    more.innerHTML = (day ? t[21] : t[20]) + '<span class="fc-go">' + ARROW + "</span>";
    c.classList.add("fc");
  });
})();

/* Favorites Morocco Tours - "Book your tour" email form (bk-) */
(function () {
  var WA = "212786278943";
  /* If a form fails: two buttons that keep what the visitor wrote, WhatsApp and their own email app */
  function fmtWaBtn(box, text, subject) {
    var a = document.createElement("a");
    a.className = "fmt-wa-fallback"; a.target = "_blank"; a.rel = "noopener";
    a.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(text);
    a.textContent = "WhatsApp \u2192";
    var m = document.createElement("a");
    m.className = "fmt-wa-fallback fmt-wa-fallback--mail";
    m.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
    m.textContent = "Email \u2192";
    box.appendChild(document.createElement("br")); box.appendChild(a); box.appendChild(m);
  }
  var MAIL = "contact@favoritesmoroccotours.com";
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var S = {
    en: { kicker: "Private tour request", title: "Book your Morocco tour", sub: "Tell us your plans and we reply by email within 24 hours with a tailor-made itinerary and price.",
      name: "Full name", email: "Email", phone: "WhatsApp / phone", tour: "What would you like to book?", date: "Arrival date", adults: "Adults", kids: "Children", msg: "Your message",
      msgPh: "Cities you want to see, hotel style, special requests...", send: "Send my request", sending: "Sending...", close: "Close",
      tours: ["Sahara desert tour from Marrakech", "Tour from Fes", "Tour from Casablanca", "Tour from Tangier", "Tour from Errachidia", "Day trip", "Merzouga luxury camp packages", "Tailor-made trip"],
      ok: "Thank you! Your request has been sent.", ok2: "We will reply by email within 24 hours. For a faster answer, write to us on WhatsApp.",
      fail: "The form could not be sent. Tap below to send your request on WhatsApp, or write to contact@favoritesmoroccotours.com.",
      trust: ["Reply within 24 h", "20% deposit, rest paid in Morocco", "Free cancellation up to 14 days"], or: "Prefer WhatsApp?", subject: "New tour request", miss: "Please fill in the required fields (name and email).", sending2: "Sending your request…", failT: "Not sent" },
    es: { kicker: "Solicitud de viaje privado", title: "Reserva tu viaje a Marruecos", sub: "Cuéntanos tus planes y te respondemos por email en menos de 24 horas con un itinerario a medida y el precio.",
      name: "Nombre completo", email: "Email", phone: "WhatsApp / teléfono", tour: "¿Qué quieres reservar?", date: "Fecha de llegada", adults: "Adultos", kids: "Niños", msg: "Tu mensaje",
      msgPh: "Ciudades que quieres ver, tipo de alojamiento, peticiones especiales...", send: "Enviar mi solicitud", sending: "Enviando...", close: "Cerrar",
      tours: ["Tour por el desierto desde Marrakech", "Tour desde Fez", "Tour desde Casablanca", "Tour desde Tánger", "Tour desde Errachidia", "Excursión de un día", "Paquetes campamento de lujo Merzouga", "Viaje a medida"],
      ok: "¡Gracias! Tu solicitud se ha enviado.", ok2: "Te responderemos por email en menos de 24 horas. Para una respuesta más rápida, escríbenos por WhatsApp.",
      fail: "No se pudo enviar el formulario. Pulsa abajo para enviar tu solicitud por WhatsApp, o escríbenos a contact@favoritesmoroccotours.com.",
      trust: ["Respuesta en 24 h", "20% de depósito, resto en Marruecos", "Cancelación gratis hasta 14 días"], or: "¿Prefieres WhatsApp?", subject: "Nueva solicitud de viaje", miss: "Por favor, rellena los campos obligatorios (nombre y email).", sending2: "Enviando tu solicitud…", failT: "No enviado" },
    pt: { kicker: "Pedido de viagem privada", title: "Reserve sua viagem ao Marrocos", sub: "Conte seus planos e respondemos por e-mail em até 24 horas com um roteiro sob medida e o preço.",
      name: "Nome completo", email: "E-mail", phone: "WhatsApp / telefone", tour: "O que você quer reservar?", date: "Data de chegada", adults: "Adultos", kids: "Crianças", msg: "Sua mensagem",
      msgPh: "Cidades que quer conhecer, tipo de hospedagem, pedidos especiais...", send: "Enviar meu pedido", sending: "Enviando...", close: "Fechar",
      tours: ["Tour pelo deserto saindo de Marrakech", "Tour saindo de Fez", "Tour saindo de Casablanca", "Tour saindo de Tânger", "Tour saindo de Errachidia", "Passeio de um dia", "Pacotes acampamento de luxo Merzouga", "Viagem sob medida"],
      ok: "Obrigado! Seu pedido foi enviado.", ok2: "Responderemos por e-mail em até 24 horas. Para uma resposta mais rápida, fale conosco pelo WhatsApp.",
      fail: "Não foi possível enviar o formulário. Toque abaixo para enviar seu pedido pelo WhatsApp, ou escreva para contact@favoritesmoroccotours.com.",
      trust: ["Resposta em 24 h", "Sinal de 20%, restante no Marrocos", "Cancelamento grátis até 14 dias"], or: "Prefere WhatsApp?", subject: "Novo pedido de viagem", miss: "Preencha os campos obrigatórios (nome e e-mail).", sending2: "Enviando seu pedido…", failT: "Não enviado" },
    it: { kicker: "Richiesta di viaggio privato", title: "Prenota il tuo viaggio in Marocco", sub: "Raccontaci i tuoi piani: ti rispondiamo via email entro 24 ore con un itinerario su misura e il prezzo.",
      name: "Nome e cognome", email: "Email", phone: "WhatsApp / telefono", tour: "Cosa vuoi prenotare?", date: "Data di arrivo", adults: "Adulti", kids: "Bambini", msg: "Il tuo messaggio",
      msgPh: "Città che vuoi vedere, tipo di alloggio, richieste speciali...", send: "Invia la richiesta", sending: "Invio in corso...", close: "Chiudi",
      tours: ["Tour nel deserto da Marrakech", "Tour da Fes", "Tour da Casablanca", "Tour da Tangeri", "Tour da Errachidia", "Escursione di un giorno", "Pacchetti campo di lusso Merzouga", "Viaggio su misura"],
      ok: "Grazie! La tua richiesta è stata inviata.", ok2: "Ti risponderemo via email entro 24 ore. Per una risposta più rapida, scrivici su WhatsApp.",
      fail: "Non è stato possibile inviare il modulo. Tocca qui sotto per inviare la richiesta su WhatsApp, oppure scrivi a contact@favoritesmoroccotours.com.",
      trust: ["Risposta entro 24 h", "Acconto del 20%, saldo in Marocco", "Cancellazione gratuita fino a 14 giorni"], or: "Preferisci WhatsApp?", subject: "Nuova richiesta di viaggio", miss: "Compila i campi obbligatori (nome ed email).", sending2: "Invio della richiesta…", failT: "Non inviato" }
  };
  var t = S[lang] || S.en;
  /* Toast notification for form feedback */
  var fmtT, fmtTimer;
  function toast(type, title, text) {
    if (!fmtT) { fmtT = document.createElement("div"); fmtT.className = "fmt-toast"; fmtT.setAttribute("role", "status"); fmtT.setAttribute("aria-live", "polite"); document.body.appendChild(fmtT); }
    var icon = type === "load" ? '<span class="fmt-spin"></span>' : type === "ok" ? '<span class="fmt-ti ok">\u2713</span>' : '<span class="fmt-ti bad">!</span>';
    fmtT.className = "fmt-toast is-" + type;
    fmtT.innerHTML = icon + '<div><strong>' + title + '</strong>' + (text ? '<p>' + text + '</p>' : '') + '</div>';
    void fmtT.offsetWidth; fmtT.classList.add("show");
    clearTimeout(fmtTimer);
    if (type !== "load") fmtTimer = setTimeout(function () { fmtT.classList.remove("show"); }, type === "ok" ? 7000 : 6000);
  }
  var me = document.querySelector('script[src*="assets/main.js"]');
  var root = me ? me.getAttribute("src").replace(/assets\/main\.js.*$/, "") : "";
  var today = new Date().toISOString().slice(0, 10);
  function esc(s) { return String(s).replace(/[<>"]/g, ""); }
  var ico = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>'
  };
  /* On a tour page the form starts with that tour already chosen, so the request says which one it is */
  var pageTour = document.querySelector(".tp-card .tp-price") && document.querySelector(".tp-card h2");
  var opts = (pageTour ? "<option selected>" + esc(pageTour.textContent.trim()).replace(/&/g, "&amp;") + "</option>" : "") +
    t.tours.map(function (o) { return "<option>" + o + "</option>"; }).join("");
  var counter = function (n, label, v, min) {
    return '<div class="bk-field"><label>' + label + '</label><div class="bk-step"><button type="button" data-step="-1" aria-label="-">−</button><input name="' + n + '" type="number" min="' + min + '" max="40" value="' + v + '" inputmode="numeric"><button type="button" data-step="1" aria-label="+">+</button></div></div>';
  };
  var html =
    '<div class="bk" id="bk" role="dialog" aria-modal="true" aria-labelledby="bk-title" hidden><div class="bk-backdrop" data-close></div>' +
    '<div class="bk-box"><button class="bk-x" type="button" data-close aria-label="' + t.close + '">' + ico.close + '</button>' +
    '<aside class="bk-side" style="background-image:linear-gradient(180deg,rgba(10,10,10,.35),rgba(10,10,10,.92)),url(' + root + 'assets/opt/cards-merzouga-dunes-800.webp)">' +
    '<img class="bk-logo" src="' + root + 'assets/logo-favorites.webp" alt="Favorites Morocco Tours" width="80" height="64" loading="lazy">' +
    '<div><span class="bk-kicker">' + t.kicker + '</span><ul class="bk-trust">' + t.trust.map(function (x) { return "<li><span>" + ico.check + "</span>" + x + "</li>"; }).join("") + '</ul>' +
    '<a class="bk-wa" href="https://wa.me/212786278943" target="_blank" rel="noopener">' + ico.wa + '<span><small>' + t.or + '</small>+212 786 278 943</span></a></div></aside>' +
    '<div class="bk-main"><div class="bk-form-wrap"><span class="bk-kicker bk-kicker--m">' + t.kicker + '</span><h2 id="bk-title">' + t.title + '</h2><p class="bk-sub">' + t.sub + '</p>' +
    '<form class="bk-form" novalidate>' +
    '<input type="text" name="_honey" class="bk-hp" aria-hidden="true" tabindex="-1" autocomplete="off">' +
    '<div class="bk-grid">' +
    '<div class="bk-field"><label for="bk-name">' + t.name + ' *</label><input id="bk-name" name="name" required autocomplete="name"></div>' +
    '<div class="bk-field"><label for="bk-email">' + t.email + ' *</label><input id="bk-email" name="email" type="email" required autocomplete="email"></div>' +
    '<div class="bk-field"><label for="bk-phone">' + t.phone + '</label><input id="bk-phone" name="phone" type="tel" autocomplete="tel"></div>' +
    '<div class="bk-field"><label for="bk-date">' + t.date + '</label><input id="bk-date" name="arrival" type="date" min="' + today + '"></div>' +
    '<div class="bk-field bk-full"><label for="bk-tour">' + t.tour + '</label><select id="bk-tour" name="tour">' + opts + '</select></div>' +
    counter("adults", t.adults, 2, 1) + counter("children", t.kids, 0, 0) +
    '<div class="bk-field bk-full"><label for="bk-msg">' + t.msg + '</label><textarea id="bk-msg" name="message" rows="3" placeholder="' + t.msgPh + '"></textarea></div>' +
    '</div><button class="bk-send" type="submit"><span>' + t.send + '</span>' + ico.send + '</button><p class="bk-err" role="alert" hidden></p></form></div>' +
    '<div class="bk-done" hidden><div class="bk-done-ico">' + ico.check + '</div><h3>' + t.ok + '</h3><p>' + t.ok2 + '</p><a class="bk-wa bk-wa--light" href="https://wa.me/212786278943" target="_blank" rel="noopener">' + ico.wa + '<span>WhatsApp +212 786 278 943</span></a></div>' +
    '</div></div></div>';
  document.body.insertAdjacentHTML("beforeend", html);
  var bk = document.getElementById("bk"), form = bk.querySelector(".bk-form"), last = null;
  function open(preset) {
    last = document.activeElement;
    bk.querySelector(".bk-form-wrap").hidden = false; bk.querySelector(".bk-done").hidden = true;
    if (preset) { var sel = form.tour; for (var i = 0; i < sel.options.length; i++) if (sel.options[i].text.toLowerCase().indexOf(preset.toLowerCase()) > -1) sel.selectedIndex = i; }
    var navOpen = document.querySelector(".fh-burger[aria-expanded=true]"); if (navOpen) navOpen.click();
    bk.hidden = false; document.documentElement.classList.add("bk-lock");
    requestAnimationFrame(function () { bk.classList.add("is-open"); });
    setTimeout(function () { form.name.focus(); }, 250);
  }
  function close() {
    bk.classList.remove("is-open"); document.documentElement.classList.remove("bk-lock");
    setTimeout(function () { bk.hidden = true; if (last) last.focus(); }, 300);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest(".fh-cta, [data-book]");
    if (a) { e.preventDefault(); open(a.getAttribute("data-book")); var px = a.getAttribute("data-pax"); if (px) form.adults.value = px; return; }
    if (e.target.closest("[data-close]")) close();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !bk.hidden) close(); });
  bk.addEventListener("click", function (e) {
    var b = e.target.closest("[data-step]"); if (!b) return;
    var inp = b.parentNode.querySelector("input"), v = (parseInt(inp.value, 10) || 0) + parseInt(b.getAttribute("data-step"), 10);
    inp.value = Math.max(parseInt(inp.min, 10), Math.min(40, v));
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = form.querySelector(".bk-err"); err.hidden = true;
    form.querySelectorAll("[required]").forEach(function (f) { f.classList.toggle("bk-bad", !f.checkValidity()); });
    if (!form.checkValidity()) { var bad = form.querySelector(".bk-bad"); if (bad) bad.focus(); toast("bad", t.failT, t.miss); return; }
    if (form._honey.value) return;
    var btn = form.querySelector(".bk-send"), lbl = btn.querySelector("span");
    btn.disabled = true; lbl.textContent = t.sending; toast("load", t.sending2);
    var data = {};
    new FormData(form).forEach(function (v, k) { if (k !== "_honey") data[k] = esc(v); });
    var subject = t.subject + " – " + data.tour + " – " + data.name;
    data.page = location.href; data.language = lang.toUpperCase();
    fmtSend(subject, data.email, data)
      .then(function () { fmtTrack("generate_lead", { form_name: "booking", tour_name: data.tour || "", language: lang }); bk.querySelector(".bk-form-wrap").hidden = true; bk.querySelector(".bk-done").hidden = false; form.reset(); toast("ok", t.ok, t.ok2); })
      .catch(function () {
        err.textContent = t.fail; err.hidden = false; toast("bad", t.failT, t.fail);
        var body = ["name", "email", "phone", "arrival", "tour", "adults", "children", "message"].map(function (k) { return k + ": " + (data[k] || ""); }).join("\n");
        fmtWaBtn(err, subject + "\n" + body, subject);
      })
      .then(function () { btn.disabled = false; lbl.textContent = t.send; });
  });

  /* Page forms (home + contact) -> email */
  document.querySelectorAll("form[data-mail]").forEach(function (pf) {
    pf.noValidate = true;
    pf.addEventListener("submit", function (e) {
      e.preventDefault();
      if (pf._honey && pf._honey.value) return;
      if (!pf.checkValidity()) { pf.reportValidity(); toast("bad", t.failT, t.miss); return; }
      var btn = pf.querySelector("button[type=submit]"), old = btn.innerHTML;
      btn.disabled = true; btn.textContent = t.sending; toast("load", t.sending2);
      var d = {};
      new FormData(pf).forEach(function (v, k) { if (k !== "_honey" && v) d[k] = esc(v); });
      var who = d.Name || d.Nombre || d.Nome || "";
      var subject = t.subject + " – " + who;
      d.page = location.href; d.language = lang.toUpperCase();
      fmtSend(subject, d.Email || "", d)
        .then(function () {
          fmtTrack("generate_lead", { form_name: pf.classList.contains("ct-form") ? "contact" : "trip_request", language: lang });
          toast("ok", t.ok, t.ok2);
          pf.innerHTML = '<div class="pf-done"><div class="bk-done-ico">' + ico.check + '</div><h3>' + t.ok + '</h3><p>' + t.ok2 + '</p></div>';
        })
        .catch(function () {
          btn.disabled = false; btn.innerHTML = old;
          var body = Object.keys(d).map(function (k) { return k + ": " + d[k]; }).join("\n");
          var pe = pf.querySelector(".pf-err");
          if (!pe) { pe = document.createElement("p"); pe.className = "pf-err bk-err"; pe.setAttribute("role", "alert"); btn.insertAdjacentElement("afterend", pe); }
          pe.textContent = t.fail; pe.hidden = false; toast("bad", t.failT, t.fail);
          fmtWaBtn(pe, subject + "\n" + body, subject);
        });
    });
  });
})();

/* Favorites Morocco Tours - group offer counter (go-) */
(function () {
  var card = document.querySelector("[data-go]");
  if (!card) return;
  var r = card.querySelector("#go-range"), out = card.querySelector("#go-out b"), msg = card.querySelector(".go-msg"), btn = card.querySelector(".go-btn");
  function upd() {
    var v = parseInt(r.value, 10), min = parseInt(r.min, 10), max = parseInt(r.max, 10);
    out.textContent = v;
    r.style.setProperty("--p", ((v - min) / (max - min) * 100) + "%");
    var on = v >= 16;
    card.classList.toggle("is-on", on);
    msg.textContent = on ? card.getAttribute("data-ok") : card.getAttribute("data-more").replace("{n}", 16 - v);
    btn.setAttribute("data-pax", v);
  }
  r.addEventListener("input", upd);
  card.querySelectorAll(".go-pm").forEach(function (b) {
    b.addEventListener("click", function () {
      r.value = Math.max(parseInt(r.min, 10), Math.min(parseInt(r.max, 10), parseInt(r.value, 10) + parseInt(b.getAttribute("data-d"), 10)));
      upd();
    });
  });
  upd();
})();

/* Favorites Morocco Tours - day / night switch (dt-) */
(function () {
  var root = document.documentElement, KEY = "fmt-theme";
  var lang = (root.lang || "en").slice(0, 2);
  var L = { en: ["Switch to night mode", "Switch to day mode"], es: ["Cambiar a modo noche", "Cambiar a modo día"], pt: ["Mudar para modo noite", "Mudar para modo dia"], it: ["Passa alla modalità notte", "Passa alla modalità giorno"] }[lang] || ["Night mode", "Day mode"];
  var bar = document.querySelector(".fh-top .fh-right");
  if (!bar) return;
  var sun = '<svg class="dt-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var moon = '<svg class="dt-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var b = document.createElement("button");
  b.type = "button"; b.className = "dt-switch"; b.innerHTML = '<span class="dt-knob">' + sun + moon + "</span>";
  function sync() { var d = root.getAttribute("data-theme") === "dark"; b.setAttribute("aria-pressed", d ? "true" : "false"); b.setAttribute("aria-label", d ? L[1] : L[0]); b.title = d ? L[1] : L[0]; }
  b.addEventListener("click", function () {
    var d = root.getAttribute("data-theme") !== "dark";
    if (d) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    try { localStorage.setItem(KEY, d ? "dark" : "light"); } catch (e) {}
    sync();
  });
  bar.appendChild(b); sync();
})();

/* Favorites Morocco Tours - turn guide readers into enquiries (ic-)
   Most search clicks land on guides (clothing, alcohol, movies...), where the only
   booking prompt sat at the very end. This adds a short tour offer inside the article
   and pre-fills every bare WhatsApp link with the page the visitor came from. */
(function () {
  var WA = "212786278943";
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var T = {
    en: { tag: "Private tours", h: "Visiting Morocco? See it with a local driver-guide", p: "Private tours from Marrakech, Fes, Casablanca or Tangier, built around your dates. Free itinerary and price within 24 hours, no commitment.",
          wa: "Ask on WhatsApp", q: "Get a free quote",
          msg: "Hello Favorites Morocco Tours! I saw \"{t}\" on your website and I'd like a quote for a private tour.\nDates:\nNumber of people:\nStarting city:" },
    es: { tag: "Tours privados", h: "¿Viajas a Marruecos? Descúbrelo con chófer y guía local", p: "Tours privados desde Marrakech, Fez, Casablanca o Tánger, a tu medida y en tus fechas. Itinerario y precio gratis en 24 horas, sin compromiso.",
          wa: "Preguntar por WhatsApp", q: "Pedir presupuesto gratis",
          msg: "¡Hola Favorites Morocco Tours! He visto \"{t}\" en vuestra web y me gustaría un presupuesto para un tour privado.\nFechas:\nNúmero de personas:\nCiudad de inicio:" },
    pt: { tag: "Tours privados", h: "Vai a Marrocos? Conheça com motorista e guia local", p: "Tours privados a partir de Marraquexe, Fez, Casablanca ou Tânger, nas suas datas. Roteiro e preço grátis em 24 horas, sem compromisso.",
          wa: "Perguntar no WhatsApp", q: "Pedir orçamento grátis",
          msg: "Olá Favorites Morocco Tours! Vi \"{t}\" no site de vocês e gostaria de um orçamento para um tour privado.\nDatas:\nNúmero de pessoas:\nCidade de início:" },
    it: { tag: "Tour privati", h: "Vai in Marocco? Scoprilo con autista e guida locale", p: "Tour privati da Marrakech, Fes, Casablanca o Tangeri, sulle tue date. Itinerario e prezzo gratuiti in 24 ore, senza impegno.",
          wa: "Chiedi su WhatsApp", q: "Preventivo gratuito",
          msg: "Ciao Favorites Morocco Tours! Ho visto \"{t}\" sul vostro sito e vorrei un preventivo per un tour privato.\nDate:\nNumero di persone:\nCittà di partenza:" }
  }[lang] || null;
  if (!T) return;

  var h1 = document.querySelector("h1");
  var title = ((h1 && h1.textContent) || document.title.split(/\s[|–-]\s/)[0] || "").replace(/\s+/g, " ").trim().slice(0, 90);
  var waHref = "https://wa.me/" + WA + "?text=" + encodeURIComponent(T.msg.replace("{t}", title));

  // Bare WhatsApp links -> pre-filled message that names the page.
  document.querySelectorAll('a[href^="https://wa.me/' + WA + '"]').forEach(function (a) {
    var h = a.getAttribute("href");
    if (h.indexOf("?") === -1 && !a.closest("[data-wa]")) a.setAttribute("href", waHref);
  });

  var art = document.querySelector("article.ar-body");
  if (!art) return;
  var hs = Array.prototype.filter.call(art.querySelectorAll("h2"), function (h) { return !h.closest("aside, .wp-cta-box, .tp-cta, .tp-faq"); });
  if (hs.length < 4) return;

  var waSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.1.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';
  /* Links to the trip planner by number of days: [planner page, question, labels] */
  var PLAN = {
    en: ["/morocco-trip-planner/", "How many days do you have?", ["2–3 days", "4–5 days", "6–8 days", "9 days or more"]],
    es: ["/es/planificador-de-viaje-a-marruecos/", "¿Cuántos días tienes?", ["2–3 días", "4–5 días", "6–8 días", "9 días o más"]],
    pt: ["/pt/planejador-de-viagem-ao-marrocos/", "Quantos dias você tem?", ["2–3 dias", "4–5 dias", "6–8 dias", "9 dias ou mais"]],
    it: ["/it/pianifica-il-tuo-viaggio-in-marocco/", "Quanti giorni hai?", ["2–3 giorni", "4–5 giorni", "6–8 giorni", "9 giorni o più"]]
  }[lang];
  var planHtml = '<p class="ic-ask">' + PLAN[1] + '</p><div class="pt-days">' + PLAN[2].map(function (d, i) {
    return '<a href="' + PLAN[0] + "?days=" + [3, 4, 7, 10][i] + '">' + d + "</a>";
  }).join("") + "</div>";
  /* Free PDF guide in exchange for an email (gd-). PDF and texts: tools/guide/ */
  var G = {
    en: { tag: "Free PDF guide", h: "Going to Morocco? Take our free trip guide", p: "When to go, routes by number of days, tips in dirhams, common scams and a packing list. Eight pages for your phone.", mail: "Your email", when: "When are you travelling?", none: "I don’t know yet", ok: "Send me travel offers by email too (optional)", btn: "Get the free guide", wait: "One moment…", bad: "Please write a valid email.", note: "We use your email to answer you about your trip, and never share it with advertisers. To be removed, write to contact@favoritesmoroccotours.com.", done: "Your guide is ready", done2: "Save it on your phone: it also works without internet.", open: "Open the guide (PDF)", plan: "Plan my route" },
    es: { tag: "Guía PDF gratis", h: "¿Vas a Marruecos? Llévate nuestra guía gratis", p: "Cuándo ir, rutas según tus días, propinas en dírhams, estafas habituales y lista para la maleta. Ocho páginas para tu móvil.", mail: "Tu email", when: "¿Cuándo viajas?", none: "Aún no lo sé", ok: "Quiero recibir también ofertas de viaje por email (opcional)", btn: "Conseguir la guía gratis", wait: "Un momento…", bad: "Escribe un email válido.", note: "Usamos tu email para responderte sobre tu viaje y nunca lo damos a anunciantes. Para borrarlo, escribe a contact@favoritesmoroccotours.com.", done: "Tu guía está lista", done2: "Guárdala en el móvil: también funciona sin internet.", open: "Abrir la guía (PDF)", plan: "Planificar mi ruta" },
    pt: { tag: "Guia PDF grátis", h: "Vai ao Marrocos? Leve o nosso guia grátis", p: "Quando ir, roteiros por número de dias, gorjetas em dirhams, golpes comuns e lista para a mala. Oito páginas para o celular.", mail: "Seu e-mail", when: "Quando você viaja?", none: "Ainda não sei", ok: "Quero receber também ofertas de viagem por e-mail (opcional)", btn: "Receber o guia grátis", wait: "Um momento…", bad: "Escreva um e-mail válido.", note: "Usamos seu e-mail para responder sobre a sua viagem e nunca o passamos a anunciantes. Para apagá-lo, escreva para contact@favoritesmoroccotours.com.", done: "Seu guia está pronto", done2: "Salve no celular: também funciona sem internet.", open: "Abrir o guia (PDF)", plan: "Planejar meu roteiro" },
    it: { tag: "Guida PDF gratuita", h: "Vai in Marocco? Prendi la nostra guida gratuita", p: "Quando andare, itinerari in base ai giorni, mance in dirham, truffe comuni e lista per la valigia. Otto pagine per il telefono.", mail: "La tua email", when: "Quando parti?", none: "Non lo so ancora", ok: "Voglio ricevere anche offerte di viaggio via email (facoltativo)", btn: "Ricevi la guida gratuita", wait: "Un momento…", bad: "Scrivi un’email valida.", note: "Usiamo la tua email per risponderti sul tuo viaggio e non la diamo mai a inserzionisti. Per cancellarla, scrivi a contact@favoritesmoroccotours.com.", done: "La tua guida è pronta", done2: "Salvala sul telefono: funziona anche senza internet.", open: "Apri la guida (PDF)", plan: "Pianifica il mio itinerario" }
  }[lang];
  function guideBox() {
    var KEY = "fmt-guide", el = document.createElement("aside"), had = false;
    el.className = "ic-card gd"; el.setAttribute("aria-label", G.tag);
    function done() {
      el.innerHTML = '<span class="ic-tag">' + G.tag + '</span><p class="ic-h" tabindex="-1">' + G.done + '</p><p class="ic-p">' + G.done2 + '</p><div class="ic-btns">' +
        '<a class="ic-btn ic-btn--q gd-open" href="/assets/guide/morocco-guide-' + lang + '.pdf" target="_blank" rel="noopener">' + G.open + '</a><a class="gd-plan" href="' + PLAN[0] + '">' + G.plan + "</a></div>";
    }
    try { had = localStorage.getItem(KEY) === "1"; } catch (e) {}
    if (had) { done(); return el; }
    var now = new Date(), months = "";
    for (var i = 0; i < 15; i++) {
      var m = new Date(now.getFullYear(), now.getMonth() + i, 1).toLocaleDateString(lang, { month: "long", year: "numeric" });
      months += "<option>" + m.charAt(0).toUpperCase() + m.slice(1) + "</option>";
    }
    el.innerHTML = '<span class="ic-tag">' + G.tag + '</span><p class="ic-h">' + G.h + '</p><p class="ic-p">' + G.p + '</p><form class="gd-form" novalidate>' +
      '<label>' + G.mail + '<input type="email" name="email" required autocomplete="email" inputmode="email" aria-describedby="gd-err"></label>' +
      '<label>' + G.when + '<select name="travel"><option>' + G.none + "</option>" + months + "</select></label>" +
      '<input class="gd-hp" type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label class="gd-ok"><input type="checkbox" name="offers"><span>' + G.ok + '</span></label>' +
      '<button class="ic-btn ic-btn--q" type="submit">' + G.btn + '</button><p class="gd-err" id="gd-err" role="alert"></p><p class="gd-note">' + G.note + "</p></form>";
    var f = el.querySelector("form"), btn = f.querySelector("button"), err = f.querySelector(".gd-err");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (f.company.value) return;
      var mail = f.email.value.trim(), ok = f.email.checkValidity() && /@[^@\s]+\.[^@\s.]{2,}$/.test(mail);
      f.email.setAttribute("aria-invalid", ok ? "false" : "true");
      err.textContent = ok ? "" : G.bad;
      if (!ok) { f.email.focus(); return; }
      btn.disabled = true; btn.textContent = G.wait;
      function show() { done(); el.querySelector(".ic-h").focus(); }
      fmtSend("Guía gratis: " + mail, mail, { email: mail, travel_date: f.travel.value, accepts_offers: f.offers.checked ? "YES" : "NO", language: lang.toUpperCase(), article: title, page: location.href })
        .then(function () {
          fmtTrack("guide_signup", { language: lang, page_path: location.pathname });
          try { localStorage.setItem(KEY, "1"); } catch (e) {}
          show();
        }, show); /* if the email service fails, the reader still gets the guide; fmtSend records a form_error */
    });
    return el;
  }
  function card(h, p) {
    var el = document.createElement("aside");
    el.className = "ic-card";
    el.setAttribute("aria-label", T.tag);
    el.innerHTML = '<span class="ic-tag">' + T.tag + '</span><p class="ic-h">' + h + '</p><p class="ic-p">' + p + "</p>" + planHtml +
      '<div class="ic-btns"><a class="ic-btn ic-btn--wa" href="' + waHref + '" target="_blank" rel="noopener">' + waSvg + "<span>" + T.wa + "</span></a>" +
      '<a class="ic-btn ic-btn--q" href="#" data-book="">' + T.q + "</a></div>";
    return el;
  }
  /* First the free guide (email), for readers who are not ready to book; further down, the tour offer */
  hs[2].parentNode.insertBefore(guideBox(), hs[2]);
  var k = Math.max(3, Math.floor(hs.length * 0.6));
  hs[k].parentNode.insertBefore(card(T.h, T.p), hs[k]);
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".ic-card a") : null;
    if (b && b.classList.contains("gd-open")) fmtTrack("guide_open", { page_path: location.pathname });
    else if (b) fmtTrack("inline_cta_click", { cta: b.closest(".pt-days") || b.classList.contains("gd-plan") ? "planner" : b.classList.contains("ic-btn--wa") ? "whatsapp" : "quote", page_path: location.pathname });
  }, true);
})();

/* Favorites Morocco Tours - booking bar on phones and tablets (tb-)
   On small screens the booking card of a tour sits at the end of a very long page. This bar keeps the price,
   WhatsApp and the booking form at hand, and steps aside when a booking card or the footer is on screen. */
(function () {
  var card = document.querySelector(".tp-card"), hero = document.querySelector(".dp-hero");
  var price = card && card.querySelector(".tp-price"), wa = card && card.querySelector('a[href^="https://wa.me/"]');
  if (!hero || !price || !wa || !("IntersectionObserver" in window)) return;
  var T = {
    en: ["Book", "Ask on WhatsApp", "Reply within 24 h", "Book this tour"],
    es: ["Reservar", "Preguntar por WhatsApp", "Respuesta en 24 h", "Reserva este tour"],
    pt: ["Reservar", "Perguntar no WhatsApp", "Resposta em 24 h", "Reserve este tour"],
    it: ["Prenota", "Chiedi su WhatsApp", "Risposta entro 24 h", "Prenota questo tour"]
  };
  var t = T[(document.documentElement.lang || "en").slice(0, 2)] || T.en;
  if (!card.id) card.id = "tp-book";

  var bar = document.createElement("aside");
  bar.className = "tb";
  bar.setAttribute("aria-label", t[3]);
  bar.innerHTML = '<a class="tb-price" href="#' + card.id + '"><span>' + price.innerHTML + "</span><small>" + t[2] + "</small></a>" +
    '<a class="tb-wa" target="_blank" rel="noopener" aria-label="' + t[1] + '"></a>' +
    '<a class="tb-book" href="#' + card.id + '" data-book="">' + t[0] + "</a>";
  var waBtn = bar.querySelector(".tb-wa");
  waBtn.href = wa.href;
  waBtn.innerHTML = wa.querySelector("svg") ? wa.querySelector("svg").outerHTML : "WhatsApp";
  document.body.appendChild(bar);

  /* Shown only when none of these is on screen */
  var seen = [];
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var i = seen.indexOf(en.target);
      if (en.isIntersecting && i < 0) seen.push(en.target);
      if (!en.isIntersecting && i > -1) seen.splice(i, 1);
    });
    document.body.classList.toggle("tb-on", !seen.length);
  });
  [hero, card, document.querySelector(".tp-cta"), document.querySelector("footer.ff")].forEach(function (el) { if (el) io.observe(el); });

  bar.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (a) fmtTrack("booking_bar_click", { action: a === waBtn ? "whatsapp" : a.classList.contains("tb-book") ? "book" : "price", page_path: location.pathname });
  });
})();

/* Home: the long tour lists are drawn only when the visitor gets near them (see the end
   of style.css). A jump to #contact, #tours... needs their real height, so draw them first. */
(function () {
  "use strict";
  if (!document.querySelector(".fhh")) return;
  function drawAll() { document.documentElement.classList.add("draw-all"); }
  if (location.hash.length > 1) drawAll();
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (a && a.hash.length > 1 && a.pathname === location.pathname) drawAll();
  }, true);
  document.addEventListener("submit", drawAll, true); /* the search box at the top scrolls down too */
  window.addEventListener("beforeprint", drawAll);
})();
