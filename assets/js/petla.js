/* Schemat pętli krok po kroku i licznik rury. Rysunek pokoju jest w skali: 130 jednostek = 1 m. */
(function(){
  var $ = function(s, k){ return (k || document).querySelector(s); };
  var $$ = function(s, k){ return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var PIQ = window.PIQ, SKALA = 130;

  /* ---------- schemat ---------- */
  var svg = $(".pt-svg");
  if(svg){
    var u = PIQ.slimak(40, 180, 442, 390, 15.6, 0), gora = 88, szafka = 478;
    /* zasilanie idzie torem zewnętrznym, więc najcieplejsza woda mija najpierw okno */
    var zew = u.zewn.slice(1), wew = u.wewn.slice(1), srodek = zew[zew.length - 1];
    var dojscieZ = [[szafka, gora], [u.x, gora]], dojscieP = [[szafka, gora + u.d], [u.x + u.d, gora + u.d]];
    var nawrot = [srodek[0], srodek[1] + u.d / 2], r = u.d * .4;
    var tory = {
      dojscieZ: dojscieZ.concat([[u.x, 200]]),
      dojscieP: dojscieP.concat([[u.x + u.d, 200]]),
      okno: dojscieZ.concat(zew.slice(0, 2)),
      zasilanie: dojscieZ.concat(zew, [nawrot]),
      powrot: [nawrot].concat(wew.slice().reverse(), dojscieP.slice().reverse())
    };
    $$("[data-tor]", svg).forEach(function(p){ p.setAttribute("d", PIQ.zaokraglona(tory[p.getAttribute("data-tor")], r)); });
    var metry = ($("#ptZ").getTotalLength() + $("#ptP").getTotalLength()) / SKALA;
    $$(".pt-metry").forEach(function(e){ e.textContent = Math.round(metry); });

    var lista = $(".pt-kroki"), kroki = $$("li", lista), licznik = $("#ptLicznik"), wstecz = $("#ptWstecz"), dalej = $("#ptDalej"), teraz = 0;
    var pokaz = function(nr){
      teraz = Math.max(0, Math.min(kroki.length - 1, nr));
      kroki.forEach(function(k, i){
        k.classList.toggle("tu", i === teraz);
        $("button", k).setAttribute("aria-expanded", String(i === teraz));
      });
      $$("[data-od]", svg).forEach(function(e){
        var od = +e.getAttribute("data-od"), d = +(e.getAttribute("data-do") || 99);
        e.classList.toggle("jest", teraz + 1 >= od && teraz + 1 <= d && !(teraz === 1 && !e.hasAttribute("data-przekroj")));
      });
      svg.setAttribute("aria-label", "Rysunek do kroku: " + $("button", kroki[teraz]).textContent);
      licznik.textContent = (teraz + 1) + " z " + kroki.length;
      wstecz.disabled = teraz === 0;
      dalej.textContent = teraz === kroki.length - 1 ? "Od nowa" : "Dalej";
    };
    lista.classList.add("pt-gotowe");
    kroki.forEach(function(k, i){ $("button", k).addEventListener("click", function(){ pokaz(i); }); });
    wstecz.addEventListener("click", function(){ pokaz(teraz - 1); });
    dalej.addEventListener("click", function(){ pokaz(teraz === kroki.length - 1 ? 0 : teraz + 1); });
    pokaz(0);
  }

  /* ---------- cały dom: 80 jednostek = 1 m, odstępy na rysunku powiększone ---------- */
  var dom = $(".dm-svg");
  if(dom){
    /* [x, y, szerokość, wysokość pola grzewczego, strona: 1 prawa / -1 lewa, góra?, które od rozdzielacza, koniec korytarza]
       Korytarz nie ma osobnej pętli (Antoni, 06.12.2026): grzeją go dojścia, a pusty koniec wypętla krótka pętla. */
    var pola = [
      [500, 370, 270, 250, 1, 0, 0], [770, 370, 270, 250, 1, 0, 1], [220, 370, 280, 250, -1, 0, 0], [0, 370, 220, 202, -1, 0, 1, 482],
      [0, 0, 280, 250, -1, 1, 1], [280, 0, 220, 250, -1, 1, 0], [500, 0, 295, 250, 1, 1, 0], [795, 70, 245, 180, 1, 1, 1, 522]
    ];
    var tor = function(w, h){ /* wejście od góry z lewej: [tor zewnętrzny, tor wewnętrzny] */
      var bok = Math.min(w, h), m = Math.max(1, Math.round((bok / 15 - 4.6) / 4)), d = bok / (4 * m + 4.6);
      var L = 1.3 * d, P = w - L, D = h - L, G = L, c = L + 2 * m * d, dol = D - 2 * m * d;
      var idz = function(prz){
        var p = [[L + prz, 0]];
        for(var k = 0; k < m; k++){ var o = 2 * k * d + prz; p.push([L + o, D - o], [P - o, D - o], [P - o, G + o], [L + o + 2 * d, G + o]); }
        return p;
      };
      var z = idz(0), p = idz(d), koniec = P - 2 * m * d;
      if(w >= h){ /* szerokie pole: nawrót leży poziomo */
        var y = (G + 2 * m * d + dol) / 2, sr = (c + koniec) / 2;
        z.push([c, dol], [koniec, dol], [koniec, y], [sr, y]); p.push([c + d, y], [sr, y]);
      } else {
        var s = (G + 2 * m * d + dol) / 2;
        z.push([c, dol], [c + d, dol]); p.push([c + d, s], [koniec, s], [koniec, dol], [c + d, dol]);
      }
      return [z, p, d];
    };
    var html = "", numery = "";
    pola.forEach(function(q, i){
      var t = tor(q[2], q[3]), gora = q[5], strona = q[4], dodatek = 0;
      var mapuj = function(a){ return [strona > 0 ? q[0] + a[0] : q[0] + q[2] - a[0], gora ? q[1] + q[3] - a[1] : q[1] + a[1]]; };
      var rura = function(punkty, nr){
        var w = punkty.map(mapuj), rzad = 10 + (q[6] * 2 + nr) * 12, y = gora ? 250 + rzad : 370 - rzad;
        var trasa = [[500 + strona * 14, y], [w[0][0], y]];
        if(q[7] && nr){ /* u: odległość od rozdzielacza, v: od ściany pokoju */
          var wej = Math.abs(w[0][0] - 500), a = wej + 16, b = a + 14, k = q[7];
          trasa = [[14, 46], [a, 46], [a, 108], [k, 108], [k, 92], [b, 92], [b, 76], [k, 76], [k, 60], [b, 60], [b, 44], [k, 44], [k, 22], [wej, 22]].map(function(t){
            return [500 + strona * t[0], gora ? 250 + t[1] : 370 - t[1]];
          });
          dodatek = (k - a + 14) * 120 / 6400 / .12;
        }
        return PIQ.zaokraglona(trasa.concat(w.slice(1)), 6);
      };
      html += '<g class="dm-petla" data-nr="' + i + '"><path class="z" d="' + rura(t[0], 0) + '"/><path class="p" d="' + rura(t[1], 1) + '"/></g>';
      var sx = q[0] + q[2] / 2, sy = q[1] + q[3] / 2;
      numery += '<g class="dm-nr" data-nr="' + i + '" transform="translate(' + sx + ' ' + sy + ')"><circle r="25"/><text y="10">' + (i + 1) + "</text></g>";
      var m2 = q[2] * q[3] / 6400, dojscie = (Math.abs(mapuj(t[0][0])[0] - 500) + 60) / 80;
      var wiersz = $$(".dm-lista button")[i];
      $("i", wiersz).textContent = (m2 + dodatek * .12).toFixed(1).replace(".", ",") + " m²";
      $("em", wiersz).textContent = Math.round(m2 / .12 + 2 * dojscie + dodatek) + " m";
    });
    $(".dm-petle", dom).innerHTML = html;
    $(".dm-numery", dom).innerHTML = numery;

    var wybrana = -1, wiersze = $$(".dm-lista button");
    var wybierz = function(nr){
      wybrana = nr === wybrana ? -1 : nr;
      dom.classList.toggle("jedna", wybrana >= 0);
      $$("[data-nr]", dom).forEach(function(e){ e.classList.toggle("tu", +e.getAttribute("data-nr") === wybrana); });
      wiersze.forEach(function(w, i){ w.setAttribute("aria-pressed", String(i === wybrana)); });
    };
    wiersze.forEach(function(w, i){ w.addEventListener("click", function(){ wybierz(i); }); });
    $$(".dm-pokoj", dom).forEach(function(r){ r.addEventListener("click", function(){ wybierz(+r.getAttribute("data-pole")); }); });

    /* na telefonie plan stoi pionowo, żeby pętle były większe */
    var waski = window.matchMedia("(max-width:760px)");
    var ustaw = function(){
      dom.setAttribute("viewBox", waski.matches ? "-632 -12 644 1064" : "-12 -12 1064 644");
      $(".dm-plan", dom).setAttribute("transform", waski.matches ? "rotate(90)" : "");
      $$(".dm-nr", dom).forEach(function(g){ g.setAttribute("transform", g.getAttribute("transform").replace(/ rotate.*/, "") + (waski.matches ? " rotate(-90)" : "")); });
    };
    if(waski.addEventListener) waski.addEventListener("change", ustaw);
    ustaw();
  }

  /* ---------- licznik rury ---------- */
  var pow = $("#ptM2"), doj = $("#ptDoj");
  if(pow){
    var MAKS = 100; /* robocza granica długości jednej pętli dla rury 16 mm */
    var licz = function(){
      var m2 = +pow.value, d = +doj.value, s = +$("input[name=ptRoz]:checked").value;
      var wPolu = m2 / (s / 100), n = Math.ceil(wPolu / (MAKS - 2 * d) - 1e-9), razem = wPolu + 2 * d * n;
      [pow, doj].forEach(function(i){ i.style.setProperty("--ile", (i.value - i.min) / (i.max - i.min)); });
      $("#ptM2W").textContent = m2 + " m²";
      $("#ptDojW").textContent = d + " m";
      $("#ptRazem").textContent = Math.round(razem) + " m";
      $("#ptIle").textContent = n;
      $("#ptSrednio").textContent = Math.round(razem / n) + " m";
      /* pola o równej powierzchni: w każdym jedna pętla */
      var W = 460, H = 340, rzedy = Math.max(1, Math.round(Math.sqrt(n * H / W))), y = 20, h = "", zostalo = n;
      for(var i = 0; i < rzedy; i++){
        var ile = Math.ceil(zostalo / (rzedy - i)), wys = H * ile / n, sz = W / ile;
        zostalo -= ile;
        for(var k = 0; k < ile; k++){
          var x = 20 + k * sz;
          h += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + sz.toFixed(1) + '" height="' + wys.toFixed(1) + '"/><path d="' +
            (sz >= wys ? PIQ.slimak(x + 4, y + 4, sz - 8, wys - 8, 12.5, 0).rura : PIQ.slimakPion(x + 4, y + 4, sz - 8, wys - 8, 12.5, 0)) + '"/>';
        }
        y += wys;
      }
      $(".pt-pola").innerHTML = h;
    };
    [pow, doj].concat($$("input[name=ptRoz]")).forEach(function(i){ i.addEventListener("input", licz); });
    licz();
  }
})();
