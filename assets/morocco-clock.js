/* Live Morocco clock (#morocco-live-time, #morocco-live-date).
   Morocco is on GMT all year since 20 Sep 2026. The zone is fixed to UTC on purpose:
   devices with old time-zone data still place Africa/Casablanca at GMT+1. */
(function () {
  var time = document.getElementById("morocco-live-time");
  var date = document.getElementById("morocco-live-date");
  if (!time || !window.Intl) return;
  var lang = document.documentElement.lang === "es" ? "es-ES" : "en-GB";
  var timeFmt = new Intl.DateTimeFormat(lang, { timeZone: "UTC", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  var dateFmt = new Intl.DateTimeFormat(lang, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  function tick() {
    var now = new Date();
    time.textContent = timeFmt.format(now);
    if (date) date.textContent = dateFmt.format(now);
    setTimeout(tick, 1000 - now.getMilliseconds());
  }
  tick();
})();
