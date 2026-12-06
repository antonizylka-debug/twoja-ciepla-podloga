(function(){
  "use strict";

  /* Header shrink / shadow on scroll */
  var header = document.querySelector(".site-header");
  if(header){
    var onScroll = function(){
      if(window.scrollY > 12){ header.classList.add("is-scrolled"); }
      else{ header.classList.remove("is-scrolled"); }
    };
    document.addEventListener("scroll", onScroll, { passive:true });
    onScroll();
  }

  /* Mobile nav toggle */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if(toggle && nav && header){
    var setOpen = function(open){
      header.classList.toggle("is-nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
    };
    toggle.addEventListener("click", function(){
      setOpen(!header.classList.contains("is-nav-open"));
    });
    nav.addEventListener("click", function(e){
      if(e.target.tagName === "A"){ setOpen(false); }
    });
    document.addEventListener("click", function(e){
      if(header.classList.contains("is-nav-open") && !header.contains(e.target)){ setOpen(false); }
    });
    document.addEventListener("keydown", function(e){
      if(e.key === "Escape"){ setOpen(false); }
    });
    window.addEventListener("resize", function(){
      if(window.innerWidth > 1220){ setOpen(false); }
    });
  }

  /* Knowledge base: highlight active TOC entry */
  var tocLinks = document.querySelectorAll(".kb-toc a");
  var kbSections = document.querySelectorAll(".kb-section");
  if("IntersectionObserver" in window && tocLinks.length && kbSections.length){
    var tocIo = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        var id = entry.target.getAttribute("id");
        var link = document.querySelector('.kb-toc a[href="#' + id + '"]');
        if(!link) return;
        if(entry.isIntersecting){
          tocLinks.forEach(function(l){ l.classList.remove("is-active"); });
          link.classList.add("is-active");
        }
      });
    }, { rootMargin:"-40% 0px -50% 0px" });
    kbSections.forEach(function(sec){ tocIo.observe(sec); });
  }

  /* ==========================================================================
     Ankieta wyceny — 5 krokow, z rozpiska pomieszczen po poziomach.
     Wyniku nie ubieramy w cene ani w liczbe petli: to ustalamy po ogledzinach.
     ========================================================================== */
  var ank = document.getElementById("ank");
  if(ank){
    /* Zgloszenie leci samo na maila firmy przez FormSubmit (formsubmit.co, bez konta).
       Pierwsze zgloszenie wysyla na ten adres mail z linkiem "Activate Form":
       trzeba go raz kliknac, potem zgloszenia przychodza od razu.
       Gdy wysylka sie nie uda, klient dostaje gotowego maila do wyslania (MAIL_FIRMY),
       wiec zapytanie nie przepada. ENDPOINT pusty = tylko tryb awaryjny.
       Pusty MAIL_FIRMY = tryb awaryjny przez SMS na TEL_FIRMY. */
    var MAIL_FIRMY = "podlogowkaiq@gmail.com";
    var ENDPOINT = "https://formsubmit.co/ajax/" + MAIL_FIRMY;
    var TEL_FIRMY = "+48795737509";
    var KROKOW = 5;
    var krok = 1;
    var poziomow = 0;

    var el = function(id){ return document.getElementById(id); };
    var kroki = ank.querySelectorAll(".ank-step");
    var box = el("ankPoziomy");
    var blad = el("ankError");

    var POZIOMY = ["Parter", "Piętro I", "Piętro II", "Poddasze", "Piwnica"];
    var WYLEWKI = ["Cementowa", "Anhydrytowa", "Nie wiem"];
    var TYPY = ["Salon", "Kuchnia", "Sypialnia", "Pokój", "Łazienka", "Przedpokój", "Garderoba", "Gabinet", "Inne"];
    var PODLOGI = ["Płytki / kamień", "Panele", "Panel winylowy", "Deska drewniana", "Jeszcze nie wiem"];

    var opcje = function(lista, pusty){
      var html = '<option value="">' + pusty + "</option>";
      lista.forEach(function(o){ html += "<option>" + o + "</option>"; });
      return html;
    };

    /* ---------- pomieszczenie ---------- */
    var dodajPokoj = function(lista){
      var nr = lista.children.length + 1;
      var wiersz = document.createElement("div");
      wiersz.className = "ank-pokoj";
      wiersz.innerHTML =
        '<span class="ank-pokoj-nr">' + nr + "</span>" +
        '<input type="text" class="p-nazwa" placeholder="Nazwa, np. Salon">' +
        '<span class="ank-metraz"><input type="number" class="p-metraz" min="1" max="500" step="0.1" inputmode="decimal" placeholder="0"></span>' +
        '<select class="p-typ">' + opcje(TYPY, "Typ") + "</select>" +
        '<select class="p-podloga">' + opcje(PODLOGI, "Wykończenie") + "</select>" +
        '<button type="button" class="ank-usun" aria-label="Usuń pomieszczenie">&minus;</button>';

      wiersz.querySelector(".ank-usun").addEventListener("click", function(){
        wiersz.remove();
        przenumeruj(lista);
        podsumuj();
      });
      lista.appendChild(wiersz);
      przenumeruj(lista);
    };

    var przenumeruj = function(lista){
      Array.prototype.forEach.call(lista.children, function(w, i){
        var nr = w.querySelector(".ank-pokoj-nr");
        if(nr){ nr.textContent = i + 1; }
      });
    };

    /* ---------- poziom ---------- */
    var dodajPoziom = function(){
      poziomow++;
      var nr = poziomow;
      var sekcja = document.createElement("div");
      sekcja.className = "ank-poziom";
      sekcja.innerHTML =
        '<div class="ank-poziom-head">' +
          '<span class="ank-poziom-tytul">Poziom ' + nr + "</span>" +
          '<select class="lv-nazwa">' + opcje(POZIOMY, "Który poziom?") + "</select>" +
          '<select class="lv-wylewka">' + opcje(WYLEWKI, "Rodzaj wylewki") + "</select>" +
          (nr > 1 ? '<button type="button" class="ank-usun lv-usun" aria-label="Usuń poziom">&minus;</button>' : "") +
        "</div>" +
        '<div class="lv-pokoje"></div>' +
        '<button type="button" class="ank-add lv-dodaj"><span class="ank-plus">+</span> Dodaj pomieszczenie</button>';

      var lista = sekcja.querySelector(".lv-pokoje");
      sekcja.querySelector(".lv-dodaj").addEventListener("click", function(){
        dodajPokoj(lista);
        podsumuj();
      });

      var usun = sekcja.querySelector(".lv-usun");
      if(usun){
        usun.addEventListener("click", function(){
          sekcja.remove();
          odswiezTytuly();
          podsumuj();
        });
      }

      box.appendChild(sekcja);
      dodajPokoj(lista);
    };

    var odswiezTytuly = function(){
      Array.prototype.forEach.call(box.children, function(s, i){
        s.querySelector(".ank-poziom-tytul").textContent = "Poziom " + (i + 1);
      });
      poziomow = box.children.length;
    };

    /* ---------- zbieranie danych ---------- */
    var zbierz = function(){
      var dane = [];
      Array.prototype.forEach.call(box.children, function(s){
        var poziom = {
          poziom: s.querySelector(".lv-nazwa").value,
          wylewka: s.querySelector(".lv-wylewka").value,
          pomieszczenia: []
        };
        Array.prototype.forEach.call(s.querySelectorAll(".ank-pokoj"), function(w){
          var m2 = parseFloat(w.querySelector(".p-metraz").value);
          if(!m2 || m2 <= 0){ return; }
          poziom.pomieszczenia.push({
            nazwa: w.querySelector(".p-nazwa").value || "bez nazwy",
            metraz: m2,
            typ: w.querySelector(".p-typ").value,
            podloga: w.querySelector(".p-podloga").value
          });
        });
        dane.push(poziom);
      });
      return dane;
    };

    var podsumuj = function(){
      var dane = zbierz();
      var m2 = 0, ile = 0;
      dane.forEach(function(p){
        p.pomieszczenia.forEach(function(r){ m2 += r.metraz; ile++; });
      });
      el("ankSuma").innerHTML = ile
        ? "Razem <b>" + ile + (ile === 1 ? " pomieszczenie" : (ile < 5 ? " pomieszczenia" : " pomieszczeń")) +
          "</b> o łącznej powierzchni <b>" + m2.toFixed(1).replace(".", ",") + " m²</b>."
        : "Dodaj pomieszczenia i wpisz ich metraż.";
      return { m2:m2, ile:ile, dane:dane };
    };

    /* ---------- nawigacja ---------- */
    var pokaz = function(n){
      krok = n;
      Array.prototype.forEach.call(kroki, function(s){
        s.classList.toggle("is-active", Number(s.dataset.step) === n);
      });
      var koniec = n > KROKOW;
      ank.querySelector(".ank-bar").hidden = koniec;
      ank.querySelector(".ank-nav").hidden = koniec;
      if(koniec){ return; }

      var p = Math.round((n / KROKOW) * 100);
      el("ankFill").style.width = p + "%";
      el("ankPct").textContent = p + "%";
      el("ankStep").textContent = n;
      el("ankBack").hidden = n === 1;
      el("ankNext").hidden = n === KROKOW;
      el("ankSend").hidden = n !== KROKOW;
      blad.classList.remove("is-shown");
    };

    var sprawdz = function(){
      var biezacy = ank.querySelector('.ank-step[data-step="' + krok + '"]');

      if(krok === 3){
        var s = podsumuj();
        if(!s.ile){
          blad.textContent = "Dodaj przynajmniej jedno pomieszczenie i wpisz jego metraż.";
          blad.classList.add("is-shown");
          return false;
        }
        var brakPoziomu = false;
        Array.prototype.forEach.call(box.children, function(sek){
          if(!sek.querySelector(".lv-nazwa").value){ brakPoziomu = true; }
        });
        if(brakPoziomu){
          blad.textContent = "Wybierz, którego poziomu dotyczy każda sekcja.";
          blad.classList.add("is-shown");
          return false;
        }
        blad.classList.remove("is-shown");
        return true;
      }

      var grupy = {}, brak = false;
      Array.prototype.forEach.call(biezacy.querySelectorAll("[required]"), function(f){
        if(f.type === "radio"){
          if(grupy[f.name]){ return; }
          grupy[f.name] = true;
          if(!ank.querySelector('input[name="' + f.name + '"]:checked')){ brak = true; }
        } else if(f.type === "checkbox"){
          if(!f.checked){ brak = true; }
        } else if(!f.value.trim()){
          brak = true;
        }
      });

      if(brak){
        blad.textContent = krok === KROKOW
          ? "Zostaw imię, telefon, miasto i zaznacz zgodę na kontakt."
          : "Wybierz jedną z opcji, żeby przejść dalej.";
        blad.classList.add("is-shown");
        return false;
      }
      blad.classList.remove("is-shown");
      return true;
    };

    var doAnkiety = function(){
      var top = ank.getBoundingClientRect().top + window.scrollY - 100;
      if(window.scrollY > top){ window.scrollTo({ top:top, behavior:"smooth" }); }
    };

    el("ankNext").addEventListener("click", function(){
      if(!sprawdz()){ return; }
      pokaz(krok + 1);
      doAnkiety();
    });
    el("ankBack").addEventListener("click", function(){
      pokaz(Math.max(1, krok - 1));
      doAnkiety();
    });
    el("ankDodajPoziom").addEventListener("click", function(){
      dodajPoziom();
      podsumuj();
    });
    ank.addEventListener("change", function(){
      blad.classList.remove("is-shown");
      if(krok === 3){ podsumuj(); }
    });
    ank.addEventListener("input", function(e){
      if(e.target.classList.contains("p-metraz")){ podsumuj(); }
    });

    ank.addEventListener("submit", function(e){
      e.preventDefault();
      if(!sprawdz()){ return; }

      var s = podsumuj();
      var dane = {};
      new FormData(ank).forEach(function(v, k){ dane[k] = v; });
      dane.poziomy = s.dane;
      dane.lacznyMetraz = s.m2;

      var wiersze = "";
      s.dane.forEach(function(p){
        p.pomieszczenia.forEach(function(r){
          wiersze += '<div class="ank-wynik-row"><span>' + r.nazwa +
            (p.poziom ? " · " + p.poziom : "") + "</span><b>" +
            r.metraz.toFixed(1).replace(".", ",") + " m²</b></div>";
        });
      });
      wiersze += '<div class="ank-wynik-row suma"><span>Razem</span><b>' +
        s.m2.toFixed(1).replace(".", ",") + " m²</b></div>";
      el("ankWynik").innerHTML = wiersze;

      el("ankKontaktInfo").textContent = ENDPOINT
        ? "Przygotujemy wycenę i odezwiemy się na numer " + (dane.telefon || "") + "."
        : "Zestawienie jest gotowe. Wyślij je jednym kliknięciem albo zadzwoń, a odezwiemy się z wyceną.";

      /* Czytelne podsumowanie — trafia i do maila, i do wysylki */
      var opis = [
        "Kim jest: " + (dane.kim || "-"),
        "Etap: " + (dane.etap || "-"),
        "Budynek: " + (dane.budynek || "-"),
        "Na podlodze teraz: " + (dane.podloze || "-"),
        "Zrodlo ciepla: " + (dane.zrodlo || "-"),
        "Termin: " + (dane.termin || "-"),
        "Skad o nas wie: " + (dane.skad || "-"),
        "",
        "Pomieszczenia:"
      ];
      s.dane.forEach(function(p){
        if(p.wylewka){ opis.push("  Wylewka" + (p.poziom ? " (" + p.poziom + ")" : "") + ": " + p.wylewka); }
        p.pomieszczenia.forEach(function(r){
          opis.push("  - " + r.nazwa + (p.poziom ? " (" + p.poziom + ")" : "") +
            ": " + r.metraz + " m2" + (r.typ ? ", " + r.typ : "") + (r.podloga ? ", " + r.podloga : ""));
        });
      });
      opis.push("", "Lacznie: " + s.m2.toFixed(1) + " m2");
      opis.push("", "Kontakt: " + (dane.imie || "") + ", tel. " + (dane.telefon || "") +
        (dane.email ? ", " + dane.email : "") + ", " + (dane.miasto || ""));
      if(dane.wiadomosc){ opis.push("", "Wiadomosc: " + dane.wiadomosc); }
      var trescMaila = opis.join("\n");

      /* Awaryjna wiadomosc: dziala nawet bez podpietego endpointu.
         Bez adresu e-mail firmy otwieramy SMS (iOS chce "&body=", reszta "?body="). */
      var temat = "Zapytanie o wycene: " + (dane.imie || "formularz") + ", " + s.m2.toFixed(1) + " m2";
      var link = MAIL_FIRMY
        ? "mailto:" + MAIL_FIRMY + "?subject=" + encodeURIComponent(temat) + "&body=" + encodeURIComponent(trescMaila)
        : "sms:" + TEL_FIRMY + (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? "&" : "?") +
          "body=" + encodeURIComponent(temat + "\n\n" + trescMaila);
      var awaryjny = document.getElementById("ankAwaryjny");
      if(awaryjny){
        awaryjny.href = link;
        awaryjny.textContent = MAIL_FIRMY ? "Wyślij zestawienie mailem" : "Wyślij zestawienie SMS-em";
      }

      var blokAwaryjny = el("ankAwaryjnyBlok");
      var tytulWyniku = el("ankTytulWyniku");
      var info = el("ankKontaktInfo");

      if(ENDPOINT){
        /* Na czas wysylki: bez przycisku awaryjnego i bez drugiego klikniecia */
        if(blokAwaryjny){ blokAwaryjny.hidden = true; }
        if(tytulWyniku){ tytulWyniku.textContent = "Wysyłamy zapytanie…"; }
        info.textContent = "To potrwa kilka sekund.";
        el("ankSend").disabled = true;

        /* Plaskie pola, zeby mail byl czytelny (FormSubmit robi z nich tabelke) */
        var zgloszenie = {
          _subject: temat,
          _template: "table",
          _honey: dane._honey || "",
          "Imię i nazwisko": dane.imie || "",
          "Telefon": "+48 " + (dane.telefon || ""),
          "E-mail": dane.email || "-",
          "Miasto": dane.miasto || "",
          "Termin": dane.termin || "-",
          "Skąd o nas wie": dane.skad || "-",
          "Łączny metraż": s.m2.toFixed(1).replace(".", ",") + " m²",
          "Zestawienie": trescMaila
        };
        if(dane.email){ zgloszenie._replyto = dane.email; }

        var stop = typeof AbortController === "function" ? new AbortController() : null;
        var limit = setTimeout(function(){ if(stop){ stop.abort(); } }, 20000);

        fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(zgloszenie),
          signal: stop ? stop.signal : undefined
        }).then(function(r){
          return r.json().catch(function(){ return {}; }).then(function(j){
            if(!r.ok || String(j.success) !== "true"){ throw new Error(j.message || ("HTTP " + r.status)); }
          });
        }).then(function(){
          clearTimeout(limit);
          if(tytulWyniku){ tytulWyniku.textContent = "Dziękujemy, zapytanie do nas dotarło"; }
          info.textContent = "Przygotujemy wycenę i oddzwonimy na numer +48 " + (dane.telefon || "") + ".";
          if(blokAwaryjny){ blokAwaryjny.hidden = true; }
        }).catch(function(){
          clearTimeout(limit);
          el("ankSend").disabled = false;
          if(tytulWyniku){ tytulWyniku.textContent = "Mamy komplet informacji"; }
          info.textContent = "Nie udało się wysłać zapytania automatycznie.";
          if(blokAwaryjny){ blokAwaryjny.hidden = false; }
        });
      } else if(blokAwaryjny){
        blokAwaryjny.hidden = false;
      }

      pokaz(KROKOW + 1);
      doAnkiety();
    });

    dodajPoziom();
    podsumuj();
    pokaz(1);
  }


  /* ---------- przycisk powrotu na gore ---------- */
  var doGory = document.getElementById("doGory");
  if(doGory){
    var pokazGore = function(){
      doGory.classList.toggle("is-widoczny", window.scrollY > 900);
    };
    document.addEventListener("scroll", pokazGore, { passive:true });
    pokazGore();
    doGory.addEventListener("click", function(){
      window.scrollTo({ top:0, behavior:"smooth" });
    });
  }

  /* ---------- slider filmow z realizacji ---------- */
  var sliderOkno = document.querySelector(".slider-okno");
  if(sliderOkno){
    var slajdy = sliderOkno.querySelectorAll(".film");
    var strzalki = document.querySelectorAll(".slider-strzalka");
    var licznik = document.querySelector(".slider-licznik");
    var bezRuchu = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var krokSlajdu = function(){
      if(slajdy.length < 2){ return sliderOkno.clientWidth; }
      return slajdy[1].offsetLeft - slajdy[0].offsetLeft;
    };
    var odswiezSlider = function(){
      var krokS = krokSlajdu();
      var pierwszy = Math.round(sliderOkno.scrollLeft / krokS);
      var widac = Math.max(1, Math.round((sliderOkno.clientWidth + 20) / krokS));
      var ostatni = Math.min(slajdy.length, pierwszy + widac);
      if(licznik){
        licznik.textContent = (widac > 1 ? (pierwszy + 1) + "–" + ostatni : (pierwszy + 1)) + " z " + slajdy.length;
      }
      var koniec = sliderOkno.scrollLeft + sliderOkno.clientWidth >= sliderOkno.scrollWidth - 4;
      strzalki.forEach(function(b){
        b.disabled = b.getAttribute("data-kierunek") === "-1" ? sliderOkno.scrollLeft <= 4 : koniec;
      });
    };
    var zatrzymajFilmy = function(oprocz){
      sliderOkno.querySelectorAll("video").forEach(function(v){
        if(v !== oprocz && !v.paused){ v.pause(); }
      });
    };

    strzalki.forEach(function(b){
      b.addEventListener("click", function(){
        zatrzymajFilmy(null);
        sliderOkno.scrollBy({
          left: Number(b.getAttribute("data-kierunek")) * krokSlajdu(),
          behavior: bezRuchu ? "auto" : "smooth"
        });
      });
    });
    /* gra zawsze tylko jeden film */
    sliderOkno.addEventListener("play", function(e){ zatrzymajFilmy(e.target); }, true);
    sliderOkno.addEventListener("scroll", odswiezSlider, { passive:true });
    window.addEventListener("resize", odswiezSlider);
    odswiezSlider();
  }

  /* ==========================================================================
     POROWNYWARKA: frezowanie kontra tradycyjna podlogowka
     Zalozenia: frezowanie do 100 m2 dziennie, wylewka 5 cm o gestosci
     ok. 2200 kg/m3 daje ok. 110 kg gruzu z metra kwadratowego przy skuwaniu.
     ========================================================================== */
  var poM = document.getElementById("poM");
  if(poM){
    var poLicz = function(){
      var m = parseInt(poM.value, 10);
      var el = function(id){ return document.getElementById(id); };

      el("poMv").textContent = m + " m²";

      /* Pelen zakres, czyli frezowanie z ulozeniem rur i podlaczeniem,
         to zwykle jeden dzien, przy duzym metrazu dwa. */
      /* Pelen zakres nie przekracza dwoch dni do 150 m2.
         Powyzej doliczamy dzien na kazde kolejne 100 m2. */
      var dniF = m <= 120 ? 1 : (m <= 150 ? 2 : 2 + Math.ceil((m - 150) / 100));
      var dniT = Math.max(3, Math.ceil(m / 25) + 2);   /* skuwanie, izolacja, rury, wylewka */
      var schniecie = 24;                               /* dni, srednio 3-4 tygodnie */
      var gruzT = m * 0.11;
      var calk = Math.round(gruzT * 10) % 10 === 0;
      var gruzLiczba = calk ? String(Math.round(gruzT)) : gruzT.toFixed(1).replace(".", ",");
      /* 1 tona, 2-4 tony, 5+ ton; wartosci ulamkowe zawsze "tony" */
      var reszta = Math.round(gruzT) % 10, dziesiatki = Math.round(gruzT) % 100;
      var slowo = !calk ? "tony"
        : (Math.round(gruzT) === 1 ? "tona"
        : (reszta >= 2 && reszta <= 4 && !(dziesiatki >= 12 && dziesiatki <= 14) ? "tony" : "ton"));
      var gruz = gruzLiczba + " " + slowo;

      el("poDniF").textContent = dniF === 1 ? "1 dzień" : dniF + " dni";
      el("poDniT").textContent = dniT + " dni";
      el("poGruzF").textContent = "brak";
      el("poGruzT").textContent = "ok. " + gruz;
      el("poGotF").textContent = dniF === 1 ? "1 dniu" : dniF + " dniach";
      el("poGotT").textContent = "ok. " + Math.round((dniT + schniecie) / 7) + " tygodniach";
    };
    poM.addEventListener("input", poLicz);
    poLicz();
  }

  /* ==========================================================================
     HARMONOGRAM REMONTU
     ========================================================================== */
  var hM = document.getElementById("hM");
  if(hM){
    var hZakres = document.getElementById("hZakres");

    var hLicz = function(){
      var m = parseInt(hM.value, 10);
      var zakres = hZakres.value;
      document.getElementById("hMv").textContent = m + " m²";

      /* Frezowanie, ulozenie rur i podlaczenie robi ta sama ekipa tego
         samego dnia. Samo frezowanie idzie szybciej, bo nie ma hydrauliki. */
      var dni;
      if(zakres === "frez"){
        dni = m <= 200 ? 1 : Math.ceil(m / 200);
      } else {
        dni = m <= 120 ? 1 : (m <= 150 ? 2 : 2 + Math.ceil((m - 150) / 100));
      }
      var opisDni = dni === 1 ? "1 dzień" : dni + " dni";

      var kroki = [
        ["Oględziny albo zdjęcia posadzki", "Sprawdzamy grubość i stan wylewki oraz przebieg instalacji w podłodze.", "przed terminem"]
      ];

      if(zakres === "frez"){
        kroki.push(["Frezowanie rowków", "Frezarka z odciągiem pyłu wycina kanały pod rury. Do 200 m² schodzi w jeden dzień.", opisDni]);
      } else {
        kroki.push(["Frezowanie, ułożenie rur i podłączenie", "Wszystko robimy jednym wejściem, tego samego dnia: wycinamy rowki, układamy rurę, zamykamy rowki i spinamy pętle na rozdzielaczu.", opisDni]);
        kroki.push(["Próba szczelności", "Instalacja pod ciśnieniem, sprawdzamy każdą pętlę. Robimy to na koniec tego samego dnia.", "bez osobnego terminu"]);
      }

      if(zakres === "kotlownia"){
        /* Kotlownia to 3-4 dni razem z podloga: przy wiekszym metrazu
           czesc prac idzie rownolegle z ukladaniem rur. */
        var kotl = dni === 1 ? 2 : 1;
        kroki.push(["Montaż kotłowni", "Źródło ciepła, pompy, zabezpieczenia i podpięcie ciepłej wody użytkowej. Przy większym metrażu część prac idzie równolegle z podłogą.", kotl === 1 ? "1 dzień" : "2 dni"]);
        dni += kotl;
      }

      kroki.push(["Podłoga gotowa pod okładzinę", "Bez czekania na wyschnięcie jastrychu. Płytki albo panele można kłaść od razu.", "od razu"]);

      if(zakres !== "frez"){
        kroki.push(["Sterowanie i szkolenie z obsługi", "Termostaty i konfigurację stref robimy na końcu, gdy wprowadzacie się do mieszkania. Wcześniej nie ma czego ustawiać.", "przy wprowadzce"]);
      }

      document.getElementById("harmLista").innerHTML = kroki.map(function(k){
        return "<li><em>" + k[2] + "</em><b>" + k[0] + "</b><span>" + k[1] + "</span></li>";
      }).join("");

      document.getElementById("harmSuma").textContent = dni === 1 ? "1 dzień" : dni + " dni";
    };

    hM.addEventListener("input", hLicz);
    hZakres.addEventListener("change", hLicz);
    hLicz();
  }

  /* ==========================================================================
     KONFIGURATOR STEROWANIA
     Petle liczymy z zasady: okolo 10 m2 na petle.
     ========================================================================== */
  var kPok = document.getElementById("kPok");
  if(kPok){
    var kM = document.getElementById("kM");
    var kTel = document.getElementById("kTel");

    var kLicz = function(){
      var pok = parseInt(kPok.value, 10);
      var m = parseInt(kM.value, 10);
      document.getElementById("kPokv").textContent = pok;
      document.getElementById("kMv").textContent = m + " m²";

      var petle = Math.max(pok, Math.round(m / 10));
      var strefy = pok;

      var lista = [];
      lista.push("<li><b>Listwa sterująca na " + strefy + " " + (strefy === 1 ? "strefę" : strefy < 5 ? "strefy" : "stref") + "</b>: montowana przy rozdzielaczu, zbiera sygnały z termostatów i steruje siłownikami.</li>");
      lista.push("<li><b>" + strefy + " × termostat pokojowy przewodowy</b>: po jednym w każdym ogrzewanym pomieszczeniu, podłączony do listwy przy rozdzielaczu.</li>");
      lista.push("<li><b>" + petle + " × siłownik termoelektryczny</b>: po jednym na każdą pętlę na belce rozdzielacza.</li>");

      if(kTel.checked){
        lista.push("<li><b>Moduł internetowy</b>: sterowanie i harmonogramy z aplikacji w telefonie, też spoza domu.</li>");
      }
      lista.push("<li><b>Konfiguracja stref i harmonogramów</b> plus przeszkolenie z obsługi na miejscu.</li>");

      document.getElementById("konfLista").innerHTML = lista.join("");
    };

    [kPok, kM].forEach(function(e){ e.addEventListener("input", kLicz); });
    kTel.addEventListener("change", kLicz);
    kLicz();
  }

})();

