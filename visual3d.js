/* ゴキブリポーカー v1.2.6 — DOM integration for the 3D scene:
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
      if (!list.length) list = DEFAULT_SEATS.slice(0, 2);
      sig = 'game:' + list.join(',');
    } else {
      list = DEFAULT_SEATS.slice(0, 2);
      sig = 'default';
    }
    if (sig !== seatSig) { seatSig = sig; window.GP3D.setSeats(list); }
  }
  setInterval(syncSeats, 400);

  var screen = $('screen-game');
  function relRect(el) {
    var sr = screen.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { left: r.left - sr.left, top: r.top - sr.top, width: r.width, height: r.height,
             cx: r.left - sr.left + r.width / 2, bottom: r.bottom - sr.top };
  }

  /* ---------- seat anchors ----------
     Screen positions of the 3D figures' heads, mirroring scene3d's
     SEAT_ANGLES. Bubbles and chain arrows anchor here (and to the
     player's plate above) instead of floating free. */
  var SEAT_ANGLES = { 1: [0], 2: [-38, 38], 3: [-52, 0, 52], 4: [-62, -21, 21, 62], 5: [-72, -36, 0, 36, 72] };
  function othersOf(v) { return v.players.filter(function (p) { return p.id !== v.myId; }); }
  function headAnchor(idx, count) {
    /* prefer the real projected head position from the 3D scene (the
       camera moved closer in v1.2.6, so fixed fractions no longer fit) */
    if (window.GP3D && window.GP3D.headPoints) {
      var pts = window.GP3D.headPoints();
      if (pts && pts[idx]) return { x: pts[idx].x * screen.clientWidth, y: pts[idx].y * screen.clientHeight };
    }
    var angles = SEAT_ANGLES[Math.max(1, Math.min(5, count))] || SEAT_ANGLES[3];
    var a = (angles[idx] || 0) * Math.PI / 180;
    return { x: screen.clientWidth * (0.5 + Math.sin(a) * 0.30), y: screen.clientHeight * 0.315 };
  }
  function myAnchor() {
    var mh = $('my-hand');
    if (mh) { var r = relRect(mh); return { x: r.left + r.width / 2, y: r.top }; }
    return { x: screen.clientWidth / 2, y: screen.clientHeight * 0.62 };
  }
  /* place a bubble so it reads as spoken by the figure: horizontally
     on the figure's head, just below the chin, with the tail pointing
     up at the head */
  function placeAtHead(bubble, idx, count) {
    var anchor = headAnchor(idx, count);
    var bw = bubble.offsetWidth;
    var sw = screen.clientWidth;
    bubble.style.left = Math.max(bw / 2 + 4, Math.min(sw - bw / 2 - 4, anchor.x)) + 'px';
    bubble.style.top = (anchor.y + screen.clientHeight * 0.05 + 4) + 'px';
  }
  /* place a bubble above my hand (my seat is the near side), tail down */
  function placeAboveHand(bubble) {
    var anchor = myAnchor();
    var bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    var sw = screen.clientWidth;
    bubble.style.left = Math.max(bw / 2 + 4, Math.min(sw - bw / 2 - 4, anchor.x)) + 'px';
    bubble.style.top = Math.max(2, anchor.y - bh - 8) + 'px';
  }

  /* ---------- speech bubble for declarations ---------- */
  var bubble = document.createElement('div');
  bubble.id = 'decl-bubble';
  bubble.className = 'hidden tail-up';
  bubble.innerHTML = '<span id="decl-bubble-text"></span>';
  screen.appendChild(bubble);
  var bubbleTimer = null;

  function showBubble() {
    var v = getView();
    var text = $('decl-big').textContent;
    if (!text) return;
    $('decl-bubble-text').textContent = text;
    bubble.classList.remove('hidden', 'pop', 'tail-up', 'tail-down');
    void bubble.offsetWidth;
    var fromId = v && v.current ? v.current.from : null;
    if (v && fromId && fromId !== v.myId) {
      var others = othersOf(v);
      var idx = others.findIndex(function (p) { return p.id === fromId; });
      if (idx < 0) return;
      bubble.classList.add('tail-up');
      placeAtHead(bubble, idx, others.length);
    } else {
      /* declarer is me: bubble rises from my side of the table */
      bubble.classList.add('tail-down');
      placeAboveHand(bubble);
    }
    bubble.classList.add('pop');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, 1400);
  }
  function hideBubble() { bubble.classList.add('hidden'); }
  var declWasVisible = false;
  new MutationObserver(function () {
    var vis = !$('decl-overlay').classList.contains('hidden');
    if (vis === declWasVisible) return; /* transitions only (see judge bubble) */
    declWasVisible = vis;
    if (vis) showBubble(); else hideBubble();
  }).observe($('decl-overlay'), { attributes: true, attributeFilter: ['class'] });

  /* ---------- judge call bubble (other players only) ----------
     When someone else judges, their call is the speech: show 本当！/嘘！
     from their seat and quieten the central result word so the two do
     not shout over each other. My own judge keeps the central display. */
  var judgeBubble = document.createElement('div');
  judgeBubble.id = 'judge-bubble';
  judgeBubble.className = 'hidden tail-up';
  judgeBubble.innerHTML = '<span id="judge-bubble-text"></span>';
  screen.appendChild(judgeBubble);
  var judgeBubbleTimer = null;
  var judgeShownSig = null;    /* signature of the reveal now being shown */
  var judgeWasVisible = false; /* overlay visibility at the last observer call */
  function hideJudgeBubble() {
    judgeShownSig = null;
    clearTimeout(judgeBubbleTimer);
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
    /* Flicker fix (v1.2.5): during a reveal, renderGame rewrites the
       overlay's class attribute on every host broadcast (~500ms), so
       this observer kept re-firing and showJudgeBubble restarted the
       pop animation each time — the bubble pulsed for the whole reveal.
       Showing is now idempotent per reveal: the same reveal never
       re-pops, and the bubble stays up until the reveal ends. */
    var sig = [lr.card, lr.declared, lr.to, lr.placedTo, lr.correct].join('|');
    if (sig === judgeShownSig && !judgeBubble.classList.contains('hidden')) return;
    judgeShownSig = sig;
    var others = othersOf(v);
    var idx = others.findIndex(function (p) { return p.id === lr.to; });
    if (idx < 0) { judgeShownSig = null; return; }
    var isTrue = lr.card === lr.declared;
    var callTrue = lr.correct === isTrue; /* judge() sets correct = (isTrue === claimTrue) */
    $('judge-bubble-text').textContent = callTrue ? '本当！' : '嘘！';
    hideBubble(); /* the declaration moment is over; the call speaks now */
    judgeBubble.classList.remove('hidden', 'pop');
    void judgeBubble.offsetWidth;
    placeAtHead(judgeBubble, idx, others.length);
    judgeBubble.classList.add('pop');
    document.body.classList.add('with-call');
    /* stay for the whole reveal (3s); hiding is driven by the overlay
       observer below — this timer is only a safety net */
    clearTimeout(judgeBubbleTimer);
    judgeBubbleTimer = setTimeout(hideJudgeBubble, 3400);
  }
  new MutationObserver(function () {
    var vis = !$('reveal-overlay').classList.contains('hidden');
    if (vis === judgeWasVisible) return; /* react only to real transitions */
    judgeWasVisible = vis;
    if (vis) showJudgeBubble(); else hideJudgeBubble();
  }).observe($('reveal-overlay'), { attributes: true, attributeFilter: ['class'] });

  /* ---------- stamp bubbles ----------
     A stamp is speech too: show it in a bubble from the sender's seat
     (art + short label) instead of a small pop inside the chip. */
  function getStampArt() { try { return (typeof STAMP_ART !== 'undefined') ? STAMP_ART : null; } catch (e) { return null; } }
  function getStampLabels() { try { return (typeof STAMP_LABELS !== 'undefined') ? STAMP_LABELS : []; } catch (e) { return []; } }
  var stampBubbles = {}; /* playerId -> {el, timer} */
  var stampSeen = {};     /* playerId -> until (ms) of the stamp already shown */
  function ensureStampBubble(id) {
    if (stampBubbles[id]) return stampBubbles[id];
    var el = document.createElement('div');
    el.className = 'stamp-bubble hidden tail-up';
    el.innerHTML = '<span class="sb-art"></span><span class="sb-label"></span>';
    screen.appendChild(el);
    stampBubbles[id] = { el: el, timer: null };
    return stampBubbles[id];
  }
  function hideStampBubble(id) {
    var rec = stampBubbles[id];
    if (rec) { rec.el.classList.add('hidden'); clearTimeout(rec.timer); }
  }
  function showStampBubble(id, idx, until) {
    var v = getView();
    var art = getStampArt(), labels = getStampLabels();
    if (!v || !art || !art[idx]) return;
    var rec = ensureStampBubble(id);
    rec.el.querySelector('.sb-art').innerHTML = art[idx];
    rec.el.querySelector('.sb-label').textContent = labels[idx] || '';
    rec.el.classList.remove('hidden', 'pop', 'tail-up', 'tail-down');
    void rec.el.offsetWidth;
    if (id === v.myId) {
      rec.el.classList.add('tail-down');
      placeAboveHand(rec.el);
    } else {
      var others = othersOf(v);
      var oi = others.findIndex(function (p) { return p.id === id; });
      if (oi < 0) { rec.el.classList.add('hidden'); return; }
      rec.el.classList.add('tail-up');
      placeAtHead(rec.el, oi, others.length);
    }
    rec.el.classList.add('pop');
    clearTimeout(rec.timer);
    rec.timer = setTimeout(function () { hideStampBubble(id); }, Math.max(300, until - Date.now()));
  }
  function pollStamps() {
    var v = getView();
    if (!v || !v.stamps || !$('screen-game').classList.contains('active')) return;
    var now = Date.now();
    Object.keys(v.stamps).forEach(function (id) {
      var st = v.stamps[id];
      if (!st || st.until <= now) {
        if (stampSeen[id]) { stampSeen[id] = 0; hideStampBubble(id); }
        return;
      }
      if (stampSeen[id] === st.until) return;
      stampSeen[id] = st.until;
      showStampBubble(id, st.idx, st.until);
    });
  }
  setInterval(pollStamps, 200);

  /* ---------- pass-chain arrows over the table ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.id = 'chain-svg';
  var defs = document.createElementNS(NS, 'defs');
  defs.innerHTML =
    '<marker id="ch-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#ff7a30"/></marker>' +
    '<marker id="ch-arrow-old" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#b0836a"/></marker>';
  svg.appendChild(defs);
  var layer = document.createElementNS(NS, 'g');
  svg.appendChild(layer);
  screen.appendChild(svg);

  function seatPoint(id) {
    var v = getView();
    if (!v) return null;
    if (id === v.myId) {
      var a = myAnchor();
      return { x: a.x, y: a.y + 4 };
    }
    var others = othersOf(v);
    var idx = others.findIndex(function (p) { return p.id === id; });
    if (idx < 0) return null;
    /* chain arrows run figure to figure across the tabletop: anchor on
       the table surface in front of each figure, not at the head */
    var h = headAnchor(idx, others.length);
    return { x: h.x, y: h.y + screen.clientHeight * 0.17 };
  }
  var chainSig = '';
  function clearChain() {
    while (layer.firstChild) layer.removeChild(layer.firstChild);
  }
  function drawChain() {
    var v = getView();
    var ids = [];
    if (v && v.current && (v.gamePhase === 'decide' || v.gamePhase === 'play') &&
        $('screen-game').classList.contains('active')) {
      ids = (v.current.actors || []).concat([v.current.to]);
    }
    var sig = ids.join('>') + '|' + screen.clientWidth + 'x' + screen.clientHeight;
    if (sig === chainSig) return;
    chainSig = sig;
    clearChain();
    if (ids.length < 2) return;
    svg.setAttribute('viewBox', '0 0 ' + screen.clientWidth + ' ' + screen.clientHeight);
    var fc = relRect($('flow-card'));
    var center = { x: fc.cx, y: fc.top + fc.height / 2 };
    var pts = ids.map(seatPoint);
    if (pts.some(function (p) { return !p; })) { clearChain(); return; }
    var fallback2d = !(window.GP3D && window.GP3DReady);
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], last = i === pts.length - 2;
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var cxp = mx + (center.x - mx) * 0.45, cyp = my + (center.y - my) * 0.45;
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M' + a.x + ',' + a.y + ' Q' + cxp + ',' + cyp + ' ' + b.x + ',' + b.y);
      /* without WebGL there is no 3D crawling trail, so the newest chain
         segment itself crawls (dashed, animated) in the fallback */
      path.setAttribute('class', last ? ('ch-seg ch-last' + (fallback2d ? ' ch-crawl' : '')) : 'ch-seg ch-old');
      path.setAttribute('marker-end', last ? 'url(#ch-arrow)' : 'url(#ch-arrow-old)');
      if (!last) {
        /* older segments fade with age so the newest pass stands out */
        var age = (pts.length - 2) - i;
        path.style.opacity = String(Math.max(0.15, 0.52 - age * 0.13));
      }
      layer.appendChild(path);
      /* order badge at the quadratic midpoint */
      var qx = 0.25 * a.x + 0.5 * cxp + 0.25 * b.x;
      var qy = 0.25 * a.y + 0.5 * cyp + 0.25 * b.y;
      var circ = document.createElementNS(NS, 'circle');
      circ.setAttribute('cx', qx); circ.setAttribute('cy', qy); circ.setAttribute('r', 8);
      circ.setAttribute('class', last ? 'ch-badge ch-last' : 'ch-badge ch-old');
      if (!last) circ.style.opacity = String(Math.max(0.2, 0.6 - age * 0.14));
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

  /* ---------- pass trails for every player (3D table) ----------
     The crawling chevron trail on the 3D table is not only for my own
     plays: whenever the current card moves — including CPU-to-CPU and
     guest-to-guest passes — the trail runs from the sender's seat to
     the receiver's seat. Within one dispute, earlier trails stay on
     the table faded (handled inside scene3d's setTrail). */
  var trailKey = '', trailActors = null;
  function pollTrail() {
    if (!window.GP3D || !window.GP3D.setTrail) return;
    var v = getView();
    if (!v || !v.current || v.gamePhase !== 'decide' || !$('screen-game').classList.contains('active')) {
      if (trailKey) { trailKey = ''; trailActors = null; window.GP3D.clearTrails(); }
      return;
    }
    var cur = v.current;
    var key = cur.actors.join(',') + '>' + cur.from + '>' + cur.to;
    if (key === trailKey) return;
    var newDispute = !trailActors || cur.actors.length < trailActors.length ||
      (cur.actors.length === trailActors.length && cur.actors[0] !== trailActors[0]);
    trailKey = key;
    trailActors = cur.actors.slice();
    if (newDispute) window.GP3D.clearTrails();
    var others = othersOf(v);
    var seatIdx = function (id) {
      return id === v.myId ? -1 : others.findIndex(function (p) { return p.id === id; });
    };
    window.GP3D.setTrail(seatIdx(cur.from), seatIdx(cur.to));
  }
  setInterval(pollTrail, 250);

  /* ---------- target-selection arrow (play / pass target picking) ----------
     The arrow crawls across the background table itself: when the 3D
     scene is live, scene3d.js draws a chevron trail lying flat on the
     tabletop, scrolling toward the targeted seat (GP3D.setAim). The
     SVG below is only the no-WebGL fallback; it also runs along the
     table band (near edge -> far edge under the seat), not up to the
     figure's head. Deliberately unlike the chain arrows above (thin
     solid gold history lines): thick, dashed, animated, lamplight gold,
     and present only while a target is hovered / being confirmed. */
  var aimSvg = document.createElementNS(NS, 'svg');
  aimSvg.id = 'aim-svg';
  screen.appendChild(aimSvg);
  var aimTargetId = null;
  function aimIndex() {
    var v = getView();
    if (!v || !aimTargetId || !v.players) return -1;
    return othersOf(v).findIndex(function (p) { return p.id === aimTargetId; });
  }
  function drawAim() {
    if (window.GP3D && window.GP3DReady) { if (aimSvg.innerHTML) aimSvg.innerHTML = ''; return; }
    if (!aimTargetId) { if (aimSvg.innerHTML) aimSvg.innerHTML = ''; return; }
    var v = getView();
    if (!v || !v.players || !$('screen-game').classList.contains('active')) { aimSvg.innerHTML = ''; return; }
    var others = othersOf(v);
    var idx = others.findIndex(function (p) { return p.id === aimTargetId; });
    if (idx < 0) { aimSvg.innerHTML = ''; return; }
    var W = screen.clientWidth, H = screen.clientHeight;
    aimSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var a = headAnchor(idx, others.length);
    var sx = W * 0.5, sy = H * 0.865;
    var tx = a.x, ty = H * 0.52;
    var cx = sx + (tx - sx) * 0.5, cy = H * 0.80;
    var d = 'M' + sx + ' ' + sy + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + tx + ' ' + ty.toFixed(1);
    aimSvg.innerHTML =
      '<defs><marker id="aim-head" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#ff7a30" stroke="#2e1408" stroke-width="1"/></marker></defs>' +
      '<ellipse class="aim-ring" cx="' + tx + '" cy="' + ty.toFixed(1) + '" rx="21" ry="7"/>' +
      '<path class="aim-edge" d="' + d + '"/>' +
      '<path class="aim-line" d="' + d + '" marker-end="url(#aim-head)"/>' +
      '<circle class="aim-dot" cx="' + sx + '" cy="' + sy + '" r="5"/>';
  }
  window.__aimAt = function (id) {
    aimTargetId = id;
    var idx = aimIndex();
    if (window.GP3D && idx >= 0) window.GP3D.setAim(idx);
    drawAim();
  };
  window.__aimOff = function () {
    aimTargetId = null;
    if (window.GP3D) window.GP3D.setAim(null);
    if (aimSvg.innerHTML) aimSvg.innerHTML = '';
  };
  setInterval(drawAim, 350);

  /* ---------- seat name labels + touch zones over the 3D figures ----------
     Each figure gets a name label at its head position; the whole zone
     is tappable and opens that player's front popup (same as tapping
     their chip), so the 3D figures themselves act as player UI. */
  var seatLayer = document.createElement('div');
  seatLayer.id = 'seat-layer';
  screen.appendChild(seatLayer);
  var seatUiSig = '';
  function updateSeatUi() {
    var v = getView();
    var colors = getColors();
    var others = (v && v.players && $('screen-game').classList.contains('active')) ? othersOf(v) : [];
    /* whose turn it is, for the seat-label highlight: the player about
       to act (the starter in play phase, the receiver in decide phase) */
    var turnId = null;
    if (v && v.players) {
      if (v.gamePhase === 'play') turnId = v.starterId;
      else if (v.gamePhase === 'decide' && v.current) turnId = v.current.to;
    }
    var hp = (window.GP3D && window.GP3D.headPoints) ? window.GP3D.headPoints() : null;
    var hpSig = (hp && hp[0]) ? hp[0].x.toFixed(3) + ',' + hp[0].y.toFixed(3) : 'no3d';
    var sig = others.map(function (p) { return p.id + ':' + p.name; }).join(';') +
      '|turn:' + (turnId || '') + '|hp:' + hpSig + '|' + screen.clientWidth + 'x' + screen.clientHeight;
    if (sig === seatUiSig) return;
    seatUiSig = sig;
    seatLayer.innerHTML = '';
    others.forEach(function (p, idx) {
      var a = headAnchor(idx, others.length);
      var zone = document.createElement('div');
      zone.className = 'seat-zone';
      zone.dataset.pid = p.id;
      /* the zone follows the projected head position, so it stays on
         the figure even after the camera moved closer (v1.2.6) */
      zone.style.left = a.x + 'px';
      zone.style.top = a.y + 'px';
      var pidx = v.players.findIndex(function (x) { return x.id === p.id; });
      zone.style.setProperty('--pc', colors[Math.max(0, pidx) % colors.length] || '#888888');
      var nm = document.createElement('span');
      nm.className = 'seat-name' + (p.id === turnId ? ' turn' : '');
      nm.textContent = p.name;
      zone.appendChild(nm);
      zone.addEventListener('pointerdown', function () {
        var vv = getView();
        if (!vv || !vv.players) return;
        var pl = vv.players.find(function (x) { return x.id === p.id; });
        if (pl && typeof window.openFront === 'function') window.openFront(pl);
      });
      seatLayer.appendChild(zone);
    });
  }
  setInterval(updateSeatUi, 300);
})();
