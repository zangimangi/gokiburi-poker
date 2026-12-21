'use strict';
/* ゴキブリポーカー v0.1.1 - PeerJS ホスト権威クライアント */
const L = window.GameLogic;
const PEER_PREFIX = 'gokiburi-poker-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const STAMPS = ['うそくさい', '本当っぽい', 'あやしい', 'まじか', 'やられた', 'ふふふ'];
const REVEAL_MS = 3000, RECONNECT_MS = 60000;

/* ---------- カード絵 (SVG簡易表現, 種類ごとに形・色固定) ---------- */
const ART = {
  cockroach: { color: '#7a4a21', body: '<ellipse cx="32" cy="36" rx="15" ry="19" fill="#7a4a21"/><line x1="32" y1="18" x2="32" y2="55" stroke="#4c2c10" stroke-width="2"/><path d="M26 20 Q14 6 8 4 M38 20 Q50 6 56 4" stroke="#4c2c10" fill="none" stroke-width="2.5"/><path d="M18 30 L6 26 M18 42 L6 46 M46 30 L58 26 M46 42 L58 46" stroke="#4c2c10" stroke-width="2.5"/>' },
  rat: { color: '#8b8f98', body: '<ellipse cx="30" cy="38" rx="17" ry="13" fill="#8b8f98"/><circle cx="15" cy="32" r="8" fill="#9aa0a8"/><circle cx="12" cy="26" r="4" fill="#d8a7b1"/><path d="M46 42 Q60 44 58 30" stroke="#d8a7b1" fill="none" stroke-width="3"/><circle cx="13" cy="32" r="1.6" fill="#111"/>' },
  bat: { color: '#4a3b63', body: '<path d="M32 24 L14 14 L18 28 L8 26 L16 40 L26 36 Q32 44 38 36 L48 40 L56 26 L46 28 L50 14 Z" fill="#4a3b63"/><circle cx="32" cy="28" r="6" fill="#6a578c"/><path d="M28 22 L26 15 L31 20 M36 22 L38 15 L33 20" fill="#4a3b63"/>' },
  fly: { color: '#5d7350', body: '<ellipse cx="32" cy="38" rx="9" ry="14" fill="#5d7350"/><ellipse cx="21" cy="28" rx="9" ry="5" fill="#cfd8dc" opacity=".85" transform="rotate(-30 21 28)"/><ellipse cx="43" cy="28" rx="9" ry="5" fill="#cfd8dc" opacity=".85" transform="rotate(30 43 28)"/><circle cx="28" cy="25" r="3.4" fill="#a3271b"/><circle cx="36" cy="25" r="3.4" fill="#a3271b"/>' },
  frog: { color: '#4e9b3a', body: '<ellipse cx="32" cy="40" rx="19" ry="13" fill="#4e9b3a"/><circle cx="21" cy="27" r="6" fill="#4e9b3a"/><circle cx="43" cy="27" r="6" fill="#4e9b3a"/><circle cx="21" cy="27" r="3" fill="#fff"/><circle cx="43" cy="27" r="3" fill="#fff"/><circle cx="21" cy="27" r="1.5" fill="#111"/><circle cx="43" cy="27" r="1.5" fill="#111"/><path d="M22 42 Q32 48 42 42" stroke="#2c5c20" fill="none" stroke-width="2"/>' },
  spider: { color: '#2e2a33', body: '<circle cx="32" cy="40" r="11" fill="#2e2a33"/><circle cx="32" cy="27" r="7" fill="#3d3844"/><path d="M24 32 L8 22 M24 40 L6 40 M24 47 L10 56 M40 32 L56 22 M40 40 L58 40 M40 47 L54 56" stroke="#2e2a33" stroke-width="3" fill="none"/><circle cx="29" cy="26" r="1.4" fill="#e8b34b"/><circle cx="35" cy="26" r="1.4" fill="#e8b34b"/>' },
  scorpion: { color: '#b06a1e', body: '<ellipse cx="28" cy="40" rx="15" ry="9" fill="#b06a1e"/><path d="M42 36 Q56 34 54 20 Q53 12 46 13" stroke="#b06a1e" fill="none" stroke-width="4"/><path d="M14 32 L6 24 M14 40 L5 42 M16 47 L8 55 M40 32 L48 24" stroke="#8a4f12" stroke-width="3" fill="none"/><circle cx="12" cy="30" r="5" fill="#c97e28"/>' },
  stinkbug: { color: '#6d7c2e', body: '<path d="M32 14 L48 26 L44 50 Q32 57 20 50 L16 26 Z" fill="#6d7c2e"/><line x1="32" y1="16" x2="32" y2="54" stroke="#47531c" stroke-width="2"/><path d="M24 18 Q14 8 9 7 M40 18 Q50 8 55 7" stroke="#47531c" fill="none" stroke-width="2.5"/><path d="M19 32 L7 30 M19 43 L8 47 M45 32 L57 30 M45 43 L56 47" stroke="#47531c" stroke-width="2.5"/>' }
};
function svgFor(type, cls) {
  return '<svg class="' + (cls || '') + '" viewBox="0 0 64 64" aria-label="' + L.TYPE_NAMES[type] + '">' + ART[type].body + '</svg>';
}

