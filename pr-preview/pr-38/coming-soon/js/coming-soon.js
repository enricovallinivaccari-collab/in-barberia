/* In Barberia · Coming Soon
   Entrata (concordata con Enrico il 30/12): niente linee né logo al centro.
   1) il cielo appare subito, con una dissolvenza morbida
   2) fiori e uccelli entrano dai bordi, da sfocati a nitidi: prima i fiori, poi gli uccelli, per ultimi gli insetti
   3) poi il logo, il titolo, il paragrafo, i pulsanti e la fascia verde
   4) dopo, i pezzi galleggiano piano e il mouse li sposta a velocità diverse (parallasse) */
(function () {
  "use strict";

  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var I = [1, 0, 0, 1];

  /* Pezzi dal Figma, nell'ordine dei livelli (il primo sta sotto).
     [file in img/pezzi, larghezza, altezza, rotazione come matrice CSS, centro x, centro y, profondità, tipo]
     profondità: quanto si sposta col mouse (più alto = più vicino) · tipo: come entra */
  var PC = { W: 1440, H: 810, pezzi: [
    ["fiorazzo-rosso",     588,    456,    [0.98382, -0.17915, 0.17915, 0.98382],   1240.09, 718.98, 1.25, "fiore"],
    ["rose-bianche",       476,    560,    [0.92959, 0.3686, -0.3686, 0.92959],     1382.45, 243.01, 1.10, "fiore"],
    ["rose-bianche",       345.32, 406.65, [-0.47361, -0.88074, -0.88074, 0.47361], 385.45, -36.35,  1.00, "fiore"],
    ["stella-di-natale",   536,    499,    I,                                       154,     133.5,  1.15, "fiore"],
    ["lumaca",             154,    198,    I,                                       265,     748,    0.70, "piccolo"],
    ["picchiello-verdino", 410.2,  450.02, [0.98874, 0.14963, -0.14963, 0.98874],   311.46,  431.17, 0.85, "uccello"],
    ["fiore-rosso",        480,    537,    [0.71097, -0.70322, 0.70322, 0.71097],   200.45,  935.67, 1.35, "fiore"],
    ["fiore-rosso",        480,    537,    [0.56387, 0.82586, -0.82586, 0.56387],   1355.88, -19.88, 1.30, "fiore"],
    ["radicchione",        582,    475,    I,                                       734,     845.5,  1.20, "fiore"],
    ["libellula-rosa",     250,    290,    I,                                       481,     57,     0.55, "piccolo"],
    ["olive",              350,    320,    [0.52189, 0.85301, -0.85301, 0.52189],   36.81,   596.78, 1.00, "fiore"],
    ["fiorellino-blanco",  197,    293,    [-0.85522, 0.51827, -0.51827, -0.85522], 375.17,  773.34, 0.95, "fiore"],
    ["picchio-rosa-verde", 280,    310,    I,                                       1100,    684,    0.80, "uccello"],
    ["farfalla-gialla",    105.93, 133.03, [-0.98609, 0.1662, 0.1662, 0.98609],     1038.29, 383.39, 0.45, "piccolo"],
    ["radicchio-1",        376,    342,    [-0.46325, 0.88623, -0.88623, -0.46325], 1044.64, 33.83,  1.05, "fiore"],
    ["picchietto-rosa",    274.36, 212.2,  [0.78236, -0.62282, 0.62282, 0.78236],   1026.41, 193.45, 0.65, "uccello"]
  ]};
  var TEL = { W: 390, H: 844, pezzi: [
    ["fiorazzo-rosso",     294,    228,    [0.98382, -0.17915, 0.17915, 0.98382],   375, 810, 1.25, "fiore"],
    ["rose-bianche",       190.4,  224,    [0.92959, 0.3686, -0.3686, 0.92959],     405, 180, 1.10, "fiore"],
    ["rose-bianche",       138.13, 162.66, [-0.47361, -0.88074, -0.88074, 0.47361], 230, -30, 1.00, "fiore"],
    ["stella-di-natale",   294.8,  274.45, I,                                       30,  55,  1.15, "fiore"],
    ["lumaca",             69.3,   89.1,   I,                                       60,  715, 0.70, "piccolo"],
    ["picchiello-verdino", 196.89, 216.01, [0.98874, 0.14963, -0.14963, 0.98874],   55,  215, 0.85, "uccello"],
    ["fiore-rosso",        240,    268.5,  [0.71097, -0.70322, 0.70322, 0.71097],   15,  840, 1.35, "fiore"],
    ["fiore-rosso",        216,    241.65, [0.56387, 0.82586, -0.82586, 0.56387],   370, 20,  1.30, "fiore"],
    ["radicchione",        291,    237.5,  I,                                       205, 840, 1.20, "fiore"],
    ["libellula-rosa",     87.75,  101.79, I,                                       28,  505, 0.55, "piccolo"],
    ["olive",              157.5,  144,    [0.52189, 0.85301, -0.85301, 0.52189],   -5,  640, 1.00, "fiore"],
    ["fiorellino-blanco",  88.65,  131.85, [-0.85522, 0.51827, -0.51827, -0.85522], 115, 800, 0.95, "fiore"],
    ["picchio-rosa-verde", 154,    170.5,  I,                                       315, 690, 0.80, "uccello"],
    ["farfalla-gialla",    47.67,  59.86,  [-0.98609, 0.1662, 0.1662, 0.98609],     355, 262, 0.45, "piccolo"],
    ["radicchio-1",        150.4,  136.8,  [-0.46325, 0.88623, -0.88623, -0.46325], 400, 610, 1.05, "fiore"],
    ["picchietto-rosa",    150.9,  116.71, [0.78236, -0.62282, 0.62282, 0.78236],   300, 170, 0.65, "uccello"]
  ]};

  var palco = document.getElementById("palco");
  var cielo = document.getElementById("cielo");
  var mq = window.matchMedia("(max-width: 600px), (max-aspect-ratio: 4/5)");
  var tela = null, nodi = [], parallasse = [], avviato = false;

  /* ---------- scala: i pezzi coprono lo schermo, i testi restano leggibili ---------- */
  function adatta() {
    var w = innerWidth, h = innerHeight;
    var s = Math.max(w / tela.W, h / tela.H);
    palco.style.setProperty("--s", s);
    var k = Math.min(w / tela.W, h / tela.H);
    k = mq.matches ? Math.max(0.82, Math.min(1.15, k)) : Math.max(0.6, Math.min(1.3, k));
    document.documentElement.style.setProperty("--k", k.toFixed(4));
  }

  /* ---------- costruzione dei pezzi ---------- */
  function costruisci() {
    var nuova = mq.matches ? TEL : PC;
    if (nuova === tela) return;
    tela = nuova;
    palco.innerHTML = ""; nodi = []; parallasse = [];
    tela.pezzi.forEach(function (p, i) {
      var el = document.createElement("div");
      el.className = "pezzo";
      el.style.cssText = "left:" + p[4] + "px;top:" + p[5] + "px;z-index:" + (i + 1);
      var par = document.createElement("div");
      var ent = document.createElement("div"); ent.className = "ent";
      var vola = document.createElement("div");
      var img = new Image();
      img.src = "img/pezzi/" + p[0] + ".webp";
      img.alt = ""; img.decoding = "async";
      img.style.width = p[1] + "px"; img.style.height = p[2] + "px";
      img.style.transform = "translate(-50%,-50%) matrix(" + p[3].join(",") + ",0,0)";
      vola.appendChild(img); ent.appendChild(vola); par.appendChild(ent); el.appendChild(par);
      palco.appendChild(el);
      var n = { p: p, ent: ent, vola: vola, img: img, par: par, x: 0, y: 0 };
      nodi.push(n); parallasse.push(n);
    });
    // se si gira il telefono dopo l'entrata, i nuovi pezzi compaiono subito al loro posto
    if (avviato) { nodi.forEach(function (n) { n.ent.style.opacity = 1; }); fluttua(); }
  }

  function carica(src) {
    return new Promise(function (ok) {
      var im = new Image(); im.onload = ok; im.onerror = ok; im.src = src;
      if (im.complete) ok();
    });
  }

  /* ---------- la sequenza ---------- */
  function entrata() {
    var tl = gsap.timeline({ onComplete: fluttua });
    var cx = tela.W / 2, cy = tela.H / 2;
    var piccolo = tela === TEL ? 0.45 : 1;              // sul telefono i pezzi fanno meno strada

    // 1. il cielo
    tl.fromTo(cielo, { opacity: 0, scale: 1.06 }, { opacity: 1, duration: 0.9, ease: "power1.out" }, 0)
      .to(cielo, { scale: 1, duration: 4, ease: "power2.out" }, 0);

    // 2. fiori, poi uccelli, poi insetti
    var peso = { fiore: 0, uccello: 1, piccolo: 2 };
    var ordine = nodi.slice().sort(function (a, b) { return peso[a.p[7]] - peso[b.p[7]] || b.p[6] - a.p[6]; });
    ordine.forEach(function (n, i) {
      var dx = n.p[4] - cx, dy = n.p[5] - cy, len = Math.sqrt(dx * dx + dy * dy) || 1;
      dx /= len; dy /= len;
      var tipo = n.p[7];
      var quando = 0.25 + i * 0.07 + (tipo === "uccello" ? 0.25 : tipo === "piccolo" ? 0.45 : 0);
      var da, durata, curva;
      if (tipo === "fiore") {
        da = { x: dx * 200 * piccolo, y: dy * 200 * piccolo, scale: 1.2, rotation: (i % 2 ? 7 : -7), filter: "blur(16px)", opacity: 0 };
        durata = 2.2; curva = "expo.out";
      } else if (tipo === "uccello") {
        da = { x: dx * 420 * piccolo, y: (dy * 240 - 100) * piccolo, scale: 0.82, rotation: dx > 0 ? 12 : -12, filter: "blur(10px)", opacity: 0 };
        durata = 2.4; curva = "power3.out";
      } else {
        da = { x: (dx * 120 + 50) * piccolo, y: (dy * 80 - 70) * piccolo, scale: 0.6, rotation: -18, filter: "blur(8px)", opacity: 0 };
        durata = 2.0; curva = "power3.out";
      }
      tl.fromTo(n.ent, da, { x: 0, y: 0, scale: 1, rotation: 0, filter: "blur(0px)", opacity: 1, duration: durata, ease: curva }, quando);
      tl.set(n.ent, { clearProps: "filter" }, quando + durata);
    });

    // 3. i testi, uno dopo l'altro, salendo piano
    tl.fromTo(".logo", { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 1.2, ease: "power2.out" }, 1.3)
      .fromTo(".titolo", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, ease: "expo.out" }, 1.55)
      .fromTo(".paragrafo", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.3, ease: "expo.out" }, 1.8)
      .fromTo(".bottone", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", stagger: 0.1 }, 2.0)
      .fromTo(".piede", { opacity: 0, yPercent: 100 }, { opacity: 1, yPercent: 0, duration: 1.1, ease: "power3.out" }, 2.25);
    return tl;
  }

  // 4. dopo l'entrata i pezzi respirano piano
  function fluttua() {
    avviato = true;
    nodi.forEach(function (n, i) {
      var tipo = n.p[7], amp = (tipo === "fiore" ? 4 : tipo === "uccello" ? 9 : 7) * (tela === TEL ? 0.6 : 1);
      gsap.killTweensOf(n.vola);
      gsap.to(n.vola, {
        y: (i % 2 ? 1 : -1) * amp, x: (i % 3 - 1) * amp * 0.6, rotation: (i % 2 ? 1 : -1) * (tipo === "fiore" ? 0.8 : 2),
        duration: 2.6 + (i % 5) * 0.45, ease: "sine.inOut", yoyo: true, repeat: -1
      });
    });
  }

  // parallasse: il mouse sposta i pezzi, quelli vicini di più
  var mx = 0, my = 0;
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
  });
  function ciclo() {
    parallasse.forEach(function (n) {
      var tx = -mx * 36 * n.p[6], ty = -my * 24 * n.p[6];
      n.x += (tx - n.x) * 0.06; n.y += (ty - n.y) * 0.06;
      n.par.style.transform = "translate3d(" + n.x.toFixed(2) + "px," + n.y.toFixed(2) + "px,0)";
    });
    requestAnimationFrame(ciclo);
  }

  /* ---------- avvio ---------- */
  costruisci();
  adatta();
  window.addEventListener("resize", function () { costruisci(); adatta(); });

  var immagini = ["img/sfondo.jpg"].concat(tela.pezzi.map(function (p) { return "img/pezzi/" + p[0] + ".webp"; }));
  var font = document.fonts ? Promise.race([document.fonts.ready, new Promise(function (ok) { setTimeout(ok, 1500); })]) : null;
  Promise.all(immagini.map(carica).concat([font])).then(function () {
    if (calmo || !window.gsap) {
      document.querySelectorAll(".entra, .entra-piede, .ent, .cielo").forEach(function (el) { el.style.opacity = 1; });
      avviato = true;
      return;
    }
    entrata();
    requestAnimationFrame(ciclo);
  });
})();
