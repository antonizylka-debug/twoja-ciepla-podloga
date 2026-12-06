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
  var slimak = window.PIQ.slimak; /* main.js */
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
