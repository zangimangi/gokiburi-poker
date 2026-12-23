/* ゴキブリポーカー v1.4.0 — DOM integration for the 3D scene:
   - syncs 3D seat count / player colors with the game view
   - renders the declaration as a speech bubble from the declarer's seat
     (the central sign overlay itself is hidden by visual-sample4.css)
   - renders another player's judge call (本当！/嘘！) as a speech bubble
     from that player's seat while the reveal overlay shows the card
   - pass movement is shown only by the trails crawling on the 3D
     tabletop (v1.2.7: the airborne chain arrows were removed) */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function has(o, k) { try { return typeof o !== 'undefined' && o !== null && o[k] !== undefined; } catch (e) { return false; } }
  function getView() { try { return (typeof view !== 'undefined') ? view : null; } catch (e) { return null; } }
  function getColors() { try { return (typeof PLAYER_COLORS !== 'undefined') ? PLAYER_COLORS : []; } catch (e) { return []; } }

  /* ---------- PS2-style UI textures ----------
     v1.4.0: the textures are generated in the background scene's own
     language (scene3d.js): its wood canvases are 128px with
     NearestFilter at a 512x236 internal resolution, so one texel
     reads as a ~4px block on screen, and its Lambert facets land in
     hard shade bands. The UI canvases are therefore 64px, every
     colour is quantized to a stepped palette (channels snapped to
     multiples of 13, like the scene's banded lighting), and the CSS
     displays them pixelated at 192-256px so one UI texel is a
     ~3-4px block — never smoother than the background. */
  try {
    function shadeOf(hex, amt) {
      var n = parseInt(hex.slice(1), 16);
      function cl(v) { return Math.max(0, Math.min(255, v)); }
      function q(v) { return Math.round(cl(v) / 13) * 13; } /* palette quantization */
      var r = q((n >> 16) + amt), g = q(((n >> 8) & 255) + amt), b = q((n & 255) + amt);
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
      if (planks) { /* dark seams between planks (v1.3.5: wider and
         darker — at game size the old 2px seam read as flat fill) */
        x.fillStyle = 'rgba(10,4,0,0.78)';
        for (var py = 1; py < cells; py += 2) x.fillRect(0, py * step - 2, size, 3);
      }
      return c;
    }
    /* v1.3.0: wear & grime pass — stains, scratches, knots, creases and
       pores laid over the facet base so every material reads as a real,
       used object in the tavern rather than a clean flat fill */
    function grime(c, o) {
      var size = c.width, x = c.getContext('2d'), i, j;
      function rnd(a, b) { return a + Math.random() * (b - a); }
      if (o.pores) { /* leather pores: dense tiny dark specks */
        x.fillStyle = 'rgba(20,10,3,0.20)';
        for (i = 0; i < o.pores; i++) x.fillRect(rnd(0, size), rnd(0, size), 1, 1);
      }
      for (i = 0; i < (o.stains || 0); i++) { /* v1.4.0: stains are clusters
         of hard texel blocks on a 2px grid — the scene's own grime is
         1.5px speckle blocks (drawWood), never soft ellipses */
        var pale = Math.random() < 0.3;
        var bx = Math.floor(rnd(0, size - 10) / 2) * 2, by = Math.floor(rnd(0, size - 8) / 2) * 2;
        x.fillStyle = pale ? 'rgba(255,240,200,0.06)' : 'rgba(24,12,3,' + rnd(0.05, 0.14).toFixed(3) + ')';
        var nBlk = 3 + Math.floor(rnd(0, 4));
        for (j = 0; j < nBlk; j++) {
          x.fillRect(bx + Math.floor(rnd(-4, 7) / 2) * 2, by + Math.floor(rnd(-3, 5) / 2) * 2,
            [2, 4, 6][Math.floor(rnd(0, 3))], [2, 4][Math.floor(rnd(0, 2))]);
        }
      }
      if (o.knots) for (i = 0; i < 3; i++) { /* wood knots: dark rings */
        var kx = rnd(size * .15, size * .85), ky = rnd(size * .15, size * .85);
        for (j = 3; j > 0; j--) {
          x.beginPath(); x.ellipse(kx, ky, j * 2.6, j * 1.8, 0.4, 0, 6.3);
          x.strokeStyle = 'rgba(26,13,3,0.35)'; x.lineWidth = 1; x.stroke();
        }
        x.beginPath(); x.ellipse(kx, ky, 1.8, 1.3, 0.4, 0, 6.3);
        x.fillStyle = 'rgba(18,8,1,0.55)'; x.fill();
      }
      for (i = 0; i < (o.scratches || 0); i++) { /* scratches: short light/dark gouges */
        var sx = rnd(0, size), sy = rnd(0, size), ln = rnd(4, size * 0.3), an = rnd(0, 6.3);
        x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(an) * ln, sy + Math.sin(an) * ln);
        x.strokeStyle = Math.random() < 0.5 ? 'rgba(255,235,190,0.13)' : 'rgba(15,7,1,0.20)';
        x.lineWidth = 1; x.stroke();
      }
      for (i = 0; i < (o.creases || 0); i++) { /* paper creases: a light fold line with a dark edge */
        var cx0 = rnd(0, size), cy0 = rnd(0, size), ca = rnd(0, 6.3), cl = rnd(size * .4, size);
        x.beginPath(); x.moveTo(cx0, cy0); x.lineTo(cx0 + Math.cos(ca) * cl, cy0 + Math.sin(ca) * cl);
        x.strokeStyle = 'rgba(120,88,40,0.28)'; x.lineWidth = 1.4; x.stroke();
        x.beginPath(); x.moveTo(cx0, cy0 + 1.4); x.lineTo(cx0 + Math.cos(ca) * cl, cy0 + Math.sin(ca) * cl + 1.4);
        x.strokeStyle = 'rgba(255,246,214,0.20)'; x.stroke();
      }
      return 'url("' + c.toDataURL('image/png') + '")';
    }
    var rootStyle = document.documentElement.style;
    /* v1.4.0: 64px canvases with fewer, larger facets (4 cells), so
       at the CSS display sizes (128-256px) each facet and texel
       reads at the background scene's coarseness. Base colours sit
       next to scene materials: wood #6e451f ~ table wood #5d3d20 /
       beams #6a5138, dark wood #452812 ~ dark wood #5f4630 darkened,
       paper #cfb57f ~ fan paper #a8905e lightened for readability */
    rootStyle.setProperty('--tex-paper', grime(facetTex(64, 4, '#cfb57f', 26, false), { stains: 22, scratches: 12, creases: 3 }));
    /* v1.4.2: ecru (undyed) paper for the speech bubbles — a paler
       base than the card paper (#cfb57f) with lighter grime, so a
       bubble floating over cards reads as a different sheet */
    rootStyle.setProperty('--tex-paper-ecru', grime(facetTex(64, 4, '#ecdfba', 16, false), { stains: 10, scratches: 6, creases: 2 }));
    rootStyle.setProperty('--tex-wood', grime(facetTex(64, 4, '#6e451f', 24, true), { stains: 14, scratches: 22, knots: true }));
    rootStyle.setProperty('--tex-wood-dark', grime(facetTex(64, 4, '#452812', 22, true), { stains: 13, scratches: 18, knots: true }));
    rootStyle.setProperty('--tex-leather', grime(facetTex(64, 5, '#59371c', 20, false), { stains: 14, scratches: 13, creases: 2, pores: 260 }));
    rootStyle.setProperty('--tex-dark', grime(facetTex(64, 4, '#2e1d12', 17, false), { stains: 9, scratches: 9 }));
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
    /* v1.4.2: anchor to the fan itself. #my-hand is a full-height
       flex area (its top sits right under the banner), so anchoring
       to it put my bubbles at the very top of the screen, hidden
       behind the flow banner — they must rise just above the fan */
    var fw = document.querySelector('#my-hand .fan-wrap');
    if (fw) { var fr = relRect(fw); return { x: fr.left + fr.width / 2, y: fr.top }; }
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
    judgeBubble.classList.remove('slam', 'call-true', 'call-false');
    /* NOTE: the with-call flag lives on body, not on #reveal-overlay:
       the observer below watches #reveal-overlay's class, so touching
       that same class list from the callback would re-fire the observer
       and spin the main thread in a mutation loop. */
    document.body.classList.remove('with-call');
  }
  /* v1.4.3: the host stages judge reveals (1=call / 2=card open /
     3=result) and ships the stage in the view. Returns 0 when this
     reveal is not a staged judge reveal */
  function judgeStageNow() {
    var v = getView();
    if (!v || v.gamePhase !== 'reveal' || !v.lastReveal) return 0;
    var lr = v.lastReveal;
    if (lr.timedOut || typeof lr.claim !== 'boolean') return 0;
    return v.revealStage || 3;
  }
  function showJudgeBubble() {
    var v = getView();
    var lr = v && v.lastReveal;
    if (!lr || lr.timedOut || !lr.to || lr.to === v.myId || typeof lr.correct !== 'boolean') return;
    /* v1.4.3: the call bubble belongs to stage 1 only. Once the card
       opens (stage 2) the bubble steps aside so the call and the
       card's truth are never on screen at the same time */
    if (judgeStageNow() !== 1) return;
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
    judgeBubble.classList.remove('hidden', 'pop', 'slam', 'call-true', 'call-false');
    void judgeBubble.offsetWidth;
    placeAtHead(judgeBubble, idx, others.length);
    /* v1.4.2: the call slams in (stepped, hard motion) and is
       colour-coded — amber gold for 本当, red-brown for 嘘 */
    judgeBubble.classList.add(callTrue ? 'call-true' : 'call-false', 'slam');
    document.body.classList.add('with-call');
    /* v1.4.3: the bubble is up only for stage 1 (the call, ~0.9s);
       hiding at stage 2 is driven by the stage sync below — this
       timer is only a safety net */
    clearTimeout(judgeBubbleTimer);
    judgeBubbleTimer = setTimeout(hideJudgeBubble, 2900);
  }
  new MutationObserver(function () {
    var vis = !$('reveal-overlay').classList.contains('hidden');
    if (vis === judgeWasVisible) return; /* react only to real transitions */
    judgeWasVisible = vis;
    if (vis) showJudgeBubble(); else hideJudgeBubble();
  }).observe($('reveal-overlay'), { attributes: true, attributeFilter: ['class'] });
  /* v1.4.3: follow the host-driven reveal stage — show the call bubble
     during stage 1, retire it the moment the card opens (stage 2).
     During my own judge the bubble must stay down (my call is the
     central word), so a stale bubble from an earlier reveal is
     actively cleared instead of left to its safety timer */
  setInterval(function () {
    if ($('reveal-overlay').classList.contains('hidden')) return;
    var st = judgeStageNow();
    if (st === 1) {
      var v = getView();
      if (v && v.lastReveal && v.lastReveal.to === v.myId) hideJudgeBubble();
      else showJudgeBubble();
    }
    else if (st >= 2) hideJudgeBubble();
  }, 250);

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

  /* ---------- (v1.2.7) airborne chain arrows removed ----------
     The pass chain used to also be drawn as curved arrows floating in
     the air over the table (#chain-svg: paths, order badges, dots).
     Per user request, arrows are now unified into the tabletop only:
     the 3D chevron trail below and the target-selection aim arrow.
     The chain itself stays readable via the turn-history popup, the
     speech bubbles and #flow-text. */
  var NS = 'http://www.w3.org/2000/svg';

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
     figure's head. Thick, dashed, animated bright orange, and present
     only while a target is hovered / being confirmed. */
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
  /* ---------- figure highlight management (v1.4.0) ----------
     One highlight channel in the 3D scene, owned by whichever UI is
     currently pointing at a player: 'aim' (target-selection rows),
     'seat' (hovering a seat zone) or 'front' (a front popup is open
     for that player). Owners only clear their own highlight, so the
     front popup's light is not killed by an aim-off, and vice versa. */
  var hlOwner = null;
  function hlSet(id, owner) {
    if (!window.GP3D || !window.GP3D.setHighlight) return;
    var idx = aimIndexOf(id);
    if (idx < 0) return;
    hlOwner = owner;
    window.GP3D.setHighlight(idx);
  }
  function hlClear(owner) {
    if (hlOwner !== owner) return;
    hlOwner = null;
    if (window.GP3D && window.GP3D.setHighlight) window.GP3D.setHighlight(null);
  }
  function aimIndexOf(id) {
    var v = getView();
    if (!v || !v.players) return -1;
    return othersOf(v).findIndex(function (p) { return p.id === id; });
  }
  window.__frontHighlight = function (id) {
    if (id) hlSet(id, 'front'); else hlClear('front');
  };

  /* v1.4.3: at the result stage of a reveal, the player who takes the
     card is lit the same way (owner 'reveal', so it never fights the
     aim / seat / front highlights) */
  window.__revealHighlight = function (id) {
    if (id) hlSet(id, 'reveal'); else hlClear('reveal');
  };

  window.__aimAt = function (id) {
    aimTargetId = id;
    var idx = aimIndex();
    if (window.GP3D && idx >= 0) window.GP3D.setAim(idx);
    hlSet(id, 'aim');
    var pp = $('play-popup');
    if (pp) pp.classList.add('aiming');
    drawAim();
  };
  window.__aimOff = function () {
    aimTargetId = null;
    if (window.GP3D) window.GP3D.setAim(null);
    hlClear('aim');
    var pp = $('play-popup');
    if (pp) pp.classList.remove('aiming');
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
    /* v1.4.3: while the result stage of a reveal is up, the seat label
       of the player who took the card is lit too (figure highlight is
       driven from app.js via __revealHighlight) */
    var hitId = null;
    if (v && v.players && v.gamePhase === 'reveal' && v.lastReveal && !v.notice) {
      var hlr = v.lastReveal;
      var hStaged = typeof hlr.claim === 'boolean' && !hlr.timedOut;
      if (!hStaged || (v.revealStage || 3) >= 3) hitId = hlr.placedTo;
    }
    var hp = (window.GP3D && window.GP3D.headPoints) ? window.GP3D.headPoints() : null;
    var hpSig = (hp && hp[0]) ? hp[0].x.toFixed(3) + ',' + hp[0].y.toFixed(3) : 'no3d';
    var sig = others.map(function (p) {
      return p.id + ':' + p.name;
    }).join(';') +
      '|turn:' + (turnId || '') + '|hit:' + (hitId || '') + '|hp:' + hpSig + '|' + screen.clientWidth + 'x' + screen.clientHeight;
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
      nm.className = 'seat-name' + (p.id === turnId ? ' turn' : '') + (p.id === hitId ? ' hit' : '');
      nm.textContent = p.name;
      zone.appendChild(nm);
      /* v1.3.0: opponent status (hand count / front) is shown only in
         the front popup opened from this zone — no counts sub-line
         under the name label any more */
      /* v1.4.0: hovering / touching a seat lights that figure in the
         scene while you look at their front (the front popup itself
         keeps the light via the 'front' owner — see openFront) */
      zone.addEventListener('pointerenter', function () { hlSet(p.id, 'seat'); });
      zone.addEventListener('pointerleave', function () { hlClear('seat'); });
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
