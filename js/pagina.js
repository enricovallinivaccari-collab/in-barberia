/* In Barberia · sito-v3 · la pagina color carta dopo il video
   Le animazioni allo scorrimento (prese da Casa Momo e Shopify Editions):
   - i pezzi con la classe "ap" salgono e si accendono quando entrano nello schermo;
   - i titoli grandi salgono riga per riga;
   - nel manifesto le parole si accendono una alla volta mentre si scorre;
   - la foto del laboratorio parte stretta e con gli angoli tondi, poi riempie lo schermo;
   - la foto di About us scorre un poco più lenta della pagina;
   - i filtri di Style nascondono i modelli che non c'entrano;
   - il modulo dei contatti per ora non spedisce nulla: mostra solo il grazie. */
(function () {
  "use strict";
  var pagina = document.getElementById("pagina");
  if (!pagina) return;
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Titoli: ogni riga dentro una maschera, così può salire da sotto
  pagina.querySelectorAll(".p-titolo > span").forEach(function (s) {
    s.innerHTML = "<i>" + s.innerHTML + "</i>";
  });

  // Manifesto: una parola alla volta (il corsivo resta corsivo)
  var parole = [];
  pagina.querySelectorAll("[data-parole]").forEach(function (p) {
    var html = "";
    p.childNodes.forEach(function (n) {
      var testo = n.textContent, apri = "", chiudi = "";
      if (n.nodeType === 1) { apri = "<" + n.tagName.toLowerCase() + ">"; chiudi = "</" + n.tagName.toLowerCase() + ">"; }
      html += testo.split(/(\s+)/).map(function (w) {
        return /^\s+$/.test(w) || !w ? w : apri + '<span class="w">' + w + "</span>" + chiudi;
      }).join("");
    });
    p.innerHTML = html;
    parole.push({ el: p, w: p.querySelectorAll(".w") });
  });

  // Comparsa quando entra nello schermo
  var guarda = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) {
      if (v.isIntersecting) { v.target.classList.add("visto"); guarda.unobserve(v.target); }
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  pagina.querySelectorAll(".ap, .p-titolo").forEach(function (el) {
    if (calmo) el.classList.add("visto"); else guarda.observe(el);
  });

  // Il video delle tappe gira solo quando si vede
  var video = pagina.querySelector(".percorso-media video");
  if (video) {
    new IntersectionObserver(function (v) {
      if (v[0].isIntersecting) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      else video.pause();
    }).observe(video);
  }

  // Filtri di Style
  var pill = pagina.querySelectorAll(".pill"), schede = pagina.querySelectorAll(".scheda"), vuoto = pagina.querySelector(".vuoto");
  pill.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.filtro, quante = 0;
      pill.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      schede.forEach(function (s) {
        var si = f === "tutti" || s.dataset.tag.split(" ").indexOf(f) >= 0;
        s.classList.toggle("via", !si);
        if (si) { quante++; s.classList.add("visto"); }
      });
      vuoto.hidden = quante > 0;
    });
  });

  // Modulo: niente invio per ora
  var modulo = document.getElementById("modulo");
  if (modulo) modulo.addEventListener("submit", function (e) {
    e.preventDefault();
    modulo.querySelector(".grazie").hidden = false;
    modulo.querySelector(".nota").hidden = true;
  });

  // Cose legate allo scorrimento, una volta per fotogramma
  var testata = document.getElementById("testata");
  var craft = document.getElementById("craftsmanship");
  var foto = pagina.querySelector(".foto-larga"), ritratto = pagina.querySelector(".chi-foto img");
  var k = 1;
  function misura() { k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--k")) || 1; }
  misura(); addEventListener("resize", misura);
  function tra(a, b, x) { return Math.min(1, Math.max(0, (x - a) / (b - a))); }
  function giro() {
    var h = innerHeight;
    // quando la carta arriva sotto la testata, la testata prende il fondo carta e i testi verdi
    // (sopra il video e il manifesto resta trasparente e chiara, come su lxlcreative.co.uk)
    if (testata) testata.classList.toggle("su-carta", pagina.getBoundingClientRect().top < 92 * k);
    // sopra Craftsmanship (fondo Carta 25) la fascia della testata prende lo stesso colore
    if (testata && craft) { var rc = craft.getBoundingClientRect(); testata.classList.toggle("su-carta25", rc.top < 92 * k && rc.bottom > 46 * k); }
    parole.forEach(function (p) {
      var r = p.el.getBoundingClientRect();
      var t = calmo ? 1 : tra(h * 0.85, h * 0.25 - r.height * 0.5, r.top);
      var n = Math.round(t * p.w.length);
      for (var i = 0; i < p.w.length; i++) p.w[i].classList.toggle("on", i < n);
    });
    if (foto) {
      var rf = foto.getBoundingClientRect();
      var u = calmo ? 1 : tra(h, 0, rf.top);
      u = u * u * (3 - 2 * u);
      foto.style.setProperty("--lato", (19 * (1 - u)).toFixed(2) + "%");
      foto.style.setProperty("--tondo", (48 * (1 - u)).toFixed(1) + "px");
    }
    if (ritratto && !calmo) {
      var rr = ritratto.parentNode.getBoundingClientRect();
      var c = (rr.top + rr.height / 2 - h / 2) / h;            // -1 … 1 mentre passa
      ritratto.style.transform = "scale(1.15) translateY(" + (c * -6).toFixed(2) + "%)";
    }
    requestAnimationFrame(giro);
  }
  requestAnimationFrame(giro);
})();
