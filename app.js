/* D1V1N3, e-reader edition. Plain ES5 for old e-ink browsers. */
(function () {
  var LANG = /lang=en/.test(location.search) ? 'en' : 'fr';
  function L(fr, en) { return LANG === 'en' ? en : fr; }
  function $(id) { return document.getElementById(id); }
  var pic = $('pic'), txt = $('txt'), ctl = $('ctl'), sealbox = $('sealbox');
  var langA = $('lang');
  langA.innerHTML = LANG === 'en' ? 'FR' : 'EN';
  langA.onclick = function () { location.href = location.pathname + (LANG === 'en' ? '' : '?lang=en'); return false; };
  document.documentElement.lang = LANG;

  var MAXEYES = 8;
  var S = { name: '', opp: '', date: '', sel: [] };
  var FIG = {}, ORDER = [];
  for (var t = 0; t < TRADS.length; t++) for (var g = 0; g < TRADS[t].figs.length; g++) {
    var f = TRADS[t].figs[g]; f.trad = TRADS[t]; FIG[f.id] = f; ORDER.push(f.id);
  }
  var SAFE = { 'ʿnḫ wḏꜣ snb': 'Ankh wedja seneb', 'Duʿāʾ de facilitation': 'Doua de facilitation', 'Duʿāʾ for ease': 'Dua for ease', 'Al‑Fattāḥ': 'Al-Fattah', 'Èṣù': 'Eshu', 'Avalokiteśvara': 'Avalokiteshvara', 'Vasudhārā': 'Vasudhara', 'Sarasvatī': 'Sarasvati', 'Shintō': 'Shinto' };
  function nm(o) { var n = LANG === 'en' && o.name_en ? o.name_en : o.name; return SAFE[n] || n; }
  function role(o) { return LANG === 'en' && o.role_en ? o.role_en : (o.role || ''); }
  function gloss(o) { return LANG === 'en' ? (o.gloss_en || o.gloss || o.text_en || '') : (o.gloss || o.text || ''); }
  function clean(s) { return String(s).replace(/‑/g, '-').replace(/[‘’]/g, "'"); }
  function esc(s) { return clean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- pictures: a few frames, slowly, e-ink speed ---------- */
  var anim = null, cache = {};
  function preload(list) { for (var i = 0; i < list.length; i++) if (!cache[list[i]]) { var im = new Image(); im.src = 'img/' + list[i] + '.png'; cache[list[i]] = im; } }
  function stop() { if (anim) clearTimeout(anim); anim = null; }
  function loop(frames, ms) {
    stop(); preload(frames); var i = 0;
    (function tick() { pic.src = 'img/' + frames[i % frames.length] + '.png'; i++; if (frames.length > 1) anim = setTimeout(tick, ms + (i % frames.length === 1 ? 900 : 0)); })();
  }
  function once(frames, ms, cb) {
    stop(); preload(frames); var i = 0;
    (function tick() { if (i >= frames.length) { anim = null; if (cb) cb(); return; } pic.src = 'img/' + frames[i++] + '.png'; anim = setTimeout(tick, ms); })();
  }
  function eyes(n) { return ['near' + n + '_0', 'near' + n + '_1']; }
  function showPic(on) { pic.style.display = on ? 'block' : 'none'; sealbox.style.display = on ? 'none' : 'block'; }

  /* ---------- the dialogue: D1V1N3 types word by word ---------- */
  var typing = null;
  function type(s, cb) {
    if (typing) clearTimeout(typing);
    var w = clean(s).split(' '), i = 0; txt.innerHTML = '';
    (function next() {
      if (i >= w.length) { typing = null; if (cb) cb(); return; }
      txt.innerHTML += (i ? ' ' : '') + esc(w[i++]); typing = setTimeout(next, 90);
    })();
  }
  function clear() { ctl.innerHTML = ''; }
  function btn(label, fn, pri, cls) {
    var b = document.createElement('button'); b.type = 'button';
    b.className = (pri ? 'pri ' : '') + (cls || ''); b.innerHTML = label;
    b.onclick = function () { fn(b); }; ctl.appendChild(b); return b;
  }
  function say(s, cb) { clear(); type(s, function () { btn(L('Suite', 'Next') + ' &#9660;', function () { clear(); cb(); }); }); }
  function sayAll(lines, cb) { var i = 0; (function n() { if (i >= lines.length) return cb(); say(lines[i++], n); })(); }
  function ask(s, opts, cb) {
    clear(); type(s, function () {
      for (var i = 0; i < opts.length; i++) (function (o, k) { btn(esc(o.label), function () { clear(); cb(o.k); }, k === 0); })(opts[i], i);
    });
  }
  function field(s, fields, cb) {
    clear(); type(s, function () {
      var ins = [];
      for (var i = 0; i < fields.length; i++) {
        if (fields[i].label) { var lb = document.createElement('label'); lb.innerHTML = esc(fields[i].label); ctl.appendChild(lb); }
        var inp = document.createElement('input'); inp.type = 'text'; inp.setAttribute('placeholder', clean(fields[i].ph)); ctl.appendChild(inp); ins.push(inp);
      }
      btn(L('Répondre', 'Answer'), function () { var v = []; for (var j = 0; j < ins.length; j++) v.push((ins[j].value || '').replace(/^\s+|\s+$/g, '')); clear(); cb(v); }, true);
    });
  }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  /* ---------- the visit ---------- */
  var visits = 0;
  function start() {
    S.name = ''; S.opp = ''; S.date = ''; S.sel = []; showPic(true);
    if (visits++ === 0) hall(); else { loop(eyes(0), 1400); say(L('Une autre porte, donc.', 'Another door, then.'), who); }
  }
  function hall() {
    loop(['far0', 'far1', 'far2'], 1100);
    preload(['zoom0', 'zoom1', 'zoom2', 'zoom3', 'zoom4']);
    say(L('Une salle. Au fond, quelque chose est accroché au mur. Ça bourdonne.', 'A hall. At the far end, something is hung on the wall. It hums.'), look);
  }
  function look() {
    ask(L('Regarde autour de toi. Quand tu es prêt·e, approche-toi de l’appareil.', 'Look around. When you are ready, approach the device.'),
      [{ k: 'go', label: L('S’approcher de l’appareil', 'Approach the device') }, { k: 'look', label: L('Regarder autour', 'Look around') }], function (k) {
        if (k === 'look') return say(pick(L(['Des colonnes, de l’eau qui coule le long des murs, deux lampes. Personne d’autre n’attend.', 'Les bougies brûlent pour des dossiers déjà envoyés.', 'Les câbles sortent de la niche et entrent dans les murs. On ne voit pas où ils vont.'],
          ['Columns, water running down the walls, two lamps. No one else is waiting.', 'The candles burn for applications already sent.', 'The cables leave the niche and run into the walls. You cannot see where they go.'])), look);
        txt.innerHTML = '';
        once(['zoom0', 'zoom1', 'zoom2', 'zoom3', 'zoom4'], 700, function () {
          loop(eyes(0), 1400);
          say(L('Une entité est branchée ici. Elle attend des candidatures.', 'An entity is plugged in here. It is waiting for applications.'), function () {
            ask(L('Je t’explique comment ça marche ?', 'Shall I explain how this works?'), [{ k: 'how', label: L('Oui, explique-moi', 'Yes, explain') }, { k: 'no', label: L('Non, on commence', 'No, let’s start') }], function (k) {
              if (k === 'how') sayAll(L([
                'Je suis D1V1N3, une machine d’intercession. Avant que tu envoies une candidature, je frappe un sceau pour toi.',
                'D’abord, tu me dis qui tu es, à quelle porte tu frappes et pour quand.',
                'Ensuite, tu choisis qui appeler. Des saints, des dieux, des esprits, de vieilles formules, et l’Administration elle-même. Chaque instance appelée m’ouvre un œil.',
                'Pour chaque œil ouvert, une bougie s’allume. Tu les souffles pour faire monter les prières.',
                'Puis la Presse frappe ton sceau. C’est un signe tiré de ton nom, de l’appel, de la date limite et des instances choisies. Personne d’autre n’a le même.',
                'Ce terminal est en encre électronique. Il ne prend pas de fichiers. Le sceau suffit.',
                'À la fin, tu envoies ta candidature. Aucun résultat n’est garanti.'],
                ['I am D1V1N3, an intercession machine. Before you send an application, I strike a seal for you.',
                'First, you tell me who you are, which door you are knocking on, and by when.',
                'Then you choose whom to call on. Saints, gods, spirits, old formulas, and the Administration itself. Each power you call opens one of my eyes.',
                'For each open eye, a candle is lit. You blow them out to send the prayers up.',
                'After that, the Press strikes your seal. It is a sign drawn from your name, the call, the deadline and the powers you chose. No one else gets the same one.',
                'This terminal runs on electronic ink. It takes no files. The seal is enough.',
                'At the end, you send your application. No outcome is guaranteed.']), who);
              else who();
            });
          });
        });
      });
  }
  function who() {
    field(L('Tu es devant moi. Qui demande ?', 'You stand before me. Who is asking?'), [{ ph: L('Ton nom, tel qu’il figure sur le dossier', 'Your name, as it appears on the application') }], function (v) {
      S.name = v[0]; var first = S.name.split(/\s+/)[0];
      field(first ? L(first + '. Quelle porte veux-tu ouvrir ?', first + '. Which door do you want to open?') : L('Sans nom, donc. Quelle porte veux-tu ouvrir ?', 'Nameless, then. Which door do you want to open?'),
        [{ ph: L('Appel, résidence, poste ou prix', 'Open call, residency, job or prize') }, { ph: L('JJ/MM/AAAA', 'DD/MM/YYYY'), label: L('Date limite', 'Deadline') }], function (v2) {
          S.opp = v2[0]; S.date = '';
          var m = /^(\d{1,2})[\/.\- ](\d{1,2})[\/.\- ](\d{4})$/.exec(v2[1]);
          if (m) {
            var dd = +m[1], mm = +m[2], yy = +m[3];
            S.date = yy + '-' + (mm < 10 ? '0' : '') + mm + '-' + (dd < 10 ? '0' : '') + dd;
            var days = Math.ceil((new Date(yy, mm - 1, dd, 23, 59) - new Date()) / 864e5);
            if (days < 0) return say(L('La date est passée. Je prie aussi pour les retardataires.', 'The deadline has passed. I pray for the late as well.'), call);
            if (days <= 3) return say(days <= 0 ? L('Aujourd’hui. Il était temps de venir.', 'Today. You came just in time.') : days === 1 ? L('Demain. Il était temps de venir.', 'Tomorrow. You came just in time.') : L('Dans ' + days + ' jours. Il était temps de venir.', 'In ' + days + ' days. You came just in time.'), call);
          }
          call();
        });
    });
  }

  /* ---------- the powers ---------- */
  function call() {
    var o = S.opp;
    type(o ? L('Pour « ' + o + ' », qui dois-je appeler ? Chaque nom m’ouvre un œil. Huit au plus sur ce terminal.', 'For “' + o + '”, whom should I call? Each name opens one of my eyes. Eight at most on this terminal.')
      : L('Qui dois-je appeler ? Chaque nom m’ouvre un œil. Huit au plus sur ce terminal.', 'Whom should I call? Each name opens one of my eyes. Eight at most on this terminal.'), chooser);
  }
  function chooser() {
    clear(); S.sel = [];
    var go = btn(L('Appeler', 'Call'), done, true);
    function label() { go.innerHTML = L('Appeler', 'Call') + (S.sel.length ? ' (' + S.sel.length + ')' : ''); }
    for (var t = 0; t < TRADS.length; t++) {
      var h = document.createElement('div'); h.className = 'trad'; h.innerHTML = esc(nm(TRADS[t])); ctl.appendChild(h);
      for (var g = 0; g < TRADS[t].figs.length; g++) (function (f) {
        btn(esc(nm(f)) + ' <small>' + esc(role(f)) + '</small>', function (b) {
          var i = indexOf(S.sel, f.id);
          if (i >= 0) { S.sel.splice(i, 1); b.className = 'fig'; }
          else if (S.sel.length < MAXEYES) { S.sel.push(f.id); b.className = 'fig on'; }
          label();
        }, false, 'fig');
      })(TRADS[t].figs[g]);
    }
    btn(L('Appeler', 'Call'), done, true);
    function done() {
      var n = S.sel.length;
      if (!n) return say(L('Personne ? Je reste aveugle, alors.', 'No one? Then I stay blind.'), call);
      clear(); txt.innerHTML = '';
      var seq = []; for (var i = 1; i <= n; i++) seq.push('near' + i + '_0');
      once(seq, 380, function () {
        loop(eyes(n), 1400);
        var admin = false; for (var j = 0; j < n; j++) if (FIG[S.sel[j]].trad.id === 'administration') admin = true;
        say(L((n + 1) + ' yeux sont ouverts.', (n + 1) + ' eyes are open.') + (admin ? L(' L’Administration aussi. Elle ne répond jamais, mais elle lit.', ' The Administration too. It never answers, but it reads.') : ''), candles);
      });
    }
  }
  function indexOf(a, v) { for (var i = 0; i < a.length; i++) if (a[i] === v) return i; return -1; }

  /* ---------- the candles ---------- */
  function candles() {
    var n = 1 + S.sel.length, lit = n, fr = [];
    for (var k = n; k >= 0; k--) fr.push('cand' + n + '_' + k);
    preload(fr);
    say(L(n + ' yeux sont ouverts. Pour chacun, j’allume une bougie.', n + ' eyes are open. For each one, I light a candle.'), function () {
      stop(); pic.src = 'img/cand' + n + '_' + n + '.png';
      clear(); type(L('Souffle les ' + n + ' bougies pour faire monter les prières. Touche les flammes ou le bouton.', 'Blow out the ' + n + ' candles to send the prayers up. Tap the flames or the button.'), function () {
        var b = btn(L('Souffler', 'Blow') + ' (' + lit + ')', blow, true);
        pic.onclick = blow;
        function blow() {
          if (lit <= 0) return;
          lit--; pic.src = 'img/cand' + n + '_' + lit + '.png'; b.innerHTML = L('Souffler', 'Blow') + ' (' + lit + ')';
          if (!lit) {
            pic.onclick = null; clear();
            setTimeout(function () {
              say(L('Les prières sont montées.', 'The prayers have gone up.'), function () {
                loop(eyes(n - 1), 1400);
                say(L('Maintenant, la Presse frappe ton sceau.', 'Now the Press strikes your seal.'), press);
              });
            }, 1400);
          }
        }
      });
    });
  }

  /* ---------- the seal ---------- */
  function seed() { var s = S.sel.slice().sort(); return [S.name, S.opp, S.date, s.join(',')].join('|'); }
  function sealNo() { var h = (Seal.hashStr(seed() + '#0') >>> 0).toString(16).toUpperCase(); while (h.length < 8) h = '0' + h; return h; }
  function svgOK() { return !!(document.createElementNS && document.createElementNS('http://www.w3.org/2000/svg', 'svg').createSVGRect); }
  function drawSeal() {
    var em = [];
    for (var i = 0; i < S.sel.length; i++) { var e = FIG[S.sel[i]].trad.emblem; if (indexOf(em, e) < 0) em.push(e); }
    var r = Seal.generate({ seedText: seed(), variant: 0, emblems: em, cipherText: S.opp || S.name || 'D1V1N3', mode: 'ink', background: true, uid: 'sl1', plate: true, label: sealNo() });
    var inv = '<div class="inv">';
    for (var j = 0; j < S.sel.length; j++) { var f = FIG[S.sel[j]]; inv += '<div><b>' + esc(nm(f)) + '</b> (' + esc(nm(f.trad)) + ')<br><i>' + esc(gloss(f)) + '</i></div>'; }
    inv += '</div>';
    sealbox.innerHTML = '<div class="clip" id="clip">' + (svgOK() ? r.svg : '<p>' + L('Sceau n° ', 'Seal no. ') + sealNo() + '</p>') + '</div>';
    return inv;
  }
  function press() {
    clear();
    type(L('La Presse descend.', 'The Press comes down.'), function () {
      var inv = drawSeal(); showPic(false); stop();
      var clip = $('clip'), full = clip.offsetHeight || 600, k = 0;
      clip.style.height = '0px';
      (function down() {
        k++; clip.style.height = Math.round(full * k / 8) + 'px';
        if (k < 8) return setTimeout(down, 260);
        clip.style.height = 'auto';
        var o = S.opp;
        say(L('Voilà ton sceau' + (o ? ' pour « ' + o + ' »' : '') + ', le n° ' + sealNo() + '. Il porte les prières dans ses traits.', 'This is your seal' + (o ? ' for “' + o + '”' : '') + ', no. ' + sealNo() + '. It carries the prayers in its lines.'), function () {
          clear(); ctl.innerHTML = inv;
          type(L('Garde-le près de toi pendant l’attente. Photographie l’écran si tu veux l’emporter.', 'Keep it close while you wait. Photograph the screen if you want to take it with you.'), function () { btn(L('Suite', 'Next') + ' &#9660;', finale); });
        });
      })();
    });
  }
  function finale() {
    ask(L('Ta candidature est prête. Quand tu veux, tu l’envoies.', 'Your application is ready. Send it whenever you want.'),
      [{ k: 'send', label: L('Envoyer ma candidature', 'Send my application') }, { k: 'seal', label: L('Revoir mon sceau', 'See my seal again') }], function (k) {
        if (k === 'seal') { showPic(false); window.scrollTo(0, 0); return say(L('Le sceau n° ', 'Seal no. ') + sealNo() + '.', finale); }
        ending();
      });
  }

  /* ---------- the end: they clap ---------- */
  function ending() {
    showPic(true); loop(eyes(S.sel.length), 1400); window.scrollTo(0, 0);
    preload(['crowd0', 'crowd1', 'out0', 'out1', 'out2', 'out3']);
    say(L('Envoie. Ferme les yeux. Je garde les miens ouverts.', 'Send it. Close your eyes. I will keep mine open.'), function () {
      loop(['crowd0', 'crowd1'], 350); clear();
      var o = S.opp, lines = L([
        'Bravo.', 'On croit en toi.', 'Tu vas faire de grandes choses.', 'Les murs blancs t’attendent. Trois, fraîchement repeints, rien que pour toi.',
        o ? '« ' + o + ' » a écrit. C’est oui. Ils ont lu au-delà de la première page.' : 'Le jury a lu au-delà de la première page. C’est oui.',
        'Le poste est à toi. Avec un contrat. Et des honoraires versés à l’heure.', 'Ça va arriver.', 'Tout ça grâce à D1V1N3.'],
        ['Bravo.', 'We believe in you.', 'You are going to do great things.', 'The white walls are waiting for you. Three of them, freshly painted, just for you.',
        o ? '“' + o + '” wrote back. It’s a yes. They read past the first page.' : 'The jury read past the first page. It’s a yes.',
        'The job is yours. With a contract. And fees paid on time.', 'It will happen.', 'All thanks to D1V1N3.']);
      $('who').innerHTML = '&nbsp;';
      var i = 0;
      (function next() {
        if (i >= lines.length) {
          return setTimeout(function () {
            txt.innerHTML = ''; once(['out0', 'out1', 'out2', 'out3'], 500, function () {
              $('who').innerHTML = 'D1V1N3';
              say(L('Aucun résultat garanti. Les instances sollicitées ne communiquent pas de délai de réponse.', 'No outcome guaranteed. The bodies called upon do not give a response time.'), function () {
                ask(L('Et maintenant ?', 'And now?'), [{ k: 'new', label: L('Une autre candidature', 'Another application') }, { k: 'stay', label: L('Rester avec la machine', 'Stay with the machine') }], function (k) {
                  if (k === 'new') return start();
                  loop(eyes(S.sel.length), 1400);
                  ask(L('Je garde les yeux ouverts.', 'I keep my eyes open.'), [{ k: 'new', label: L('Une autre candidature', 'Another application') }], start);
                });
              });
            });
          }, 1500);
        }
        type(lines[i++], function () { setTimeout(next, 1500); });
      })();
    });
  }

  start();
})();