/* Wjazd sekcji przy przewijaniu. Ukrywamy tylko to, co jest jeszcze pod ekranem;
   bez skryptu albo przy wyłączonych animacjach wszystko widać od razu. */
(function(){
  if(!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var co = ".naglowek, .liczby li, .intro-grid > *, .remont-nawiazanie, .przekroj, .porownanie-wrap, .uslugi-lista li, .step, .proces-nota, .price-card, .ank, .galeria-zdjec > *, .manifold-photo, .onas-foto, .onas-fakty li, .faq-uklad h2, .faq-item, .wiedza-karta, .grid-3 > *, .compendium-banner, .cta-block, .kontakt-pas .kontakt-blok";
  var io = new IntersectionObserver(function(wpisy){
    wpisy.forEach(function(w){
      if(!w.isIntersecting) return;
      var el = w.target;
      io.unobserve(el);
      el.classList.add("rv-in");
      setTimeout(function(){ el.classList.remove("rv", "rv-in"); el.style.transitionDelay = ""; }, 1200);
    });
  }, { rootMargin: "0px 0px -6% 0px" });
  var lista = Array.prototype.filter.call(document.querySelectorAll(co), function(el){
    return el.getBoundingClientRect().top > window.innerHeight && !el.parentElement.closest(co);
  });
  lista.forEach(function(el){
    var nr = Array.prototype.indexOf.call(el.parentElement.children, el);
    if(!el.matches(".naglowek, .faq-item")) el.style.transitionDelay = Math.min(nr % 4, 3) * 70 + "ms";
    el.classList.add("rv");
    io.observe(el);
  });
})();

/* Rura między sekcjami: im dalej przewiniesz, tym więcej jej leży w rowku.
   Bez skryptu albo przy wyłączonych animacjach od razu leży cała. */
(function(){
  var paski = document.querySelectorAll(".przejscie");
  if(!paski.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var czeka = false;
  function licz(){
    czeka = false;
    var h = window.innerHeight;
    paski.forEach(function(el){
      var p = (h * .95 - el.getBoundingClientRect().top) / (h * .6);
      el.style.setProperty("--postep", Math.max(0, Math.min(1, p)).toFixed(3));
    });
  }
  function popros(){ if(!czeka){ czeka = true; requestAnimationFrame(licz); } }
  window.addEventListener("scroll", popros, { passive: true });
  window.addEventListener("resize", popros);
  licz();
})();

/* "Jak pracujemy": rura schodzi wzdłuż kroków, a numer zapala się, gdy do niego dojdzie. */
(function(){
  var os = document.querySelector(".proces-os");
  if(!os || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var kroki = os.querySelectorAll(".step"), czeka = false;
  function licz(){
    czeka = false;
    var r = os.getBoundingClientRect(), linia = window.innerHeight * .68;
    os.style.setProperty("--postep", Math.max(0, Math.min(1, (linia - r.top) / r.height)).toFixed(3));
    kroki.forEach(function(k){ k.classList.toggle("zgaszony", r.top + k.offsetTop > linia); });
  }
  function popros(){ if(!czeka){ czeka = true; requestAnimationFrame(licz); } }
  window.addEventListener("scroll", popros, { passive: true });
  window.addEventListener("resize", popros);
  licz();
})();