/* ---------- 保存 ---------- */
const SAVE_KEY = 'gokiburi-poker-v1';
let saved = { name: '', se: true, bgm: true, token: '', timer: 30 };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) saved = Object.assign(saved, JSON.parse(raw));
} catch (e) { /* ignore */ }
if (!saved.token) saved.token = 't' + Math.random().toString(36).slice(2) + Date.now().toString(36);
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) { /* ignore */ }
}
persist();

/* ---------- 音 (WebAudio生成) ---------- */
let audioCtx = null, bgmTimer = null, bgmStep = 0;
function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* ignore */ }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  startBgm();
}
function tone(freq, dur, type, gain, when) {
  if (!audioCtx || !saved.se) return;
  const t = audioCtx.currentTime + (when || 0);
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(gain || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(t); o.stop(t + dur);
}
const SE = {
  pass: () => tone(520, 0.09, 'triangle', 0.12),
  flip: () => { tone(300, 0.07, 'square', 0.07); tone(660, 0.1, 'triangle', 0.1, 0.06); },
  take: () => { tone(220, 0.18, 'sawtooth', 0.07); tone(165, 0.24, 'sawtooth', 0.07, 0.1); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, i * 0.18)); }
};
function startBgm() {
  if (!audioCtx || !saved.bgm || bgmTimer) return;
  const notes = [262, 330, 392, 330, 294, 349, 440, 349];
  bgmTimer = setInterval(() => {
    if (!saved.bgm) return;
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = notes[bgmStep % notes.length];
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t + 0.45);
    bgmStep++;
  }, 450);
}
function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }

/* ---------- 画面 ---------- */
const $ = id => document.getElementById(id);
let prevScreen = 'screen-title';
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  if (id !== 'screen-rules') prevScreen = id;
}

/* ---------- ネットワーク状態 ---------- */
let peer = null, isHost = false, roomCode = '';
let myId = saved.token; // プレイヤーID = トークン（再接続で同一になる）
let hostConn = null;    // ゲスト用: ホストへの接続
let view = null;        // ホストから届いた自分のビュー
let hostState = null;   // ホスト用: 全体管理状態

