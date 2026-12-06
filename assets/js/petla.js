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

  /* ---------- wspólne dla rzutu domu i licznika ----------
     Pole: { x, y, w, h, strona: 1 prawa / -1 lewa, gora, ktore: od rozdzielacza, koniec: dokąd wypętlić korytarz }.
     Korytarz (od g do d, rozdzielacz w m) nie ma osobnej pętli (Antoni, 06.12.2026): grzeją go dojścia,
     a pusty koniec wypętla pętla, która ma zapas długości. */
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
  var ODSTEP = 12;
  function petla(q, kor){
    var t = tor(q.w, q.h), dodatek = 0, K = kor.d - kor.g;
    var rura = function(punkty, nr){
      var w = punkty.map(function(a){ return [q.strona > 0 ? q.x + a[0] : q.x + q.w - a[0], q.gora ? q.y + q.h - a[1] : q.y + a[1]]; });
      /* u: odległość od rozdzielacza, v: od ściany pokoju */
      var wej = Math.abs(w[0][0] - kor.m), v = 10 + (q.ktore * 2 + nr) * ODSTEP, trasa = [[14, v], [wej, v]];
      if(q.koniec && nr){
        var a = wej + 16, dol = Math.min(22, v - ODSTEP), gora = K - 12, r = Math.max(2, 2 * Math.round(((gora - dol) / 15 + 1) / 2));
        trasa = [[14, v], [a, v]];
        for(var i = 0; i < r; i++){
          var y = gora - (gora - dol) * i / (r - 1), zew = [q.koniec, y], wew = [i ? (i === r - 1 ? wej : a + 14) : a, y];
          if(i % 2) trasa.push(zew, wew); else trasa.push(wew, zew);
        }
        dodatek = (q.koniec - a + 14) * K / 6400;
      }
      return PIQ.zaokraglona(trasa.map(function(t){ return [kor.m + q.strona * t[0], q.gora ? kor.g + t[1] : kor.d - t[1]]; }).concat(w.slice(1)), 6);
    };
    var z = rura(t[0], 0), p = rura(t[1], 1);
    return { html: '<path class="z" d="' + z + '"/><path class="p" d="' + p + '"/>', korytarz: dodatek, L: 1.3 * t[2] };
  }
  function numer(i, x, y, r){
    return '<g class="dm-nr" data-nr="' + i + '" transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')"><circle r="' + r + '"/><text y="' + r * .4 + '" style="font-size:' + r * 1.12 + 'px">' + (i + 1) + "</text></g>";
  }
  function rozdzielacz(m, g, d){
    return '<rect x="' + (m - 16) + '" y="' + (g + 2) + '" width="32" height="' + (d - g - 4) + '" rx="7" fill="#0B1430"/><path d="M' + (m - 5) + " " + (g + 14) + "V" + (d - 14) + '" stroke="#E5322D" stroke-width="6" stroke-linecap="round"/><path d="M' + (m + 6) + " " + (g + 14) + "V" + (d - 14) + '" stroke="#5C93FF" stroke-width="6" stroke-linecap="round"/>';
  }
  function zaznacz(svg, przyciski, nr){
    svg.classList.toggle("jedna", nr >= 0);
    $$("[data-nr]", svg).forEach(function(e){ e.classList.toggle("tu", +e.getAttribute("data-nr") === nr); });
    przyciski.forEach(function(b, i){ b.setAttribute("aria-pressed", String(i === nr)); });
  }

  /* ---------- cały dom: 80 jednostek = 1 m, odstępy na rysunku powiększone ---------- */
  var dom = $(".dm-dom");
  if(dom){
    var pola = [
      [500, 370, 270, 250, 1, 0, 0], [770, 370, 270, 250, 1, 0, 1], [220, 370, 280, 250, -1, 0, 0], [0, 370, 220, 202, -1, 0, 1, 482],
      [0, 0, 280, 250, -1, 1, 1], [280, 0, 220, 250, -1, 1, 0], [500, 0, 295, 250, 1, 1, 0], [795, 70, 245, 180, 1, 1, 1, 522]
    ].map(function(q){ return { x:q[0], y:q[1], w:q[2], h:q[3], strona:q[4], gora:q[5], ktore:q[6], koniec:q[7] }; });
    var wiersze = $$(".dm-lista button"), html = "", numery = "", wybrana = -1;
    pola.forEach(function(q, i){
      var t = petla(q, { m:500, g:250, d:370 }), m2 = q.w * q.h / 6400 + t.korytarz;
      var dojscie = ((q.strona > 0 ? q.x - 500 : 500 - q.x - q.w) + t.L + 60) / 80;
      html += '<g class="dm-petla" data-nr="' + i + '">' + t.html + "</g>";
      numery += numer(i, q.x + q.w / 2, q.y + q.h / 2, 25);
      $("i", wiersze[i]).textContent = m2.toFixed(1).replace(".", ",") + " m²";
      $("em", wiersze[i]).textContent = Math.round(m2 / .12 + 2 * dojscie) + " m";
    });
    $(".dm-petle", dom).innerHTML = html;
    $(".dm-numery", dom).innerHTML = numery;
    var wybierz = function(nr){ wybrana = nr === wybrana ? -1 : nr; zaznacz(dom, wiersze, wybrana); };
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
    var plan = $(".pt-pola"), chipy = $("#ptPetle"), opis = $("#ptOpis"), ktora = -1, ilePetli = 0, jedna = "";
    var podswietl = function(){
      zaznacz(plan, $$("button", chipy), ktora);
      opis.textContent = ktora < 0 ? "Wybierz pętlę, a zobaczysz jej trasę." : "Pętla " + (ktora + 1) + ": " + jedna;
    };
    /* n pól tej samej wielkości po obu stronach korytarza, rozdzielacz możliwie w środku */
    var rysuj = function(n){
      var W = n === 1 ? 460 : 760, c = n < 3 ? n : Math.ceil(n / 2), naGorze = n - c, b = Math.floor(c / 2), cw = W / c, m = b * cw;
      var glebia = function(ile){ return Math.max(Math.min(b, ile), ile - b); };
      var K = Math.max(64, 24 + 2 * ODSTEP * (glebia(c) + (naGorze ? glebia(naGorze) : 0)));
      var h = Math.min((580 - K) / (naGorze ? 2 : 1), cw * 1.15), g = naGorze ? h : 0, d = g + K, H = d + h;
      var rury = "", nr = "", mury = "", klik = "", r = Math.min(22, cw * .15);
      for(var i = 0; i < n; i++){
        var gora = i >= c, k = gora ? i - c : i, lewa = k < b, x = k * cw;
        var q = { x:x, y:gora ? 0 : d, w:cw, h:h, strona:lewa ? -1 : 1, gora:gora, ktore:lewa ? b - 1 - k : k - b };
        if(!gora && lewa && k === 0) q.koniec = m - 18;
        if(!gora && !lewa && k === c - 1) q.koniec = W - m - 18;
        rury += '<g class="dm-petla" data-nr="' + i + '">' + petla(q, { m:m, g:g, d:d }).html + "</g>";
        nr += numer(i, x + cw / 2, q.y + h / 2, r);
        var sc = gora ? g : d;
        mury += lewa ? "M" + x + " " + sc + "H" + (x + cw - 66) : "M" + (x + 66) + " " + sc + "H" + (x + cw);
        if(k) mury += "M" + x + " " + q.y + "V" + (q.y + h);
        klik += '<rect class="dm-pokoj" data-pole="' + i + '" x="' + x + '" y="' + q.y + '" width="' + cw + '" height="' + h + '"/>';
      }
      var obrys = "M0 0H" + (naGorze ? naGorze * cw : W) + "V" + g + "H" + W + "V" + H + "H0Z";
      plan.innerHTML = '<g transform="translate(' + (760 - W) / 2 + " " + (580 - H) / 2 + ')"><path class="podl" d="' + obrys + '"/>' + rury +
        '<path class="mur" d="' + mury + '"/><path class="mur zewn" d="' + obrys + '"/>' + rozdzielacz(m, g, d) + klik + nr + "</g>";
      chipy.innerHTML = "";
      for(var e = 0; e < n; e++) chipy.insertAdjacentHTML("beforeend", '<button type="button" aria-label="Pętla ' + (e + 1) + '">' + (e + 1) + "</button>");
    };
    var licz = function(){
      var m2 = +pow.value, d = +doj.value, s = +$("input[name=ptRoz]:checked").value;
      var wPolu = m2 / (s / 100), n = Math.ceil(wPolu / (MAKS - 2 * d) - 1e-9), razem = wPolu + 2 * d * n;
      [pow, doj].forEach(function(i){ i.style.setProperty("--ile", (i.value - i.min) / (i.max - i.min)); });
      $("#ptM2W").textContent = m2 + " m²";
      $("#ptDojW").textContent = d + " m";
      $("#ptRazem").textContent = Math.round(razem) + " m";
      $("#ptIle").textContent = n;
      $("#ptSrednio").textContent = Math.round(razem / n) + " m";
      jedna = "ok. " + (m2 / n).toFixed(1).replace(".", ",") + " m² i " + Math.round(razem / n) + " m rury, w tym " + 2 * d + " m dojścia.";
      if(n !== ilePetli){ ilePetli = n; if(ktora >= n) ktora = -1; rysuj(n); }
      podswietl();
    };
    var przelacz = function(nr){ ktora = nr === ktora ? -1 : nr; podswietl(); };
    chipy.addEventListener("click", function(e){ var b = e.target.closest("button"); if(b) przelacz($$("button", chipy).indexOf(b)); });
    plan.addEventListener("click", function(e){ var p = e.target.closest(".dm-pokoj"); if(p) przelacz(+p.getAttribute("data-pole")); });
    [pow, doj].concat($$("input[name=ptRoz]")).forEach(function(i){ i.addEventListener("input", licz); });
    licz();
  }
})();
