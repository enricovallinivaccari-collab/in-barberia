/* Pannello per regolare la nuvola delle transizioni. Si apre solo con ?nuvola nell'indirizzo.
   I valori restano salvati nel browser; "Copia valori" li copia per mandarli a Claude. */
(function () {
  var N = window.NUVOLA; if (!N) return;
  var base = Object.assign({}, N);
  var campi = [
    ["bianco", "Colore cuore", "color"],
    ["tramonto", "Colore bordi", "color"],
    ["nitidezza", "Nitidezza (basso = netta)", 0.005, 0.4, 0.005],
    ["sfumatura", "Sfumatura del bordo immagine", 0.002, 0.3, 0.002],
    ["spessore", "Spessore (basso = più grossa)", 1, 20, 0.1],
    ["densita", "Quantità di nuvola", 0, 0.8, 0.01],
    ["opacita", "Opacità", 0, 1, 0.01],
    ["contrasto", "Contrasto (volume degli sbuffi)", 0, 1.5, 0.01],
    ["forma", "Irregolarità del bordo", 0, 0.5, 0.01]
  ];
  var p = document.createElement("div");
  p.setAttribute("data-lenis-prevent", "");
  p.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99999;width:290px;max-height:90vh;overflow:auto;" +
    "background:rgba(20,20,18,.88);color:#f3f3ed;font:12px/1.35 system-ui,sans-serif;padding:12px 14px;border-radius:10px;backdrop-filter:blur(6px)";
  var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:13px">Nuvola</b>' +
    '<button data-a="chiudi" style="all:unset;cursor:pointer;opacity:.7">nascondi</button></div><div data-corpo>';
  campi.forEach(function (c) {
    if (c[2] === "color") html += '<label style="display:flex;justify-content:space-between;align-items:center;margin:6px 0">' + c[1] +
      ' <input type="color" data-k="' + c[0] + '" value="' + N[c[0]] + '" style="width:44px;height:22px;border:0;background:none"></label>';
    else html += '<label style="display:block;margin:7px 0">' + c[1] + ' <span data-v="' + c[0] + '" style="float:right;opacity:.7"></span>' +
      '<input type="range" data-k="' + c[0] + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + N[c[0]] + '" style="width:100%"></label>';
  });
  var bt = 'style="all:unset;cursor:pointer;background:#f3f3ed;color:#222;padding:4px 8px;border-radius:5px;margin:3px 4px 0 0;display:inline-block"';
  html += '<div style="margin-top:8px">Vai a: <button ' + bt + ' data-a="cielo">cielo → video</button><button ' + bt + ' data-a="pagina">video → pagina</button></div>' +
    '<div style="margin-top:6px"><button ' + bt + ' data-a="copia">Copia valori</button><button ' + bt + ' data-a="reset">Ripristina</button></div>' +
    '<textarea data-out readonly style="width:100%;height:70px;margin-top:8px;font:11px monospace;background:#111;color:#ddd;border:0;border-radius:5px"></textarea></div>';
  p.innerHTML = html;
  document.body.appendChild(p);
  var out = p.querySelector("[data-out]");
  function mostra() {
    campi.forEach(function (c) { var v = p.querySelector('[data-v="' + c[0] + '"]'); if (v) v.textContent = (+N[c[0]]).toFixed(3); });
    out.value = JSON.stringify(N);
    try { localStorage.setItem("ib-nuvola", JSON.stringify(N)); } catch (e) {}
  }
  p.addEventListener("input", function (e) {
    var k = e.target.getAttribute("data-k"); if (!k) return;
    N[k] = e.target.type === "color" ? e.target.value : parseFloat(e.target.value);
    mostra();
  });
  function vai(y) { if (window.scrollTo) window.scrollTo({ top: y, behavior: "instant" }); }
  p.addEventListener("click", function (e) {
    var a = e.target.getAttribute("data-a"); if (!a) return;
    if (a === "chiudi") { var c = p.querySelector("[data-corpo]"); var h = c.style.display === "none"; c.style.display = h ? "" : "none"; e.target.textContent = h ? "nascondi" : "mostra"; }
    if (a === "copia") { out.select(); try { navigator.clipboard.writeText(out.value); } catch (er) { document.execCommand("copy"); } e.target.textContent = "Copiato!"; setTimeout(function () { e.target.textContent = "Copia valori"; }, 1500); }
    if (a === "reset") { Object.assign(N, base); p.querySelectorAll("[data-k]").forEach(function (i) { i.value = N[i.getAttribute("data-k")]; }); mostra(); }
    if (a === "cielo") vai(innerHeight * 1.25);
    if (a === "pagina") { var pg = document.getElementById("pagina"); if (pg) vai(pg.getBoundingClientRect().top + scrollY - innerHeight * 0.7); }
  });
  mostra();
})();