function genCode() {
  let c = '';
  for (let i = 0; i < 6; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return c;
}
function peerIdFor(code) { return PEER_PREFIX + code.toLowerCase(); }

/* ================= ホスト ================= */
function hostInit() {
  hostState = {
    members: [], // {id(token), name, conn, connected}
    timerSec: saved.timer,
    game: null, phase: 'lobby', // lobby|game|over
    deadline: 0, timerKind: null, // 'turn'|'reveal'|'reconnect'
    pausedRemaining: 0, disconnectedId: null, reconnectDeadline: 0,
    stamps: {} // id -> {idx, until}
  };
}
function hostAddSelf() {
  hostState.members.push({ id: myId, name: saved.name || 'ホスト', conn: null, connected: true });
}
function hostBroadcast() {
  hostState.members.forEach(m => {
    const v = hostMakeView(m.id);
    if (m.id === myId) { view = v; render(); }
    else if (m.conn && m.connected) { try { m.conn.send({ t: 'view', view: v }); } catch (e) { /* ignore */ } }
  });
}
function hostMakeView(forId) {
  const hs = hostState;
  const base = {
    phase: hs.phase, code: roomCode, timerSec: hs.timerSec, isHost: forId === myId && isHost,
    members: hs.members.map(m => ({ id: m.id, name: m.name, connected: m.connected })),
    stamps: hs.stamps, myId: forId,
    timeLeft: hs.deadline ? Math.max(0, Math.ceil((hs.deadline - Date.now()) / 1000)) : null,
    reconnectLeft: hs.timerKind === 'reconnect' ? Math.max(0, Math.ceil((hs.reconnectDeadline - Date.now()) / 1000)) : null,
    disconnectedName: null
  };
  if (hs.disconnectedId) {
    const dm = hs.members.find(m => m.id === hs.disconnectedId);
    base.disconnectedName = dm ? dm.name : '';
  }
  if (!hs.game) return base;
  const g = hs.game;
  base.gamePhase = g.phase;
  base.players = g.players.map(p => {
    const mem = hs.members.find(m => m.id === p.id);
    return { id: p.id, name: mem ? mem.name : '?', handCount: p.hand.length, front: p.front.slice(), connected: mem ? mem.connected : false };
  });
  const me = L.playerOf(g, forId);
  base.myHand = me ? me.hand.slice() : [];
  base.myFront = me ? me.front.slice() : [];
  base.starterId = g.players[g.starterIndex] ? g.players[g.starterIndex].id : null;
  base.loser = g.loser;
  base.loseReason = g.loseReason;
  base.lastReveal = g.lastReveal;
  if (g.current) {
    base.current = {
      from: g.current.from, to: g.current.to, declared: g.current.declared,
      actors: g.current.actors.slice(),
      canPass: L.canPass(g, forId),
      allowedTargets: g.current.to === forId ? L.allowedPassTargets(g, forId) : []
    };
  } else base.current = null;
  return base;
}
function hostStartTimer(kind, sec) {
  const hs = hostState;
  hs.timerKind = kind;
  hs.deadline = sec > 0 ? Date.now() + sec * 1000 : 0;
  if (kind === 'reconnect') hs.reconnectDeadline = Date.now() + RECONNECT_MS;
}
function hostClearTimer() { hostState.timerKind = null; hostState.deadline = 0; }

function hostBeginTurnTimer() {
  const hs = hostState;
  if (!hs.game) return;
  if (hs.game.phase === 'reveal') hostStartTimer('reveal', REVEAL_MS / 1000);
  else if (hs.game.phase === 'play' || hs.game.phase === 'decide') {
    if (hs.timerSec > 0) hostStartTimer('turn', hs.timerSec); else hostClearTimer();
  } else hostClearTimer();
}

function hostStartGame(firstStarterId) {
  const hs = hostState;
  const ids = hs.members.filter(m => m.connected).map(m => m.id);
  let starterIdx;
  if (firstStarterId && ids.indexOf(firstStarterId) >= 0) starterIdx = ids.indexOf(firstStarterId);
  hs.game = L.createGame(ids, Math.random, starterIdx);
  hs.phase = 'game';
  hostBeginTurnTimer();
  hostBroadcast();
}

function hostHandleAction(fromId, msg) {
  const hs = hostState, g = hs.game;
  if (!g || hs.phase !== 'game' || hs.timerKind === 'reconnect') return;
  try {
    if (msg.t === 'play' && g.phase === 'play' && g.players[g.starterIndex].id === fromId) {
      L.startDispute(g, fromId, msg.card, msg.to, msg.declared);
      hostBeginTurnTimer();
    } else if (msg.t === 'judge' && g.phase === 'decide') {
      L.judge(g, fromId, msg.claimTrue);
      afterResolve();
    } else if (msg.t === 'pass' && g.phase === 'decide') {
      L.passOn(g, fromId, msg.to, msg.declared);
      hostBeginTurnTimer();
    } else if (msg.t === 'peek' && g.phase === 'decide' && g.current && g.current.to === fromId) {
      const m = hs.members.find(x => x.id === fromId);
      const payload = { t: 'peekResult', card: g.current.card };
      if (fromId === myId) onPeekResult(payload); else if (m && m.conn) m.conn.send(payload);
      return;
    } else return;
  } catch (e) { return; }
  hostBroadcast();
}
function afterResolve() {
  const g = hostState.game;
  if (g.phase === 'over') {
    hostState.phase = 'over'; hostClearTimer();
    hostBroadcastSound('lose');
  } else {
    hostBeginTurnTimer(); // reveal 3秒
    hostBroadcastSound('flip');
  }
}
function hostBroadcastSound(kind) {
  if (kind) playSe(kind);
  hostState.members.forEach(m => {
    if (m.id !== myId && m.conn && m.connected) { try { m.conn.send({ t: 'se', kind: kind }); } catch (e) { /* ignore */ } }
  });
}

/* ホストのタイマーループ */
setInterval(() => {
  if (!isHost || !hostState) return;
  const hs = hostState;
  if (hs.timerKind === 'reconnect') {
    if (Date.now() >= hs.reconnectDeadline) {
      // 無効化: ゲームを破棄してルームへ
      hs.game = null; hs.phase = 'lobby'; hs.disconnectedId = null; hostClearTimer();
      hs.members = hs.members.filter(m => m.connected || m.id === myId);
      hostBroadcast();
    } else hostBroadcast();
    return;
  }
  if (!hs.deadline) return;
  if (Date.now() < hs.deadline) { hostBroadcast(); return; }
  // 時間切れ / 公開終了
  const kind = hs.timerKind; hostClearTimer();
  if (kind === 'reveal' && hs.game) {
    L.advanceAfterReveal(hs.game);
    if (hs.game.phase === 'over') { hs.phase = 'over'; hostBroadcastSound('lose'); }
    else hostBeginTurnTimer();
  } else if (kind === 'turn' && hs.game) {
    const before = hs.game.phase;
    L.timeoutResolve(hs.game, Math.random);
    if (hs.game.phase === 'reveal' || hs.game.phase === 'over') afterResolve();
    else if (hs.game.phase !== before || hs.game.current) hostBeginTurnTimer();
  }
  hostBroadcast();
}, 500);

function hostOnDisconnect(member) {
  const hs = hostState;
  member.connected = false;
  if (hs.phase === 'game' && hs.game) {
    // 制限時間を止めて60秒待つ
    hs.disconnectedId = member.id;
    hostStartTimer('reconnect', 0);
  }
  hostBroadcast();
}
function hostOnReconnect(member, conn) {
  const hs = hostState;
  member.conn = conn; member.connected = true;
  if (hs.timerKind === 'reconnect' && hs.disconnectedId === member.id) {
    hs.disconnectedId = null; hostClearTimer();
    hostBeginTurnTimer(); // 現在フェーズのタイマーを張り直して再開
  }
  hostBroadcast();
}

function createRoom() {
  ensureAudio();
  if (typeof Peer === 'undefined') { $('title-msg').textContent = '通信ライブラリを読み込めませんでした。接続を確認してください。'; return; }
  roomCode = genCode();
  isHost = true; hostInit(); hostAddSelf();
  peer = new Peer(peerIdFor(roomCode));
  peer.on('open', () => { enterRoom(); hostBroadcast(); });
  peer.on('error', err => {
    if (err.type === 'unavailable-id') { // コード衝突時は引き直す
      try { peer.destroy(); } catch (e) { /* ignore */ }
      createRoomRetry();
    } else $('title-msg').textContent = '接続エラー: ' + err.type;
  });
  peer.on('connection', conn => {
    conn.on('data', msg => hostOnGuestMessage(conn, msg));
    conn.on('close', () => {
      const m = hostState.members.find(x => x.conn === conn);
      if (m) hostOnDisconnect(m);
    });
  });
}
function createRoomRetry() { setTimeout(createRoom, 300); }

function hostOnGuestMessage(conn, msg) {
  const hs = hostState;
  if (msg.t === 'join') {
    let m = hs.members.find(x => x.id === msg.token);
    if (m) { // 再接続
      m.name = msg.name || m.name;
      hostOnReconnect(m, conn);
      return;
    }
    if (hs.phase !== 'lobby') { conn.send({ t: 'joinError', message: '対局中は入室できません' }); return; }
    if (hs.members.length >= 6) { conn.send({ t: 'joinError', message: '満員です' }); return; }
    m = { id: msg.token, name: msg.name || 'ゲスト', conn: conn, connected: true };
    hs.members.push(m);
    conn.send({ t: 'joined', code: roomCode });
    hostBroadcast();
    return;
  }
  const m = hs.members.find(x => x.conn === conn);
  if (!m) return;
  if (msg.t === 'action') hostHandleAction(m.id, msg.action);
  else if (msg.t === 'stamp') hostStamp(m.id, msg.idx);
  else if (msg.t === 'timer' && false) { /* ゲストは変更不可 */ }
}
function hostStamp(playerId, idx) {
  const hs = hostState, now = Date.now();
  const last = hs.stampLast || {};
  if (last[playerId] && now - last[playerId] < 3000) return;
  last[playerId] = now; hs.stampLast = last;
  hs.stamps[playerId] = { idx: idx, until: now + 2000 };
  hostBroadcast();
  setTimeout(hostBroadcast, 2100);
}

/* ================= ゲスト ================= */
function joinRoom(code) {
  ensureAudio();
  if (typeof Peer === 'undefined') { $('title-msg').textContent = '通信ライブラリを読み込めませんでした。'; return; }
  roomCode = code.toUpperCase(); isHost = false;
  peer = new Peer();
  peer.on('open', () => {
    hostConn = peer.connect(peerIdFor(roomCode), { reliable: true });
    hostConn.on('open', () => {
      hostConn.send({ t: 'join', token: myId, name: saved.name || 'ゲスト' });
    });
    hostConn.on('data', msg => {
      if (msg.t === 'view') {
        const wasPhase = view && view.phase;
        view = msg.view;
        if (view.phase === 'lobby' && wasPhase !== 'lobby') show('screen-room');
        if (view.phase === 'game' || view.phase === 'over') show('screen-game');
        if (view.phase === 'lobby') show('screen-room');
        render();
      } else if (msg.t === 'joined') { enterRoom(); }
      else if (msg.t === 'joinError') { $('title-msg').textContent = msg.message; $('room-msg').textContent = msg.message; }
      else if (msg.t === 'peekResult') onPeekResult(msg);
      else if (msg.t === 'se') playSe(msg.kind);
    });
    hostConn.on('close', onHostGone);
  });
  peer.on('error', err => {
    if (err.type === 'peer-unavailable') $('title-msg').textContent = 'そのコードのルームが見つかりません';
    else $('title-msg').textContent = '接続エラー: ' + err.type;
  });
}
function onHostGone() {
  if (view && (view.phase === 'game')) {
    $('wait-text').textContent = 'ホストとの接続が切れたため、このゲームは無効になりました。';
    $('wait-overlay').classList.remove('hidden');
    setTimeout(() => { location.href = location.pathname; }, 3500);
  }
}
function sendAction(action) {
  ensureAudio();
  if (isHost) { hostHandleAction(myId, action); if (action.t !== 'peek') { /* hostHandle内でbroadcast済 */ } }
  else if (hostConn) hostConn.send({ t: 'action', action: action });
}
function sendStamp(idx) {
  if (isHost) hostStamp(myId, idx);
  else if (hostConn) hostConn.send({ t: 'stamp', idx: idx });
}

/* ---------- 音再生 (SE種別) ---------- */
function playSe(kind) {
  if (!saved.se) return;
  ensureAudioSoft();
  if (SE[kind]) SE[kind]();
}
function ensureAudioSoft() {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* ignore */ } }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

