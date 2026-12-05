/* In Barberia · sito-v3 · intro in stile "Editions"
   Ordine: 1) linee che si compongono e titolo che "si mescola"
           2) lo sfondo di nuvole si accende come carta che brucia, con un bordo di luce
           3) fiori e uccelli entrano dai bordi, sfocati, e si posano al loro posto
           4) titolo sale, frase e menu compaiono, logo in alto
           5) il mouse sposta i livelli a velocità diverse: effetto 3D (parallasse)
   Le posizioni dei pezzi sono quelle del frame Figma "Homepage" (1440 x 810). */
(function () {
  "use strict";

  var W = 1440, H = 810;
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------
     PEZZI: [nome, centro x, centro y, larghezza, altezza, rotazione,
             profondità (0 lontano, 1.4 vicinissimo), tipo]
     Il tipo cambia il modo di entrare: "fiore" cresce dal bordo,
     "uccello" arriva in volo, "piccolo" si posa per ultimo.
     L'ordine è quello dei livelli Figma (il primo sta sotto). */
  var PEZZI = [
    ["fiorazzo-rosso",     1240.09, 718.98, 588,     456,     -10.32, 1.25, "fiore"],
    ["rose-bianche",       1382.45, 243.01, 476,     560,      21.63, 1.10, "fiore"],
    ["stella-di-natale",    154.00, 133.50, 536,     499,       0,    1.15, "fiore"],
    ["lumaca",              265.00, 748.00, 154,     198,       0,    0.70, "piccolo"],
    ["picchiello-verdino",  295.50, 452.50, 445,     489,       0,    0.85, "uccello"],
    ["fiore-rosso",         200.45, 935.67, 480,     537,     -44.69, 1.35, "fiore"],
    ["radicchione",         734.00, 845.50, 582,     475,       0,    1.20, "fiore"],
    ["libellula-rosa",      443.00,  63.00, 294,     342,       0,    0.55, "piccolo"],
    ["olive",                36.81, 596.78, 350,     320,      58.54, 1.00, "fiore"],
    ["fiorellino-blanco",   375.17, 773.34, 197,     293,     148.78, 0.95, "fiore"],
    ["picchio-rosa-verde", 1108.00, 731.00, 396,     438,       0,    0.80, "uccello"],
    ["farfalla-gialla",    1080.00, 421.00, 124,     156,       0,    0.45, "piccolo"],
    ["radicchio-1",        1044.64,  33.83, 376,     342,     117.60, 1.05, "fiore"],
    ["picchietto-rosa",    1073.64, 185.25, 353.834, 273.677, -38.52, 0.65, "uccello"]
  ];

  var $ = function (s) { return document.querySelector(s); };
  var palco = $("#palco"), contenitore = $("#pezzi"), canvas = $("#sfondo");
  var titolo = $("#titolo"), logo = $("#logo");

  /* ---------- 1. Scala del palco: copre lo schermo come "object-fit: cover" ---------- */
  var scala = 1;
  function adatta() {
    scala = Math.max(innerWidth / W, innerHeight / H);
    // su schermi stretti (telefono) teniamo il riquadro leggibile
    if (innerWidth < 700) scala = Math.max(innerHeight / H, innerWidth / 400) * 0.98;
    palco.style.setProperty("--s", scala);
    document.documentElement.style.setProperty("--k", Math.max(0.8, Math.min(1.6, innerWidth / W)).toFixed(4));
  }
  adatta();

  /* ---------- 2. Costruzione dei pezzi ---------- */
  var livelli = [];   // per la parallasse
  PEZZI.forEach(function (p, i) {
    var nome = p[0], cx = p[1], cy = p[2], w = p[3], h = p[4], rot = p[5], prof = p[6], tipo = p[7];
    var el = document.createElement("div");
    el.className = "pezzo pezzo-" + tipo;
    // i due colibrì della danza stanno sopra a tutti i fiori, così quando parte lo scroll non "saltano" davanti
    var zz = (nome === "picchiello-verdino" || nome === "picchietto-rosa") ? 30 : i + 1;
    el.style.cssText = "left:" + cx + "px;top:" + cy + "px;width:0;height:0;z-index:" + zz;
    var par = document.createElement("div"); par.className = "par";
    var ent = document.createElement("div"); ent.className = "ent";
    var vola = document.createElement("div"); vola.className = "vola";
    var img = new Image();
    img.src = "img/pezzi/" + nome + ".webp";
    img.alt = "";
    img.decoding = "async";
    img.style.width = w + "px";
    img.style.height = h + "px";
    img.style.transform = "translate(-50%,-50%) rotate(" + rot + "deg)";
    vola.appendChild(img); ent.appendChild(vola); par.appendChild(ent); el.appendChild(par);
    contenitore.appendChild(el);
    livelli.push({ el: par, prof: prof, x: 0, y: 0 });
    p.nodi = { el: el, ent: ent, vola: vola, img: img };
  });

  /* ---------- 2b. Ali che battono: fotogrammi ritagliati dal video fatto con Artlist ----------
     Il disegno fermo resta finché tutti i fotogrammi sono caricati, poi al suo posto
     entra una tela (canvas) che li mostra in sequenza, in loop. Lo scroll li fa correre di più. */
  var ALI = {
    // n fotogrammi, misura del ritaglio in pixel del video, quanti pixel del palco vale un pixel del video
    // spento su richiesta di Enrico (5/12): da fermi i colibrì restano immobili, si muovono solo scrollando.
    // Per riaccenderlo togli le due barre davanti alla riga qui sotto.
    // "picchiello-verdino": { n: 96, fw: 792, fh: 492, vw: 1320, vh: 820, k: 445 / 708 }
  };
  var aliAttive = [];
  PEZZI.forEach(function (p) {
    var a = ALI[p[0]]; if (!a) return;
    var foto = [], pronti = 0;
    for (var i = 0; i < a.n; i++) {
      var im = new Image();
      im.src = "img/ali/" + p[0] + "/" + String(i).padStart(3, "0") + ".webp";
      foto.push(im);
      (im.decode ? im.decode() : Promise.resolve()).then(function () {
        if (++pronti === a.n) accendi();
      }, function () {});
    }
    function accendi() {
      var tela = document.createElement("canvas");
      tela.width = a.fw; tela.height = a.fh;
      tela.style.cssText = "position:absolute;left:50%;top:50%;width:" + (a.vw * a.k) + "px;height:" + (a.vh * a.k) +
        "px;transform:translate(-50%,-50%) rotate(" + p[5] + "deg);pointer-events:none";
      var ctx = tela.getContext("2d");
      ctx.drawImage(foto[0], 0, 0);
      p.nodi.vola.appendChild(tela);
      p.nodi.img.style.visibility = "hidden";
      aliAttive.push({ ctx: ctx, foto: foto, n: a.n, ultimo: 0, fase: a.n * 1000 - Math.floor(corsaAli + P * 70) });   // parte dal fotogramma 0, identico al disegno
    }
  });
  var corsaAli = 0, tAli = 0;
  function battiAli(t, P) {
    if (!aliAttive.length) return;
    var dt = Math.min(0.1, t - tAli); tAli = t;
    corsaAli += dt * 24;                                   // 24 fotogrammi al secondo
    for (var i = 0; i < aliAttive.length; i++) {
      var A = aliAttive[i];
      var f = Math.floor(corsaAli + P * 70 + A.fase) % A.n;   // lo scroll "spinge" le ali avanti
      if (f !== A.ultimo) {
        A.ctx.clearRect(0, 0, A.ctx.canvas.width, A.ctx.canvas.height);
        A.ctx.drawImage(A.foto[f], 0, 0);
        A.ultimo = f;
      }
    }
  }

  /* Il riquadro, le linee e il logo si muovono poco: sono "vicini al vetro" */
  livelli.push({ el: $("#riquadro"), prof: 0.12, x: 0, y: 0 });
  livelli.push({ el: $("#linee"), prof: 0.06, x: 0, y: 0 });
  livelli.push({ el: logo, prof: 0.18, x: 0, y: 0 });

  /* ---------- 3. Sfondo in WebGL: nuvole + bordo di luce che si allarga ---------- */
  var gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false });
  var sfondo = { p: 0, luce: 1, zoom: 1.06 };   // p = quanto è scoperto (0..1)
  var U = {}, texPronta = false, imgSfondo = new Image();

  var VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision highp float;",
    "uniform sampler2D u_img;uniform vec2 u_res,u_imgRes,u_m;uniform float u_p,u_t,u_zoom,u_luce,u_dpr,u_buco;uniform vec2 u_bc;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    " return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}",
    "void main(){",
    " vec2 fc=gl_FragCoord.xy; fc.y=u_res.y-fc.y;",
    " vec2 s=fc/u_res; float rs=u_res.x/u_res.y, ri=u_imgRes.x/u_imgRes.y;",
    " vec2 uv=s; if(rs>ri){uv.y=(s.y-.5)*ri/rs+.5;}else{uv.x=(s.x-.5)*rs/ri+.5;}",
    " uv=(uv-.5)/u_zoom+.5+u_m*vec2(.010,.008);",
    " vec3 col=texture2D(u_img,uv).rgb;",
    " vec2 c=(s-.5)*vec2(rs,1.); float d=length(c);",
    " float rumore=fbm(s*vec2(rs,1.)*3.2+vec2(0.,u_t*.12));",
    " float fronte=u_p*(length(vec2(rs,1.))*.5+.75);",
    " float e=fronte-d-(rumore-.5)*.6;",
    " float vis=smoothstep(0.,.03,e);",
    " float alone=exp(-abs(e)*30.)*step(-.08,e);",
    " float scintille=smoothstep(.62,1.,n(fc/u_dpr*.45+u_t*4.))*exp(-abs(e+.015)*16.);",
    " vec3 fondo=vec3(.216,.227,.212);",
    " vec3 crema=vec3(1.,.94,.79);",
    " vec3 o=mix(fondo,col,vis);",
    " o+=crema*(alone*.6+scintille*1.4)*u_luce*smoothstep(0.,.08,u_p);",
    // il buco: si apre dal punto del bacio, con lo stesso bordo di scintille
    " float alfa=1.;",
    " if(u_buco>0.){",
    "  vec2 hc=(s-u_bc)*vec2(rs,1.); float dh=length(hc);",
    // bruciatura "di carta": bordo irregolare fermo (non tremola), fascia carbonizzata, filo di brace, alone bruciacchiato
    "  vec2 q=s*vec2(rs,1.);",
    "  float r2=fbm(q*3.)*.65+fbm(q*11.+3.7)*.35;",
    "  float fr=u_buco*(length(vec2(rs,1.))+.5);",
    "  float eb=dh-fr+(r2-.5)*.5*smoothstep(0.,.1,u_buco);",
    "  alfa=smoothstep(0.,.004,eb);",
    "  float tremo=.7+.3*n(q*38.+vec2(u_t*2.3,-u_t*1.7));",
    "  float bruno=1.-smoothstep(.02,.16,eb);",
    "  float carbone=1.-smoothstep(.0,.05,eb);",
    "  float brace=exp(-max(eb,0.)*230.)*step(0.,eb);",
    "  float bricioli=smoothstep(.8,.95,n(q*70.))*exp(-max(eb,0.)*70.)*step(0.,eb);",
    "  o=mix(o,o*vec3(.62,.40,.24),bruno*.6);",
    "  o=mix(o,vec3(.075,.045,.03),carbone*.92);",
    "  o+=vec3(1.,.40,.07)*(brace*1.5+bricioli*.9)*tremo;",
    " }",
    " gl_FragColor=vec4(o,alfa);",
    "}"
  ].join("\n");

  function shader(tipo, src) {
    var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  if (gl) {
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); gl = null; }
  }
  if (gl) {
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["u_img", "u_res", "u_imgRes", "u_m", "u_p", "u_t", "u_zoom", "u_luce", "u_dpr", "u_buco", "u_bc"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
  }
  imgSfondo.src = "img/sfondo.jpg";

  function preparaTexture() {
    if (!gl) { sfondoPiatto(); return; }
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imgSfondo); }
    catch (err) { gl = null; sfondoPiatto(); return; }   // es. pagina aperta col doppio clic (file://)
    gl.uniform1i(U.u_img, 0);
    gl.uniform2f(U.u_imgRes, imgSfondo.naturalWidth, imgSfondo.naturalHeight);
    texPronta = true;
  }

  // Piano B senza WebGL: l'immagine compare con una dissolvenza semplice
  var piatto = null;
  function sfondoPiatto() {
    piatto = document.createElement("div");
    piatto.style.cssText = "position:fixed;inset:-3%;background:url(img/sfondo.jpg) center/cover;opacity:0";
    canvas.parentNode.insertBefore(piatto, canvas.nextSibling);
    canvas.style.display = "none";
  }

  var dpr = 1;
  function dimensionaTela() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  }
  dimensionaTela();

  /* ---------- 4. Mouse: posizione morbida da -1 a 1 ---------- */
  var mira = { x: 0, y: 0 }, mouse = { x: 0, y: 0 }, forza = { v: 0 };
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    mira.x = (e.clientX / innerWidth) * 2 - 1;
    mira.y = (e.clientY / innerHeight) * 2 - 1;
  });
  document.addEventListener("mouseleave", function () { mira.x = 0; mira.y = 0; });
  // sul telefono, al posto del mouse, una lenta deriva automatica
  var touch = window.matchMedia("(hover: none)").matches;

  /* ---------- 5. Ciclo di disegno (60 volte al secondo) ---------- */
  var t0 = performance.now();
  function ciclo(now) {
    var t = (now - t0) / 1000;
    if (touch) { mira.x = Math.sin(t * 0.25) * 0.5; mira.y = Math.cos(t * 0.19) * 0.35; }
    mouse.x += (mira.x - mouse.x) * 0.055;
    mouse.y += (mira.y - mouse.y) * 0.055;
    var mx = mouse.x * forza.v, my = mouse.y * forza.v;

    // palco: leggera rotazione 3D + scala
    palco.style.transform = "scale(" + scala + ") rotateY(" + (mx * 2.2).toFixed(3) + "deg) rotateX(" + (-my * 1.6).toFixed(3) + "deg)";

    // ogni livello si sposta in base alla sua profondità
    for (var i = 0; i < livelli.length; i++) {
      var L = livelli[i];
      var dx = -mx * 34 * L.prof, dy = -my * 22 * L.prof;
      L.el.style.transform = "translate3d(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px,0)";
    }

    var sc = scorri(t);
    battiAli(t, P);

    if (piatto) {
      piatto.style.opacity = sfondo.p;
      if (sc.buco > 0) {
        var r = sc.buco * Math.hypot(innerWidth, innerHeight) * 1.1;
        piatto.style.webkitMaskImage = piatto.style.maskImage =
          "radial-gradient(circle at " + sc.bx * 100 + "% " + sc.by * 100 + "%, transparent " + r + "px, #000 " + (r + 60) + "px)";
      } else piatto.style.webkitMaskImage = piatto.style.maskImage = "none";
      piatto.style.transform = "translate(" + (-mx * 12) + "px," + (-my * 8) + "px) scale(" + sfondo.zoom + ")";
    }
    if (gl && texPronta) {
      gl.uniform2f(U.u_res, canvas.width, canvas.height);
      gl.uniform2f(U.u_m, mx, my);
      gl.uniform1f(U.u_p, sfondo.p);
      gl.uniform1f(U.u_t, t);
      gl.uniform1f(U.u_zoom, sfondo.zoom);
      gl.uniform1f(U.u_luce, sfondo.luce);
      gl.uniform1f(U.u_dpr, dpr);
      gl.uniform1f(U.u_buco, sc.buco);
      gl.uniform2f(U.u_bc, sc.bx, sc.by);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(ciclo);
  }

  window.addEventListener("resize", function () { adatta(); dimensionaTela(); });

  /* ---------- 5b. LO SCROLL ----------
     P = quanti "schermi" hai scrollato (0 = inizio).
     0    → 1    i due colibrì volano uno verso l'altro (posizioni del frame Figma "Homepage-scroll")
     1    → 1.25 si toccano il becco: un lampo di luce
     1.25 → 2.4  dal becco si apre un buco che brucia le nuvole: sotto c'è il video;
                  gli altri pezzi si allontanano e rimpiccioliscono, i colibrì volano verso di noi;
                  titolo e menu si spostano a sinistra, la frase sparisce */
  // Tre versioni del passaggio:
  //  - "film" (predefinita): la danza vera fatta con Artlist, 144 fotogrammi che lo scroll manda avanti e indietro
  //  - "giro": la danza calcolata dal codice (aggiungi ?giro all'indirizzo)
  //  - "bacio": volano dritti fino a toccarsi il becco (aggiungi ?bacio)
  var MODO = /bacio/.test(location.search) ? "bacio" : /giro/.test(location.search) ? "giro" : "film";
  var DANZA = MODO === "giro", FILM = MODO === "film";
  var BACIO = DANZA ? { x: 720, y: 372 }    // centro attorno a cui volteggiano
                    : { x: 722, y: 367 };   // dove si toccano i becchi, nel frame 1440 x 810

  /* La danza di Artlist: il video copre tutto il frame 1440 x 810 e parte esattamente dalla posa della home */
  var film = { n: 144, foto: [], pronto: false, tela: null, ctx: null, ultimo: -1, giu: null };
  if (FILM) {
    var caricati = 0;
    for (var fi = 0; fi < film.n; fi++) {
      var fim = new Image();
      fim.src = "img/danza-v3/" + String(fi).padStart(3, "0") + ".webp";
      film.foto.push(fim);
      (fim.decode ? fim.decode() : Promise.resolve()).then(function () {
        if (++caricati === film.n) {
          film.giu = document.createElement("div");        // livello con la sua parallasse
          film.giu.style.cssText = "position:absolute;inset:0;z-index:40;pointer-events:none;will-change:transform";
          film.tela = document.createElement("canvas");
          film.tela.width = 1440; film.tela.height = 810;
          film.tela.style.cssText = "position:absolute;left:0;top:0;width:1440px;height:810px;opacity:0;transform-origin:" + BACIO.x + "px " + BACIO.y + "px";
          film.ctx = film.tela.getContext("2d");
          film.giu.appendChild(film.tela);
          contenitore.appendChild(film.giu);
          livelli.push({ el: film.giu, prof: 0.75, x: 0, y: 0 });
          film.pronto = true;
        }
      }, function () {});
    }
  }
  function disegnaFilm(f) {
    if (f === film.ultimo) return;
    film.ctx.clearRect(0, 0, 1440, 810);
    film.ctx.drawImage(film.foto[f], 0, 0);
    film.ultimo = f;
  }

  /* Bruciatura dei colibrì: la stessa formula dello shader dello sfondo, rifatta in JavaScript
     su una griglia piccola (160 x 90), così i colibrì bruciano insieme alle nuvole. */
  function hJ(x, y) { x = (x * 123.34) % 1; y = (y * 456.21) % 1; if (x < 0) x += 1; if (y < 0) y += 1;
    var d = x * (x + 45.32) + y * (y + 45.32); x += d; y += d; var r = (x * y) % 1; return r < 0 ? r + 1 : r; }
  function nJ(x, y) { var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = hJ(ix, iy), b = hJ(ix + 1, iy), c = hJ(ix, iy + 1), d = hJ(ix + 1, iy + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy; }
  function fbmJ(x, y) { var v = 0, a = 0.5; for (var i = 0; i < 5; i++) { v += a * nJ(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return v; }
  var GW = 160, GH = 90, maschera = document.createElement("canvas"), tinta = document.createElement("canvas");
  maschera.width = tinta.width = GW; maschera.height = tinta.height = GH;
  var mctx = maschera.getContext("2d"), tctx = tinta.getContext("2d");
  var mdat = mctx.createImageData(GW, GH), tdat = tctx.createImageData(GW, GH);
  // distanza dal bordo della bruciatura in un punto dello schermo (0..1): > 0 ancora nuvole, < 0 già carta
  function bordo(sx, sy, buco, bx, by) {
    var rs = innerWidth / innerHeight, qx = sx * rs, qy = sy;
    var r2 = fbmJ(qx * 3, qy * 3) * 0.65 + fbmJ(qx * 11 + 3.7, qy * 11 + 3.7) * 0.35;
    return Math.hypot((sx - bx) * rs, sy - by) - buco * (Math.hypot(rs, 1) + 0.5) + (r2 - 0.5) * 0.5 * Math.min(1, buco / 0.1);
  }
  function bruciaFilm(buco, bx, by) {
    var r = film.tela.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    for (var j = 0; j < GH; j++) for (var i = 0; i < GW; i++) {
      var sx = (r.left + (i + 0.5) / GW * r.width) / W, sy = (r.top + (j + 0.5) / GH * r.height) / H;
      var eb = bordo(sx, sy, buco, bx, by);
      var k = (j * GW + i) * 4;
      var vivo = eb <= 0 ? 0 : eb >= 0.03 ? 1 : (eb / 0.03) * (eb / 0.03) * (3 - 2 * eb / 0.03);
      mdat.data[k + 3] = vivo * 255;
      var carbone = eb <= 0 ? 0 : 1 - Math.min(1, eb / 0.06);
      tdat.data[k] = 18; tdat.data[k + 1] = 11; tdat.data[k + 2] = 7; tdat.data[k + 3] = carbone * 230;
    }
    mctx.putImageData(mdat, 0, 0); tctx.putImageData(tdat, 0, 0);
    var c = film.ctx;
    c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = "destination-in"; c.drawImage(maschera, 0, 0, 1440, 810);
    c.globalCompositeOperation = "source-atop"; c.drawImage(tinta, 0, 0, 1440, 810);
    c.globalCompositeOperation = "source-over";
    film.ultimo = -1;          // il fotogramma è "sporcato": al prossimo giro va ridisegnato
  }
  var ELLISSE = 0.5;                        // il giro è schiacciato: sembra un cerchio visto di sbieco
  var COPPIA = {
    "picchiello-verdino": { x: 495.68, y: 338.84, rot: 19.99, curva: [-60, -170], via: -1 },
    "picchietto-rosa":    { x: 904.88, y: 358.38, rot: -18.26, curva: [120, 90], via: 1 }
  };
  var video = $("#video"), bacio = $("#bacio");
  var frase = $(".frase"), menu = $(".menu"), lineeSvg = $("#linee"), fianco = $("#fianco");
  // tutto ciò che passa dal bianco al verde quando la bruciatura lo raggiunge
  var daTingere = Array.prototype.slice.call(document.querySelectorAll(".f-titolo, .fv, .f-nota")).concat([logo]);
  var P = 0, Pprima = 0, scrollAttivo = false, videoParte = false;
  bacio.style.left = BACIO.x + "px"; bacio.style.top = BACIO.y + "px";

  function lim(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function tratto(a, b, v) { return lim((v - a) / (b - a)); }
  function dolce(v) { return v * v * (3 - 2 * v); }
  function inOut(v) { return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }

  function scorri(t) {
    var pronto = document.body.classList.contains("pronto");
    var meta = pronto ? scrollY / innerHeight : 0;
    P += (meta - P) * 0.085;
    if (Math.abs(meta - P) < 0.0005) P = meta;
    var vel = Math.abs(P - Pprima); Pprima = P;

    var volo = inOut(tratto(0, 1, P));
    // FILM: tutto quello che viene dopo la danza parte prima, mentre i colibrì volano ancora
    var Pd = FILM ? P + 0.47 : P;
    var lampo = DANZA ? 0.55 * Math.exp(-Math.pow((P - 1.22) / 0.13, 2))
              : FILM ? 0
                     : Math.exp(-Math.pow((P - 1.08) / 0.11, 2));
    var buco = inOut(tratto(1.22, 2.4, Pd));
    var via = dolce(tratto(1.4, 2.3, Pd));
    var spinta = 0.12 * volo + 0.88 * dolce(tratto(1.2, 2.3, Pd));
    var ui = inOut(tratto(1.25, 2.25, Pd));

    // centro del buco sullo schermo (0..1)
    var bx = (innerWidth / 2 + (BACIO.x - 720) * scala) / innerWidth;
    var by = (innerHeight / 2 + (BACIO.y - 405) * scala) / innerHeight;

    if (!pronto && !scrollAttivo) return { buco: 0, bx: bx, by: by };
    scrollAttivo = P > 0.0005;

    // FILM: la tela con la danza prende il posto dei due colibrì appena inizi a scrollare
    var usaFilm = FILM && film.pronto && P > 0.002;
    var dissolvi = dolce(tratto(0.002, 0.04, P));      // dal disegno al primo fotogramma, sfumando
    if (FILM && film.pronto) {
      if (usaFilm && buco < 0.75) {
        var f = Math.round(tratto(0, 1.25, P) * (film.n - 1));   // fermo lo scroll, ferma la danza
        disegnaFilm(f);
        if (buco > 0) bruciaFilm(buco, bx, by);
        film.tela.style.opacity = dissolvi.toFixed(3);
      } else film.tela.style.opacity = 0;
    }

    PEZZI.forEach(function (p) {
      var el = p.nodi.el, c = COPPIA[p[0]];
      if (c && FILM && film.pronto) {
        el.style.visibility = dissolvi >= 1 ? "hidden" : "";
        el.style.opacity = (1 - dissolvi).toFixed(3);
      }
      if (c && usaFilm) {
        return;
      } else if (c && DANZA) {
        // DANZA: i due colibrì girano uno attorno all'altro, sempre opposti, stringendo il cerchio;
        // quando passano "davanti" diventano più grandi, quando passano "dietro" più piccoli,
        // e si voltano nella direzione in cui volano. Poi la spirale si allarga verso di noi.
        var x0 = p[1], y0 = p[2];
        var dx0 = x0 - BACIO.x, dy0 = (y0 - BACIO.y) / ELLISSE;
        var r0 = Math.hypot(dx0, dy0), th0 = Math.atan2(dy0, dx0);
        var stringe = dolce(tratto(0, 1, P));
        var th = th0 + Math.PI * 2 * 1.25 * P;
        var r = r0 + (165 - r0) * stringe + 24 * Math.sin(P * Math.PI * 3) * stringe + 950 * via * via;
        var x = BACIO.x + r * Math.cos(th);
        var y = BACIO.y + ELLISSE * r * Math.sin(th) - 50 * Math.sin(Math.PI * tratto(0, 1.2, P));
        var entra = dolce(tratto(0, 0.22, P));             // passaggio morbido dalla posa iniziale
        var dav = Math.sin(th);                            // +1 davanti, -1 dietro
        var verso = -dav / (Math.abs(dav) + 0.3);          // +1 vola verso destra, -1 verso sinistra
        var nat = c.via === -1 ? 1 : -1;                   // verso in cui guarda il disegno originale
        var sx = 1 + (verso * nat - 1) * entra;            // si gira passando per "di profilo"
        var giro = (c.rot - p[5]) * entra + 12 * Math.cos(th) * verso * entra;
        x -= (gsap.getProperty(p.nodi.vola, "x") || 0) * entra;
        y -= (gsap.getProperty(p.nodi.vola, "y") || 0) * entra;
        var batti = 1 + Math.sin(t * 34) * (0.015 + Math.min(1, vel * 30) * 0.04) * entra;
        var sc = (1 + 0.2 * dav * entra) * (1 + 1.3 * via * via);
        el.style.transform = "translate(" + (x - x0).toFixed(2) + "px," + (y - y0).toFixed(2) + "px) rotate(" + giro.toFixed(2) + "deg) scale(" + (sc * sx).toFixed(3) + "," + (sc * batti).toFixed(3) + ")";
        el.style.opacity = (1 - dolce(tratto(0.35, 0.9, via))).toFixed(3);
        el.style.filter = via > 0.01 ? "blur(" + (via * 12).toFixed(1) + "px)" : (dav < -0.3 && entra > 0 ? "blur(" + ((-dav - 0.3) * 3 * entra).toFixed(1) + "px)" : "");
        el.style.zIndex = entra > 0 ? (dav > 0 ? 41 : 39) : 30;
      } else if (c) {
        // volo su una curva (Bézier) dalla posizione iniziale a quella del bacio
        var x0 = p[1], y0 = p[2], cx = (x0 + c.x) / 2 + c.curva[0], cy = (y0 + c.y) / 2 + c.curva[1];
        var u = volo, k = 1 - u;
        var x = k * k * x0 + 2 * k * u * cx + u * u * c.x;
        var y = k * k * y0 + 2 * k * u * cy + u * u * c.y;
        var giro = (c.rot - p[5]) * u + Math.sin(Math.PI * u) * 9 * c.via;   // si inclina in curva
        // mentre si avvicinano smettono di ondeggiare, così i becchi si toccano davvero
        var ferma = dolce(tratto(0.45, 1, P)) * (1 - via);
        x -= (gsap.getProperty(p.nodi.vola, "x") || 0) * ferma;
        y -= (gsap.getProperty(p.nodi.vola, "y") || 0) * ferma;
        // battito d'ali: piccolo "tremolio" quando lo scroll è veloce
        var batti = 1 + Math.sin(t * 34) * Math.min(1, vel * 30) * 0.05;
        // poi volano verso di noi e fuori dallo schermo
        x += c.via * 520 * via * via; y += -60 * via;
        var sc = 1 + 1.5 * via * via;
        el.style.transform = "translate(" + (x - x0).toFixed(2) + "px," + (y - y0).toFixed(2) + "px) rotate(" + giro.toFixed(2) + "deg) scale(" + sc.toFixed(3) + "," + (sc * batti).toFixed(3) + ")";
        el.style.opacity = (1 - dolce(tratto(0.35, 0.9, via))).toFixed(3);
        el.style.filter = via > 0.01 ? "blur(" + (via * 12).toFixed(1) + "px)" : "";
        el.style.zIndex = via > 0 ? 40 : 30;
      } else {
        // gli altri si allontanano dal punto del bacio e rimpiccioliscono
        var dx = p[1] - BACIO.x, dy = p[2] - BACIO.y, d = Math.hypot(dx, dy) || 1;
        var forzaSp = spinta * (420 + d * 0.55);
        var s2 = 1 - 0.32 * spinta;
        el.style.transform = "translate(" + (dx / d * forzaSp).toFixed(2) + "px," + (dy / d * forzaSp).toFixed(2) + "px) scale(" + s2.toFixed(3) + ")";
        el.style.opacity = (1 - dolce(tratto(0.55, 1, spinta))).toFixed(3);
      }
    });

    // il lampo del bacio
    bacio.style.opacity = (lampo * (1 - buco)).toFixed(3);
    bacio.style.transform = "translate(-50%,-50%) scale(" + (0.3 + lampo * 0.9 + buco * 2).toFixed(3) + ")";

    // Passo 1 (frame "Homepage 2"): prima che la danza finisca, titolo e menu lasciano il centro
    // una riga alla volta e ricompaiono nella colonna di sinistra. Non segue lo scroll passo passo:
    // parte quando superi la soglia e torna indietro se risali.
    if (!laterale && P > 0.3) vaiDiLato(true);
    else if (laterale && P < 0.2) vaiDiLato(false);

    // Passo 2 (frame "Homepage 3"): le linee svaniscono mentre la carta si apre,
    // testi e logo diventano verdi nel momento in cui la bruciatura li raggiunge
    lineeSvg.style.opacity = (1 - dolce(tratto(0, 0.3, buco))).toFixed(3);
    if (buco !== bucoPrima) {
      bucoPrima = buco;
      for (var q = 0; q < daTingere.length; q++) {
        var el2 = daTingere[q], v = 0;
        if (buco >= 1) v = 1;
        else if (buco > 0) {
          var rr = el2.getBoundingClientRect();
          v = lim(-bordo((rr.left + rr.width / 2) / innerWidth, (rr.top + rr.height / 2) / innerHeight, buco, bx, by) / 0.03);
        }
        el2.style.color = v <= 0 ? "" : "rgb(" + Math.round(255 - 255 * v) + "," + Math.round(255 - 166 * v) + "," + Math.round(255 - 179 * v) + ")";
      }
    }

    // il video nel rettangolo parte quando la carta comincia ad aprirsi
    if (buco > 0 && !videoParte) { videoParte = true; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if (buco === 0 && videoParte) { videoParte = false; video.pause(); }

    return { buco: buco, bx: bx, by: by };
  }

  // Il passaggio centro → sinistra, riga per riga (su = true) e ritorno (su = false)
  var laterale = false, tlLato = null, bucoPrima = -1;
  function vaiDiLato(su) {
    laterale = su;
    if (tlLato) tlLato.kill();
    fianco.classList.toggle("attivo", su);
    $("#riquadro").style.pointerEvents = su ? "none" : "";
    var cornice = $("#linee .cornice"), tl = tlLato = gsap.timeline();
    if (su) {
      tl.to(".tr > span", { yPercent: -120, duration: 0.6, ease: "power3.in", stagger: 0.045 }, 0)
        .to(".riga > span", { yPercent: -120, duration: 0.55, ease: "power3.in", stagger: 0.05 }, 0.12)
        .to(".voce > span", { yPercent: -120, duration: 0.55, ease: "power3.in", stagger: 0.045 }, 0.2)
        .to(cornice, { strokeDashoffset: cornice.dataset.lung, duration: 0.9, ease: "power2.inOut" }, 0.25)
        .to(".f-titolo .fr > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.08 }, 0.6)
        .to(".fv > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.72)
        .add(function () { document.querySelectorAll(".fv .t").forEach(function (el, i) { mescola(el, 0.55, i * 0.06); }); }, 0.72)
        .to(".f-nota .fr > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.08 }, 1.0);
    } else {
      tl.to(".f-nota .fr > span, .fv > span, .f-titolo .fr > span", { yPercent: 115, duration: 0.45, ease: "power3.in", stagger: { each: 0.03, from: "end" } }, 0)
        .to(cornice, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, 0.2)
        .to(".tr > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 }, 0.4)
        .to(".riga > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.5)
        .to(".voce > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 }, 0.58);
    }
  }

  /* ---------- 6. Testo che "si mescola": lettere a caso che si fermano una alla volta ---------- */
  var SEGNI = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz·/";
  function mescola(el, durata, ritardo) {
    var testo = el.dataset.testo || (el.dataset.testo = el.textContent);
    var stato = { k: 0 };
    return gsap.to(stato, {
      k: 1, duration: durata, delay: ritardo || 0, ease: "none",
      onStart: function () { gsap.set(el, { opacity: 1 }); },
      onUpdate: function () {
        var fissi = Math.floor(stato.k * testo.length), out = "";
        for (var i = 0; i < testo.length; i++) {
          var ch = testo[i];
          if (i < fissi || ch === " " || ch === ",") out += ch;
          else if (i < fissi + 6) out += SEGNI[(Math.random() * SEGNI.length) | 0];
          else out += "";
        }
        el.textContent = out;
      },
      onComplete: function () { el.textContent = testo; }
    });
  }

  /* ---------- 7. Attesa del caricamento delle immagini ---------- */
  function carica(img) {
    return new Promise(function (ok) {
      if (img.complete && img.naturalWidth) return ok();
      img.onload = ok; img.onerror = ok;
    });
  }
  var tutto = Promise.all([carica(imgSfondo)].concat(PEZZI.map(function (p) { return carica(p.nodi.img); })))
    .then(function () { return document.fonts ? document.fonts.ready : null; })
    .then(preparaTexture);

  /* ---------- 8. La sequenza ---------- */
  var linee = Array.prototype.slice.call(document.querySelectorAll("#linee circle, #linee ellipse, #linee line, #linee rect"));
  linee.forEach(function (l) {
    var lung = l.getTotalLength ? l.getTotalLength() : 2000;
    l.style.strokeDasharray = lung + " " + lung;
    l.dataset.lung = lung;
  });

  var principale = null;
  function reimposta() {
    if (principale) principale.kill();
        sfondo.p = 0; sfondo.luce = 1; sfondo.zoom = 1.06; forza.v = 0;
    linee.forEach(function (l) { l.style.strokeDashoffset = l.dataset.lung; l.style.opacity = 1; });
    document.querySelectorAll("[data-mescola]").forEach(function (el) { if (el.dataset.testo) el.textContent = el.dataset.testo; });
    gsap.set(".tr > span", { opacity: 0, y: 0, yPercent: 0 });
    laterale = false; bucoPrima = -1; if (tlLato) tlLato.kill();
    fianco.classList.remove("attivo");
    gsap.set(".fr > span, .fv > span", { y: 0, yPercent: 115 });
    daTingere.forEach(function (el) { el.style.color = ""; });
    gsap.set(titolo, { y: centroTitolo() });
    gsap.set(".riga > span, .voce > span", { y: 0, yPercent: 105 });
    gsap.set(logo, { opacity: 1 }); gsap.set("#logo .marchio", { opacity: 0, y: -12 });
    PEZZI.forEach(function (p) { gsap.set(p.nodi.ent, { opacity: 0 }); gsap.set(p.nodi.vola, { x: 0, y: 0, rotation: 0 }); });
    document.body.classList.remove("pronto");
  }

  // quanto scendere il titolo per metterlo al centro del riquadro (come nel frame "Load")
  function centroTitolo() {
    return (420 - 24) / 2 - titolo.offsetHeight / 2;
  }

  function parte1() {
    var tl = gsap.timeline();
    var cerchi = linee.filter(function (l) { return l.closest(".cerchi"); });
    var rette = linee.filter(function (l) { return l.closest(".rette"); });
    var cornice = $("#linee .cornice");
    tl.to(rette, { strokeDashoffset: 0, duration: 1.5, ease: "power3.inOut", stagger: 0.07 }, 0.15)
      .to(cerchi, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", stagger: { each: 0.06, from: "center" } }, 0.35)
      .to(cornice, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" }, 0.7)
      .add(function () { document.querySelectorAll(".tr > span").forEach(function (el, i) { mescola(el, 0.6, i * 0.11); }); }, 1.05)
      .to({}, { duration: 0.2 }, 2.0);
    return tl;
  }

  function parte2() {
    var tl = gsap.timeline({ onComplete: function () { document.body.classList.add("pronto"); fluttua(); } });

    // lo sfondo si accende dal centro
    tl.to(sfondo, { p: 1, duration: 2.4, ease: "power2.inOut" }, 0)
      .to(sfondo, { zoom: 1.0, duration: 4, ease: "power2.out" }, 0)
      .to(sfondo, { luce: 0, duration: 0.8, ease: "power1.out" }, 2.1)
      .to(linee.filter(function (l) { return !l.classList.contains("cornice"); }), { opacity: 0.6, duration: 1.5 }, 0.4)
      .to(forza, { v: 1, duration: 3, ease: "power2.inOut" }, 1.2);

    // fiori e uccelli
    var cx = W / 2, cy = H / 2;
    var ordine = PEZZI.slice().sort(function (a, b) {
      var pa = { fiore: 0, uccello: 1, piccolo: 2 }[a[7]], pb = { fiore: 0, uccello: 1, piccolo: 2 }[b[7]];
      return pa - pb || b[6] - a[6];
    });
    ordine.forEach(function (p, i) {
      var dx = p[1] - cx, dy = p[2] - cy, len = Math.sqrt(dx * dx + dy * dy) || 1;
      dx /= len; dy /= len;
      var tipo = p[7], quando = 0.55 + i * 0.09 + (tipo === "uccello" ? 0.35 : tipo === "piccolo" ? 0.6 : 0);
      var da;
      if (tipo === "fiore") {
        da = { x: dx * 220, y: dy * 220, scale: 1.25, rotation: (i % 2 ? 8 : -8), filter: "blur(18px)", opacity: 0 };
        tl.fromTo(p.nodi.ent, da, { x: 0, y: 0, scale: 1, rotation: 0, filter: "blur(0px)", opacity: 1, duration: 2.4, ease: "expo.out" }, quando);
      } else if (tipo === "uccello") {
        // arriva in volo: da fuori, un po' più in alto, con una curva
        da = { x: dx * 520, y: dy * 300 - 120, scale: 0.8, rotation: dx > 0 ? 14 : -14, filter: "blur(12px)", opacity: 0 };
        tl.fromTo(p.nodi.ent, da, { x: 0, y: 0, scale: 1, rotation: 0, filter: "blur(0px)", opacity: 1, duration: 2.6, ease: "power3.out" }, quando);
      } else {
        da = { x: dx * 140 + 60, y: dy * 90 - 80, scale: 0.6, rotation: -20, filter: "blur(8px)", opacity: 0 };
        tl.fromTo(p.nodi.ent, da, { x: 0, y: 0, scale: 1, rotation: 0, filter: "blur(0px)", opacity: 1, duration: 2.2, ease: "power3.out" }, quando);
      }
      tl.set(p.nodi.ent, { clearProps: "filter" }, quando + 2.7);
    });

    // titolo sale, frase e menu, logo
    tl.to(titolo, { y: 0, duration: 1.4, ease: "expo.inOut" }, 1.3)
      .to(".riga > span", { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08 }, 2.3)
      .to(".voce > span", { yPercent: 0, duration: 1.0, ease: "expo.out", stagger: 0.06 }, 2.45)
      .add(function () {
        document.querySelectorAll(".voce [data-mescola]").forEach(function (el, i) { mescola(el, 0.6, i * 0.06); });
      }, 2.45)
      .to("#logo .marchio", { opacity: 1, y: 0, duration: 1.4, ease: "power3.out" }, 2.2);
    return tl;
  }

  // dopo l'entrata, uccelli e insetti respirano piano (su e giù, leggera rotazione)
  function fluttua() {
    PEZZI.forEach(function (p, i) {
      var amp = p[7] === "fiore" ? 4 : p[7] === "uccello" ? 9 : 7;
      gsap.to(p.nodi.vola, {
        y: (i % 2 ? 1 : -1) * amp, x: (i % 3 - 1) * amp * 0.6, rotation: (i % 2 ? 1 : -1) * (p[7] === "fiore" ? 0.8 : 2),
        duration: 2.6 + (i % 5) * 0.45, ease: "sine.inOut", yoyo: true, repeat: -1
      });
    });
  }

  function avvia() {
    reimposta();
    if (calmo) {
      tutto.then(function () {
        sfondo.p = 1; sfondo.luce = 0; sfondo.zoom = 1; forza.v = 0.4;
        linee.forEach(function (l) { l.style.strokeDashoffset = 0; });
        gsap.set(titolo, { y: 0 });
        PEZZI.forEach(function (p) { gsap.set(p.nodi.ent, { opacity: 1 }); });
        gsap.set(".tr > span, #logo .marchio", { opacity: 1 });
        gsap.set(".riga > span, .voce > span", { y: 0, yPercent: 0 });
        document.body.classList.add("pronto");
      });
      return;
    }
    var p1 = parte1();
    var fine1 = new Promise(function (ok) { p1.eventCallback("onComplete", ok); });
    principale = p1;
    Promise.all([fine1, tutto]).then(function () { principale = parte2(); });
  }

  $("#rivedi").addEventListener("click", function () {
    gsap.globalTimeline.clear();
    window.scrollTo(0, 0); P = 0;
    avvia();
  });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  requestAnimationFrame(ciclo);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(avvia);
})();
