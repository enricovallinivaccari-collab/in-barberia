/* In Barberia · sito-v3 · intro in stile "Editions"
   Ordine: 1) linee che si compongono e il logo che compare al centro
           2) lo sfondo di nuvole si accende come carta che brucia, con un bordo di luce
           3) fiori e uccelli entrano dai bordi, sfocati, e si posano al loro posto
           4) il logo sale in alto, nel riquadro compaiono titolo, frase e menu
           5) il mouse sposta i livelli a velocità diverse: effetto 3D (parallasse)
   Le posizioni dei pezzi sono quelle del frame Figma "Homepage" (1440 x 810). */
(function () {
  "use strict";

  var W = 1440, H = 810;
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Scroll morbido (Lenis): la pagina non scatta alla rotellina ma scivola e rallenta piano.
     lerp = quanto in fretta raggiunge il punto voluto (più basso = più lento e "romantico"). */
  var lenis = (!calmo && window.Lenis) ? new Lenis({ lerp: 0.06, wheelMultiplier: 0.8, touchMultiplier: 1.1 }) : null;
  if (lenis) {
    lenis.stop();                                   // durante l'intro non si scorre
    (function giraLenis(t) { lenis.raf(t); requestAnimationFrame(giraLenis); })(performance.now());
  }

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
  var titolo = $("#titolo"), logo = $("#logo"), testata = $("#testata"), hamburger = $("#hamburger");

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

  /* Valori della nuvola (si regolano col pannello: aggiungi ?nuvola all'indirizzo) */
  var NUVOLA = window.NUVOLA = { bianco: "#fffbf5", tramonto: "#ffdec9", nitidezza: 0.31, spessore: 4, densita: 0.1, opacita: 1, sfumatura: 0.002, contrasto: 0.07, forma: 0.5 };   // scelti da Enrico il 21/12
  try { var salvata = JSON.parse(localStorage.getItem("ib-nuvola") || "null"); if (salvata && location.search.indexOf("nuvola") >= 0) Object.assign(NUVOLA, salvata); } catch (e) {}
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function datiNuvola(g, L) {
    var a = rgb(NUVOLA.bianco), b = rgb(NUVOLA.tramonto);
    g.uniform3f(L.u_nc1, a[0], a[1], a[2]); g.uniform3f(L.u_nc2, b[0], b[1], b[2]);
    g.uniform1f(L.u_nN, NUVOLA.nitidezza); g.uniform1f(L.u_nS, NUVOLA.spessore); g.uniform1f(L.u_nD, NUVOLA.densita);
    g.uniform1f(L.u_nO, NUVOLA.opacita); g.uniform1f(L.u_nF, NUVOLA.sfumatura); g.uniform1f(L.u_nC, NUVOLA.contrasto); g.uniform1f(L.u_nA, NUVOLA.forma);
  }

  /* ---------- 3. Sfondo in WebGL: nuvole + bordo di luce che si allarga ---------- */
  var gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false });
  var sfondo = { p: 0, luce: 1, zoom: 1.06 };   // p = quanto è scoperto (0..1)
  var U = {}, texPronta = false, imgSfondo = new Image();

  var VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision highp float;",
    "uniform sampler2D u_img;uniform vec2 u_res,u_imgRes,u_m;uniform float u_p,u_t,u_zoom,u_luce,u_dpr,u_buco;uniform vec2 u_bc;"+"uniform vec3 u_nc1,u_nc2;uniform float u_nN,u_nS,u_nD,u_nO,u_nF,u_nC,u_nA;",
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
    // apertura dopo il caricamento: la stessa nuvola bianca al tramonto delle altre transizioni
    " vec2 qA=s*vec2(rs,1.);",
    " float nbA=fbm(qA*2.2+vec2(u_t*.04,-u_t*.03))*.65+fbm(qA*6.+vec2(-u_t*.06,u_t*.05))*.35;",
    " float eA=e+(nbA-.5)*u_nA*.6;",
    " float vis=smoothstep(0.,max(u_nF,.002),eA);",
    " float nbA2=fbm(qA*4.5+vec2(u_t*.05,u_t*.02))*.7+fbm(qA*13.+vec2(-u_t*.08,0.))*.3;",
    " float densA=smoothstep(.43-u_nN,.43+u_nN,nbA2+u_nD-abs(eA-.02)*u_nS)*u_nO*smoothstep(0.,.08,u_p)*smoothstep(0.,.3,u_luce);",
    " float cuoreA=smoothstep(.45,.75,nbA2+u_nD-.02-abs(eA-.02)*u_nS);",
    " vec3 ccA=mix(u_nc2,u_nc1,cuoreA)*(.93+.07*n(qA*40.))*(1.-u_nC*(1.-nbA2)*.6);",
    " vec3 fondo=vec3(.153,.165,.149);",   // Antracite 900 #272A26, come il fondo del caricamento
    " vec3 o=mix(fondo,col,vis);",
    " o=mix(o,ccA,densA);",
    // il buco: si apre dal punto del bacio, con lo stesso bordo di scintille
    " float alfa=1.;",
    " if(u_buco>0.){",
    "  vec2 hc=(s-u_bc)*vec2(rs,1.); float dh=length(hc);",
    // bordo irregolare fermo (non tremola)
    "  vec2 q=s*vec2(rs,1.);",
    "  float r2=fbm(q*3.)*.65+fbm(q*11.+3.7)*.35;",
    "  float fr=u_buco*(length(vec2(rs,1.))+.5);",
    "  float eb=dh-fr+(r2-.5)*.5*smoothstep(0.,.1,u_buco);",
    // bordo di NUVOLA BIANCA AL TRAMONTO: sbuffi netti e pieni (non nebbia grigia), bianchi dentro e
    // rosa-pesca sui bordi, che si muovono piano
    "  float tm=u_t;",
    "  float nb=fbm(q*2.2+vec2(tm*.04,-tm*.03))*.65+fbm(q*6.+vec2(-tm*.06,tm*.05))*.35;",
    "  float en=eb+(nb-.5)*u_nA;",
    "  float vis=smoothstep(0.,u_nF,en);",
    "  float nb2=fbm(q*4.5+vec2(tm*.05,tm*.02))*.7+fbm(q*13.+vec2(-tm*.08,0.))*.3;",
    "  float dens=smoothstep(.43-u_nN,.43+u_nN,nb2+u_nD-abs(en-.02)*u_nS)*u_nO;",
    "  float cuore=smoothstep(.45,.75,nb2+u_nD-.02-abs(en-.02)*u_nS);",
    "  vec3 tramonto=u_nc2, bianco=u_nc1;",
    "  vec3 cc=mix(tramonto,bianco,cuore);",
    "  cc*=(.93+.07*n(q*40.))*(1.-u_nC*(1.-nb2)*.6);",
    "  float a=1.*vis, g=dens, aa=a+g*(1.-a);",
    "  o=(mix(o,cc,g)*a+cc*g*(1.-a))/max(aa,.001);",
    "  alfa=aa;",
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
    ["u_img", "u_res", "u_imgRes", "u_m", "u_p", "u_t", "u_zoom", "u_luce", "u_dpr", "u_buco", "u_bc", "u_nc1", "u_nc2", "u_nN", "u_nS", "u_nD", "u_nO", "u_nF", "u_nC", "u_nA"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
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

  /* ---------- 3b. Il video a tutta pagina (frame "Homepage 3") ----------
     Una seconda tela WebGL disegna il video dentro il riquadro con margine 10 px color antracite (Enrico 22/12) e angoli di 10 px.
     Quando scendi ancora, il video brucia dal basso verso l'alto (stesso bordo di nuvola
     delle nuvole) e sotto resta la carta della pagina (frame "Homepage 4"). */
  var video = $("#video"), telaV = $("#telaVideo"), cartaEl = $("#carta");
  var gv = telaV.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false });
  var UV = {}, texV = null, posterV = new Image(), fonteV = null;
  var FSV = [
    "precision highp float;",
    "uniform sampler2D u_v;uniform vec2 u_res,u_vRes;uniform float u_b,u_m,u_r,u_t;"+"uniform vec3 u_nc1,u_nc2;uniform float u_nN,u_nS,u_nD,u_nO,u_nF,u_nC,u_nA;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    " return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}",
    "void main(){",
    " vec2 fc=gl_FragCoord.xy; fc.y=u_res.y-fc.y;",
    // il riquadro del video: margine u_m, angoli u_r (in pixel della tela)
    " vec2 dim=u_res-2.*u_m; vec2 p=fc-u_m;",
    " vec2 q0=abs(p-dim*.5)-(dim*.5-u_r); float dr=length(max(q0,0.))+min(max(q0.x,q0.y),0.)-u_r;",
    " float dentro=1.-smoothstep(-.5,.5,dr);",
    // il video riempie il riquadro come object-fit: cover
    " vec2 s=p/dim; float rd=dim.x/dim.y, rv=u_vRes.x/u_vRes.y; vec2 uv=s;",
    " if(rd>rv){uv.y=(s.y-.5)*rv/rd+.5;}else{uv.x=(s.x-.5)*rd/rv+.5;}",
    " vec3 o=texture2D(u_v,clamp(uv,0.,1.)).rgb;",
    // il margine attorno al video è Antracite 900 #272A26 (Enrico 21/12): la tela è piena, margine compreso
    " o=mix(vec3(.153,.165,.149),o,dentro);",
    " float alfa=1.;",
    " if(u_b>0.){",
    "  vec2 sc=fc/u_res; float rs=u_res.x/u_res.y; vec2 q=sc*vec2(rs,1.);",
    "  float r2=fbm(q*3.)*.65+fbm(q*11.+3.7)*.35;",
    // la linea del fuoco sale dal fondo dello schermo fino a sopra il bordo alto
    "  float linea=1.12-u_b*1.5;",
    "  float eb=sc.y-linea+(r2-.5)*.2*smoothstep(0.,.08,u_b);",
    "  eb=-eb;",
    // bordo di NUVOLA BIANCA AL TRAMONTO: sbuffi netti e pieni (non nebbia grigia), bianchi dentro e
    // rosa-pesca sui bordi, che si muovono piano
    "  float tm=u_t;",
    "  float nb=fbm(q*2.2+vec2(tm*.04,-tm*.03))*.65+fbm(q*6.+vec2(-tm*.06,tm*.05))*.35;",
    "  float en=eb+(nb-.5)*u_nA;",
    "  float vis=smoothstep(0.,u_nF,en);",
    "  float nb2=fbm(q*4.5+vec2(tm*.05,tm*.02))*.7+fbm(q*13.+vec2(-tm*.08,0.))*.3;",
    "  float lati=1.-smoothstep(-.5,.5,abs(fc.x-u_res.x*.5)-(u_res.x*.5-u_m));",
    // la carta della pagina sale con il bordo alto a linea+.09: la nuvola sfuma prima, così non viene tagliata dritta
    "  lati*=1.-smoothstep(linea+.045,linea+.088,sc.y);",
    "  float dens=smoothstep(.43-u_nN,.43+u_nN,nb2+u_nD-abs(en-.015)*u_nS)*u_nO*lati;",
    "  float cuore=smoothstep(.45,.75,nb2+u_nD-.02-abs(en-.015)*u_nS);",
    "  vec3 tramonto=u_nc2, bianco=u_nc1;",
    "  vec3 cc=mix(tramonto,bianco,cuore);",
    "  cc*=(.93+.07*n(q*40.))*(1.-u_nC*(1.-nb2)*.6);",
    // brucia tutto, margine compreso: sotto resta la carta
    "  float a=vis, g=dens, aa=a+g*(1.-a);",
    "  o=(mix(o,cc,g)*a+cc*g*(1.-a))/max(aa,.001);",
    "  alfa=aa;",
    " }",
    " gl_FragColor=vec4(o,alfa);",
    "}"
  ].join("\n");
  if (gv) {
    var progV = gv.createProgram();
    var sh = function (t, src) { var x = gv.createShader(t); gv.shaderSource(x, src); gv.compileShader(x);
      if (!gv.getShaderParameter(x, gv.COMPILE_STATUS)) { console.warn(gv.getShaderInfoLog(x)); } return x; };
    gv.attachShader(progV, sh(gv.VERTEX_SHADER, VS));
    gv.attachShader(progV, sh(gv.FRAGMENT_SHADER, FSV));
    gv.linkProgram(progV);
    if (!gv.getProgramParameter(progV, gv.LINK_STATUS)) { console.warn(gv.getProgramInfoLog(progV)); gv = null; }
  }
  if (gv) {
    gv.useProgram(progV);
    gv.bindBuffer(gv.ARRAY_BUFFER, gv.createBuffer());
    gv.bufferData(gv.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gv.STATIC_DRAW);
    var locV = gv.getAttribLocation(progV, "a");
    gv.enableVertexAttribArray(locV);
    gv.vertexAttribPointer(locV, 2, gv.FLOAT, false, 0, 0);
    ["u_v", "u_res", "u_vRes", "u_b", "u_m", "u_r", "u_t", "u_nc1", "u_nc2", "u_nN", "u_nS", "u_nD", "u_nO", "u_nF", "u_nC", "u_nA"].forEach(function (k) { UV[k] = gv.getUniformLocation(progV, k); });
    texV = gv.createTexture();
    gv.bindTexture(gv.TEXTURE_2D, texV);
    gv.texParameteri(gv.TEXTURE_2D, gv.TEXTURE_WRAP_S, gv.CLAMP_TO_EDGE);
    gv.texParameteri(gv.TEXTURE_2D, gv.TEXTURE_WRAP_T, gv.CLAMP_TO_EDGE);
    gv.texParameteri(gv.TEXTURE_2D, gv.TEXTURE_MIN_FILTER, gv.LINEAR);
    gv.texParameteri(gv.TEXTURE_2D, gv.TEXTURE_MAG_FILTER, gv.LINEAR);
    gv.uniform1i(UV.u_v, 0);
    // finché il video non ha il primo fotogramma, si vede l'immagine di copertina
    posterV.onload = function () { if (!fonteV) carica1(posterV, posterV.naturalWidth, posterV.naturalHeight); };
    posterV.src = video.getAttribute("poster");
  } else {
    cartaEl.classList.add("senza-gl");     // piano B: si vede il video vero, che si taglia dal basso
  }
  function carica1(src, w, h) {
    try { gv.bindTexture(gv.TEXTURE_2D, texV); gv.texImage2D(gv.TEXTURE_2D, 0, gv.RGB, gv.RGB, gv.UNSIGNED_BYTE, src); }
    catch (err) { gv = null; cartaEl.classList.add("senza-gl"); return; }   // es. pagina aperta col doppio clic (file://)
    gv.uniform2f(UV.u_vRes, w, h);
    fonteV = fonteV || (src === video ? video : null);
  }
  function dimensionaVideo() {
    telaV.width = Math.round(innerWidth * dpr);
    telaV.height = Math.round(innerHeight * dpr);
    if (gv) gv.viewport(0, 0, telaV.width, telaV.height);
  }
  dimensionaVideo();
  var ultimoDisegnoV = -1;
  function disegnaVideo(t, b, visibile) {
    if (!gv) {
      video.style.clipPath = b > 0 ? "inset(0 0 " + (b * 100).toFixed(2) + "% 0 round 10px)" : "";
      return;
    }
    if (!visibile) { if (ultimoDisegnoV !== 0) { gv.clear(gv.COLOR_BUFFER_BIT); ultimoDisegnoV = 0; } return; }
    ultimoDisegnoV = 1;
    if (video.readyState >= 2 && !video.paused) carica1(video, video.videoWidth, video.videoHeight);
    if (!gv) return;
    gv.uniform2f(UV.u_res, telaV.width, telaV.height);
    gv.uniform1f(UV.u_b, b);
    gv.uniform1f(UV.u_m, 10 * dpr);   // margine attorno al video: 10 px (Enrico 22/12; prima 15, poi 5)
    gv.uniform1f(UV.u_r, 10 * dpr);
    gv.uniform1f(UV.u_t, t);
    datiNuvola(gv, UV);
    gv.drawArrays(gv.TRIANGLES, 0, 6);
  }
  // distanza dalla linea del fuoco del video in un punto dello schermo (0..1): > 0 ancora video, < 0 già carta
  function bordoVideo(sx, sy, b) {
    var rs = innerWidth / innerHeight, qx = sx * rs, qy = sy;
    var r2 = fbmJ(qx * 3, qy * 3) * 0.65 + fbmJ(qx * 11 + 3.7, qy * 11 + 3.7) * 0.35;
    return -(sy - (1.12 - b * 1.5) + (r2 - 0.5) * 0.2 * Math.min(1, b / 0.08));
  }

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
  // Quando la pagina color carta copre tutto lo schermo, cielo, video e palco non si vedono più:
  // li nascondiamo e smettiamo di disegnarli, così lo scorrimento resta fluido (prima pesava 3-4 volte di più).
  var paginaEl = document.getElementById("pagina"), eraCoperto = false;
  function ciclo(now) {
    var t = (now - t0) / 1000;
    var coperto = !!paginaEl && paginaEl.getBoundingClientRect().top <= 0;
    if (coperto !== eraCoperto) { document.body.classList.toggle("coperto", coperto); eraCoperto = coperto; ultimoDisegnoV = -1; }
    if (coperto) { scorri(t); requestAnimationFrame(ciclo); return; }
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
    disegnaVideo(t, sc.b2 || 0, sc.buco > 0 && (sc.b2 || 0) < 1);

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
      datiNuvola(gl, U);
      gl.uniform1f(U.u_dpr, dpr);
      gl.uniform1f(U.u_buco, sc.buco);
      gl.uniform2f(U.u_bc, sc.bx, sc.by);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(ciclo);
  }

  window.addEventListener("resize", function () { adatta(); dimensionaTela(); dimensionaVideo(); ultimoDisegnoV = -1; if (!document.body.classList.contains("pronto")) posaLogo(); });

  /* ---------- 5b. LO SCROLL ----------
     P = quanti "schermi" hai scrollato (0 = inizio).
     0    → 1    i due colibrì volano uno verso l'altro (posizioni del frame Figma "Homepage-scroll")
     1    → 1.25 si toccano il becco: un lampo di luce
     1.25 → 2.4  dal becco si apre un buco che brucia le nuvole: sotto c'è il video;
                  gli altri pezzi si allontanano e rimpiccioliscono, i colibrì volano verso di noi;
                  titolo, frase e menu lasciano il riquadro per la testata in alto
     2.1  → 3.0  il video a tutta pagina brucia dal basso verso l'alto e resta la carta */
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
    /* Carico le 144 foto in ordine. La danza parte appena c'è la prima foto:
       se una foto non è ancora arrivata (o il browser la scarta), si disegna la più vicina già pronta.
       Prima bastava UNA foto non decodificata per lasciare gli uccellini senza danza. */
    var preparaTela = function () {
      if (film.tela) return;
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
    };
    film.ok = [];
    var caricaFoto = function (i, tentativo) {
      var fim = new Image();
      fim.decoding = "async";
      fim.onload = function () {
        var fatto = function () { film.ok[i] = true; film.ultimo = -1; if (i === 0) preparaTela(); };
        if (fim.decode) fim.decode().then(fatto, fatto); else fatto();
      };
      fim.onerror = function () { if (tentativo < 3) setTimeout(function () { caricaFoto(i, tentativo + 1); }, 800 * (tentativo + 1)); };
      fim.src = "img/danza-v3/" + String(i).padStart(3, "0") + ".webp" + (tentativo ? "?r=" + tentativo : "");
      film.foto[i] = fim;
    };
    for (var fi = 0; fi < film.n; fi++) caricaFoto(fi, 0);
  }
  function fotoVicina(f) {
    for (var d = 0; d < film.n; d++) {
      if (f - d >= 0 && film.ok[f - d]) return f - d;
      if (f + d < film.n && film.ok[f + d]) return f + d;
    }
    return -1;
  }
  function disegnaFilm(f) {
    f = fotoVicina(f);
    if (f < 0 || f === film.ultimo) return;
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
      var carbone = eb <= 0 ? 0 : 1 - Math.min(1, eb / 0.08);
      tdat.data[k] = 255; tdat.data[k + 1] = 240; tdat.data[k + 2] = 228; tdat.data[k + 3] = carbone * 200;   // nuvola bianca calda sul bordo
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
  var bacio = $("#bacio"), lineeSvg = $("#linee"), scopri = $("#scopri");
  // tutto ciò che passa dal chiaro al verde quando il video brucia e lo scopre sulla carta
  var daTingere = [$("#tFrase"), logo, hamburger];
  var righeScopri = Array.prototype.slice.call(document.querySelectorAll(".sr"));
  var scrollGiu = $("#scrollGiu");
  var P = 0, Pprima = 0, scrollAttivo = false, videoParte = false;
  bacio.style.left = BACIO.x + "px"; bacio.style.top = BACIO.y + "px";

  function lim(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function tratto(a, b, v) { return lim((v - a) / (b - a)); }
  function dolce(v) { return v * v * (3 - 2 * v); }
  function inOut(v) { return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }

  function scorri(t) {
    var pronto = document.body.classList.contains("pronto");
    var meta = pronto ? scrollY / innerHeight : 0;
    P += (meta - P) * (lenis ? 0.14 : 0.085);   // con lo scroll morbido serve meno ritardo qui
    if (Math.abs(meta - P) < 0.0005) P = meta;
    var vel = Math.abs(P - Pprima); Pprima = P;
    // SCROLL in basso: svanisce nei primi passi dello scroll e torna quando risali all'inizio
    scrollGiu.style.opacity = (1 - tratto(0.01, 0.15, P)).toFixed(3);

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

    // Passo 1 (frame "Homepage 2"): prima che la danza finisca, titolo, frase e menu lasciano il riquadro
    // una riga alla volta; la frase piccola entra in alto a sinistra, la parola Menu sale in alto a destra
    // e sotto si apre il menu a tendina. Parte quando superi la soglia e torna indietro se risali.
    if (!inAlto && P > 0.3) vaiInAlto(true);
    else if (inAlto && P < 0.2) vaiInAlto(false);

    // Passo 2 (frame "Homepage 3"): le linee svaniscono mentre le nuvole bruciano e scoprono il video
    lineeSvg.style.opacity = (1 - dolce(tratto(0, 0.3, buco))).toFixed(3);
    // quando arriva il video il menu si chiude da solo (si riapre con la parola Menu)
    var suVideo = buco > 0.3;
    testata.classList.toggle("su-fondo", suVideo);
    if (suVideo && !eraSuVideo && aperta && apertaDaSola) apri(false, true);
    if (!suVideo && eraSuVideo && !aperta && inAlto) apri(true, true);
    eraSuVideo = suVideo;
    // la frase sul video sale quando il video è tutto scoperto
    var frasePronta = buco > 0.6;
    if (frasePronta !== scopriFuori) {
      scopriFuori = frasePronta;
      gsap.to(".sr > span", frasePronta
        ? { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, overwrite: true }
        : { yPercent: 130, duration: 0.5, ease: "power3.in", stagger: { each: 0.05, from: "end" }, overwrite: true });
    }

    // Passo 3 (frame "Homepage 4"): scendendo ancora, il video brucia dal basso verso l'alto e resta la carta.
    // Il fuoco segue il bordo della pagina color carta che sale (come Shopify, sezione Sidekick): la linea del
    // fuoco sta poco sopra il bordo, la frase sul video sale appena sopra il fuoco e subito sotto arriva il testo
    // della pagina, senza buchi. Frase piccola, logo e hamburger diventano verdi quando il fuoco li raggiunge.
    var hs = innerHeight, pt = paginaEl ? paginaEl.getBoundingClientRect().top : 9e9;
    var b2 = Math.max(0, Math.min(1, (1.12 - (pt / hs - 0.09)) / 1.5));
    var fondoScopri = hs - 37 * Math.max(0.8, Math.min(1.6, innerWidth / W));
    scopri.style.transform = "translateY(" + Math.min(0, pt - 0.21 * hs - fondoScopri).toFixed(1) + "px)";
    if (b2 !== b2Prima) {
      b2Prima = b2;
      for (var q = 0; q < daTingere.length; q++) {
        var el2 = daTingere[q], v = 0;
        if (b2 >= 1) v = 1;
        else if (b2 > 0) {
          var rr = el2.getBoundingClientRect();
          v = lim(-bordoVideo((rr.left + rr.width / 2) / innerWidth, (rr.top + rr.height / 2) / innerHeight, b2) / 0.03);
        }
        // da Neutro 100 (229,225,230, testata sul video) al verde profondo #004C42 (0,76,66)
        el2.style.color = v <= 0 ? "" : "rgb(" + Math.round(229 - 229 * v) + "," + Math.round(225 - 149 * v) + "," + Math.round(230 - 164 * v) + ")";
      }
    }

    // il video parte quando le nuvole cominciano a bruciare e si ferma quando è bruciato del tutto
    var serveVideo = buco > 0 && b2 < 1;
    if (serveVideo && !videoParte) { videoParte = true; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if (!serveVideo && videoParte) { videoParte = false; video.pause(); }

    return { buco: buco, bx: bx, by: by, b2: b2 };
  }

  // Il passaggio riquadro → testata, riga per riga (su = true) e ritorno (su = false)
  var inAlto = false, tlAlto = null, b2Prima = -1, eraSuVideo = false, scopriFuori = false;
  function vaiInAlto(su) {
    inAlto = su;
    if (tlAlto) tlAlto.kill();
    testata.classList.toggle("attiva", su);
    $("#riquadro").style.pointerEvents = su ? "none" : "";
    var cornice = $("#linee .cornice"), tl = tlAlto = gsap.timeline();
    if (su) {
      tl.to(".tr > span", { yPercent: -120, duration: 0.6, ease: "power3.in", stagger: 0.06 }, 0)
        .to(".voce > span", { yPercent: -120, duration: 0.55, ease: "power3.in", stagger: 0.045 }, 0.18)
        .to(cornice, { strokeDashoffset: cornice.dataset.lung, duration: 0.9, ease: "power2.inOut" }, 0.25)
        // il logo fa un piccolo respiro mentre il resto cambia posto
        .to("#logo .marchio", { scale: 0.94, duration: 0.45, ease: "power2.in" }, 0.2)
        .to("#logo .marchio", { scale: 1, duration: 0.9, ease: "expo.out" }, 0.65)
        .to(".t-frase .fr > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.08 }, 0.6)
        .add(function () { document.querySelectorAll(".t-frase [data-mescola]").forEach(function (el, i) { mescola(el, 0.6, i * 0.1); }); }, 0.6)
        .to(".hamburger .fr > span", { yPercent: 0, duration: 0.9, ease: "expo.out" }, 0.68)
        .add(function () { if (!eraSuVideo) apri(true, true); }, 0.8);
    } else {
      apri(false, true);
      tl.to(".t-frase .fr > span", { yPercent: 130, duration: 0.45, ease: "power3.in", stagger: { each: 0.05, from: "end" } }, 0)
        .to(".hamburger .fr > span", { yPercent: 130, duration: 0.45, ease: "power3.in" }, 0)
        .to(cornice, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, 0.2)
        .to(".tr > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.4)
        .to(".voce > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 }, 0.58);
    }
  }

  // Il menu a tendina: le voci scendono una alla volta (apri) o risalgono (chiudi)
  var aperta = false, apertaDaSola = false, tlTendina = null;
  function apri(si, daSola) {
    if (si === aperta) return;
    aperta = si; apertaDaSola = si && !!daSola;
    testata.classList.toggle("aperta", si);
    hamburger.setAttribute("aria-expanded", si ? "true" : "false");
    hamburger.setAttribute("aria-label", si ? "Chiudi il menu" : "Apri il menu");
    if (tlTendina) tlTendina.kill();
    var tl = tlTendina = gsap.timeline();
    if (si) {
      tl.set(".tendina", { visibility: "visible" })
        .fromTo(".tendina", { clipPath: "inset(0% 0% 100% 0%)", opacity: 0, y: -8 },
          { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, 0)
        .to(".fv > span", { yPercent: 0, duration: 0.8, ease: "expo.out", stagger: 0.06 }, 0.05)
        .add(function () { document.querySelectorAll(".fv .t").forEach(function (el, i) { mescola(el, 0.5, i * 0.06); }); }, 0.05)
        .to(".t-nota .fr > span", { yPercent: 0, duration: 0.8, ease: "expo.out", stagger: 0.07 }, 0.3);
    } else {
      tl.to(".t-nota .fr > span, .fv > span", { yPercent: -115, duration: 0.4, ease: "power3.in", stagger: { each: 0.03, from: "end" } }, 0)
        // il fondo si ritira verso l'alto e intanto sfuma, senza scatti
        .to(".tendina", { clipPath: "inset(0% 0% 100% 0%)", opacity: 0, y: -8, duration: 0.9, ease: "power2.inOut" }, 0.15)
        .set(".fv > span, .t-nota .fr > span", { yPercent: 130 })
        .set(".tendina", { visibility: "hidden" });
    }
  }
  hamburger.addEventListener("click", function () { apri(!aperta, false); });
  // un clic sul velo scuro (fuori dal menu) chiude il menu
  document.getElementById("velo").addEventListener("click", function () { if (aperta) apri(false, false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && aperta) apri(false, false); });

  // I collegamenti senza pagina (href="#") non fanno nulla.
  // Il logo e la frase in alto riportano all'inizio.
  document.querySelectorAll('a[href="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      if ((a === logo || a.id === "tFrase") && document.body.classList.contains("pronto")) {
        if (lenis) lenis.scrollTo(0, { duration: 2.4 }); else window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });

  // Le voci del menu (e i link dentro la pagina) portano alla loro sezione, scorrendo piano.
  document.querySelectorAll('a[href^="#"]:not([href="#"])').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var dove = document.querySelector(a.getAttribute("href"));
      if (!dove) return;
      e.preventDefault();
      if (!document.body.classList.contains("pronto")) return;
      if (aperta) apri(false, false);
      if (lenis) lenis.scrollTo(dove, { duration: 2.4, offset: -10 });
      else window.scrollTo({ top: dove.getBoundingClientRect().top + scrollY - 10, behavior: "smooth" });
    });
  });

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
    // +2 px: la lunghezza misurata dal browser è approssimata e senza margine restava visibile un puntino all'inizio della linea
    var lung = (l.getTotalLength ? l.getTotalLength() : 2000) + 2;
    l.style.strokeDasharray = lung + " " + lung;
    l.dataset.lung = lung;
  });

  var principale = null;
  // al caricamento il logo sta al centro dello schermo: quanto deve scendere dalla sua posizione in alto
  function posaLogo() {
    var r = logo.getBoundingClientRect();
    gsap.set(logo, { y: innerHeight / 2 - (r.top - (gsap.getProperty(logo, "y") || 0)) - r.height / 2 });
  }
  function reimposta() {
    if (principale) principale.kill();
    sfondo.p = 0; sfondo.luce = 1; sfondo.zoom = 1.06; forza.v = 0;
    linee.forEach(function (l) { l.style.strokeDashoffset = l.dataset.lung; l.style.opacity = 1; });
    document.querySelectorAll("[data-mescola]").forEach(function (el) { if (el.dataset.testo) el.textContent = el.dataset.testo; });
    gsap.set(".tr > span", { opacity: 0, y: 0, yPercent: 0 });
    inAlto = false; b2Prima = -1; eraSuVideo = false; scopriFuori = false; if (tlAlto) tlAlto.kill();
    aperta = false; apertaDaSola = false; if (tlTendina) tlTendina.kill();
    testata.classList.remove("attiva", "aperta", "su-fondo");
    gsap.set(".tendina", { visibility: "hidden" });
    gsap.set(".fr > span, .fv > span", { y: 0, yPercent: 130 });
    gsap.set(".sr > span", { y: 0, yPercent: 130 });
    daTingere.forEach(function (el) { el.style.color = ""; });
    righeScopri.forEach(function (r) { r.style.opacity = ""; });
    gsap.set(".voce > span", { y: 0, yPercent: 130 });
    gsap.set(".sg-dentro", { autoAlpha: 0, y: 12 });
    posaLogo();
    gsap.set("#logo .marchio", { opacity: 0, y: 10, scale: 1, clipPath: "inset(0 100% 0 0)" });
    PEZZI.forEach(function (p) { gsap.set(p.nodi.ent, { opacity: 0 }); gsap.set(p.nodi.vola, { x: 0, y: 0, rotation: 0 }); });
    document.body.classList.remove("pronto");
    if (lenis) lenis.stop();
  }

  // Caricamento (frame "Load"): le linee si disegnano e al centro compare il logo
  function parte1() {
    var tl = gsap.timeline();
    var cerchi = linee.filter(function (l) { return l.closest(".cerchi"); });
    var rette = linee.filter(function (l) { return l.closest(".rette"); });
    tl.to(rette, { strokeDashoffset: 0, duration: 1.5, ease: "power3.inOut", stagger: 0.07 }, 0.15)
      .to(cerchi, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", stagger: { each: 0.06, from: "center" } }, 0.35)
      .to("#logo .marchio", { opacity: 1, y: 0, clipPath: "inset(0 0% 0 0)", duration: 1.3, ease: "expo.out" }, 1.0)
      .to({}, { duration: 0.35 }, 2.0);
    return tl;
  }

  function parte2() {
    var tl = gsap.timeline({ onComplete: function () { document.body.classList.add("pronto"); if (lenis) lenis.start(); fluttua(); } });
    var cornice = $("#linee .cornice");

    // lo sfondo si accende dal centro
    tl.to(sfondo, { p: 1, duration: 2.4, ease: "power2.inOut" }, 0)
      .to(sfondo, { zoom: 1.0, duration: 4, ease: "power2.out" }, 0)
      .to(sfondo, { luce: 0, duration: 0.8, ease: "power1.out" }, 2.1)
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

    // il logo sale in alto, il riquadro si disegna e dentro compaiono titolo e menu
    tl.to(logo, { y: 0, duration: 1.5, ease: "expo.inOut" }, 0.9)
      .to(cornice, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" }, 1.5)
      .add(function () { document.querySelectorAll(".tr > span").forEach(function (el, i) { mescola(el, 0.7, i * 0.15); }); }, 1.9)
      .to(".voce > span", { yPercent: 0, duration: 1.0, ease: "expo.out", stagger: 0.06 }, 2.45)
      .add(function () {
        document.querySelectorAll(".voce [data-mescola]").forEach(function (el, i) { mescola(el, 0.6, i * 0.06); });
      }, 2.45)
      // per ultimo sale SCROLL in basso, con la sua linea
      .to(".sg-dentro", { autoAlpha: 1, y: 0, duration: 1.2, ease: "expo.out" }, 3.1);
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
        gsap.set(logo, { y: 0 });
        PEZZI.forEach(function (p) { gsap.set(p.nodi.ent, { opacity: 1 }); });
        gsap.set(".tr > span", { opacity: 1 });
        gsap.set("#logo .marchio", { opacity: 1, y: 0, clipPath: "none" });
        gsap.set(".voce > span", { y: 0, yPercent: 0 });
        gsap.set(".sg-dentro", { autoAlpha: 1, y: 0 });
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
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else window.scrollTo(0, 0);
    P = 0;
    avvia();
  });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  requestAnimationFrame(ciclo);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(avvia);
})();