/* ================= 描画 ================= */
let sel = { card: null, target: null, declared: null, mode: 'play', peeked: null, peekChoice: null };
function resetSel() { sel = { card: null, target: null, declared: null, mode: 'play', peeked: null, peekChoice: null }; }

function enterRoom() {
  $('room-code').textContent = roomCode;
  const url = location.origin + location.pathname + '?room=' + roomCode;
  $('room-url').textContent = url;
  const selTimer = $('select-timer');
  selTimer.value = String(saved.timer);
  selTimer.disabled = !isHost;
  $('timer-note').textContent = isHost ? '' : '制限時間はホストの設定です';
  show('screen-room');
  render();
}

function render() {
  if (!view) return;
  const active = document.querySelector('.screen.active');
  if (active && active.id === 'screen-room') renderRoom();
  if (active && active.id === 'screen-game') renderGame();
}
function renderRoom() {
  const ul = $('room-players'); ul.innerHTML = '';
  (view.members || []).forEach(m => {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><span class="disc"></span>';
    li.children[0].textContent = m.name + (m.id === view.myId ? '（あなた）' : '') + (view.members[0] && m.id === view.members[0].id ? '（ホスト）' : '');
    li.children[1].textContent = m.connected ? '' : '切断中';
    ul.appendChild(li);
  });
  const btn = $('btn-start');
  if (view.isHost) {
    btn.classList.remove('hidden');
    btn.disabled = (view.members || []).filter(m => m.connected).length < 2;
  } else btn.classList.add('hidden');
}

