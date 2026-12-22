/* ゴキブリポーカー v1.2.1 — DOM integration for the 3D scene:
   - syncs 3D seat count / player colors with the game view
   - renders the declaration as a speech bubble from the declarer's seat
     (the central sign overlay itself is hidden by visual-sample4.css)
   - renders another player's judge call (本当！/嘘！) as a speech bubble
     from that player's seat while the reveal overlay shows the card
   - draws the pass chain (who -> who -> who) as arrows over the table */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function has(o, k) { try { return typeof o !== 'undefined' && o !== null && o[k] !== undefined; } catch (e) { return false; } }
  function getView() { try { return (typeof view !== 'undefined') ? view : null; } catch (e) { return null; } }
  function getColors() { try { return (typeof PLAYER_COLORS !== 'undefined') ? PLAYER_COLORS : []; } catch (e) { return []; } }

  /* ---------- PS2-style UI textures ----------
     Low-res canvas textures with flat-shaded triangular facets and
     posterized shades, exposed as CSS variables. visual3d.css applies
     them under body.texui; without them the style.css textures remain. */
  try {
    function shadeOf(hex, amt) {
      var n = parseInt(hex.slice(1), 16);
      function cl(v) { return Math.max(0, Math.min(255, v)); }
      var r = cl((n >> 16) + amt), g = cl(((n >> 8) & 255) + amt), b = cl((n & 255) + amt);
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }
    function facetTex(size, cells, base, vary, planks) {
      var c = document.createElement('canvas'); c.width = c.height = size;
      var x = c.getContext('2d');
      var step = size / cells, pts = [];
      for (var gy = 0; gy <= cells; gy++) { pts[gy] = []; for (var gx = 0; gx <= cells; gx++) {
        var jx = (gx === 0 || gx === cells) ? 0 : (Math.random() - .5) * step * .9;
        var jy = (gy === 0 || gy === cells) ? 0 : (Math.random() - .5) * step * .9;
        pts[gy][gx] = [gx * step + jx, gy * step + jy];
      } }
      function tri(a, b, d, s) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(d[0], d[1]); x.closePath(); x.fillStyle = s; x.fill(); }
      function faceShade(plank) {
        var amt = plank + Math.round((Math.random() - .5) * 2 * vary / 6) * 6; /* posterized steps */
        return shadeOf(base, amt);
      }
      for (var cy = 0; cy < cells; cy++) for (var cx = 0; cx < cells; cx++) {
        var p00 = pts[cy][cx], p10 = pts[cy][cx + 1], p01 = pts[cy + 1][cx], p11 = pts[cy + 1][cx + 1];
        var plank = planks ? (cy % 2 ? -7 : 5) : 0;
        if (Math.random() < .5) { tri(p00, p10, p11, faceShade(plank)); tri(p00, p11, p01, faceShade(plank)); }
        else { tri(p00, p10, p01, faceShade(plank)); tri(p10, p11, p01, faceShade(plank)); }
      }
      if (planks) { /* dark seams between planks */
        x.fillStyle = 'rgba(12,6,1,0.55)';
        for (var py = 1; py < cells; py += 2) x.fillRect(0, py * step - 1, size, 2);
      }
      return 'url("' + c.toDataURL('image/png') + '")';
    }
    var rootStyle = document.documentElement.style;
    rootStyle.setProperty('--tex-paper', facetTex(128, 5, '#d8c28e', 16, false));
    rootStyle.setProperty('--tex-wood', facetTex(128, 5, '#7c5126', 14, true));
    rootStyle.setProperty('--tex-dark', facetTex(128, 5, '#33241a', 10, false));
    document.body.classList.add('texui');
  } catch (e) { /* keep style.css textures */ }

  /* ---------- seat sync ---------- */
  var DEFAULT_SEATS = ['#e4572e', '#2e86e4', '#3fae4a', '#d9a41c'];
  var seatSig = '';
  function syncSeats() {
    if (!window.GP3D) return;
    var v = getView(), colors = getColors();
    var sig, list;
    if (v && v.players && $('screen-game').classList.contains('active')) {
      list = v.players.filter(function (p) { return p.id !== v.myId; }).map(function (p) {
        var idx = v.players.findIndex(function (x) { return x.id === p.id; });
        return colors[Math.max(0, idx) % colors.length] || '#888888';
      });
      if (!list.length) list = DEFAULT_SEATS;
      sig = 'game:' + list.join(',');
    } else {
      list = DEFAULT_SEATS;
      sig = 'default';
    }
    if (sig !== seatSig) { seatSig = sig; window.GP3D.setSeats(list); }
  }
  setInterval(syncSeats, 400);

  /* ---------- speech bubble for declarations ---------- */
  var screen = $('screen-game');
  var bubble = document.createElement('div');
  bubble.id = 'decl-bubble';
  bubble.className = 'hidden';
  bubble.innerHTML = '<span id="decl-bubble-text"></span>';
  screen.appendChild(bubble);
  var bubbleTimer = null;

  function relRect(el) {
    var sr = screen.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { left: r.left - sr.left, top: r.top - sr.top, width: r.width, height: r.height,
             cx: r.left - sr.left + r.width / 2, bottom: r.bottom - sr.top };
  }
  function showBubble() {
    var v = getView();
    var text = $('decl-big').textContent;
    if (!text) return;
    $('decl-bubble-text').textContent = text;
    bubble.classList.remove('hidden', 'from-me', 'pop');
    void bubble.offsetWidth;
    var bw = bubble.offsetWidth;
    var sw = screen.clientWidth;
    var x, y, fromMe = false;
    var fromId = v && v.current ? v.current.from : null;
    if (v && fromId && fromId !== v.myId) {
      var others = v.players.filter(function (p) { return p.id !== v.myId; });
      var idx = others.findIndex(function (p) { return p.id === fromId; });
      var chip = $('others-row').children[idx];
      if (chip) {
        var cr = relRect(chip);
        x = cr.cx; y = cr.bottom + 10;
      }
    }
    if (x === undefined) { /* declarer is me (or unknown): bubble over my side of the table */
      fromMe = true;
      var fc = relRect($('flow-card'));
      x = fc.cx; y = fc.bottom + 16;
    }
    bubble.classList.toggle('from-me', fromMe);
    bubble.style.left = Math.max(bw / 2 + 4, Math.min(sw - bw / 2 - 4, x)) + 'px';
    bubble.style.top = y + 'px';
    bubble.classList.add('pop');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, 1400);
  }
  function hideBubble() { bubble.classList.add('hidden'); }
  new MutationObserver(function () {
    if (!$('decl-overlay').classList.contains('hidden')) showBubble(); else hideBubble();
  }).observe($('decl-overlay'), { attributes: true, attributeFilter: ['class'] });

  /* ---------- judge call bubble (other players only) ----------
     When someone else judges, their call is the speech: show 本当！/嘘！
     from their seat and quieten the central result word so the two do
     not shout over each other. My own judge keeps the central display. */
  var judgeBubble = document.createElement('div');
  judgeBubble.id = 'judge-bubble';
  judgeBubble.className = 'hidden';
  judgeBubble.innerHTML = '<span id="judge-bubble-text"></span>';
  screen.appendChild(judgeBubble);
  var judgeBubbleTimer = null;
  function hideJudgeBubble() {
    judgeBubble.classList.add('hidden');
    /* NOTE: the with-call flag lives on body, not on #reveal-overlay:
       the observer below watches #reveal-overlay's class, so touching
       that same class list from the callback would re-fire the observer
       and spin the main thread in a mutation loop. */
    document.body.classList.remove('with-call');
  }
  function showJudgeBubble() {
    var v = getView();
    var lr = v && v.lastReveal;
    if (!lr || lr.timedOut || !lr.to || lr.to === v.myId || typeof lr.correct !== 'boolean') return;
    var others = v.players.filter(function (p) { return p.id !== v.myId; });
    var idx = others.findIndex(function (p) { return p.id === lr.to; });
    var chip = $('others-row').children[idx];
    if (!chip) return;
    var isTrue = lr.card === lr.declared;
    var callTrue = lr.correct === isTrue; /* judge() sets correct = (isTrue === claimTrue) */
    $('judge-bubble-text').textContent = callTrue ? '本当！' : '嘘！';
    hideBubble(); /* the declaration moment is over; the call speaks now */
    judgeBubble.classList.remove('hidden', 'pop');
    void judgeBubble.offsetWidth;
    var bw = judgeBubble.offsetWidth;
    var sw = screen.clientWidth;
    var cr = relRect(chip);
    judgeBubble.style.left = Math.max(bw / 2 + 4, Math.min(sw - bw / 2 - 4, cr.cx)) + 'px';
    judgeBubble.style.top = (cr.bottom + 10) + 'px';
    judgeBubble.classList.add('pop');
    document.body.classList.add('with-call');
    clearTimeout(judgeBubbleTimer);
    judgeBubbleTimer = setTimeout(hideJudgeBubble, 1700);
  }
  new MutationObserver(function () {
    if (!$('reveal-overlay').classList.contains('hidden')) showJudgeBubble(); else hideJudgeBubble();
  }).observe($('reveal-overlay'), { attributes: true, attributeFilter: ['class'] });

  /* ---------- pass-chain arrows over the table ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.id = 'chain-svg';
  var defs = document.createElementNS(NS, 'defs');
  defs.innerHTML =
    '<marker id="ch-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e8c877"/></marker>' +
    '<marker id="ch-arrow-old" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#b9a888"/></marker>';
  svg.appendChild(defs);
  var layer = document.createElementNS(NS, 'g');
  svg.appendChild(layer);
  screen.appendChild(svg);

  function seatPoint(id) {
    var v = getView();
    if (!v) return null;
    if (id === v.myId) {
      var fc = relRect($('flow-card'));
      return { x: fc.cx, y: fc.bottom + 26 };
    }
    var others = v.players.filter(function (p) { return p.id !== v.myId; });
    var idx = others.findIndex(function (p) { return p.id === id; });
    var chip = $('others-row').children[idx];
    if (!chip) return null;
    var cr = relRect(chip);
    return { x: cr.cx, y: cr.bottom - 2 };
  }
  var chainSig = '';
  function drawChain() {
    var v = getView();
    var ids = [];
    if (v && v.current && (v.gamePhase === 'decide' || v.gamePhase === 'play')) {
      ids = (v.current.actors || []).concat([v.current.to]);
    }
    var sig = ids.join('>') + '|' + screen.clientWidth + 'x' + screen.clientHeight;
    if (sig === chainSig) return;
    chainSig = sig;
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    if (ids.length < 2) return;
    svg.setAttribute('viewBox', '0 0 ' + screen.clientWidth + ' ' + screen.clientHeight);
    var fc = relRect($('flow-card'));
    var center = { x: fc.cx, y: fc.top + fc.height / 2 };
    var pts = ids.map(seatPoint);
    if (pts.some(function (p) { return !p; })) return;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], last = i === pts.length - 2;
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var cxp = mx + (center.x - mx) * 0.45, cyp = my + (center.y - my) * 0.45;
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M' + a.x + ',' + a.y + ' Q' + cxp + ',' + cyp + ' ' + b.x + ',' + b.y);
      path.setAttribute('class', last ? 'ch-seg ch-last' : 'ch-seg ch-old');
      path.setAttribute('marker-end', last ? 'url(#ch-arrow)' : 'url(#ch-arrow-old)');
      layer.appendChild(path);
      /* order badge at the quadratic midpoint */
      var qx = 0.25 * a.x + 0.5 * cxp + 0.25 * b.x;
      var qy = 0.25 * a.y + 0.5 * cyp + 0.25 * b.y;
      var circ = document.createElementNS(NS, 'circle');
      circ.setAttribute('cx', qx); circ.setAttribute('cy', qy); circ.setAttribute('r', 8);
      circ.setAttribute('class', last ? 'ch-badge ch-last' : 'ch-badge ch-old');
      layer.appendChild(circ);
      var tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', qx); tx.setAttribute('y', qy + 3.5);
      tx.setAttribute('class', 'ch-num');
      tx.textContent = String(i + 1);
      layer.appendChild(tx);
    }
    pts.forEach(function (p, i) {
      var dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); dot.setAttribute('r', i === pts.length - 1 ? 4.5 : 3.2);
      dot.setAttribute('class', 'ch-dot');
      layer.appendChild(dot);
    });
  }
  setInterval(drawChain, 300);
  window.addEventListener('resize', function () { chainSig = ''; drawChain(); });
})();
