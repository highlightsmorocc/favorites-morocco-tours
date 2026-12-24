/* Favorites Morocco Tours - trip planner (pl-)
   Used by the four planner pages. The tour list is in the page (#pl-tours) and is refreshed
   with tools/planner/build_tours.py. Nothing is sent anywhere: the answers go into the
   WhatsApp message (or the booking form) that the visitor sends. */
(function () {
  var form = document.getElementById("pl-form"), dataEl = document.getElementById("pl-tours");
  if (!form || !dataEl) return;
  var WA = "212786278943", SITE = "https://favoritesmoroccotours.com";
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var T = {
    en: {
      day: ["day", "days"], adult: ["adult", "adults"], child: ["child", "children"], more15: "15 days or more", later: "I don't know yet",
      best: "Best match", starts: "Starts in", ends: "Ends in", exact: "Fits your {n} days", longer: ["1 day more than you asked", "{n} days more than you asked"],
      shorter: ["1 day less, we can add it", "{n} days less, we can add them"],
      ask: "Ask about this tour", see: "See the itinerary", from: "from", any: "any city",
      near: "We have no ready-made tour with exactly these answers. These are the closest, and we can adapt them.",
      found: "Tours that fit your answers best:",
      msg: "Hello Favorites Morocco Tours! I used the trip planner on your website.", want: "Can you send me an itinerary and the price?",
      l: { days: "Days", start: "Start", month: "Month", who: "Travellers", like: "I'd like to see", stay: "Hotels", tour: "Tour I like" }
    },
    es: {
      day: ["día", "días"], adult: ["adulto", "adultos"], child: ["niño", "niños"], more15: "15 días o más", later: "Todavía no lo sé",
      best: "La mejor opción", starts: "Sale de", ends: "Termina en", exact: "Encaja con tus {n} días", longer: ["1 día más de lo que pediste", "{n} días más de lo que pediste"],
      shorter: ["1 día menos, lo podemos añadir", "{n} días menos, los podemos añadir"],
      ask: "Preguntar por este tour", see: "Ver el itinerario", from: "desde", any: "cualquier ciudad",
      near: "No tenemos un tour ya preparado con exactamente estas respuestas. Estos son los más parecidos y los podemos adaptar.",
      found: "Los tours que mejor encajan con tus respuestas:",
      msg: "¡Hola Favorites Morocco Tours! He usado el planificador de viaje de vuestra web.", want: "¿Me podéis enviar un itinerario y el precio?",
      l: { days: "Días", start: "Salida", month: "Mes", who: "Viajeros", like: "Me gustaría ver", stay: "Hoteles", tour: "Tour que me gusta" }
    },
    pt: {
      day: ["dia", "dias"], adult: ["adulto", "adultos"], child: ["criança", "crianças"], more15: "15 dias ou mais", later: "Ainda não sei",
      best: "Melhor opção", starts: "Sai de", ends: "Termina em", exact: "Combina com seus {n} dias", longer: ["1 dia a mais do que você pediu", "{n} dias a mais do que você pediu"],
      shorter: ["1 dia a menos, podemos acrescentar", "{n} dias a menos, podemos acrescentar"],
      ask: "Perguntar sobre este tour", see: "Ver o roteiro", from: "saindo de", any: "qualquer cidade",
      near: "Não temos um tour pronto com exatamente essas respostas. Estes são os mais próximos e podemos adaptá-los.",
      found: "Os tours que mais combinam com suas respostas:",
      msg: "Olá, Favorites Morocco Tours! Usei o planejador de viagem do site de vocês.", want: "Podem me enviar um roteiro e o preço?",
      l: { days: "Dias", start: "Saída", month: "Mês", who: "Viajantes", like: "Gostaria de ver", stay: "Hotéis", tour: "Tour de que gostei" }
    },
    it: {
      day: ["giorno", "giorni"], adult: ["adulto", "adulti"], child: ["bambino", "bambini"], more15: "15 giorni o più", later: "Non lo so ancora",
      best: "La scelta migliore", starts: "Parte da", ends: "Termina a", exact: "Adatto ai tuoi {n} giorni", longer: ["1 giorno in più di quanto chiesto", "{n} giorni in più di quanto chiesto"],
      shorter: ["1 giorno in meno, possiamo aggiungerlo", "{n} giorni in meno, possiamo aggiungerli"],
      ask: "Chiedi di questo tour", see: "Vedi l'itinerario", from: "da", any: "qualsiasi città",
      near: "Non abbiamo un tour già pronto con esattamente queste risposte. Questi sono i più simili e possiamo adattarli.",
      found: "I tour più adatti alle tue risposte:",
      msg: "Ciao Favorites Morocco Tours! Ho usato il pianificatore di viaggio sul vostro sito.", want: "Potete inviarmi un itinerario e il prezzo?",
      l: { days: "Giorni", start: "Partenza", month: "Mese", who: "Viaggiatori", like: "Vorrei vedere", stay: "Hotel", tour: "Tour che mi piace" }
    }
  };
  var t = T[lang] || T.en, tours = JSON.parse(dataEl.textContent);
  var me = document.querySelector('script[src*="assets/planner.js"]');
  var assets = me.getAttribute("src").replace(/planner\.js.*$/, "");
  var $ = function (id) { return document.getElementById(id); };
  var count = function (n, w) { return n + " " + w[n === 1 ? 0 : 1]; };
  var fill = function (s, n) { return s.replace("{n}", n); };
  var labelOf = function (input) { return input.parentNode.querySelector("span").textContent.trim(); };

  /* Next 14 months, in the page's language */
  var month = form.elements.month, now = new Date();
  month.options[0].value = "";
  for (var i = 0; i < 14; i++) {
    var d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    var name = d.toLocaleDateString(lang === "pt" ? "pt-BR" : lang, { month: "long", year: "numeric" });
    month.add(new Option(name.charAt(0).toUpperCase() + name.slice(1), d.getFullYear() + "-" + (d.getMonth() + 1)));
  }

  /* /…/?days=4&from=fes, used by the links in the guides and on the home page */
  var q = new URLSearchParams(location.search), qd = parseInt(q.get("days"), 10), qf = q.get("from");
  if (qd) form.elements.days.value = Math.max(2, Math.min(15, qd));
  if (qf) Array.prototype.forEach.call(form.elements.from, function (r) { if (r.value === qf) r.checked = true; });

  function read() {
    var from = form.querySelector('[name="from"]:checked'), stay = form.querySelector('[name="stay"]:checked');
    var likes = Array.prototype.slice.call(form.querySelectorAll('[name="like"]:checked'));
    return {
      days: Number(form.elements.days.value), from: from.value, fromName: labelOf(from),
      month: month.value ? month.options[month.selectedIndex].text : t.later,
      adults: Number(form.elements.adults.value), kids: Number(form.elements.children.value),
      likes: likes.map(function (x) { return x.value; }), likeNames: likes.map(labelOf), stay: stay ? labelOf(stay) : ""
    };
  }

  /* Lower is better. Days weigh most, and a tour that is too long is worse than one that is
     too short, because visitors cannot stretch their holiday but we can add a day. Tours from
     another city only win when the chosen city has nothing close to the number of days. */
  function elsewhere(tour, a) { return a.from !== "any" && tour.f !== a.from; }
  function cost(tour, a) {
    var over = tour.d - a.days, c = over > 0 ? over * 14 : -over * 9;
    a.likes.forEach(function (k) { c += tour.i.indexOf(k) > -1 ? -4 : 12; });
    return c + (elsewhere(tour, a) ? 30 : 0);
  }
  function pick(a) {
    return tours.map(function (x, i) { return { x: x, i: i, c: cost(x, a) }; })
      .sort(function (p, r) { return p.c - r.c || p.i - r.i; })
      .slice(0, 3).map(function (r) { return r.x; });
  }

  function message(a, tour) {
    var l = t.l, who = count(a.adults, t.adult) + (a.kids ? ", " + count(a.kids, t.child) : "");
    var rows = [[l.days, a.days >= 15 ? t.more15 : a.days], [l.start, a.fromName], [l.month, a.month], [l.who, who]];
    if (a.likeNames.length) rows.push([l.like, a.likeNames.join(", ")]);
    if (a.stay) rows.push([l.stay, a.stay]);
    if (tour) rows.push([l.tour, tour.t + " " + SITE + tour.u]);
    return t.msg + "\n\n" + rows.map(function (r) { return "- " + r[0] + ": " + r[1]; }).join("\n") + "\n\n" + t.want;
  }
  function waLink(a, tour) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(message(a, tour)); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function cityName(id) {
    var r = form.querySelector('[name="from"][value="' + id + '"]');
    return r ? labelOf(r) : id;
  }
  function card(tour, a, first) {
    var n = el("article", "pl-card" + (first ? " pl-card--best" : ""));
    var pic = el("div", "pl-pic"), im = el("img");
    var opt = assets + "opt/" + tour.p.replace(/\.\w+$/, "").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
    im.sizes = "(max-width:640px) 100vw, 400px"; im.srcset = opt + "-480.webp 480w, " + opt + "-800.webp 800w";
    im.src = assets + tour.p; im.alt = ""; im.width = 900; im.height = 675; im.decoding = "async";
    pic.appendChild(im);
    if (first) pic.appendChild(el("span", "pl-best", t.best));
    pic.appendChild(el("span", "pl-days", count(tour.d, t.day)));
    var body = el("div", "pl-body"), diff = tour.d - a.days, n1 = Math.abs(diff);
    body.appendChild(el("h3", "", tour.t));
    body.appendChild(el("p", "pl-route", tour.r));
    var tags = el("ul", "pl-tags");
    var fits = diff === 0 || (a.days >= 15 && tour.d >= 15);
    var gap = fill((diff > 0 ? t.longer : t.shorter)[n1 === 1 ? 0 : 1], n1);
    if (n1 > 3) gap = gap.split(",")[0];
    tags.appendChild(el("li", fits ? "is-ok" : "", fits ? fill(t.exact, a.days) : gap));
    if (elsewhere(tour, a)) tags.appendChild(el("li", "", t.starts + " " + cityName(tour.f)));
    tags.appendChild(el("li", "", t.ends + " " + cityName(tour.e)));
    a.likes.forEach(function (k, i) { if (tour.i.indexOf(k) > -1) tags.appendChild(el("li", "is-ok", a.likeNames[i])); });
    body.appendChild(tags);
    var acts = el("div", "pl-acts"), wa = el("a", "pl-btn pl-btn--wa", t.ask), see = el("a", "pl-btn pl-btn--line", t.see);
    wa.href = waLink(a, tour); wa.target = "_blank"; wa.rel = "noopener"; wa.setAttribute("data-pl", "tour"); wa.setAttribute("data-tour", tour.u);
    see.href = tour.u; see.setAttribute("data-pl", "itinerary"); see.setAttribute("data-tour", tour.u);
    acts.appendChild(wa); acts.appendChild(see); body.appendChild(acts);
    n.appendChild(pic); n.appendChild(body);
    return n;
  }

  function render() {
    var a = read(), found = pick(a), box = $("pl-cards");
    $("pl-days-out").textContent = a.days >= 15 ? t.more15 : count(a.days, t.day);
    form.elements.days.setAttribute("aria-valuetext", $("pl-days-out").textContent);
    form.elements.days.style.setProperty("--fill", ((a.days - 2) / 13 * 100) + "%");
    var good = found.some(function (x) { return !elsewhere(x, a) && Math.abs(x.d - a.days) <= 1 && a.likes.every(function (k) { return x.i.indexOf(k) > -1; }); });
    $("pl-note").textContent = good ? t.found : t.near;
    box.textContent = "";
    found.forEach(function (x, i) { box.appendChild(card(x, a, i === 0)); });
    $("pl-sum").textContent = [$("pl-days-out").textContent, a.from === "any" ? a.fromName : t.from + " " + a.fromName,
      count(a.adults + a.kids, form.getAttribute("data-people").split("|")), a.month === t.later ? "" : a.month].filter(Boolean).join(" · ");
    document.querySelectorAll('[data-pl="custom"]').forEach(function (b) { b.href = waLink(a, null); });
  }

  form.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pl-step]"); if (!b) return;
    var inp = b.parentNode.querySelector("input");
    inp.value = Math.max(Number(inp.min), Math.min(Number(inp.max), (Number(inp.value) || 0) + Number(b.getAttribute("data-pl-step"))));
    render();
  });
  var used = false;
  form.addEventListener("input", render);
  form.addEventListener("change", function (e) {
    if (e.target.type === "number") e.target.value = Math.max(Number(e.target.min), Math.min(Number(e.target.max), Math.round(Number(e.target.value)) || Number(e.target.min)));
    render();
    if (!used) { used = true; fmtTrack("planner_start", { language: lang, page_path: location.pathname }); }
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var a = read(), res = $("pl-results");
    fmtTrack("planner_results", { days: a.days, start_city: a.from, travellers: a.adults + a.kids, month: month.value, language: lang });
    res.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" });
    res.focus({ preventScroll: true });
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-pl]") : null; if (!a) return;
    fmtTrack("planner_click", { action: a.getAttribute("data-pl"), tour_path: a.getAttribute("data-tour") || "", language: lang });
    /* Email form: carry the answers over, so nobody has to type them twice */
    if (a.getAttribute("data-pl") === "email") {
      var s = read(), m = $("bk-msg"), box = $("bk");
      if (m) m.value = message(s, null);
      if (box) { box.querySelector('[name="adults"]').value = s.adults; box.querySelector('[name="children"]').value = s.kids; }
    }
  });
  render();
})();