function countsHtml(front, danger) {
  const c = {};
  front.forEach(t => { c[t] = (c[t] || 0) + 1; });
  const kinds = Object.keys(c).length;
  let html = '';
  L.TYPES.forEach(t => {
    if (!c[t]) return;
    const isDanger = danger && (c[t] >= 3 || kinds >= 7);
    html += '<span class="mini' + (isDanger ? ' danger' : '') + '">' + svgFor(t) + c[t] + '</span>';
  });
  return html || '<span class="mini">なし</span>';
}

function renderGame() {
  const v = view;
  if (!v || !v.players) return;
  /* 上段: 他プレイヤー */
  const others = $('others-row'); others.innerHTML = '';
  v.players.filter(p => p.id !== v.myId).forEach(p => {
    const div = document.createElement('div');
    div.className = 'other-chip';
    const isTurn = v.current ? (v.current.to === p.id || v.current.from === p.id) : (v.starterId === p.id && v.gamePhase === 'play');
    if (isTurn) div.classList.add('turn');
    if (sel.mode === 'play' && isMyPlayTurn()) div.classList.add('selectable');
    if (sel.target === p.id) div.classList.add('picked');
    div.innerHTML = '<div class="nm"></div><div>手札 ' + p.handCount + '枚' + (p.connected ? '' : '・切断中') + '</div><div class="front-mini">' + countsHtml(p.front, true) + '</div>';
    div.children[0].textContent = p.name;
    const st = v.stamps && v.stamps[p.id];
    if (st && st.until > Date.now()) {
      const sp = document.createElement('span');
      sp.className = 'stamp-pop'; sp.textContent = STAMPS[st.idx];
      div.appendChild(sp);
    }
    div.addEventListener('click', () => {
      if (sel.mode === 'play' && isMyPlayTurn()) { sel.target = p.id; playSe('pass'); renderGame(); }
      else if (sel.mode === 'pass' && v.current && v.current.allowedTargets.indexOf(p.id) >= 0) { sel.target = p.id; renderGame(); }
    });
    others.appendChild(div);
  });
  /* 中段: 流れ */
  const flow = $('flow-text'), fc = $('flow-card');
  fc.innerHTML = '';
  if (v.gamePhase === 'reveal' && v.lastReveal) {
    const placed = v.players.find(p => p.id === v.lastReveal.placedTo);
    flow.innerHTML = '正体は <span class="decl"></span> でした。' + (placed ? placed.name : '') + ' が引き取りました';
    flow.querySelector('.decl').textContent = L.TYPE_NAMES[v.lastReveal.card];
    fc.innerHTML = '<div class="cardface">' + svgFor(v.lastReveal.card) + '<span>' + L.TYPE_NAMES[v.lastReveal.card] + '</span></div>';
  } else if (v.current) {
    const from = v.players.find(p => p.id === v.current.from);
    const to = v.players.find(p => p.id === v.current.to);
    flow.innerHTML = '<b></b> → <b></b> へ <span class="decl"></span> と宣言';
    const bs = flow.querySelectorAll('b');
    bs[0].textContent = from ? from.name : '?'; bs[1].textContent = to ? to.name : '?';
    flow.querySelector('.decl').textContent = '「' + L.TYPE_NAMES[v.current.declared] + '」';
    fc.innerHTML = '<div class="cardback"></div>';
  } else if (v.gamePhase === 'play') {
    const st = v.players.find(p => p.id === v.starterId);
    flow.textContent = (st ? st.name : '') + ' がカードを出す番です';
  } else flow.textContent = '';
  const tt = $('timer-text');
  if (v.reconnectLeft != null) { tt.textContent = ''; }
  else if (v.timeLeft != null && (v.gamePhase === 'play' || v.gamePhase === 'decide')) {
    tt.textContent = v.timeLeft + '秒';
    tt.classList.toggle('low', v.timeLeft <= 5);
  } else tt.textContent = '';
  /* 下段: 自分の場 */
  const mf = $('my-front');
  const myKinds = new Set(v.myFront).size;
  let fh = '<h4>自分の場</h4><div class="front-list">';
  const fcMap = {};
  v.myFront.forEach(t => { fcMap[t] = (fcMap[t] || 0) + 1; });
  L.TYPES.forEach(t => {
    if (!fcMap[t]) return;
    const danger = fcMap[t] >= 3 || myKinds >= 7;
    fh += '<div class="front-row' + (danger ? ' danger' : '') + '">' + svgFor(t) + L.TYPE_NAMES[t] + ' ×' + fcMap[t] + '</div>';
  });
  mf.innerHTML = fh + '</div>' + (v.myFront.length === 0 ? '<div>まだありません</div>' : '');
  /* 自分の手札 */
  const mh = $('my-hand');
  const handMap = {};
  v.myHand.forEach(t => { handMap[t] = (handMap[t] || 0) + 1; });
  let hh = '<h4>自分の手札（' + v.myHand.length + '枚）</h4><div id="hand-groups">';
  L.TYPES.forEach(t => {
    const n = handMap[t] || 0;
    hh += '<div class="hand-group' + (n === 0 ? ' empty' : '') + (sel.card === t ? ' selected' : '') + '" data-type="' + t + '">' +
      svgFor(t) + '<span class="tn">' + L.TYPE_NAMES[t] + '</span><span class="cnt">×' + n + '</span></div>';
  });
  mh.innerHTML = hh + '</div>';
  mh.querySelectorAll('.hand-group').forEach(el => {
    el.addEventListener('click', () => {
      const t = el.getAttribute('data-type');
      if (!handMap[t]) return;
      if (sel.mode === 'play' && isMyPlayTurn()) { sel.card = t; sel.declared = t; renderGame(); }
    });
  });
  renderActionPanel();
  renderStamps();
  /* 切断待ち */
  const wo = $('wait-overlay');
  if (v.reconnectLeft != null) {
    $('wait-text').textContent = (v.disconnectedName || 'プレイヤー') + ' の再接続を待っています… 残り ' + v.reconnectLeft + '秒';
    wo.classList.remove('hidden');
  } else wo.classList.add('hidden');
  /* 結果 */
  const ro = $('result-overlay');
  if (v.phase === 'over' && v.loser) {
    const loser = v.players.find(p => p.id === v.loser);
    const reasons = { four: '同じ生き物が4枚揃いました', eight: '8種類すべてが揃いました', nohand: '出す番で手札がありませんでした' };
    $('result-text').textContent = '敗者は ' + (loser ? loser.name : '?') + ' です。\n' + (reasons[v.loseReason] || '');
    $('btn-rematch').classList.toggle('hidden', !v.isHost);
    ro.classList.remove('hidden');
  } else ro.classList.add('hidden');
}

