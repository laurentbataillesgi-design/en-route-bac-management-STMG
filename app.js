/* Révision Bac Management – Terminale STMG
   Application 100 % hors ligne : aucune donnée ne quitte le téléphone.
   La progression est enregistrée uniquement dans le stockage local du navigateur. */
(function () {
  "use strict";

  var CH = window.CHAPITRES || [];
  var CH1 = window.CHAPITRES_1RE || [];
  CH.forEach(function (c) { c.key = String(c.n); c.lv = "T"; c.lbl = "Tle · ch. " + c.n; });
  CH1.forEach(function (c) { c.key = "P" + c.n; c.lv = "P"; c.lbl = "1re · ch. " + c.n; });
  var EXOS = window.EXERCICES || [];
  var BAC = window.SUJETS_BAC || [];
  var DATE_BAC = new Date("2027-06-16T08:00:00+02:00");
  var THEMES1 = {
    1: "À la rencontre du management des organisations",
    2: "Le management stratégique",
    3: "Les choix stratégiques des organisations"
  };
  var THEMES = {
    1: "Les organisations et l'activité de production",
    2: "Les organisations et les acteurs",
    3: "Les organisations et la société"
  };

  /* ---------- Stockage local (jamais transmis) ---------- */
  var KEY = "revbac.v1";
  var mem = {};
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return mem; }
  }
  var S = load();
  S.fc = S.fc || {};      // flashcards : id -> {b: boîte 0-4, d: prochaine date (ms)}
  S.quiz = S.quiz || {};  // chapitre -> meilleur score en %
  S.exos = S.exos || {};  // exercice -> true
  S.bac = S.bac || {};    // brouillons des réponses
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { mem = S; }
  }

  /* ---------- Outils ---------- */
  var $main = document.getElementById("main");
  var $title = document.getElementById("title");
  var $back = document.getElementById("back");
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function h(html) { $main.innerHTML = '<div class="fade">' + html + "</div>"; window.scrollTo(0, 0); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  var LV = {
    T: { ch: CH, themes: THEMES, list: "#chapitres", route: "chap", home: "#accueil", titre: "Terminale" },
    P: { ch: CH1, themes: THEMES1, list: "#premiere", route: "pchap", home: "#premiere", titre: "Première" }
  };
  function chap(n, lv) { var L = LV[lv || "T"].ch; for (var i = 0; i < L.length; i++) if (L[i].n === n) return L[i]; }
  function actifs(lv) {
    var L = lv === "P" ? CH1 : lv === "TOUT" ? CH1.concat(CH) : CH;
    return L.filter(function (c) { return !c.horsProgramme; });
  }
  // Menu rapide (burger) accessible depuis toutes les pages
  var $drawer = document.getElementById("drawer"), $burger = document.getElementById("burger");
  function drawer(open) { $drawer.hidden = !open; $burger.setAttribute("aria-expanded", open ? "true" : "false"); }
  $burger.onclick = function () { drawer($drawer.hidden); };
  $drawer.onclick = function (e) { if (e.target === $drawer || e.target.tagName === "A") drawer(false); };
  window.addEventListener("hashchange", function () { drawer(false); });
  function setHeader(title, back) {
    $title.innerHTML = title;
    $back.style.visibility = back ? "visible" : "hidden";
    $back.onclick = function () { location.hash = back || "#accueil"; };
  }
  function setTab(name) {
    document.querySelectorAll("nav.tabbar a").forEach(function (a) { a.classList.toggle("on", a.dataset.tab === name); });
  }
  var DAY = 86400000;
  var INTERVALS = [0, 1, 3, 7, 16]; // jours avant de revoir une carte selon sa boîte
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function fcId(c, i) { return c.key + "-" + i; }
  function fcDue(id) { var s = S.fc[id]; return !s || s.d <= Date.now(); }
  function fcMastery(c) {
    var known = 0;
    c.flashcards.forEach(function (_, i) { var s = S.fc[fcId(c, i)]; if (s && s.b >= 3) known++; });
    return c.flashcards.length ? Math.round(100 * known / c.flashcards.length) : 0;
  }

  /* ---------- Accueil ---------- */
  function viewHome() {
    setHeader("Terminale <em>Management</em> STMG", "#menu"); setTab("home");
    var j = Math.max(0, Math.ceil((DATE_BAC - Date.now()) / DAY));
    var a = actifs(), due = 0, seen = 0;
    a.forEach(function (c) { c.flashcards.forEach(function (_, i) { var id = fcId(c, i); if (S.fc[id]) { seen++; if (fcDue(id)) due++; } }); });
    var faits = a.filter(function (c) { return S.quiz[c.key] != null; }), quizDone = faits.length;
    var moy = quizDone ? Math.round(faits.reduce(function (s, c) { return s + S.quiz[c.key]; }, 0) / quizDone) : null;
    var faibles = a.filter(function (c) { return S.quiz[c.key] != null && S.quiz[c.key] < 60; });
    h(
      '<div class="hero"><div class="big">J-' + j + '</div><div class="lbl">avant l\'écrit de management (mercredi 16 juin 2027, 8 h) · 4 h · coefficient 16</div></div>' +
      '<div class="card"><h2>Ta séance du jour</h2><p class="muted">10 minutes : des cartes à revoir et 5 questions tirées de tout le programme.</p>' +
      '<p class="small muted">' + (due ? due + " carte(s) à revoir aujourd'hui" : seen ? "Aucune carte en retard : bravo." : "Commence par ouvrir un chapitre pour découvrir les cartes.") + '</p>' +
      '<a class="btn block" href="#seance">Lancer la séance</a></div>' +
      '<div class="card"><h2>Où en es-tu ?</h2>' +
      '<p>Quiz réalisés : <b>' + quizDone + "/" + a.length + '</b>' + (moy != null ? " · moyenne <b>" + moy + " %</b>" : "") + '</p>' +
      (faibles.length ? '<p class="small">À retravailler : ' + faibles.map(function (c) { return '<a href="#chap-' + c.n + '-quiz">ch. ' + c.n + "</a>"; }).join(", ") + "</p>" : "") +
      '</div>' +
      '<div class="list">' +
      '<a class="item" href="#chapitres"><span class="num">16</span><span class="txt">Les chapitres<small>Cours, carte mentale, flashcards, quiz</small></span></a>' +
      '<a class="item" href="#exos"><span class="num">✎</span><span class="txt">Exercices express<small>' + EXOS.length + " petits cas de 5 à 10 minutes, avec corrigé</small></span></a>" +
      '<a class="item" href="#bac"><span class="num">§</span><span class="txt">Sujets de bac<small>' + BAC.length + ' sujets complets avec corrigé, méthode DRP</small></span></a>' +
      '<a class="item" href="#calculs"><span class="num">%</span><span class="txt">Entraînement aux calculs<small>Coût de revient, marges, valeur ajoutée… avec des chiffres qui changent</small></span></a>' +
      '<a class="item" href="#methode"><span class="num">D</span><span class="txt">Méthode et verbes de consigne<small>Définir, Répondre, Prouver</small></span></a>' +
      "</div>" +
      '<p class="small muted" style="text-align:center;margin-top:18px">Aucune donnée ne quitte ton téléphone. <a href="#reglages">Réglages</a></p>'
    );
  }

  /* ---------- Liste des chapitres ---------- */
  function viewChapitres(lv) {
    lv = lv || "T"; var L = LV[lv];
    var out = "";
    if (lv === "P") {
      setHeader("Révision Première STMG", "#menu"); notabs(true);
      var pa = actifs("P"), pd = 0;
      pa.forEach(function (c) { c.flashcards.forEach(function (_, i) { var id = fcId(c, i); if (S.fc[id] && fcDue(id)) pd++; }); });
      out += '<div class="card"><h2>Ta séance du jour</h2><p class="muted">Des cartes à revoir et 5 questions sur le programme de Première.</p>' +
        (pd ? '<p class="small muted">' + pd + " carte(s) à revoir aujourd'hui</p>" : "") + '<a class="btn block" href="#seance-P">Lancer la séance</a></div>';
    } else { setHeader("Les chapitres", "#accueil"); setTab("chap"); }
    [1, 2, 3].forEach(function (t) {
      out += '<div class="theme-h">Thème ' + t + " · " + esc(L.themes[t]) + '</div><div class="list">';
      L.ch.filter(function (c) { return c.theme === t; }).forEach(function (c) {
        if (c.horsProgramme) {
          out += '<div class="item off"><span class="num">' + c.n + '</span><span class="txt">' + esc(c.title) + "<small>Hors périmètre de l'épreuve écrite</small></span></div>";
          return;
        }
        var m = fcMastery(c), q = S.quiz[c.key];
        out += '<a class="item" href="#' + L.route + '-' + c.n + '"><span class="num">' + c.n + '</span><span class="txt">' + esc(c.title) +
          '<small>Cartes maîtrisées : ' + m + " %" + (c.partiel ? " · programme limité" : "") + '</small><div class="bar"><i style="width:' + m + '%"></i></div></span>' +
          (q != null ? '<span class="pill ' + (q >= 60 ? "ok" : "warn") + '">' + q + " %</span>" : "") + "</a>";
      });
      out += "</div>";
    });
    h(out);
  }

  /* ---------- Un chapitre ---------- */
  var TABS = [["cours", "Cours"], ["carte", "Carte mentale"], ["cartes", "Flashcards"], ["quiz", "Quiz"]];
  function viewChap(n, tab, lv) {
    lv = lv || "T"; var L = LV[lv];
    var c = chap(n, lv);
    if (!c || c.horsProgramme) { location.hash = L.list; return; }
    tab = tab || "cours";
    setHeader((lv === "P" ? "1re · " : "") + "Ch. " + c.n + " · " + esc(c.title), L.list);
    if (lv === "P") notabs(true); else setTab("chap");
    var seg = '<div class="seg">' + TABS.map(function (t) {
      return '<button class="' + (t[0] === tab ? "on" : "") + '" data-t="' + t[0] + '">' + t[1] + "</button>";
    }).join("") + "</div>";
    var note = c.partiel ? '<div class="notice">Ce chapitre est limité au programme officiel de l\'épreuve écrite.</div>' : "";
    if (tab === "cours") h(seg + note + c.cours);
    else if (tab === "carte") h(seg + c.carte);
    else if (tab === "cartes") { h(seg + '<div id="fc"></div>'); flash(c.flashcards.map(function (f, i) { return { c: c, i: i, f: f }; }), document.getElementById("fc"), false); }
    else if (tab === "quiz") { h(seg + '<div id="qz"></div>'); quiz(shuffle(c.quiz).map(function (q) { return { q: q, c: c }; }), document.getElementById("qz"), c.key); }
    $main.querySelectorAll(".seg button").forEach(function (b) {
      b.onclick = function () { location.hash = "#" + L.route + "-" + n + "-" + b.dataset.t; };
    });
  }

  /* ---------- Flashcards avec répétition espacée ---------- */
  function flash(items, root, dueOnly, done) {
    var queue = dueOnly ? items.filter(function (x) { return fcDue(fcId(x.c, x.i)); }) : items.slice();
    var k = 0, ok = 0;
    function draw() {
      if (k >= queue.length) {
        root.innerHTML = '<div class="card" style="text-align:center"><h2>Série terminée</h2><p>' + ok + " / " + queue.length + " carte(s) connue(s).</p>" +
          '<p class="small muted">Les cartes non sues reviendront plus vite.</p>' +
          (done ? '<button class="btn" id="next">Continuer</button>' : '<button class="btn" id="again">Recommencer</button>') + "</div>";
        var b = root.querySelector("#next") || root.querySelector("#again");
        b.onclick = function () { if (done) done(); else { k = 0; ok = 0; queue = shuffle(items); draw(); } };
        return;
      }
      var x = queue[k], id = fcId(x.c, x.i), st = S.fc[id];
      root.innerHTML =
        '<div class="row" style="justify-content:space-between;align-items:center"><span class="pill">' + (k + 1) + " / " + queue.length + '</span><span class="small muted">' + x.c.lbl + (st ? " · boîte " + (st.b + 1) + "/5" : " · nouvelle") + "</span></div>" +
        '<div class="fc-stage"><div class="fc-card" id="card"><div class="fc-face recto"><div class="lab">Notion</div><div class="t">' + esc(x.f.front) + '</div><div class="hint">Touche la carte pour la retourner</div></div>' +
        '<div class="fc-face verso"><div class="lab">Réponse</div><div class="t">' + esc(x.f.back) + "</div></div></div></div>" +
        '<div class="row" id="rate" style="visibility:hidden"><button class="btn ghost" style="flex:1" data-r="0">À revoir</button><button class="btn teal" style="flex:1" data-r="1">Je savais</button></div>';
      var card = root.querySelector("#card");
      card.onclick = function () { card.classList.toggle("flipped"); root.querySelector("#rate").style.visibility = "visible"; };
      root.querySelectorAll("#rate button").forEach(function (b) {
        b.onclick = function () {
          var s = S.fc[id] || { b: 0, d: 0 };
          if (b.dataset.r === "1") { s.b = Math.min(4, s.b + 1); ok++; } else s.b = 0;
          s.d = today() + INTERVALS[s.b] * DAY;
          S.fc[id] = s; save(); k++; draw();
        };
      });
    }
    draw();
  }

  /* ---------- Quiz ---------- */
  function quiz(items, root, chapN, done) {
    var k = 0, ok = 0;
    function draw() {
      if (k >= items.length) {
        var pct = Math.round(100 * ok / items.length);
        if (chapN) { S.quiz[chapN] = Math.max(S.quiz[chapN] || 0, pct); save(); }
        root.innerHTML = '<div class="card" style="text-align:center"><div class="score">' + ok + "/" + items.length + "</div><p>" +
          (!chapN ? (pct >= 80 ? "Très bien !" : "Continue, c'est en répétant qu'on retient.") : pct >= 80 ? "Excellent, ce chapitre est solide." : pct >= 60 ? "Bien. Revois les flashcards pour consolider." : "Reprends le cours puis refais le quiz.") + "</p>" +
          (done ? '<button class="btn" id="next">Terminer</button>' : '<button class="btn" id="again">Refaire le quiz</button>') + "</div>";
        var b = root.querySelector("#next") || root.querySelector("#again");
        b.onclick = function () { if (done) done(ok, items.length); else { items = shuffle(items); k = 0; ok = 0; draw(); } };
        return;
      }
      var it = items[k], q = it.q;
      var order = shuffle(q.options.map(function (o, i) { return i; }));
      root.innerHTML = '<div class="row" style="justify-content:space-between"><span class="pill">Question ' + (k + 1) + " / " + items.length + '</span><span class="small muted">' + it.c.lbl + "</span></div>" +
        '<div class="q-text">' + esc(q.q) + "</div>" +
        order.map(function (i) { return '<button class="opt" data-i="' + i + '">' + esc(q.options[i]) + "</button>"; }).join("") +
        '<div id="after"></div>';
      root.querySelectorAll(".opt").forEach(function (b) {
        b.onclick = function () {
          var i = +b.dataset.i, good = i === q.correct;
          if (good) ok++;
          root.querySelectorAll(".opt").forEach(function (o) {
            o.disabled = true;
            if (+o.dataset.i === q.correct) o.classList.add("good");
          });
          if (!good) b.classList.add("bad");
          root.querySelector("#after").innerHTML = '<div class="fb ' + (good ? "ok" : "ko") + '">' + (good ? "Bonne réponse." : "La bonne réponse est en vert.") +
            '</div><button class="btn block" style="margin-top:10px" id="nx">' + (k + 1 < items.length ? "Question suivante" : "Voir mon score") + "</button>";
          root.querySelector("#nx").onclick = function () { k++; draw(); };
        };
      });
    }
    draw();
  }

  /* ---------- Séance du jour ---------- */
  function viewSeance(lv) {
    lv = lv || "T";
    var back = lv === "P" ? "#premiere" : lv === "TOUT" ? "#versbac" : "#accueil";
    setHeader(lv === "TOUT" ? "Séance Première + Terminale" : "Séance du jour", back);
    if (lv === "T") setTab("home"); else notabs(true);
    var a = actifs(lv), cards = [], due = [], fresh = [];
    a.forEach(function (c) { c.flashcards.forEach(function (f, i) { var x = { c: c, i: i, f: f }; var id = fcId(c, i); if (S.fc[id]) { if (fcDue(id)) due.push(x); } else fresh.push(x); }); });
    cards = shuffle(due).slice(0, 10);
    if (cards.length < 6) cards = cards.concat(shuffle(fresh).slice(0, 6 - cards.length));
    var qs = [];
    a.forEach(function (c) { c.quiz.forEach(function (q) { qs.push({ q: q, c: c }); }); });
    qs = shuffle(qs).slice(0, 5);
    h('<div class="small muted" style="margin-bottom:8px">Étape 1 / 2 · Flashcards</div><div id="zone"></div>');
    var zone = document.getElementById("zone");
    flash(cards, zone, false, function () {
      zone.previousSibling.textContent = "Étape 2 / 2 · Questions";
      quiz(qs, zone, null, function (ok, tot) {
        zone.innerHTML = '<div class="card" style="text-align:center"><h2>Séance terminée</h2><p>' + ok + " / " + tot + ' aux questions. À demain !</p><a class="btn" href="' + back + '">Retour</a></div>';
      });
    });
  }

  /* ---------- Exercices express ---------- */
  function viewExos() {
    setHeader("Exercices express", "#accueil"); setTab("exos");
    var out = '<div class="notice"><b>Comment faire ?</b> Touche un exercice pour l\'ouvrir : tu y trouveras le texte du cas à lire, les questions, une zone pour répondre et le corrigé.</div>', theme = null;
    EXOS.forEach(function (e) {
      if (e.theme !== theme) { if (theme) out += "</div>"; theme = e.theme; out += '<div class="theme-h">' + esc(theme) + '</div><div class="list">'; }
      var apercu = e.context.replace(/\s+/g, " ");
      if (apercu.length > 120) apercu = apercu.slice(0, 117).replace(/\s\S*$/, "") + "…";
      out += '<a class="item" href="#exo-' + e.n + '"><span class="num">' + e.n + '</span><span class="txt">' + esc(e.title) +
        "<small>" + esc(apercu) + "</small><small><b>" + e.questions.length + " question" + (e.questions.length > 1 ? "s" : "") + " · 5 à 10 min</b></small></span>" +
        (S.exos[e.n] ? '<span class="pill ok">fait</span>' : '<span class="go">Ouvrir ›</span>') + "</a>";
    });
    h(out + "</div>");
  }
  function viewExo(n) {
    var e = EXOS.filter(function (x) { return x.n === n; })[0];
    if (!e) { location.hash = "#exos"; return; }
    setHeader("Exercice " + e.n, "#exos"); setTab("exos");
    var out = '<div class="card"><h2>' + esc(e.title) + '</h2><p class="small muted">' + esc(e.theme) + '</p><div class="ctx">' + esc(e.context) + "</div></div>";
    e.questions.forEach(function (q, i) {
      out += '<div class="card"><p class="ctx"><b>' + esc(q.q) + '</b></p><textarea placeholder="Ta réponse (reste sur ton téléphone)" data-k="exo' + e.n + "-" + i + '"></textarea>' +
        '<details class="fold"><summary>Voir le corrigé</summary><div class="corr">' + esc(q.r) + "</div></details></div>";
    });
    var next = EXOS.filter(function (x) { return x.n === n + 1; })[0];
    out += '<div class="row"><button class="btn teal" id="done" style="flex:1">' + (S.exos[n] ? "Fait ✓" : "Marquer comme fait") + "</button>" +
      (next ? '<a class="btn ghost" style="flex:1" href="#exo-' + next.n + '">Suivant →</a>' : "") + "</div>";
    h(out);
    drafts();
    document.getElementById("done").onclick = function () { S.exos[n] = true; save(); this.textContent = "Fait ✓"; };
  }
  function drafts() {
    $main.querySelectorAll("textarea[data-k]").forEach(function (t) {
      t.value = S.bac[t.dataset.k] || "";
      t.oninput = function () { S.bac[t.dataset.k] = t.value; save(); };
    });
  }

  /* ---------- Atelier sujet de bac ---------- */
  var IMG = "bac/img/", IMGCACHE = "revbac-img";
  function sujetImgs(s) {
    var l = [];
    s.documents.forEach(function (d) { d.img.forEach(function (i) { l.push(IMG + i[0]); }); });
    s.dossiers.forEach(function (D) { D.questions.forEach(function (q) { q.corr.forEach(function (i) { l.push(IMG + i[0]); }); }); });
    return l;
  }
  // Images chargées seulement à l'ouverture du volet (économise les données mobiles).
  function scans(list, alt) {
    return list.map(function (i) {
      return '<img class="scan" data-src="' + IMG + i[0] + '" width="' + i[1] + '" height="' + i[2] + '" alt="' + esc(alt) + '">';
    }).join("");
  }
  // Toucher une image l'ouvre en grand (défilement et zoom possibles).
  function zoom(src, alt) {
    var z = document.createElement("div"); z.className = "zoom";
    z.innerHTML = '<button class="btn small" aria-label="Fermer">✕ Fermer</button><div class="zw"><img src="' + src + '" alt="' + esc(alt) + '"></div>';
    z.querySelector("button").onclick = function () { z.remove(); };
    window.addEventListener("hashchange", function f() { z.remove(); window.removeEventListener("hashchange", f); });
    document.body.appendChild(z);
  }
  function armScans() {
    $main.querySelectorAll("img.scan").forEach(function (im) { im.onclick = function () { if (!im.dataset.src) zoom(im.src, im.alt); }; });
    $main.querySelectorAll("details").forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) d.querySelectorAll("img[data-src]").forEach(function (im) { im.src = im.dataset.src; im.removeAttribute("data-src"); });
      });
    });
  }
  function docFold(doc) {
    return '<details class="fold docimg"><summary>Document ' + doc.n + " · " + esc(doc.titre) + "</summary>" + scans(doc.img, "Document " + doc.n) + "</details>";
  }
  function allQ(s) {
    var l = [];
    s.dossiers.forEach(function (D) { D.questions.forEach(function (q) { l.push({ q: q, D: D }); }); });
    return l;
  }
  function viewBac() {
    setHeader("Sujets de bac", "#accueil"); setTab("bac");
    var out = '<div class="card"><h2>Le principe</h2><p>Choisis un sujet, lis le contexte et les documents, rédige ta réponse en trois temps <b>D</b>éfinir, <b>R</b>épondre, <b>P</b>rouver, puis compare avec le corrigé et évalue-toi.</p>' +
      '<p class="small muted">' + BAC.length + ' sujets complets, avec leur corrigé. L\'épreuve : 4 heures, 3 dossiers, barème sur 100 ramené sur 20, dont 2 points pour l\'orthographe et la syntaxe.</p></div>';
    var groups = {};
    BAC.forEach(function (s) { (groups[s.session] = groups[s.session] || []).push(s); });
    Object.keys(groups).sort(function (x, y) {
      var a = groups[x][0], b = groups[y][0];
      return (b.annee - a.annee) || ((/blanc/.test(y) ? 1 : 0) - (/blanc/.test(x) ? 1 : 0)) || x.localeCompare(y);
    }).forEach(function (k) {
      out += '<div class="theme-h">' + esc(k) + '</div><div class="list">' + groups[k].map(function (s) {
        var n = allQ(s).filter(function (x, i) { return S.bac["bac-" + s.id + "-" + i + "-R"]; }).length;
        return '<a class="item" href="#bac-' + s.id + '"><span class="num">§</span><span class="txt">' + esc(s.titre) + "<small>" + esc(s.probleme) + "</small></span>" +
          (n ? '<span class="pill">' + n + " rép.</span>" : "") + "</a>";
      }).join("") + "</div>";
    });
    h(out);
  }
  function viewSujet(id, qi) {
    var s = BAC.filter(function (x) { return x.id === id; })[0];
    if (!s) { location.hash = "#bac"; return; }
    setTab("bac");
    var Q = allQ(s);
    function docsOf(D) { return D.docs.map(function (n) { return s.documents.filter(function (d) { return d.n === n; })[0]; }).filter(Boolean); }
    if (qi == null || !Q[qi]) {
      setHeader(esc(s.titre), "#bac");
      var out = '<div class="card"><span class="pill">' + esc(s.session) + "</span><h2 style=\"margin-top:8px\">" + esc(s.titre) + "</h2>" +
        s.intro.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
        '<p class="probleme"><b>Problématique :</b> ' + esc(s.probleme) + "</p>" +
        '<button class="btn ghost small" id="dl">Garder ce sujet hors ligne</button> <span class="small muted" id="dlst"></span></div>';
      var k = 0;
      s.dossiers.forEach(function (D) {
        out += '<div class="theme-h">Dossier ' + D.n + " · " + esc(D.titre) + '</div><div class="card">' +
          D.contexte.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
          (D.notes.length ? '<div class="notes">' + D.notes.map(function (p) { return '<p class="small muted">' + esc(p) + "</p>"; }).join("") + "</div>" : "") +
          '<p class="small muted" style="margin-top:8px">Documents ' + D.docs.join(", ") + "</p>" + docsOf(D).map(docFold).join("") + '</div><div class="list">' +
          D.questions.map(function (q) {
            var i = k++;
            return (q.avant ? '<p class="small avant">' + esc(q.avant) + "</p>" : "") +
              '<a class="item" href="#bac-' + id + "-" + i + '"><span class="num">' + esc(q.id) + '</span><span class="txt">' + esc(q.q) + "</span>" +
              (q.choix ? '<span class="pill">au choix</span>' : "") + (S.bac["bac-" + id + "-" + i + "-R"] ? '<span class="pill ok">✓</span>' : "") + "</a>";
          }).join("") + "</div>";
      });
      h(out);
      armScans();
      offline(s);
      return;
    }
    var it = Q[qi], q = it.q, D = it.D, key = "bac-" + id + "-" + qi;
    setHeader("Question " + esc(q.id), "#bac-" + id);
    h('<div class="card"><span class="pill">' + esc(s.titre) + " · dossier " + D.n + "</span>" + (q.choix ? ' <span class="pill">question au choix</span>' : "") +
      (q.avant ? '<p class="small avant" style="margin-top:10px">' + esc(q.avant) + "</p>" : "") +
      '<p class="q-text" style="margin-top:10px">' + esc(q.q) + "</p>" +
      '<p class="small muted">Documents du dossier ' + D.n + " : touche un titre pour l'ouvrir, puis l'image pour l'agrandir.</p>" + docsOf(D).map(docFold).join("") + "</div>" +
      '<div class="card"><div class="drp"><span class="L">D</span><div><b>Définir</b><p class="small muted">Repère le verbe de consigne et les mots-clés, puis définis-les comme en cours.</p></div></div><textarea data-k="' + key + '-D"></textarea>' +
      '<div class="drp"><span class="L">R</span><div><b>Répondre</b><p class="small muted">Donne la réponse en une phrase, dès la première ligne. Définis-la si c\'est une notion.</p></div></div><textarea data-k="' + key + '-R"></textarea>' +
      '<div class="drp"><span class="L">P</span><div><b>Prouver</b><p class="small muted">Relève les faits dans les documents, reformule-les et relie chacun à ta réponse.</p></div></div><textarea data-k="' + key + '-P" style="min-height:140px"></textarea></div>' +
      '<details class="fold card corrige"><summary>Comparer avec le corrigé</summary>' + scans(q.corr, "Corrigé de la question " + q.id) +
      '<p class="small muted">Un corrigé propose une réponse possible : toute réponse juste et bien argumentée est acceptée.</p>' +
      '<div style="margin-top:12px"><b>Auto-évaluation</b>' +
      ["J'ai repéré le verbe de consigne et j'y ai répondu", "J'ai défini les notions avec le vocabulaire du cours", "Ma réponse apparaît dès la première phrase", "J'ai utilisé des faits des documents, reformulés", "J'ai relié chaque fait à ma réponse", "J'ai relu l'orthographe et la syntaxe"].map(function (t, i) {
        return '<label class="check"><input type="checkbox" data-c="' + key + "-c" + i + '"> <span>' + t + "</span></label>";
      }).join("") + "</div></details>" +
      '<div class="row">' + (qi > 0 ? '<a class="btn ghost" href="#bac-' + id + "-" + (qi - 1) + '">← Précédente</a>' : "") +
      (qi + 1 < Q.length ? '<a class="btn" href="#bac-' + id + "-" + (qi + 1) + '">Question suivante →</a>' : '<a class="btn ghost" href="#bac-' + id + '">Retour au sujet</a>') + "</div>");
    armScans();
    drafts();
    $main.querySelectorAll("input[data-c]").forEach(function (c) {
      c.checked = !!S.bac[c.dataset.c];
      c.onchange = function () { S.bac[c.dataset.c] = c.checked; save(); };
    });
  }
  // Copie les images du sujet dans le cache du téléphone pour travailler sans connexion.
  function offline(s) {
    var b = document.getElementById("dl"), st = document.getElementById("dlst");
    if (!b) return;
    if (!("caches" in window)) { b.style.display = "none"; return; }
    var urls = sujetImgs(s);
    function count() {
      return caches.open(IMGCACHE).then(function (c) {
        return Promise.all(urls.map(function (u) { return c.match(u).then(function (r) { return !!r; }); }));
      }).then(function (l) { return l.filter(Boolean).length; });
    }
    count().then(function (n) { if (n === urls.length) { b.style.display = "none"; st.textContent = "✓ Sujet disponible hors ligne"; } });
    b.onclick = function () {
      b.disabled = true; st.textContent = "Téléchargement…";
      caches.open(IMGCACHE).then(function (c) {
        var done = 0;
        return Promise.all(urls.map(function (u) {
          return c.match(u).then(function (r) { return r || c.add(u); }).then(function () { done++; st.textContent = "Téléchargement… " + Math.round(100 * done / urls.length) + " %"; });
        }));
      }).then(function () { b.style.display = "none"; st.textContent = "✓ Sujet disponible hors ligne"; },
        function () { b.disabled = false; st.textContent = "Connexion nécessaire pour le téléchargement."; });
    };
  }


  /* ---------- Entraînement aux calculs ---------- */
  function r(a, b, step) { step = step || 1; return Math.round((a + Math.random() * (b - a)) / step) * step; }
  function fr(x, d) { return x.toLocaleString("fr-FR", { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 2 : d }); }
  var CALCS = [
    { id: "cru", nom: "Coût de revient unitaire", gen: function () {
      var mp = r(2000, 9000, 100), mod = r(2000, 8000, 100), ind = r(500, 3000, 100), q = r(5, 40, 5) * 100;
      var cr = (mp + mod + ind) / q;
      return { enonce: "Une entreprise fabrique " + fr(q) + " unités. Matières premières : " + fr(mp) + " € ; main-d'œuvre directe : " + fr(mod) + " € ; charges indirectes : " + fr(ind) + " €. Calcule le coût de revient unitaire (en €).",
        rep: cr, unite: "€", formule: "Coût de revient unitaire = (charges directes + charges indirectes) ÷ quantité produite",
        detail: "(" + fr(mp) + " + " + fr(mod) + " + " + fr(ind) + ") ÷ " + fr(q) + " = " + fr(cr, 2) + " €" }; } },
    { id: "tmarge", nom: "Taux de marge", gen: function () {
      var c = r(10, 120), p = Math.round(c * (1.2 + Math.random() * 1.3));
      var t = (p - c) / c * 100;
      return { enonce: "Un produit a un coût de revient de " + fr(c) + " € et se vend " + fr(p) + " € HT. Calcule le taux de marge (en %).",
        rep: t, unite: "%", formule: "Taux de marge = (prix de vente HT − coût de revient) ÷ coût de revient × 100",
        detail: "(" + fr(p) + " − " + fr(c) + ") ÷ " + fr(c) + " × 100 = " + fr(t, 2) + " %" }; } },
    { id: "tmarque", nom: "Taux de marque", gen: function () {
      var c = r(10, 120), p = Math.round(c * (1.2 + Math.random() * 1.3));
      var t = (p - c) / p * 100;
      return { enonce: "Un produit a un coût de revient de " + fr(c) + " € et se vend " + fr(p) + " € HT. Calcule le taux de marque (en %).",
        rep: t, unite: "%", formule: "Taux de marque = (prix de vente HT − coût de revient) ÷ prix de vente HT × 100",
        detail: "(" + fr(p) + " − " + fr(c) + ") ÷ " + fr(p) + " × 100 = " + fr(t, 2) + " %" }; } },
    { id: "va", nom: "Valeur ajoutée", gen: function () {
      var ca = r(200, 900, 10) * 1000, ach = Math.round(ca * (0.2 + Math.random() * 0.3) / 1000) * 1000, st = Math.round(ca * (0.05 + Math.random() * 0.1) / 1000) * 1000;
      var va = ca - ach - st;
      return { enonce: "Chiffre d'affaires : " + fr(ca) + " € ; achats consommés : " + fr(ach) + " € ; sous-traitance et services extérieurs : " + fr(st) + " €. Calcule la valeur ajoutée (en €).",
        rep: va, unite: "€", formule: "Valeur ajoutée = chiffre d'affaires − consommations en provenance des tiers",
        detail: fr(ca) + " − " + fr(ach) + " − " + fr(st) + " = " + fr(va) + " €" }; } },
    { id: "pdm", nom: "Part de marché", gen: function () {
      var m = r(100, 900, 10) * 1000, v = Math.round(m * (0.03 + Math.random() * 0.3) / 100) * 100;
      var t = v / m * 100;
      return { enonce: "Le marché représente " + fr(m) + " unités vendues. L'entreprise en a vendu " + fr(v) + ". Calcule sa part de marché (en %).",
        rep: t, unite: "%", formule: "Part de marché = ventes de l'entreprise ÷ ventes totales du marché × 100",
        detail: fr(v) + " ÷ " + fr(m) + " × 100 = " + fr(t, 2) + " %" }; } },
    { id: "croiss", nom: "Taux d'évolution", gen: function () {
      var a = r(200, 900, 10) * 1000, b = Math.round(a * (0.75 + Math.random() * 0.6) / 1000) * 1000;
      var t = (b - a) / a * 100;
      return { enonce: "Le chiffre d'affaires passe de " + fr(a) + " € en N-1 à " + fr(b) + " € en N. Calcule le taux d'évolution (en %, négatif en cas de baisse).",
        rep: t, unite: "%", formule: "Taux d'évolution = (valeur d'arrivée − valeur de départ) ÷ valeur de départ × 100",
        detail: "(" + fr(b) + " − " + fr(a) + ") ÷ " + fr(a) + " × 100 = " + fr(t, 2) + " %" }; } },
    { id: "ecart", nom: "Écart sur coût", gen: function () {
      var prev = r(4, 30, 0.5), reel = Math.round((prev * (0.85 + Math.random() * 0.3)) * 100) / 100, q = r(10, 80, 5) * 100;
      var e = (reel - prev) * q;
      return { enonce: "Coût unitaire prévu : " + fr(prev, 2) + " € ; coût unitaire réel : " + fr(reel, 2) + " € ; quantité produite : " + fr(q) + ". Calcule l'écart total (réel − prévu, en €). Positif = défavorable.",
        rep: e, unite: "€", formule: "Écart total = (coût unitaire réel − coût unitaire prévu) × quantité",
        detail: "(" + fr(reel, 2) + " − " + fr(prev, 2) + ") × " + fr(q) + " = " + fr(e, 2) + " € → écart " + (e > 0 ? "défavorable" : e < 0 ? "favorable" : "nul") }; } }
  ];
  function viewCalculs(id) {
    setTab("calc");
    if (!id) {
      setHeader("Entraînement aux calculs", "#accueil");
      h('<p class="muted small">Chaque exercice change de chiffres à chaque essai. Écris d\'abord la formule sur ta feuille.</p><div class="list">' +
        CALCS.map(function (c) { return '<a class="item" href="#calculs-' + c.id + '"><span class="num">%</span><span class="txt">' + c.nom + "</span></a>"; }).join("") + "</div>");
      return;
    }
    var C = CALCS.filter(function (c) { return c.id === id; })[0];
    if (!C) { location.hash = "#calculs"; return; }
    setHeader(C.nom, "#calculs");
    var ex = C.gen();
    h('<div class="card"><p class="ctx">' + esc(ex.enonce) + '</p><label class="f">Ton résultat (' + ex.unite + ', 2 décimales max)</label>' +
      '<input type="text" inputmode="decimal" id="ans" autocomplete="off"><div class="row" style="margin-top:10px"><button class="btn" id="chk" style="flex:1">Vérifier</button><button class="btn ghost" id="sol" style="flex:1">Solution</button></div><div id="fb"></div></div>' +
      '<button class="btn ghost block" id="new">Nouvel exercice</button>');
    function show(good) {
      document.getElementById("fb").innerHTML = '<div class="fb ' + (good === true ? "ok" : good === false ? "ko" : "") + '">' +
        (good === true ? "<b>Juste !</b><br>" : good === false ? "<b>Pas tout à fait.</b><br>" : "") +
        '<div class="formula">' + esc(ex.formule) + '</div><div class="formula">' + esc(ex.detail) + "</div></div>";
    }
    document.getElementById("chk").onclick = function () {
      var v = parseFloat(String(document.getElementById("ans").value).replace(/\s/g, "").replace(",", "."));
      if (isNaN(v)) return;
      show(Math.abs(v - ex.rep) <= Math.max(0.011, Math.abs(ex.rep) * 0.001));
    };
    document.getElementById("sol").onclick = function () { show(null); };
    document.getElementById("new").onclick = function () { viewCalculs(id); };
  }

  /* ---------- Méthode et verbes de consigne ---------- */
  var VERBES = [
    ["Identifier / Repérer", "Nommer précisément l'élément demandé, à partir des documents, sans développer."],
    ["Présenter / Décrire", "Exposer les caractéristiques de façon organisée, sans porter de jugement."],
    ["Caractériser / Qualifier", "Classer la situation dans une catégorie du cours et le justifier par des critères."],
    ["Expliquer", "Faire comprendre le pourquoi ou le comment : cause, mécanisme, conséquence."],
    ["Analyser", "Décomposer la situation en éléments, les relier aux notions du cours et en tirer des conséquences."],
    ["Montrer / Démontrer", "Construire un raisonnement argumenté qui aboutit à l'affirmation de la question."],
    ["Justifier", "Apporter des arguments et des preuves tirées des documents pour soutenir une réponse."],
    ["Comparer", "Mettre en évidence les points communs et les différences selon les mêmes critères."],
    ["Calculer", "Écrire la formule, le calcul posé, puis le résultat avec son unité, et l'interpréter."],
    ["Proposer / Conclure", "Formuler une solution ou un avis argumenté, adapté au contexte de l'organisation."],
    ["Discuter / Apprécier", "Peser les avantages et les limites avant de prendre position."]
  ];
  function viewMethode() {
    setHeader("Méthode", "#accueil"); setTab("home");
    h('<div class="card"><h2>La méthode DRP</h2><p class="muted">Pour chaque question d\'analyse : trois paragraphes, trois objectifs. Le correcteur doit pouvoir noter chacun séparément.</p>' +
      '<div class="drp"><span class="L">D</span><div><b>Définir la question</b><p class="small">Repérer le verbe de consigne et les mots-clés, puis en donner la définition complète vue en cours.</p></div></div>' +
      '<div class="drp"><span class="L">R</span><div><b>Répondre directement</b><p class="small">Donner la réponse en une phrase, dès la première ligne. Si la réponse est une notion, la définir. Rester au niveau du cours.</p></div></div>' +
      '<div class="drp"><span class="L">P</span><div><b>Prouver avec le dossier</b><p class="small">Relever les faits dans les documents, les reformuler (jamais recopier) et relier chaque fait à un critère de la définition.</p></div></div></div>' +
      '<div class="card"><h2>Les verbes de consigne</h2>' + VERBES.map(function (v) { return '<div class="verb"><b>' + v[0] + '</b><p class="small" style="margin:4px 0 0">' + v[1] + "</p></div>"; }).join("") + "</div>" +
      '<div class="card"><h2>Le jour J</h2><p class="small">4 heures, 3 dossiers. Garde environ 15 minutes pour lire tout le sujet et 15 minutes pour te relire : 2 points sur 20 portent sur l\'orthographe et la syntaxe.</p></div>');
  }

  /* ---------- Réglages ---------- */
  function viewReglages() {
    setHeader("Réglages", "#menu"); setTab("home");
    h('<div class="card"><h2>Tes données</h2><p>Ta progression et tes brouillons restent uniquement sur ce téléphone. Rien n\'est envoyé sur Internet, il n\'y a ni compte ni statistiques.</p>' +
      '<button class="btn ghost block" id="reset">Effacer ma progression</button></div>' +
      '<div class="card"><h2>Installer l\'appli</h2><p class="small"><b>Android (Chrome)</b> : menu ⋮ puis « Installer l\'application ».</p><p class="small"><b>iPhone (Safari)</b> : bouton Partager puis « Sur l\'écran d\'accueil ».</p><p class="small muted">Une fois installée, l\'appli fonctionne sans connexion.</p></div>' +
      '<p class="small muted" style="text-align:center">Version 1.3</p>');
    document.getElementById("reset").onclick = function () {
      if (this.dataset.c) { S = { fc: {}, quiz: {}, exos: {}, bac: {}, syn: {} }; save(); this.textContent = "Progression effacée"; delete this.dataset.c; }
      else { this.dataset.c = 1; this.textContent = "Toucher encore pour confirmer"; }
    };
  }


  /* ---------- Écran de démarrage et menu principal ---------- */
  function bare(on) { document.body.classList.toggle("bare", !!on); }
  function notabs(on) { document.body.classList.toggle("notabs", !!on); }
  function viewSplash() {
    bare(true);
    h('<div class="splash"><img class="logo" src="icons/logo.svg" alt="" width="148" height="148">' +
      '<h1>En route pour le bac <em>Management</em></h1>' +
      '<p>Réviser le management de STMG, de la Première à l\'épreuve du bac.</p>' +
      '<a class="btn big" href="#menu">Entrée</a></div>');
  }
  var MENU = [
    ["premiere", "1", "Révision Première STMG", "Cours, carte mentale, flashcards et quiz des 14 chapitres", true],
    ["accueil", "T", "Terminale Management STMG", "Cours, flashcards, quiz, exercices, sujet de bac, calculs", true],
    ["synapse", "∞", "Parcours synaptique", "Les liens entre Management 1re, SDGN 1re et Management Tle", true],
    ["versbac", "★", "En route pour le bac", "Toutes les notions de Première et de Terminale", true]
  ];
  function viewMenu() {
    bare(true);
    h('<div class="menu-head"><img src="icons/logo.svg" alt="" width="56" height="56"><div><h1>En route pour le bac <em>Management</em></h1><p class="small muted">J-' +
      Math.max(0, Math.ceil((DATE_BAC - Date.now()) / DAY)) + ' avant l\'écrit du 16 juin 2027</p></div></div>' +
      '<div class="menu">' + MENU.map(function (m) {
        return '<a class="tile' + (m[4] ? "" : " soon") + '" href="#' + m[0] + '"><span class="tico">' + m[1] + '</span><span class="tt"><b>' + m[2] + "</b><small>" + m[3] + "</small></span>" +
          (m[4] ? '<span class="go">Ouvrir ›</span>' : '<span class="pill warn">bientôt</span>') + "</a>";
      }).join("") + '</div><p class="small muted" style="text-align:center;margin-top:18px">Aucune donnée ne quitte ton téléphone. <a href="#reglages">Réglages</a></p>');
  }
  function viewVersBac(mode) {
    bare(false); notabs(true);
    if (mode === "quiz") return viewMixQuiz();
    if (mode === "chrono") return viewChrono();
    if (mode === "route") return viewRoute();
    setHeader("En route pour le bac", "#menu");
    var a = actifs("TOUT"), known = 0, tot = 0;
    a.forEach(function (c) { c.flashcards.forEach(function (_, i) { tot++; var s = S.fc[fcId(c, i)]; if (s && s.b >= 3) known++; }); });
    var pct = tot ? Math.round(100 * known / tot) : 0;
    var steps = routeSteps(), done = steps.filter(function (c) { return (S.quiz[c.key] || 0) >= 80; }).length;
    h('<div class="hero"><div class="big">' + pct + ' %</div><div class="lbl">des ' + tot + ' notions de Première et de Terminale maîtrisées</div><div class="bar" style="background:rgba(255,255,255,.15)"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="list">' +
      '<a class="item" href="#versbac-route"><span class="num">↟</span><span class="txt">Progression notion par notion<small>Étape ' + Math.min(done + 1, steps.length) + " / " + steps.length + " · valide chaque chapitre avec 80 % au quiz</small></span></a>" +
      '<a class="item" href="#versbac-quiz"><span class="num">?</span><span class="txt">Quiz mélangé<small>20 questions tirées de la Première et de la Terminale</small></span></a>' +
      '<a class="item" href="#versbac-chrono"><span class="num">⏱</span><span class="txt">Séance chronométrée<small>Le plus de bonnes réponses en 5 minutes' + (S.chrono ? " · record : " + S.chrono : "") + "</small></span></a>" +
      '<a class="item" href="#seance-TOUT"><span class="num">↻</span><span class="txt">Séance mixte<small>Flashcards à revoir puis 5 questions</small></span></a>' +
      '<a class="item" href="#bac"><span class="num">§</span><span class="txt">Sujets de bac<small>' + BAC.length + ' sujets complets avec corrigé</small></span></a></div>');
  }
  function allQs() { var qs = []; actifs("TOUT").forEach(function (c) { c.quiz.forEach(function (q) { qs.push({ q: q, c: c }); }); }); return qs; }
  function viewMixQuiz() {
    setHeader("Quiz mélangé", "#versbac");
    h('<div id="qz"></div>');
    quiz(shuffle(allQs()).slice(0, 20), document.getElementById("qz"), null, function (ok, tot) {
      document.getElementById("qz").innerHTML = '<div class="card" style="text-align:center"><div class="score">' + ok + "/" + tot + '</div><p>' + (ok / tot >= 0.8 ? "Très solide sur l'ensemble du programme." : "Repère les chapitres qui te posent problème dans la progression.") + '</p><div class="row" style="justify-content:center"><button class="btn" id="re">Rejouer</button><a class="btn ghost" href="#versbac">Retour</a></div></div>';
      document.getElementById("re").onclick = viewMixQuiz;
    });
  }
  var chronoTimer = null;
  function viewChrono() {
    setHeader("Séance chronométrée", "#versbac");
    if (chronoTimer) clearInterval(chronoTimer);
    h('<div class="card" style="text-align:center"><h2>5 minutes</h2><p>Réponds au plus grand nombre de questions de Première et de Terminale. Une erreur ne fait pas perdre de point.</p><button class="btn" id="go">Démarrer</button></div>');
    document.getElementById("go").onclick = function () {
      var qs = shuffle(allQs()), k = 0, ok = 0, fin = Date.now() + 5 * 60000;
      h('<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><span class="pill" id="sc">0 bonne réponse</span><span class="pill warn" id="tm">5:00</span></div><div id="cz"></div>');
      var cz = document.getElementById("cz");
      function end() {
        clearInterval(chronoTimer); chronoTimer = null;
        var rec = !S.chrono || ok > S.chrono; if (rec) { S.chrono = ok; save(); }
        cz.innerHTML = '<div class="card" style="text-align:center"><div class="score">' + ok + '</div><p>bonne(s) réponse(s) sur ' + k + " question(s)." + (rec ? " <b>Nouveau record !</b>" : " Record : " + S.chrono) + '</p><a class="btn ghost" href="#versbac">Retour</a></div>';
      }
      chronoTimer = setInterval(function () {
        if (location.hash !== "#versbac-chrono") { clearInterval(chronoTimer); chronoTimer = null; return; }
        var r = Math.max(0, fin - Date.now()), m = Math.floor(r / 60000), sec = Math.floor(r % 60000 / 1000);
        var t = document.getElementById("tm"); if (t) t.textContent = m + ":" + (sec < 10 ? "0" : "") + sec;
        if (r <= 0) end();
      }, 250);
      function draw() {
        var it = qs[k % qs.length], q = it.q, order = shuffle(q.options.map(function (o, i) { return i; }));
        cz.innerHTML = '<p class="small muted">' + it.c.lbl + '</p><div class="q-text">' + esc(q.q) + "</div>" + order.map(function (i) { return '<button class="opt" data-i="' + i + '">' + esc(q.options[i]) + "</button>"; }).join("");
        cz.querySelectorAll(".opt").forEach(function (b) {
          b.onclick = function () {
            if (!chronoTimer) return;
            var good = +b.dataset.i === q.correct; if (good) ok++; k++;
            document.getElementById("sc").textContent = ok + " bonne" + (ok > 1 ? "s" : "") + " réponse" + (ok > 1 ? "s" : "");
            b.classList.add(good ? "good" : "bad");
            cz.querySelectorAll(".opt").forEach(function (o) { o.disabled = true; if (+o.dataset.i === q.correct) o.classList.add("good"); });
            setTimeout(function () { if (chronoTimer) draw(); }, good ? 350 : 1100);
          };
        });
      }
      draw();
    };
  }
  function routeSteps() { return actifs("P").concat(actifs("T")); }
  function viewRoute() {
    setHeader("Progression notion par notion", "#versbac");
    var steps = routeSteps(), cur = -1;
    for (var i = 0; i < steps.length; i++) if ((S.quiz[steps[i].key] || 0) < 80) { cur = i; break; }
    var out = '<p class="small muted">Avance chapitre par chapitre, de la Première à la Terminale. Une étape est validée quand tu obtiens 80 % ou plus à son quiz.</p><div class="route">';
    steps.forEach(function (c, i) {
      var sc = S.quiz[c.key], ok = (sc || 0) >= 80, isCur = i === cur, base = c.lv === "P" ? "#pchap-" : "#chap-";
      if (i === 0 || steps[i - 1].lv !== c.lv) out += '<div class="theme-h">' + (c.lv === "P" ? "Première" : "Terminale") + "</div>";
      out += '<div class="step' + (ok ? " ok" : "") + (isCur ? " cur" : "") + '"><span class="dot">' + (ok ? "✓" : c.n) + '</span><div class="sb"><b>' + esc(c.title) + '</b><small>' + c.lbl + (sc != null ? " · meilleur score " + sc + " %" : "") + "</small>" +
        (isCur ? '<div class="row" style="margin-top:8px"><a class="btn ghost" href="' + base + c.n + '">Réviser</a><a class="btn" href="' + base + c.n + '-quiz">Valider l\'étape</a></div>' : "") + "</div></div>";
    });
    out += "</div>" + (cur === -1 ? '<div class="card" style="text-align:center"><h2>Bravo !</h2><p>Tout le programme est validé. Place aux sujets de bac.</p><a class="btn" href="#bac">Sujet de bac</a></div>' : "");
    h(out);
    var el = $main.querySelector(".step.cur"); if (el) el.scrollIntoView({ block: "center" });
  }


  /* ---------- Parcours synaptique ---------- */
  var SY = window.SYNAPSE || { matieres: {}, noeuds: [], ponts: [] };
  var COLS = ["MG1", "SG1", "MGT"];
  var COLC = { MG1: "var(--accent)", SG1: "var(--amber)", MGT: "var(--teal)" };
  S.syn = S.syn || {};
  function noeud(id) { for (var i = 0; i < SY.noeuds.length; i++) if (SY.noeuds[i].id === id) return SY.noeuds[i]; }
  function pontsDe(id) { return SY.ponts.map(function (p, i) { p.i = i; return p; }).filter(function (p) { return p.a === id || p.b === id; }); }
  function lienChap(nd) {
    if (nd.m === "SG1") return '<span class="small muted">SDGN de Première : pas encore dans l\'appli</span>';
    return nd.ch.filter(function (c) { return !(nd.m === "MGT" && c === 14); }).map(function (c) {
      return '<a class="pill" href="#' + (nd.m === "MG1" ? "pchap-" : "chap-") + c + '">Ouvrir ch. ' + c + " ›</a>";
    }).join(" ");
  }
  function tagM(m) { return '<span class="pill" style="color:' + COLC[m] + '">' + esc(SY.matieres[m].nom) + "</span>"; }
  var SOFT = { MG1: "var(--accent-soft)", SG1: "var(--amber-soft)", MGT: "var(--teal-soft)" };
  var ILOTS = {
    MG1: { x: 8, y: 30, w: 150, h: 180, gap: 34 },
    SG1: { x: 202, y: 30, w: 150, h: 180, gap: 30 },
    MGT: { x: 62, y: 270, w: 236, h: 140, gap: 38 }
  };
  var PAIRES = [["MG1", "SG1"], ["MG1", "MGT"], ["SG1", "MGT"]];
  function pontsPaire(a, b) { return SY.ponts.map(function (p, i) { p.i = i; return p; }).filter(function (p) { var ma = noeud(p.a).m, mb = noeud(p.b).m; return (ma === a && mb === b) || (ma === b && mb === a); }); }
  function centre(m) { var I = ILOTS[m]; return [I.x + I.w / 2, I.y + I.h / 2]; }
  function carteLien(p, depuis) {
    var A = noeud(p.a), B = noeud(p.b);
    if (depuis && B.id === depuis) { var t = A; A = B; B = t; }
    var bi = SY.noeuds.indexOf(B), ai = SY.noeuds.indexOf(A);
    return '<div class="card"><p style="margin:0 0 6px"><b>' + esc(p.notion) + "</b></p><p>" + esc(p.phrase) + "</p>" +
      (depuis ? "" : '<p class="small">' + tagM(A.m) + " " + esc(A.n + " · " + A.titre) + "</p>") +
      '<p class="small">' + tagM(B.m) + " " + esc(B.n + " · " + B.titre) + "</p>" +
      '<div class="row">' + (depuis ? "" : '<a class="btn ghost" href="#synapse-n' + ai + '">' + esc(SY.matieres[A.m].nom + " " + A.n) + " ›</a> ") +
      '<a class="btn ghost" href="#synapse-n' + bi + '">' + (depuis ? "Suivre le lien" : esc(SY.matieres[B.m].nom + " " + B.n)) + " ›</a> " + (depuis ? lienChap(B) : "") + "</div></div>";
  }
  function viewSynapse(sel) {
    bare(false); notabs(true);
    if (sel === "defi") { viewDefi(); return; }
    setHeader("Parcours synaptique", "#menu");
    var cur = null, paire = null;
    if (sel && sel.charAt(0) === "n") cur = SY.noeuds[+sel.slice(1)] || null;
    if (sel && sel.charAt(0) === "b") PAIRES.forEach(function (pr) { if (sel === "b" + pr[0] + pr[1]) paire = pr; });
    // positions : une ligne par thème du programme, à l'intérieur de chaque îlot
    var pos = {};
    COLS.forEach(function (m) {
      var I = ILOTS[m], rows = {}, order = [];
      SY.noeuds.forEach(function (n) { if (n.m !== m) return; var t = n.n.split(".")[0]; if (!rows[t]) { rows[t] = []; order.push(t); } rows[t].push(n); });
      var y0 = I.y + 52, dy = Math.min(36, (I.h - 64) / Math.max(1, order.length - 1));
      order.forEach(function (t, r) {
        rows[t].forEach(function (n, k) { pos[n.id] = [I.x + I.w / 2 + (k - (rows[t].length - 1) / 2) * I.gap, y0 + r * dy]; });
      });
    });
    var actifs = cur ? pontsDe(cur.id) : paire ? pontsPaire(paire[0], paire[1]) : [];
    var linked = {}; actifs.forEach(function (p) { linked[p.a] = 1; linked[p.b] = 1; });
    var focus = cur || paire;
    // ponts entre îlots (vue d'ensemble)
    var ponts = PAIRES.map(function (pr) {
      var a = centre(pr[0]), b = centre(pr[1]), on = paire && paire === pr, off = focus && !on;
      return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + (on ? "var(--ink)" : "var(--line)") + '" stroke-width="10" stroke-linecap="round"' + (off ? ' opacity=".4"' : "") + "/>";
    }).join("");
    var badges = PAIRES.map(function (pr) {
      var a = centre(pr[0]), b = centre(pr[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, n = pontsPaire(pr[0], pr[1]).length, on = paire && paire === pr;
      return '<a href="#synapse-b' + pr[0] + pr[1] + '"' + (focus && !on ? ' opacity=".35"' : "") + '><circle cx="' + mx + '" cy="' + my + '" r="17" fill="' + (on ? "var(--ink)" : "var(--surface)") + '" stroke="var(--ink)" stroke-width="2"/>' +
        '<text x="' + mx + '" y="' + (my + 5) + '" text-anchor="middle" font-size="14" font-weight="800" fill="' + (on ? "var(--surface)" : "var(--ink)") + '">' + n + "</text></a>";
    }).join("");
    var ilots = COLS.map(function (m) {
      var I = ILOTS[m], off = paire ? paire.indexOf(m) < 0 : false;
      if (cur) off = !SY.noeuds.some(function (n) { return n.m === m && (linked[n.id] || n.id === cur.id); });
      return '<rect x="' + I.x + '" y="' + I.y + '" width="' + I.w + '" height="' + I.h + '" rx="22" fill="' + SOFT[m] + '" stroke="' + COLC[m] + '" stroke-width="2"' + (off ? ' opacity=".45"' : "") + "/>" +
        '<text x="' + (I.x + I.w / 2) + '" y="' + (I.y + 24) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + COLC[m] + '">' + esc(SY.matieres[m].nom) + "</text>";
    }).join("");
    var fils = actifs.map(function (p) {
      var a = pos[p.a], b = pos[p.b]; if (!a || !b) return "";
      var mx = (a[0] + b[0]) / 2 + (180 - (a[0] + b[0]) / 2) * 0.35, my = (a[1] + b[1]) / 2 + (230 - (a[1] + b[1]) / 2) * 0.35;
      return '<path d="M' + a[0] + "," + a[1] + " Q" + mx + "," + my + " " + b[0] + "," + b[1] + '" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/>';
    }).join("");
    var dots = SY.noeuds.map(function (n, i) {
      var p = pos[n.id], has = pontsDe(n.id).length, isCur = cur && n.id === cur.id, dim = focus && !linked[n.id] && !isCur;
      return '<a href="#synapse-n' + i + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (isCur ? 16 : 13) + '" fill="' + (has ? COLC[n.m] : "var(--surface)") + '" stroke="' + (isCur || linked[n.id] ? "var(--ink)" : has ? "var(--surface)" : COLC[n.m]) + '" stroke-width="' + (isCur || linked[n.id] ? 3 : 2) + '"' + (dim ? ' opacity=".3"' : "") + "/>" +
        '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + (has ? "#fff" : COLC[n.m]) + '"' + (dim ? ' opacity=".4"' : "") + ">" + n.n + "</text></a>";
    }).join("");
    var nb = Object.keys(S.syn).length, panel;
    var boutonsPaires = PAIRES.map(function (pr) {
      var n = pontsPaire(pr[0], pr[1]).length;
      return '<a class="item" href="#synapse-b' + pr[0] + pr[1] + '"><span class="num">' + n + '</span><span class="txt"><span style="color:' + COLC[pr[0]] + '">' + esc(SY.matieres[pr[0]].nom) + '</span> ↔ <span style="color:' + COLC[pr[1]] + '">' + esc(SY.matieres[pr[1]].nom) + "</span><small>" + n + " notion" + (n > 1 ? "s" : "") + " en commun</small></span></a>";
    }).join("");
    if (!cur && !paire) {
      panel = '<div class="card"><h2>Trois îlots, des ponts</h2><p>Chaque îlot est une matière, chaque ligne de points un thème du programme officiel. Les nombres sur les ponts indiquent combien de notions relient deux îlots.</p><p class="small muted">Touche un pont pour voir ses liens, ou un point pour suivre une question. Un point blanc n\'a pas encore de lien. Synapses explorées : <b>' + nb + " / " + SY.ponts.length + "</b></p>" +
        '<div class="bar"><i style="width:' + Math.round(100 * nb / SY.ponts.length) + '%"></i></div></div>' +
        '<div class="theme-h">Les ponts</div><div class="list">' + boutonsPaires + "</div>" +
        '<a class="btn block" style="margin-top:12px" href="#synapse-defi">Défi synapse : retrouve les liens</a>';
    } else if (paire) {
      actifs.forEach(function (p) { S.syn[p.i] = true; }); save();
      panel = '<div class="card"><h2>' + esc(SY.matieres[paire[0]].nom) + " ↔ " + esc(SY.matieres[paire[1]].nom) + '</h2><p class="small muted">' + actifs.length + " notion" + (actifs.length > 1 ? "s" : "") + " en commun entre ces deux îlots.</p></div>" +
        actifs.map(function (p) { return carteLien(p, null); }).join("") + '<a class="btn ghost block" href="#synapse">Voir toute la carte</a>';
    } else {
      actifs.forEach(function (p) { S.syn[p.i] = true; }); save();
      panel = '<div class="card">' + tagM(cur.m) + '<h2 style="margin-top:8px">' + esc(cur.n + " · " + cur.titre) + '</h2><p class="small muted">' + esc(cur.theme) + "</p>" +
        '<p class="small"><b>Notions :</b> ' + cur.notions.map(function (x) { return (cur.hors || []).indexOf(x) >= 0 ? '<s class="muted">' + esc(x) + "</s>" : esc(x); }).join(" · ") + "</p>" +
        ((cur.hors || []).length ? '<p class="small muted">' + (cur.horsEpreuve ? "Cette question n'est pas évaluée à l'écrit 2027." : "Les notions barrées ne sont pas évaluées à l'écrit 2027.") + "</p>" : "") + "<p>" + lienChap(cur) + "</p></div>" +
        (actifs.length ? '<div class="theme-h">' + actifs.length + " lien" + (actifs.length > 1 ? "s" : "") + " vers les autres îlots</div>" : '<p class="muted small">Cette question n\'a pas encore de lien avec les deux autres îlots.</p>') +
        actifs.map(function (p) { return carteLien(p, cur.id); }).join("") + '<a class="btn ghost block" href="#synapse">Voir toute la carte</a>';
    }
    h('<div class="card" style="padding:8px"><svg viewBox="0 0 360 418" width="100%" role="img" aria-label="Carte en trois îlots des liens entre les programmes">' + ponts + ilots + badges + fils + dots + "</svg></div>" + panel);
  }
  function viewDefi() {
    setHeader("Défi synapse", "#synapse");
    var tours = shuffle(SY.ponts).slice(0, 5), k = 0, ok = 0;
    h('<div id="dz"></div>'); var z = document.getElementById("dz");
    function draw() {
      if (k >= tours.length) {
        z.innerHTML = '<div class="card" style="text-align:center"><div class="score">' + ok + "/" + tours.length + '</div><p>Plus tu relies les notions, mieux tu les retiens.</p><div class="row" style="justify-content:center"><button class="btn" id="re">Rejouer</button><a class="btn ghost" href="#synapse">La carte</a></div></div>';
        z.querySelector("#re").onclick = function () { tours = shuffle(SY.ponts).slice(0, 5); k = 0; ok = 0; draw(); };
        return;
      }
      var p = tours[k], flip = Math.random() < 0.5, A = noeud(flip ? p.b : p.a), B = noeud(flip ? p.a : p.b);
      var opts = shuffle([B].concat(shuffle(SY.noeuds.filter(function (n) { return n.m === B.m && n.id !== B.id; })).slice(0, 3)));
      z.innerHTML = '<span class="pill">Lien ' + (k + 1) + " / " + tours.length + "</span>" +
        '<div class="card" style="margin-top:10px">' + tagM(A.m) + '<p class="q-text" style="margin-top:8px">' + esc(A.n + " · " + A.titre) + '</p><p class="small muted">Notion commune : <b>' + esc(p.notion) + "</b></p></div>" +
        '<p><b>À quelle question de ' + esc(SY.matieres[B.m].nom) + " cette notion est-elle reliée ?</b></p>" +
        opts.map(function (o) { return '<button class="opt" data-id="' + o.id + '">' + esc(o.n + " · " + o.titre) + "</button>"; }).join("") + '<div id="af"></div>';
      z.querySelectorAll(".opt").forEach(function (b) {
        b.onclick = function () {
          var good = b.dataset.id === B.id; if (good) ok++;
          S.syn[SY.ponts.indexOf(p)] = true; save();
          z.querySelectorAll(".opt").forEach(function (o) { o.disabled = true; if (o.dataset.id === B.id) o.classList.add("good"); });
          if (!good) b.classList.add("bad");
          z.querySelector("#af").innerHTML = '<div class="fb ' + (good ? "ok" : "ko") + '">' + esc(p.phrase) + '</div><button class="btn block" style="margin-top:10px" id="nx">' + (k + 1 < tours.length ? "Lien suivant" : "Voir mon score") + "</button>";
          z.querySelector("#nx").onclick = function () { k++; draw(); };
        };
      });
    }
    draw();
  }

  /* ---------- Routeur ---------- */
  function route() {
    var p = (location.hash || "#").slice(1).split("-");
    bare(false); notabs(false);
    switch (p[0]) {
      case "": viewSplash(); break;
      case "menu": viewMenu(); break;
      case "premiere": viewChapitres("P"); break;
      case "pchap": viewChap(+p[1], p[2], "P"); break;
      case "versbac": viewVersBac(p[1]); break;
      case "synapse": viewSynapse(p[1]); break;
      case "accueil": viewHome(); break;
      case "chapitres": viewChapitres(); break;
      case "chap": viewChap(+p[1], p[2]); break;
      case "seance": viewSeance(p[1]); break;
      case "exos": viewExos(); break;
      case "exo": viewExo(+p[1]); break;
      case "bac": p[1] ? viewSujet(p[1], p[2] != null && p[2] !== "" ? +p[2] : null) : viewBac(); break;
      case "calculs": viewCalculs(p[1]); break;
      case "methode": viewMethode(); break;
      case "reglages": viewReglages(); break;
      default: viewSplash();
    }
  }
  window.addEventListener("hashchange", route);
  // L'écran de démarrage s'affiche à chaque ouverture de l'appli.
  if (location.hash && location.hash !== "#") { history.replaceState(null, "", location.pathname + location.search); }
  route();

  /* ---------- Hors ligne ---------- */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    try { navigator.serviceWorker.register("sw.js"); } catch (e) {}
  }
})();
