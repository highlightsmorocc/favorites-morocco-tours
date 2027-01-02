/* Builds the free travel guide (PDF) offered in the articles: assets/guide/morocco-guide-<lang>.pdf
   Texts: tools/guide/content.json, taken from the site's own guides (tipping, scams, packing, seasons...).
   If those pages change, update content.json and run again: node tools/guide/build.js   (needs Playwright) */
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const root = path.resolve(__dirname, "../.."), SITE = "https://favoritesmoroccotours.com";
const all = JSON.parse(fs.readFileSync(path.join(__dirname, "content.json"), "utf8"));
const b64 = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(root, "assets", f)).toString("base64");
const img = n => b64(`opt/cards-${n}-800.webp`, "image/webp");
const utm = "utm_source=guide&utm_medium=pdf&utm_campaign=free-guide";
const rows = (r, c) => `<table class="${c || ""}">` + r.map(x => `<tr><th>${x[0]}</th><td>${x[1]}</td></tr>`).join("") + "</table>";
const list = (r, c) => `<ul class="${c}">` + r.map(x => `<li>${x}</li>`).join("") + "</ul>";

function html(t, lang) {
  let n = 1;
  const page = body => `<section class="p"><div class="in">${body}</div><footer><a href="${SITE}/?${utm}">favoritesmoroccotours.com</a><span>${++n}</span></footer></section>`;
  const wa = "https://wa.me/212786278943?text=" + encodeURIComponent(t.wa);
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${t.title} | Favorites Morocco Tours</title><style>
@font-face{font-family:P;src:url(${b64("fonts/playfair-display.woff2", "font/woff2")});font-weight:400 900}
@font-face{font-family:J;src:url(${b64("fonts/plus-jakarta-sans.woff2", "font/woff2")});font-weight:200 800}
@page{size:148mm 210mm;margin:0}*{box-sizing:border-box;margin:0}body{font:400 9.9pt/1.45 J;color:#1c1c1c;-webkit-print-color-adjust:exact}
.p{position:relative;width:148mm;height:210mm;overflow:hidden;break-after:page;background:#fff}.p:last-child{break-after:auto}
.in{padding:13mm 13mm 0}footer{position:absolute;left:13mm;right:13mm;bottom:8mm;display:flex;justify-content:space-between;font-size:8pt;color:#696969;border-top:.3mm solid #eadfc2;padding-top:2.5mm}footer a{color:inherit;text-decoration:none}
h2{font:700 21pt/1.15 P;color:#0a0a0a;margin-bottom:5mm}h2::after{content:"";display:block;width:14mm;height:.9mm;border-radius:1mm;background:#FFB703;margin-top:3mm}
h2:not(:first-child){margin-top:9mm}p{margin-bottom:4mm}table{width:100%;border-collapse:collapse}th,td{padding:2.3mm 0;border-bottom:.25mm solid #eee5cf;text-align:left;vertical-align:top}th{font-weight:700;color:#0a0a0a;width:40%;padding-right:4mm}
.big th{font:700 17pt/1.1 P;color:#8A5E00;width:20mm}.big td{vertical-align:middle}.st th{width:25mm;color:#8A5E00}
.nums td{text-align:right;font-weight:700;font-size:12pt}.nums th{width:70%;font-weight:500}
.tip{background:#0a0a0a;color:#fff;border-radius:4mm;padding:4.5mm 5mm;margin-top:6mm;border-left:1.2mm solid #FFB703}.note{font-size:8.6pt;color:#696969;margin-top:3mm}
.ck{list-style:none;padding:0}.ck li{padding:2mm 0 2mm 8mm;position:relative;border-bottom:.25mm solid #eee5cf}.ck li::before{content:"";position:absolute;left:0;top:2.9mm;width:4mm;height:4mm;border:.4mm solid #8A5E00;border-radius:1mm}
.c2{columns:2;column-gap:7mm}.c2 li{break-inside:avoid}
.ph{height:48mm;width:100%;object-fit:cover;display:block}.ph+.in{padding-top:9mm}
.cov{background:#0a0a0a;color:#fff}.cov img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.cov::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45) 0,rgba(0,0,0,.05) 35%,rgba(0,0,0,.9) 78%)}
.cov div{position:absolute;z-index:1;left:13mm;right:13mm;bottom:15mm}.cov .logo{position:absolute;z-index:1;left:13mm;top:11mm;height:22mm}
.cov b{color:#FFD76A;font-size:11pt}.cov h1{font:700 31pt/1.1 P;margin:3mm 0 4mm}.cov p{font-size:12pt}.cov small{font-size:9pt;color:#ddd}
.end{background:#0a0a0a;color:#eee}.end h2{color:#fff;font-size:25pt}.end .ph{height:80mm}.end p{font-size:11.2pt}.end a.b{display:block;text-align:center;padding:4.2mm;border-radius:4mm;font-weight:700;text-decoration:none;color:#0a0a0a;background:linear-gradient(135deg,#FFD76A,#FFB703);margin-top:4mm}.end a.g{background:none;color:#FFD76A;border:.4mm solid #FFB703}.end .note{color:#bbb;margin-top:5mm}
</style><section class="p cov"><img class="bg" src="${img("caravan-sunset")}"><img class="logo" src="${b64("logo-favorites.webp", "image/webp")}"><div><b>${t.kicker}</b><h1>${t.title}</h1><p>${t.sub}</p><small>Favorites Morocco Tours · ${t.edition}</small></div></section>` +
    page(`<h2>${t.when[0]}</h2>${rows(t.when[1])}<h2>${t.before[0]}</h2>${list(t.before[1], "ck")}`) +
    page(`<h2>${t.days[0]}</h2><p>${t.days[1]}</p>${rows(t.days[2], "big")}<div class="tip">${t.days[3]}</div>`) +
    page(`<h2>${t.route[0]}</h2>${rows(t.route[1], "st")}`).replace('<div class="in">', `<img class="ph" src="${img("merzouga-dunes")}"><div class="in">`) +
    page(`<h2>${t.money[0]}</h2><p>${t.money[1]}</p>${rows(t.money[2])}<p class="note">${t.money[3]}</p>`) +
    page(`<h2>${t.scams[0]}</h2>${rows(t.scams[1])}<h2>${t.words[0]}</h2>${rows(t.words[1])}`) +
    page(`<h2>${t.pack[0]}</h2>${list(t.pack[1], "ck c2")}<h2>${t.sos[0]}</h2>${rows(t.sos[1], "nums")}`) +
    `<section class="p end"><img class="ph" src="${img("sahara-camp-night")}"><div class="in"><h2>${t.cta[0]}</h2><p>${t.cta[1]}</p><a class="b" href="${wa}">${t.cta[2]}: +212 786 278 943</a><a class="b g" href="${SITE}${t.planner}?${utm}">${t.cta[3]}</a><p class="note">${t.cta[4]}</p></div></section></html>`;
}

(async () => {
  const br = await chromium.launch(), pg = await br.newPage();
  fs.mkdirSync(path.join(root, "assets/guide"), { recursive: true });
  for (const lang of Object.keys(all)) {
    await pg.setContent(html(all[lang], lang), { waitUntil: "load" });
    await pg.evaluate(() => document.fonts.ready);
    /* text that does not fit its page would be cut: stop instead */
    const bad = await pg.$$eval(".p", ps => ps.map((p, i) => { const f = p.querySelector("footer"), n = p.querySelector(".in"); return n && n.getBoundingClientRect().bottom > (f ? f.getBoundingClientRect().top : p.getBoundingClientRect().bottom) ? i + 1 : 0; }).filter(Boolean));
    if (bad.length) throw new Error(lang + ": text does not fit on page " + bad.join(", "));
    await pg.pdf({ path: path.join(root, `assets/guide/morocco-guide-${lang}.pdf`), preferCSSPageSize: true, printBackground: true, tagged: true });
  }
  await br.close();
})().catch(e => { console.error(e.message); process.exit(1); });