function isMyPlayTurn() {
  return view && view.gamePhase === 'play' && view.starterId === view.myId;
}
function isMyDecideTurn() {
  return view && view.gamePhase === 'decide' && view.current && view.current.to === view.myId;
}

function declGridHtml(selected) {
  let h = '<div class="decl-grid">';
  L.TYPES.forEach(t => {
    h += '<button data-decl="' + t + '" class="' + (selected === t ? 'selected' : '') + '">' + svgFor(t) + '<span>' + L.TYPE_NAMES[t] + '</span></button>';
  });
  return h + '</div>';
}

function renderActionPanel() {
  const ap = $('action-panel');
  const v = view;
  if (!v) { ap.innerHTML = ''; return; }
  if (isMyPlayTurn() && sel.mode === 'play') {
    ap.innerHTML = '<div class="panel-label">カード→相手→宣言→渡す</div>' + declGridHtml(sel.declared) +
      '<button id="act-send" class="btn primary" ' + ((sel.card && sel.target && sel.declared) ? '' : 'disabled') + '>渡す</button>';
    ap.querySelectorAll('[data-decl]').forEach(b => b.addEventListener('click', () => { sel.declared = b.getAttribute('data-decl'); renderGame(); }));
    const send = $('act-send');
    if (send) send.addEventListener('click', () => {
      sendAction({ t: 'play', card: sel.card, to: sel.target, declared: sel.declared });
      playSe('pass'); resetSel();
    });
    return;
  }
  if (isMyDecideTurn()) {
    if (sel.mode === 'play') {
      const canPass = v.current.canPass;
      ap.innerHTML = '<div class="panel-label">宣言は本当か嘘か、または回す</div>' +
        '<button id="act-true" class="btn primary">本当</button>' +
        '<button id="act-false" class="btn primary">嘘</button>' +
        (canPass ? '<button id="act-pass" class="btn">回す</button>' : '<div class="panel-label">回せる相手がいないため判定必須</div>');
      $('act-true').addEventListener('click', () => { sendAction({ t: 'judge', claimTrue: true }); resetSel(); });
      $('act-false').addEventListener('click', () => { sendAction({ t: 'judge', claimTrue: false }); resetSel(); });
      const pb = $('act-pass');
      if (pb) pb.addEventListener('click', () => { sel.mode = 'pass'; sel.target = null; sel.declared = v.current.declared; renderGame(); });
      return;
    }
    if (sel.mode === 'pass') {
      let h = '<div class="panel-label">回す：中を見るか選んでください</div>';
      if (sel.peekChoice === null) {
        h += '<button id="act-peek" class="btn">中を見る</button><button id="act-nopeek" class="btn">見ずに回す</button>';
      } else {
        if (sel.peekChoice === 'see' && sel.peeked) {
          h += '<div class="panel-label">中身は「' + L.TYPE_NAMES[sel.peeked] + '」でした</div>';
        } else if (sel.peekChoice === 'see') {
          h += '<div class="panel-label">確認中…</div>';
        } else {
          h += '<div class="panel-label">見ずに回します</div>';
        }
        h += '<div class="panel-label">渡す相手（上段タップ）と宣言</div>' + declGridHtml(sel.declared) +
          '<button id="act-pass-send" class="btn primary" ' + (sel.target ? '' : 'disabled') + '>回す</button>' +
          '<button id="act-pass-cancel" class="btn small">やめる</button>';
      }
      ap.innerHTML = h;
      const pk = $('act-peek'), np = $('act-nopeek');
      if (pk) pk.addEventListener('click', () => {
        sel.peekChoice = 'see';
        if (isHost) { sel.peeked = hostState.game.current.card; renderGame(); }
        else sendAction({ t: 'peek' });
        renderGame();
      });
      if (np) np.addEventListener('click', () => { sel.peekChoice = 'blind'; renderGame(); });
      ap.querySelectorAll('[data-decl]').forEach(b => b.addEventListener('click', () => { sel.declared = b.getAttribute('data-decl'); renderGame(); }));
      const ps = $('act-pass-send');
      if (ps) ps.addEventListener('click', () => {
        sendAction({ t: 'pass', to: sel.target, declared: sel.declared });
        playSe('pass'); resetSel();
      });
      const pc = $('act-pass-cancel');
      if (pc) pc.addEventListener('click', () => { resetSel(); renderGame(); });
      return;
    }
  }
  ap.innerHTML = '<div class="panel-label">' + (v.gamePhase === 'reveal' ? '公開中…' : '他のプレイヤーの番です') + '</div>';
}

