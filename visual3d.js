/* ゴキブリポーカー v1.2.0 — DOM integration for the 3D scene:
   - syncs 3D seat count / player colors with the game view
   - renders the declaration as a speech bubble from the declarer's seat
     (the central sign overlay itself is hidden by visual-sample4.css)
   - draws the pass chain (who -> who -> who) as arrows over the table */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function has(o, k) { try { return typeof o !== 'undefined' && o !== null && o[k] !== undefined; } catch (e) { return false; } }
  function getView() { try { return (typeof view !== 'undefined') ? view : null; } catch (e) { return null; } }
  function getColors() { try { return (typeof PLAYER_COLORS !== 'undefined') ? PLAYER_COLORS : []; } catch (e) { return []; } }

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
