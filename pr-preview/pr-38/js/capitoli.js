/* In Barberia · sito-v3 · i capitoli dopo l'intro
   Tre cose semplici:
   1) quando clicchi una voce del menu, la pagina scorre dolcemente fino al capitolo;
   2) il menu a sinistra mette in evidenza il capitolo in cui ti trovi;
   3) testi e riquadri compaiono con dolcezza quando entrano nello schermo. */
(function () {
  var capitoli = Array.prototype.slice.call(document.querySelectorAll(".cap"));
  var menuLato = document.querySelector(".f-menu");
  var vociLato = Array.prototype.slice.call(document.querySelectorAll(".f-menu .fv"));
  var area = document.getElementById("capitoli");
  if (!capitoli.length || !area) return;

  /* 1. Clic sulle voci del menu (quello al centro e quello a sinistra) */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    var meta = a.getAttribute("href").length > 1 ? document.querySelector(a.getAttribute("href")) : null;
    a.addEventListener("click", function (e) {
      e.preventDefault();
      if (!meta && !a.classList.contains("logo") && !a.classList.contains("f-logo")) return;   // collegamenti ancora senza pagina: non fanno nulla
      if (!document.body.classList.contains("pronto")) return;       // durante l'intro non si scorre
      var y = meta ? meta.getBoundingClientRect().top + window.scrollY : 0;
      window.scrollTo({ top: y, behavior: "smooth" });
    });
  });

  /* 2. Il capitolo in cui ti trovi: è l'ultimo che ha superato la metà dello schermo */
  var attuale = -2, inAttesa = false;
  function segna() {
    inAttesa = false;
    var meta = window.innerHeight * 0.5, qui = -1;
    for (var i = 0; i < capitoli.length; i++) if (capitoli[i].getBoundingClientRect().top <= meta) qui = i;
    document.body.classList.toggle("nei-capitoli", area.getBoundingClientRect().top < window.innerHeight * 0.6);
    if (qui === attuale) return;
    attuale = qui;
    var id = qui < 0 ? null : "#" + capitoli[qui].id;
    menuLato.classList.toggle("segna", qui >= 0);
    vociLato.forEach(function (v) { v.classList.toggle("qui", v.getAttribute("href") === id); });
  }
  function chiedi() { if (!inAttesa) { inAttesa = true; requestAnimationFrame(segna); } }
  window.addEventListener("scroll", chiedi, { passive: true });
  window.addEventListener("resize", function () { chiedi(); adattaTitoli(); });
  segna();

  /* 3. Comparsa: ogni elemento con la classe "ap" (e ogni apertura di capitolo) si accende quando entra nello schermo */
  var daMostrare = document.querySelectorAll(".ap, .cap-apre");
  if ("IntersectionObserver" in window) {
    var occhio = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add("visto"); occhio.unobserve(v.target); } });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    daMostrare.forEach(function (el) { occhio.observe(el); });
  } else {
    daMostrare.forEach(function (el) { el.classList.add("visto"); });
  }


  /* 4. Il logo vola dal centro in alto a sinistra quando il menu lascia il centro (e torna se risali).
     Misuriamo dove sta il logo grande e dove deve arrivare, poi lo facciamo scivolare tra i due punti. */
  var fianco = document.getElementById("fianco"), logoLato = document.getElementById("logoLato");
  var logoCentro = document.querySelector("#logo .marchio");
  if (fianco && logoLato && logoCentro && window.gsap) {
    var aLato = false, volo = null;
    function distanza() {
      var a = logoCentro.getBoundingClientRect(), b = logoLato.getBoundingClientRect();
      gsap.set(logoLato, { clearProps: "transform" });
      b = logoLato.getBoundingClientRect();
      return { x: a.left - b.left, y: a.top - b.top, s: a.width / b.width };
    }
    function vola(su) {
      if (su === aLato) return;
      aLato = su;
      if (volo) volo.kill();
      var d = distanza();
      if (su) {
        document.body.classList.add("logo-a-lato");
        gsap.set(logoLato, { opacity: 1, x: d.x, y: d.y, scale: d.s });
        volo = gsap.to(logoLato, { x: 0, y: 0, scale: 1, duration: 1.2, ease: "expo.inOut", delay: 0.25 });
      } else {
        volo = gsap.to(logoLato, { x: d.x, y: d.y, scale: d.s, duration: 0.9, ease: "expo.inOut", onComplete: function () {
          gsap.set(logoLato, { opacity: 0 });
          document.body.classList.remove("logo-a-lato");
        } });
      }
    }
    new MutationObserver(function () { vola(fianco.classList.contains("attivo")); })
      .observe(fianco, { attributes: true, attributeFilter: ["class"] });
  }

  /* I titoli giganti: se una parola è più larga del riquadro, la rimpiccioliamo quanto basta */
  function adattaTitoli() {
    document.querySelectorAll(".cap-titolo").forEach(function (t) {
      t.style.fontSize = "";
      if (window.innerWidth <= 800) return;
      var parola = t.firstElementChild, spazio = t.clientWidth, larga = parola.offsetWidth;
      if (larga > spazio) t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * spazio / larga * 0.985) + "px";
    });
  }
  adattaTitoli();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(adattaTitoli);
})();