function onPeekResult(msg) {
  sel.peeked = msg.card;
  if (sel.declared === (view && view.current ? view.current.declared : null)) sel.declared = msg.card;
  renderGame();
}

let stampCooldownUntil = 0;
function renderStamps() {
  const bar = $('stamp-bar');
  if (bar.dataset.built) return;
  bar.dataset.built = '1';
  bar.innerHTML = '<span class="stamp-label">スタンプ</span>' + STAMPS.map((s, i) => '<button data-stamp="' + i + '">' + s + '</button>').join('');
  bar.querySelectorAll('[data-stamp]').forEach(b => b.addEventListener('click', () => {
    const now = Date.now();
    if (now < stampCooldownUntil) return;
    stampCooldownUntil = now + 3000;
    sendStamp(parseInt(b.getAttribute('data-stamp'), 10));
    bar.querySelectorAll('button').forEach(x => { x.disabled = true; });
    setTimeout(() => bar.querySelectorAll('button').forEach(x => { x.disabled = false; }), 3000);
  }));
}

/* ---------- ホーム画面に追加 (Junderと同じ方式) ---------- */
let deferredInstallPrompt = null;
function isStandalone() {
  return (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches)) || window.navigator.standalone === true;
}
function isIOSDevice() {
  const ua = window.navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1);
}
function refreshInstallButton() {
  const b = $('btn-install');
  if (b) b.classList.toggle('hidden', isStandalone());
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  refreshInstallButton();
});
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; refreshInstallButton(); });
async function onInstallClick() {
  if (deferredInstallPrompt) {
    const evp = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await evp.prompt();
      try { await evp.userChoice; } catch (e) { /* ignore */ }
      return;
    } catch (e) { /* プロンプトを表示できない場合は手順案内へ切り替える */ }
  }
  $('install-steps-ios').classList.toggle('hidden', !isIOSDevice());
  $('install-steps-other').classList.toggle('hidden', isIOSDevice());
  $('install-sheet').classList.remove('hidden');
}

