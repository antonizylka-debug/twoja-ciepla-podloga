/* Strona główna: przełącznik przekroju, kalkulator stawki z rysunkiem pętli,
   zmiana obrazu przy krokach, taśma zdjęć i film z frezarką. */
(function(){
  "use strict";
  var bezRuchu = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function(s, gdzie){ return (gdzie || document).querySelector(s); };
  var $$ = function(s, gdzie){ return Array.prototype.slice.call((gdzie || document).querySelectorAll(s)); };

  /* gdy element wjedzie na ekran */
  function naEkranie(el, prog, fn){
    if(!("IntersectionObserver" in window)){ fn(true); return; }
    new IntersectionObserver(function(w){ fn(w[w.length - 1].isIntersecting); }, { threshold:prog }).observe(el);
  }

  /* ---------- film w ramce: gra tylko, gdy go widać ---------- */
  var film = $(".g-telefon video"), filmPrzycisk = $(".g-telefon button");
  if(film && filmPrzycisk){
    var zatrzymanyRecznie = bezRuchu;
    var opisz = function(){
      filmPrzycisk.setAttribute("aria-label", film.paused ? "Odtwórz film" : "Zatrzymaj film");
      filmPrzycisk.classList.toggle("gra", !film.paused);
    };
    var graj = function(){ var p = film.play(); if(p && p.catch) p.catch(function(){}); };
    film.addEventListener("play", opisz);
    film.addEventListener("pause", opisz);
    filmPrzycisk.addEventListener("click", function(){
      zatrzymanyRecznie = !film.paused;
      if(film.paused) graj(); else film.pause();
    });
    naEkranie(film, .35, function(widac){
      if(widac && !zatrzymanyRecznie) graj(); else if(!widac) film.pause();
    });
    opisz();
  }

  /* ---------- przekrój: frezowanie / tradycyjna ---------- */
  var por = $(".g-por");
  if(por){
    var przyciski = $$(".g-przelacznik button", por), ruszony = false;
    var ustaw = function(typ){
      por.setAttribute("data-typ", typ);
      przyciski.forEach(function(b){ b.setAttribute("aria-pressed", String(b.getAttribute("data-typ") === typ)); });
    };
    przyciski.forEach(function(b){
      b.addEventListener("click", function(){ ruszony = true; ustaw(b.getAttribute("data-typ")); });
    });
    /* pierwszy raz przełącza się sam, żeby było widać, o co chodzi */
    if(!bezRuchu && "IntersectionObserver" in window && por.getBoundingClientRect().top > window.innerHeight){
      ustaw("trad");
      var pokazane = false;
      naEkranie($(".g-przekroj", por), .6, function(widac){
        if(!widac || pokazane) return;
        pokazane = true;
        setTimeout(function(){ if(!ruszony) ustaw("frez"); }, 1100);
      });
    }
  }

  /* ---------- kalkulator: metraż, stawka, rysunek pętli ---------- */
  function zaokraglona(p, r){
    var k = function(z, q){
      var l = Math.hypot(q[0] - z[0], q[1] - z[1]) || 1, m = Math.min(r, l / 2);
      return [(z[0] + (q[0] - z[0]) / l * m).toFixed(1), (z[1] + (q[1] - z[1]) / l * m).toFixed(1)];
    };
    var j = function(q){ return q.map(function(n){ return +n.toFixed(1); }); };
    var d = "M" + j(p[0]);
    for(var i = 1; i < p.length - 1; i++) d += "L" + k(p[i], p[i - 1]) + "Q" + j(p[i]) + " " + k(p[i], p[i + 1]);
    return d + "L" + j(p[p.length - 1]);
  }
  /* Układ ślimakowy wg wzoru od Antoniego (06.12.2026): zasilanie i powrót wchodzą obok siebie
     przez jedno przejście, idą wzdłuż ściany i zwijają się do środka, gdzie rura zawraca w literę S.
     Zwraca ścieżki: rura (od zasilania do powrotu), sciany (z przejściem) i strzalki. */
  function slimak(X, Y, szer, wys, odstep, wejscie){
    var m = Math.max(1, Math.round((wys / odstep - 5.6) / 4)), d = wys / (4 * m + 5.6);
    var L = X + 1.3 * d, P = X + szer - 1.3 * d, D = Y + wys - 1.3 * d, G = D - (4 * m + 2) * d, start = Y - wejscie;
    var tor = function(prz, ile){
      var p = [[L + prz, start]];
      for(var k = 0; k < ile; k++){
        var o = 2 * k * d + prz;
        p.push([L + o, D - o], [P - o, D - o], [P - o, G + o]);
        if(k < ile - 1) p.push([L + o + 2 * d, G + o]);
      }
      return p;
    };
    var kol = L + (2 * m + 1) * d, rzad = G + (2 * m + 1) * d, srodek = (kol + P - 2 * m * d) / 2;
    var zasilanie = tor(d, m).concat([[kol, rzad - 2 * d], [kol, rzad], [srodek, rzad]]);
    var powrot = tor(0, m + 1).concat([[srodek, rzad - d]]);
    var g = function(x, gora){
      var y = start + wejscie * .45, s = Math.min(d * .42, 9), z = gora ? -1 : 1;
      return "M" + [x - s, y - z * s * 1.3] + "L" + [x + s, y - z * s * 1.3] + "L" + [x, y + z * s * 1.5] + "Z";
    };
    return {
      rura: zaokraglona(zasilanie.concat(powrot.reverse()), d * .4),
      sciany: "M" + [L + 1.9 * d, Y] + "H" + (X + szer) + "V" + (Y + wys) + "H" + X + "V" + Y + "H" + (L - .9 * d),
      strzalki: g(L + d, false) + g(L, true),
      x: L, d: d
    };
  }
  var suwak = $("#gMetry");
  if(suwak){
    var rys = $(".g-plan");
    var tysiace = function(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, " "); };
    var licz = function(){
      var m = Number(suwak.value), bok = 286 * Math.sqrt(m / 200);
      var duzo = m > 50;
      suwak.style.setProperty("--ile", (m - suwak.min) / (suwak.max - suwak.min));
      suwak.setAttribute("aria-valuetext", m + " metrów kwadratowych");
      $("#gMetryW").textContent = m;
      $("#gCena").textContent = duzo ? tysiace(m * 55) + " zł" : "Wycena indywidualna";
      $("#gCena").classList.toggle("slownie", !duzo);
      $("#gRachunek").textContent = duzo ? m + " m² × 55 zł netto, rozstaw rur 12 cm" : "Do 50 m² liczymy każde zlecenie osobno, bo dojazd i sprzęt to duża część ceny.";
      /* te same progi co w FAQ: do 100 m² zwykle dzień, do 150 m² najwyżej dwa */
      $("#gCzas").textContent = m <= 100 ? "zwykle 1 dzień" : (m <= 150 ? "najwyżej 2 dni" : "ustalamy przy wycenie");
      var u = slimak(250 - bok / 2, 190 - bok / 2, bok, bok, 12.5, 34);
      $(".sciany", rys).setAttribute("d", u.sciany);
      $(".strzalki", rys).setAttribute("d", u.strzalki);
      $$(".petla", rys).forEach(function(p){ p.setAttribute("d", u.rura); });
    };
    suwak.addEventListener("input", licz);
    licz();
    if(!bezRuchu && "IntersectionObserver" in window){
      rys.classList.add("czeka");
      naEkranie(rys, .4, function(widac){ if(widac) rys.classList.remove("czeka"); });
    }
  }

  /* ---------- jak pracujemy: obraz należy do kroku, który jest na wysokości oczu ---------- */
  var scena = $(".g-scena");
  if(scena){
    var kroki = $$("#proces .step"), obrazy = $$("figure", scena), czeka = false;
    var wybierz = function(){
      czeka = false;
      var nr = 0;
      kroki.forEach(function(k, i){ if(k.getBoundingClientRect().top < window.innerHeight * .55) nr = i; });
      obrazy.forEach(function(o, i){
        o.classList.toggle("widac", i === nr);
        o.setAttribute("aria-hidden", String(i !== nr));
      });
    };
    window.addEventListener("scroll", function(){ if(!czeka){ czeka = true; requestAnimationFrame(wybierz); } }, { passive:true });
    window.addEventListener("resize", wybierz);
    wybierz();
  }

  /* ---------- taśma zdjęć ---------- */
  var tasma = $(".g-tasma");
  if(tasma){
    var strz = $$(".g-strzalka");
    var stan = function(){
      strz[0].disabled = tasma.scrollLeft <= 4;
      strz[1].disabled = tasma.scrollLeft + tasma.clientWidth >= tasma.scrollWidth - 4;
    };
    strz.forEach(function(b, i){
      b.addEventListener("click", function(){
        tasma.scrollBy({ left:(i ? 1 : -1) * tasma.clientWidth * .6, behavior:bezRuchu ? "auto" : "smooth" });
      });
    });
    tasma.addEventListener("scroll", stan, { passive:true });
    window.addEventListener("resize", stan);
    window.addEventListener("load", stan);
    stan();
  }
})();