/* ================= 初期化 ================= */
document.addEventListener('DOMContentLoaded', () => {
  $('input-name').value = saved.name || '';
  $('chk-se').checked = !!saved.se;
  $('chk-bgm').checked = !!saved.bgm;
  const params = new URLSearchParams(location.search);
  const roomParam = params.get('room');
  if (roomParam) $('input-code').value = roomParam.toUpperCase();

  document.body.addEventListener('pointerdown', ensureAudio, { once: false });
  $('chk-se').addEventListener('change', e => { saved.se = e.target.checked; persist(); });
  $('chk-bgm').addEventListener('change', e => { saved.bgm = e.target.checked; persist(); if (saved.bgm) startBgm(); else stopBgm(); });
  $('input-name').addEventListener('change', e => { saved.name = e.target.value.trim(); persist(); });

  $('btn-create').addEventListener('click', () => {
    saved.name = $('input-name').value.trim(); persist();
    if (!saved.name) { $('title-msg').textContent = '名前を入力してください'; return; }
    $('title-msg').textContent = 'ルームを作成しています…';
    createRoom();
  });
  $('btn-join').addEventListener('click', () => {
    saved.name = $('input-name').value.trim(); persist();
    const code = $('input-code').value.trim().toUpperCase();
    if (!saved.name) { $('title-msg').textContent = '名前を入力してください'; return; }
    if (code.length !== 6) { $('title-msg').textContent = '招待コードは6文字です'; return; }
    $('title-msg').textContent = '接続しています…';
    joinRoom(code);
  });
  refreshInstallButton();
  $('btn-install').addEventListener('click', onInstallClick);
  $('btn-install-close').addEventListener('click', () => $('install-sheet').classList.add('hidden'));
  $('install-sheet').addEventListener('click', e => { if (e.target === $('install-sheet')) $('install-sheet').classList.add('hidden'); });
  $('btn-rules-title').addEventListener('click', () => show('screen-rules'));
  $('btn-rules-room').addEventListener('click', () => show('screen-rules'));
  $('btn-rules-game').addEventListener('click', () => show('screen-rules'));
  $('btn-rules-back').addEventListener('click', () => show(prevScreen === 'screen-rules' ? 'screen-title' : prevScreen));
  $('select-timer').addEventListener('change', e => {
    if (!isHost) return;
    saved.timer = parseInt(e.target.value, 10); persist();
    if (hostState) { hostState.timerSec = saved.timer; hostBroadcast(); }
  });
  $('btn-copy-url').addEventListener('click', () => {
    const url = location.origin + location.pathname + '?room=' + roomCode;
    if (navigator.clipboard) navigator.clipboard.writeText(url);
    $('room-msg').textContent = '招待URLをコピーしました';
  });
  $('btn-start').addEventListener('click', () => {
    if (isHost && hostState) { show('screen-game'); hostStartGame(); }
  });
  $('btn-leave-room').addEventListener('click', () => location.href = location.pathname);
  $('btn-back-room').addEventListener('click', () => {
    if (isHost && hostState) { hostState.game = null; hostState.phase = 'lobby'; hostClearTimer(); hostBroadcast(); }
    show('screen-room');
    if (!isHost) { /* ゲストはホストのロビー遷移ビューで画面が変わる */ show('screen-room'); }
  });
  $('btn-rematch').addEventListener('click', () => {
    if (isHost && hostState && hostState.game) {
      const loserId = hostState.game.loser;
      hostStartGame(loserId);
    }
  });
  // ゲストがロビーに戻ったビューの描画用にルーム画面でも定期描画
  setInterval(() => { if (view && !isHost) render(); if (view && isHost && document.querySelector('.screen.active').id === 'screen-room') renderRoom(); }, 800);
});
