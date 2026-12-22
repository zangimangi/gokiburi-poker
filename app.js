'use strict';
/* ゴキブリポーカー v1.0.5 - PeerJS ホスト権威クライアント */
const L = window.GameLogic;
const PEER_PREFIX = 'gokiburi-poker-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYER_COLORS = ['#e4572e','#2e86e4','#3fae4a','#d9a41c','#9b4de4','#e44e9b'];
const STAMP_ART = [
  // 0 ニヤリ
  '<svg viewBox="0 0 48 48" aria-label="ニヤリ"><circle cx="24" cy="24" r="21" fill="#e0cd9e" stroke="#4a3220" stroke-width="2.5"/><path d="M11 15 Q17 11 23 14 M27 13 Q34 12 38 15" fill="none" stroke="#4a3220" stroke-width="2.6" stroke-linecap="round"/><path d="M12 23 Q17 20 22 23 M27 22 Q32 20 36 21" fill="none" stroke="#4a3220" stroke-width="2.6" stroke-linecap="round"/><path d="M14 33 Q24 38 35 31" fill="none" stroke="#4a3220" stroke-width="2.8" stroke-linecap="round"/></svg>',
  // 1 疑いの目
  '<svg viewBox="0 0 48 48" aria-label="疑い"><circle cx="24" cy="24" r="21" fill="#e0cd9e" stroke="#4a3220" stroke-width="2.5"/><path d="M11 12 Q18 6 25 10 M28 16 Q34 15 38 17" fill="none" stroke="#4a3220" stroke-width="2.6" stroke-linecap="round"/><circle cx="17" cy="23" r="2.2" fill="#4a3220"/><circle cx="32" cy="23" r="2.2" fill="#4a3220"/><path d="M15 34 L34 34" stroke="#4a3220" stroke-width="2.8" stroke-linecap="round"/></svg>',
  // 2 笑顔
  '<svg viewBox="0 0 48 48" aria-label="笑顔"><circle cx="24" cy="24" r="21" fill="#e0cd9e" stroke="#4a3220" stroke-width="2.5"/><path d="M11 22 Q15 17 20 22 M28 22 Q33 17 37 22" fill="none" stroke="#4a3220" stroke-width="2.6" stroke-linecap="round"/><path d="M15 29 Q24 39 33 29 Q24 33 15 29 Z" fill="#4a3220"/><circle cx="9" cy="29" r="2.4" fill="#d88f7a" opacity=".7"/><circle cx="39" cy="29" r="2.4" fill="#d88f7a" opacity=".7"/></svg>',
  // 3 ウインク＋舌出し
  '<svg viewBox="0 0 48 48" aria-label="ウインク"><circle cx="24" cy="24" r="21" fill="#e0cd9e" stroke="#4a3220" stroke-width="2.5"/><path d="M11 21 Q15 25 20 21" fill="none" stroke="#4a3220" stroke-width="2.6" stroke-linecap="round"/><circle cx="32" cy="21" r="2.3" fill="#4a3220"/><path d="M15 30 Q24 34 33 30" fill="none" stroke="#4a3220" stroke-width="2.6" stroke-linecap="round"/><path d="M20 32.5 L28 32.5 L28 38 Q24 41 20 38 Z" fill="#e88a97" stroke="#4a3220" stroke-width="2"/></svg>',
  // 4 サングラス
  '<svg viewBox="0 0 48 48" aria-label="サングラス"><circle cx="24" cy="24" r="21" fill="#e0cd9e" stroke="#4a3220" stroke-width="2.5"/><path d="M6 17 L42 17 L40 26 Q39 30 34 30 L28 30 Q24 30 24 26 Q24 30 20 30 L14 30 Q9 30 8 26 Z" fill="#241a12" stroke="#241a12" stroke-width="2" stroke-linejoin="round"/><path d="M11 20 L20 20 M28 20 L37 20" stroke="#e0cd9e" stroke-width="2" opacity=".55"/><path d="M16 37 Q24 40 32 36" fill="none" stroke="#4a3220" stroke-width="2.6" stroke-linecap="round"/></svg>',
  // 5 うんち
  '<svg viewBox="0 0 48 48" aria-label="うんち"><circle cx="24" cy="24" r="21" fill="#e0cd9e" stroke="#4a3220" stroke-width="2.5"/><path d="M24 9 Q29 14 27 18 Q36 20 35 27 Q34 30 31 31 Q36 34 34 38 Q32 41 24 41 Q16 41 14 38 Q12 34 17 31 Q14 30 13 27 Q12 20 21 18 Q19 14 24 9 Z" fill="#8a5a2e" stroke="#4a3220" stroke-width="2.2" stroke-linejoin="round"/><circle cx="20" cy="29" r="1.9" fill="#fff"/><circle cx="28" cy="29" r="1.9" fill="#fff"/><circle cx="20.4" cy="29.4" r="1" fill="#241a12"/><circle cx="28.4" cy="29.4" r="1" fill="#241a12"/><path d="M21 34 Q24 36 27 34" fill="none" stroke="#241a12" stroke-width="1.8" stroke-linecap="round"/></svg>'
];
const REVEAL_MS = 3000, RECONNECT_MS = 60000;
const HAND_STACK_THRESHOLD = 13; // 手札がこの枚数以上なら種類別スタック表示に切り替える

/* ---------- カード絵 (SVG簡易表現, 種類ごとに形・色固定) ---------- */
const ART = {
  cockroach: { color: '#c05a1e', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 26 Q8 14 5 6 M44 26 Q56 14 59 6" fill="none"/><path d="M19 34 L6 30 M18 45 L5 47 M21 54 L11 60 M45 34 L58 30 M46 45 L59 47 M43 54 L53 60" fill="none"/><ellipse cx="32" cy="38" rx="15" ry="19" fill="#c05a1e"/><path d="M32 21 L32 56 M20 34 Q32 39 44 34 M20 44 Q32 49 44 44" fill="none" stroke-width="2"/><path d="M21 24 Q32 16 43 24 L41 33 Q32 28 23 33 Z" fill="#8a3c10"/><circle cx="26" cy="24" r="3.4" fill="#fff"/><circle cx="38" cy="24" r="3.4" fill="#fff"/><circle cx="26.8" cy="24.6" r="1.8" fill="#191007"/><circle cx="37.2" cy="24.6" r="1.8" fill="#191007"/><path d="M28 29 Q32 31 36 29" fill="none" stroke-width="2"/><g fill="#191007" opacity=".16"><circle cx="26" cy="42" r="1.6"/><circle cx="31" cy="46" r="1.6"/><circle cx="37" cy="42" r="1.6"/><circle cx="28" cy="51" r="1.4"/><circle cx="35" cy="51" r="1.4"/></g></g>' },
  rat: { color: '#9aa3ad', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M45 44 Q61 46 59 30 Q58 22 52 20" fill="none" stroke="#d88f9c" stroke-width="4"/><ellipse cx="30" cy="40" rx="17" ry="12" fill="#9aa3ad"/><circle cx="15" cy="33" r="9" fill="#aab3bc"/><circle cx="12" cy="25" r="5" fill="#aab3bc"/><circle cx="12" cy="25" r="2.4" fill="#e8a7b4" stroke-width="2"/><path d="M7 36 L1 34 M7 39 L1 40 M47 48 L47 54 M24 50 L23 56" fill="none" stroke-width="2.5"/><circle cx="13" cy="33" r="3" fill="#fff"/><circle cx="13.8" cy="33.4" r="1.7" fill="#191007"/><circle cx="6" cy="38" r="1.6" fill="#d88f9c" stroke-width="2"/><path d="M10 41 Q13 43 16 41" fill="none" stroke-width="2"/><g fill="#191007" opacity=".15"><circle cx="30" cy="38" r="1.6"/><circle cx="36" cy="43" r="1.6"/><circle cx="25" cy="44" r="1.4"/></g></g>' },
  bat: { color: '#7a4fd0', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M31 26 L12 12 L15 25 L5 21 L11 36 L20 32 L25 42 L29 34 Z" fill="#7a4fd0"/><path d="M33 26 L52 12 L49 25 L59 21 L53 36 L44 32 L39 42 L35 34 Z" fill="#7a4fd0"/><path d="M17 27 Q20 31 19 35 M47 27 Q44 31 45 35" fill="none" stroke-width="2" opacity=".5"/><ellipse cx="32" cy="35" rx="8" ry="10" fill="#9678e8"/><path d="M26 24 L24 14 L30 20 M38 24 L40 14 L34 20" fill="#7a4fd0"/><circle cx="28.6" cy="31" r="2.6" fill="#fff"/><circle cx="35.4" cy="31" r="2.6" fill="#fff"/><circle cx="28.6" cy="31.6" r="1.4" fill="#191007"/><circle cx="35.4" cy="31.6" r="1.4" fill="#191007"/><path d="M28 39 Q32 41 36 39 L34.6 43 L32.8 40.6 L31 43 L29.4 39.8" fill="#fff" stroke-width="1.8"/></g>' },
  fly: { color: '#58b368', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="19" cy="26" rx="10" ry="5.5" fill="#e8f2f2" opacity=".75" transform="rotate(-32 19 26)"/><ellipse cx="45" cy="26" rx="10" ry="5.5" fill="#e8f2f2" opacity=".75" transform="rotate(32 45 26)"/><path d="M24 40 L13 44 M24 48 L14 54 M40 40 L51 44 M40 48 L50 54" fill="none" stroke-width="2.5"/><ellipse cx="32" cy="40" rx="10" ry="15" fill="#58b368"/><path d="M23 34 Q32 38 41 34 M23 44 Q32 48 41 44" fill="none" stroke-width="2"/><circle cx="26" cy="24" r="6.5" fill="#d42a1e"/><circle cx="38" cy="24" r="6.5" fill="#d42a1e"/><g fill="#7d0f08"><circle cx="24" cy="22" r="1.2"/><circle cx="28" cy="25" r="1.2"/><circle cx="25" cy="27" r="1.2"/><circle cx="36" cy="22" r="1.2"/><circle cx="40" cy="25" r="1.2"/><circle cx="39" cy="27" r="1.2"/></g><circle cx="24.5" cy="21.5" r="1.7" fill="#fff" stroke="none"/><circle cx="36.5" cy="21.5" r="1.7" fill="#fff" stroke="none"/><path d="M29 30 Q32 32 35 30" fill="none" stroke-width="2"/><g fill="#191007" opacity=".16"><circle cx="29" cy="42" r="1.5"/><circle cx="35" cy="47" r="1.5"/><circle cx="30" cy="52" r="1.3"/></g></g>' },
  frog: { color: '#37c978', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 44 Q6 50 10 56 L20 54 M50 44 Q58 50 54 56 L44 54" fill="#2ea862"/><ellipse cx="32" cy="41" rx="20" ry="13" fill="#37c978"/><ellipse cx="32" cy="45" rx="12" ry="8" fill="#cdeeb9" stroke-width="2"/><circle cx="20" cy="28" r="7" fill="#37c978"/><circle cx="44" cy="28" r="7" fill="#37c978"/><circle cx="20" cy="28" r="3.6" fill="#fff"/><circle cx="44" cy="28" r="3.6" fill="#fff"/><circle cx="20.8" cy="28.6" r="2" fill="#191007"/><circle cx="43.2" cy="28.6" r="2" fill="#191007"/><path d="M21 43 Q32 50 43 43" fill="none"/><circle cx="15" cy="38" r="2.2" fill="#f2a0b5" stroke="none" opacity=".8"/><circle cx="49" cy="38" r="2.2" fill="#f2a0b5" stroke="none" opacity=".8"/><g fill="#191007" opacity=".15"><circle cx="28" cy="36" r="1.5"/><circle cx="36" cy="35" r="1.5"/><circle cx="32" cy="39" r="1.3"/></g></g>' },
  spider: { color: '#4a4f57', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 30 L12 18 L6 20 M23 38 L8 34 L3 38 M23 45 L10 50 L6 57 M41 30 L52 18 L58 20 M41 38 L56 34 L61 38 M41 45 L54 50 L58 57" fill="none"/><circle cx="32" cy="43" r="13" fill="#4a4f57"/><path d="M23 38 Q32 43 41 38" fill="none" stroke="#e07820" stroke-width="3.5"/><circle cx="32" cy="27" r="8" fill="#5d636e"/><circle cx="27.5" cy="26" r="2.9" fill="#fff"/><circle cx="36.5" cy="26" r="2.9" fill="#fff"/><circle cx="27.5" cy="26.6" r="1.6" fill="#191007"/><circle cx="36.5" cy="26.6" r="1.6" fill="#191007"/><circle cx="23.8" cy="29.5" r="1.1" fill="#fff" stroke-width="1.5"/><circle cx="40.2" cy="29.5" r="1.1" fill="#fff" stroke-width="1.5"/><path d="M29 31 L30.4 34 L32 31.8 L33.6 34 L35 31" fill="#fff" stroke-width="1.6"/><g fill="#e07820" opacity=".55"><circle cx="27" cy="45" r="1.6"/><circle cx="33" cy="49" r="1.6"/><circle cx="37" cy="43" r="1.4"/></g></g>' },
  scorpion: { color: '#e08a1e', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M40 34 Q58 32 56 17 Q55 8 47 9 Q52 16 48 21" fill="#e08a1e"/><path d="M47 9 L51 4 L50 11 Z" fill="#8a4f12"/><path d="M16 30 L7 21 M13 37 L4 38 M15 44 L7 51 M38 46 L44 53 M42 38 L52 40" fill="none" stroke-width="2.5"/><path d="M14 28 Q6 22 8 15 Q14 16 16 22 Z" fill="#c9731a"/><path d="M14 46 Q6 50 9 56 Q15 54 16 49 Z" fill="#c9731a"/><ellipse cx="29" cy="38" rx="16" ry="9.5" fill="#e08a1e"/><path d="M20 31 Q19 38 20 45 M28 29 Q27 38 28 47 M36 30 Q35 38 36 46" fill="none" stroke-width="2"/><circle cx="17" cy="35" r="2.6" fill="#fff"/><circle cx="21.5" cy="34" r="2.2" fill="#fff"/><circle cx="17.6" cy="35.5" r="1.4" fill="#191007"/><circle cx="21.9" cy="34.5" r="1.2" fill="#191007"/><path d="M15 40 Q18 42 21 40.5" fill="none" stroke-width="2"/><g fill="#191007" opacity=".16"><circle cx="29" cy="37" r="1.5"/><circle cx="34" cy="41" r="1.5"/><circle cx="25" cy="42" r="1.3"/></g></g>' },
  stinkbug: { color: '#7ac74f', body: '<g stroke="#191007" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 17 Q15 7 9 5 M40 17 Q49 7 55 5" fill="none"/><path d="M19 30 L7 27 M19 42 L8 47 M45 30 L57 27 M45 42 L56 47" fill="none" stroke-width="2.5"/><path d="M32 12 L47 23 L43 48 Q32 56 21 48 L17 23 Z" fill="#7ac74f"/><path d="M32 24 L39 34 L32 50 L25 34 Z" fill="#5da83a"/><path d="M21 23 Q32 28 43 23" fill="none" stroke-width="2"/><circle cx="26" cy="17" r="3" fill="#fff"/><circle cx="38" cy="17" r="3" fill="#fff"/><circle cx="26.7" cy="17.5" r="1.6" fill="#191007"/><circle cx="37.3" cy="17.5" r="1.6" fill="#191007"/><path d="M29 20.5 Q32 22 35 20.5" fill="none" stroke-width="2"/><g fill="#191007" opacity=".16"><circle cx="24" cy="33" r="1.5"/><circle cx="40" cy="33" r="1.5"/><circle cx="28" cy="44" r="1.3"/><circle cx="37" cy="43" r="1.3"/></g></g>' }
};
function svgFor(type, cls) {
  return '<svg class="' + (cls || '') + '" viewBox="0 0 64 64" aria-label="' + L.TYPE_NAMES[type] + '">' + ART[type].body + '</svg>';
}
function cardFaceHtml(type) { return '<div class="cardface">' + svgFor(type) + '<div class="cband" style="background:' + ART[type].color + '"><span>' + L.TYPE_NAMES[type] + '</span></div></div>'; }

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
let audioCtx = null, bgmTimer = null, bgmNext = 0, noiseBuffer = null;
function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* ignore */ }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  startBgm();
}
function noiseBuf() { if (!audioCtx) return null; if (!noiseBuffer) { noiseBuffer=audioCtx.createBuffer(1,audioCtx.sampleRate,audioCtx.sampleRate); const d=noiseBuffer.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; } return noiseBuffer; }
function noiseBurst({dur,type,from,to,gain,when}) { if(!audioCtx||!saved.se)return; const t=audioCtx.currentTime+(when||0), s=audioCtx.createBufferSource(), f=audioCtx.createBiquadFilter(), g=audioCtx.createGain(); s.buffer=noiseBuf(); f.type=type; f.frequency.setValueAtTime(from,t); if(to) f.frequency.linearRampToValueAtTime(to,t+dur); g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); s.connect(f);f.connect(g);g.connect(audioCtx.destination);s.start(t);s.stop(t+dur); }
function tone(freq,dur,gain,when,type='sine') { if(!audioCtx||!saved.se)return; const t=audioCtx.currentTime+(when||0),o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+dur); }
const SE = {
  pass: () => noiseBurst({dur:.28,type:'bandpass',from:500,to:1400,gain:.20}),
  flip: () => { noiseBurst({dur:.09,type:'highpass',from:1200,to:2200,gain:.14}); tone(200,.07,.08); },
  take: () => { tone(85,.35,.3); noiseBurst({dur:.2,type:'lowpass',from:300,to:100,gain:.12}); },
  knock: () => { noiseBurst({dur:.05,type:'bandpass',from:800,to:800,gain:.14}); noiseBurst({dur:.05,type:'bandpass',from:800,to:800,gain:.14,when:.12}); tone(170,.08,.12); },
  select: () => noiseBurst({dur:.03,type:'highpass',from:1500,to:2200,gain:.06}),
  lose: () => [0,.18,.36].forEach((t)=>{tone(85,.35,.18,t);noiseBurst({dur:.2,type:'lowpass',from:300,to:100,gain:.07,when:t});})
};
function startBgm() {
  if (!audioCtx || !saved.bgm || bgmTimer) return;
  const beat=60/72, roots=[110,87.31,130.81,82.41], fifth=[164.81,130.81,196,123.47], chords=[[220,261.63,329.63],[174.61,220,261.63],[261.63,329.63,392],[164.81,207.65,246.94]];
  bgmNext=audioCtx.currentTime+.08;
  bgmTimer=setInterval(()=>{ if(!saved.bgm||!audioCtx)return; const end=audioCtx.currentTime+.12; while(bgmNext<end){const step=Math.floor(bgmNext/(beat/2))%8, bar=Math.floor(bgmNext/(beat*2))%4, o=audioCtx.createOscillator(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();o.type='triangle';o.frequency.value=step%2?fifth[bar]:roots[bar];f.type='lowpass';f.frequency.value=500;g.gain.setValueAtTime(.045,bgmNext);g.gain.exponentialRampToValueAtTime(.001,bgmNext+.35);o.connect(f);f.connect(g);g.connect(audioCtx.destination);o.start(bgmNext);o.stop(bgmNext+.36); if(step===0||step===4){chords[bar].forEach((n,i)=>{const p=audioCtx.createOscillator(),q=audioCtx.createOscillator(),a=audioCtx.createGain();p.type='sine';q.type='triangle';p.frequency.value=n;q.frequency.value=n*2;a.gain.setValueAtTime(.009,bgmNext);a.gain.exponentialRampToValueAtTime(.001,bgmNext+.5);p.connect(a);q.connect(a);a.connect(audioCtx.destination);p.start(bgmNext+i*.018);q.start(bgmNext+i*.018);p.stop(bgmNext+.51);q.stop(bgmNext+.51);});} bgmNext+=beat/2;} },40);
}
function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }

/* ---------- 画面 ---------- */
const $ = id => document.getElementById(id);
let prevScreen = 'screen-title';
let playStep = { card: null, declared: null };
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
function normalizeCode(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); }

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
  if (peer) { try { peer.destroy(); } catch (e) { /* ignore */ } peer = null; }
  roomCode = genCode();
  isHost = true; hostInit(); hostAddSelf();
  peer = new Peer(peerIdFor(roomCode));
  peer.on('open', () => { enterRoom(); hostBroadcast(); });
  peer.on('error', err => {
    if (err.type === 'unavailable-id') { // コード衝突時は引き直す
      try { peer.destroy(); } catch (e) { /* ignore */ }
      createRoomRetry();
    } else { $('title-msg').textContent = '接続エラー: ' + err.type; $('room-msg').textContent = '接続エラー: ' + err.type; }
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

/* ================= 開発者モード / テストプレイCPU =================
   CPUは通常のゲストと同じ経路を通る仮想ゲストとして実装する:
   参加(join) → ホストからの個別ビュー受信(conn.send) → 行動送信(hostOnGuestMessage)。
   秘匿も通常ゲストと同じく hostMakeView の個別ビューで担保される。 */
let devMode = false;
const cpus = {}; // id -> {id, name, conn, view, pendingKey, actedKey, timer}

function cpuDecide(v, cpuId) {
  if (!v || v.phase !== 'game' || !v.players) return null;
  if (v.gamePhase === 'play' && v.starterId === cpuId) {
    const hand = v.myHand || [];
    if (!hand.length) return null;
    const card = hand[Math.floor(Math.random() * hand.length)];
    const others = v.players.filter(p => p.id !== cpuId);
    if (!others.length) return null;
    const to = others[Math.floor(Math.random() * others.length)].id;
    // 宣言は実物一致を基本に、時々ずらす
    const declared = Math.random() < 0.7 ? card : L.TYPES[Math.floor(Math.random() * L.TYPES.length)];
    return { t: 'play', card: card, to: to, declared: declared };
  }
  if (v.gamePhase === 'decide' && v.current && v.current.to === cpuId) {
    if (v.current.canPass && Math.random() < 0.45) {
      const targets = v.current.allowedTargets || [];
      if (targets.length) {
        const to = targets[Math.floor(Math.random() * targets.length)];
        const declared = Math.random() < 0.5 ? v.current.declared : L.TYPES[Math.floor(Math.random() * L.TYPES.length)];
        return { t: 'pass', to: to, declared: declared };
      }
    }
    // 回せない場合（最後の受け手含む）は必ず判定する
    return { t: 'judge', claimTrue: Math.random() < 0.5 };
  }
  return null;
}
function cpuTurnKey(v) {
  if (!v) return '';
  const c = v.current;
  return [v.phase, v.gamePhase || '', v.starterId || '',
    c ? [c.from, c.to, c.declared, (c.actors || []).length].join('>') : '',
    v.myHand ? v.myHand.length : 0, v.loser || ''].join('|');
}
function cpuReceive(cpu, msg) {
  if (msg && msg.t === 'view') { cpu.view = msg.view; cpuSchedule(cpu); }
}
function cpuSchedule(cpu) {
  const v = cpu.view;
  if (!v || v.phase !== 'game') return;
  if (!cpuDecide(v, cpu.id)) return;
  const key = cpuTurnKey(v);
  if (cpu.actedKey === key || cpu.pendingKey === key) return;
  cpu.pendingKey = key;
  const delay = 1000 + Math.random() * 1500; // 1〜2.5秒（制限時間内に必ず動く）
  cpu.timer = setTimeout(() => {
    cpu.pendingKey = null;
    if (cpu.actedKey === key) return;
    // 発火時点で最新のビューから打ち直し、状態が変わっていたら見送る
    const fresh = cpu.view;
    if (!fresh || cpuTurnKey(fresh) !== key) return;
    const action = cpuDecide(fresh, cpu.id);
    if (!action) return;
    cpu.actedKey = key;
    hostOnGuestMessage(cpu.conn, { t: 'action', action: action });
  }, delay);
}
function addCpu() {
  if (!isHost || !hostState || hostState.phase !== 'lobby') return;
  if (hostState.members.length >= 6) return;
  const n = Object.keys(cpus).length + 1;
  const cpu = {
    id: 'cpu-' + n + '-' + Math.random().toString(36).slice(2, 6),
    name: 'CPU' + n, view: null, pendingKey: null, actedKey: null, timer: null
  };
  cpu.conn = { send: msg => cpuReceive(cpu, msg), close: () => {} };
  cpus[cpu.id] = cpu;
  hostOnGuestMessage(cpu.conn, { t: 'join', token: cpu.id, name: cpu.name });
}
function removeCpu(id) {
  const cpu = cpus[id];
  if (cpu && cpu.timer) clearTimeout(cpu.timer);
  delete cpus[id];
  if (hostState && hostState.phase === 'lobby') {
    hostState.members = hostState.members.filter(m => m.id !== id);
    hostBroadcast();
  }
}
function clearCpus() { Object.keys(cpus).slice().forEach(removeCpu); }

/* ================= ゲスト ================= */
const JOIN_TIMEOUT_MS = 15000;
let joinAttempt = 0, joinTimer = null;
function cleanupGuestPeer() {
  if (joinTimer) { clearTimeout(joinTimer); joinTimer = null; }
  if (hostConn) { try { hostConn.close(); } catch (e) { /* ignore */ } hostConn = null; }
  if (peer && !isHost) { try { peer.destroy(); } catch (e) { /* ignore */ } peer = null; }
}
function joinRoom(code) {
  ensureAudio();
  if (typeof Peer === 'undefined') { $('title-msg').textContent = '通信ライブラリを読み込めませんでした。'; return; }
  const attempt = ++joinAttempt;
  roomCode = normalizeCode(code); isHost = false;
  cleanupGuestPeer();
  let joined = false;
  const isCurrent = () => attempt === joinAttempt;
  const failJoin = message => {
    if (!isCurrent() || joined) return;
    joinAttempt++;
    cleanupGuestPeer();
    $('title-msg').textContent = message;
  };
  joinTimer = setTimeout(() => {
    failJoin('接続がタイムアウトしました。ホストがルームを開いているか、通信環境を確認して、もう一度お試しください。');
  }, JOIN_TIMEOUT_MS);
  peer = new Peer();
  peer.on('open', () => {
    if (!isCurrent()) return;
    hostConn = peer.connect(peerIdFor(roomCode), { reliable: true });
    hostConn.on('open', () => {
      if (!isCurrent()) return;
      hostConn.send({ t: 'join', token: myId, name: saved.name || 'ゲスト' });
    });
    hostConn.on('data', msg => {
      if (!isCurrent()) return;
      if (msg.t === 'view') {
        const wasPhase = view && view.phase;
        view = msg.view;
        if (view.phase === 'lobby' && wasPhase !== 'lobby') show('screen-room');
        if (view.phase === 'game' || view.phase === 'over') show('screen-game');
        if (view.phase === 'lobby') show('screen-room');
        render();
      } else if (msg.t === 'joined') {
        joined = true;
        if (joinTimer) { clearTimeout(joinTimer); joinTimer = null; }
        enterRoom();
      }
      else if (msg.t === 'joinError') { joined = true; failJoinSilent(msg.message); }
      else if (msg.t === 'hostLeft') showGameInvalid('ホストが退室したため、このゲームは無効になりました。');
      else if (msg.t === 'peekResult') onPeekResult(msg);
      else if (msg.t === 'se') playSe(msg.kind);
    });
    hostConn.on('error', err => {
      failJoin('接続エラーが発生しました（' + (err && err.type ? err.type : 'unknown') + '）。通信環境を確認して、もう一度お試しください。');
    });
    hostConn.on('iceStateChanged', state => {
      if (state === 'failed') failJoin('相手と接続できませんでした。通信環境（Wi-Fi／モバイル回線）を確認して、もう一度お試しください。');
      else if (state === 'disconnected' && !joined) { /* 一時的な切断はタイムアウト判定に任せる */ }
    });
    hostConn.on('close', () => {
      if (!joined) failJoin('接続が切れました。もう一度お試しください。');
      else onHostGone();
    });
  });
  peer.on('error', err => {
    if (!isCurrent() || joined) return;
    if (err.type === 'peer-unavailable') failJoin('そのコードのルームが見つかりません');
    else failJoin('接続エラー: ' + err.type + '。通信環境を確認して、もう一度お試しください。');
  });
  function failJoinSilent(message) {
    // ホストから明示的に拒否された場合: 理由を表示し、再試行できるよう後片付けする
    if (joinTimer) { clearTimeout(joinTimer); joinTimer = null; }
    joinAttempt++;
    cleanupGuestPeer();
    $('title-msg').textContent = message;
    $('room-msg').textContent = message;
  }
}
function onHostGone() {
  showGameInvalid('ホストとの接続が切れたため、このゲームは無効になりました。');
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
let popupGuard = 0;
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
    if (devMode && view.isHost && view.phase === 'lobby' && m.id.indexOf('cpu-') === 0) {
      const rb = document.createElement('button');
      rb.className = 'btn small'; rb.textContent = '外す';
      rb.addEventListener('click', () => removeCpu(m.id));
      li.appendChild(rb);
    }
    ul.appendChild(li);
  });
  const cc = $('cpu-controls');
  if (cc) {
    const showCpu = devMode && view.isHost && view.phase === 'lobby';
    cc.classList.toggle('hidden', !showCpu);
    if (showCpu) {
      $('btn-add-cpu').disabled = (view.members || []).length >= 6;
      $('cpu-note').textContent = '自分＋CPU・ゲストで最大6人まで';
    }
  }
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
  const colorOf = id => PLAYER_COLORS[Math.max(0, v.players.findIndex(x => x.id === id)) % PLAYER_COLORS.length];
  const mine = isMyPlayTurn() || isMyDecideTurn(); const screen = $('screen-game');
  screen.classList.toggle('my-turn', mine); if (mine) screen.style.setProperty('--mycolor', colorOf(v.myId));
  const activeKey = v.current && [v.current.from,v.current.to,v.current.declared,(v.current.actors||[]).length].join('|');
  if (activeKey && activeKey !== renderGame._currentKey) { const d=$('decl-overlay'); $('decl-big').textContent=L.TYPE_NAMES[v.current.declared]+'！'; d.classList.remove('hidden'); setTimeout(()=>d.classList.add('hidden'),900); }
  const wasMine=!!renderGame._mine; if(mine&&!wasMine) playSe('knock'); renderGame._mine=mine;
  renderGame._currentKey = activeKey;
  /* 上段: 他プレイヤー */
  const others = $('others-row'); others.innerHTML = '';
  v.players.filter(p => p.id !== v.myId).forEach(p => {
    const div = document.createElement('div');
    div.className = 'other-chip';
    const isTurn = v.current ? (v.current.to === p.id || v.current.from === p.id) : (v.starterId === p.id && v.gamePhase === 'play');
    if (isTurn) div.classList.add('turn');
    if (sel.mode === 'play' && isMyPlayTurn()) div.classList.add('selectable');
    if (sel.target === p.id) div.classList.add('picked');
    const fm={}; p.front.forEach(t=>fm[t]=(fm[t]||0)+1); const top=L.TYPES.slice().sort((a,b)=>(fm[b]||0)-(fm[a]||0))[0], danger=Object.values(fm).some(n=>n>=3)||Object.keys(fm).length>=7;
    div.innerHTML = '<div class="nm" style="--pc:'+colorOf(p.id)+'"></div><div>手札 ' + p.handCount + '枚</div><div class="front-summary'+(danger?' danger':'')+'">場'+p.front.length+'枚 '+(p.front.length?svgFor(top)+'×'+fm[top]:'')+'</div>';
    div.children[0].textContent = p.name;
    const st = v.stamps && v.stamps[p.id];
    if (st && st.until > Date.now()) {
      const sp = document.createElement('span');
      sp.className = 'stamp-pop'; sp.innerHTML = STAMP_ART[st.idx];
      div.appendChild(sp);
    }
    div.addEventListener('pointerdown', () => {
      if (sel.mode === 'pass' && v.current && v.current.allowedTargets.includes(p.id)) { sel.target=p.id; renderGame(); }
      else openFront(p);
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
    fc.innerHTML = cardFaceHtml(v.lastReveal.card);
  } else if (v.current) {
    const from = v.players.find(p => p.id === v.current.from);
    const to = v.players.find(p => p.id === v.current.to);
    flow.innerHTML = '<b></b> → <b></b> へ <span class="decl"></span> と宣言';
    const bs = flow.querySelectorAll('b');
    bs[0].textContent = from ? from.name : '?'; bs[1].textContent = to ? to.name : '?';
    flow.querySelector('.decl').textContent = '「' + L.TYPE_NAMES[v.current.declared] + '」';
    fc.innerHTML = '<div class="cardback' + (sel.peeked ? ' peeked' : '') + '"></div>';
  } else if (v.gamePhase === 'play') {
    const st = v.players.find(p => p.id === v.starterId);
    flow.textContent = (st ? st.name : '') + ' がカードを出す番です';
  } else flow.textContent = '';
  if (activeKey && activeKey !== renderGame._slideKey) { fc.classList.remove('slide-in'); void fc.offsetWidth; fc.classList.add('slide-in'); playSe('pass'); }
  renderGame._slideKey=activeKey;
  const ov=$('reveal-overlay'); if(v.gamePhase==='reveal'&&v.lastReveal){ov.classList.remove('hidden');$('reveal-card').innerHTML=cardFaceHtml(v.lastReveal.card);$('reveal-word').textContent=v.lastReveal.card===v.lastReveal.declared?'本当！':'ウソ！';}else ov.classList.add('hidden');
  const bar=$('timer-bar'),fill=$('timer-bar-fill'),tt=$('timer-text'),showTimer=v.reconnectLeft==null&&v.timerSec>0&&(v.gamePhase==='play'||v.gamePhase==='decide');
  bar.classList.toggle('hidden',!showTimer); if(showTimer){fill.style.width=(v.timeLeft/v.timerSec*100)+'%';fill.classList.toggle('low',v.timeLeft<=10);tt.textContent=v.timeLeft<=10?v.timeLeft+'秒':'';}else tt.textContent='';
  /* 下段: 自分の場 */
  const mf = $('my-front');
  const myKinds = new Set(v.myFront).size;
  let fh = '<h4>自分の場</h4>';
  const fcMap = {};
  v.myFront.forEach(t => { fcMap[t] = (fcMap[t] || 0) + 1; });
  L.TYPES.forEach(t => {
    if (!fcMap[t]) return;
    const danger = fcMap[t] >= 3 || myKinds >= 7;
    if(fcMap[t]===Math.max(0,...Object.values(fcMap))) fh += '<div class="front-summary' + (danger?' danger':'') + '">' + v.myFront.length + '枚 ' + svgFor(t) + '×' + fcMap[t] + '</div>';
  });
  mf.innerHTML = fh + (v.myFront.length === 0 ? '<div>まだありません</div>' : '');
  /* 自分の手札 */
  const mh = $('my-hand');
  const handMap = {};
  v.myHand.forEach(t => { handMap[t] = (handMap[t] || 0) + 1; });
  if (v.myHand.length >= HAND_STACK_THRESHOLD) {
    /* 枚数が多いときは種類別スタック表示（扇状だと画面を圧迫するため） */
    const stackTypes = L.TYPES.filter(t => handMap[t]);
    const availW = Math.max(140, mh.clientWidth - 10);
    const gapPx = 6, k = stackTypes.length;
    const uS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1;
    const w = Math.max(30, Math.min(Math.floor(52 * uS), Math.floor((availW - gapPx * (k - 1)) / k)));
    const hgt = Math.round(w * 64 / 50);
    let sh = '<h4>自分の手札（' + v.myHand.length + '枚）</h4><div class="hand-stacks">';
    stackTypes.forEach(t => {
      sh += '<div class="hand-stack' + (isMyPlayTurn() && sel.card === t ? ' selected' : '') + '" data-type="' + t + '" style="width:' + w + 'px">' +
        cardFaceHtml(t).replace('class="cardface"', 'class="cardface stack-face" style="width:' + w + 'px;height:' + hgt + 'px"') +
        '<span class="stack-badge">×' + handMap[t] + '</span></div>';
    });
    mh.innerHTML = sh + '</div>';
    mh.querySelectorAll('.hand-stack').forEach(el => el.addEventListener('pointerdown', () => {
      if (!isMyPlayTurn()) return;
      playSe('select'); sel.card = el.dataset.type; sel.declared = el.dataset.type;
      openPlayDeclare(el.dataset.type);
    }));
  } else {
  let hh = '<h4>自分の手札（' + v.myHand.length + '枚）</h4><div class="fan-wrap">';
  const ordered = L.TYPES.flatMap(t => v.myHand.filter(x => x === t));
  const uScale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1;
  const cardW = 52 * uScale;
  const availW = Math.max(140, mh.clientWidth - 10);
  const totalW = ordered.length * cardW;
  const spread = Math.min(40, ordered.length * 3.2), overlap = ordered.length > 1 ? Math.min(cardW * .72, Math.max(0, (totalW - Math.min(totalW, availW)) / (ordered.length - 1))) : 0;
  const selectedIndex = isMyPlayTurn() ? ordered.findIndex(t => t === sel.card) : -1;
  ordered.forEach((t, i) => {
    const angle = ordered.length > 1 ? -spread / 2 + spread * i / (ordered.length - 1) : 0;
    hh += '<div class="fan-card' + (i === selectedIndex ? ' selected' : '') + '" data-type="' + t + '" style="transform:rotate(' + angle + 'deg);margin-left:' + (i ? -overlap : 0) + 'px;z-index:' + (i === selectedIndex ? 5 : i + 1) + '">' + cardFaceHtml(t).replace('class="cardface"', 'class="cardface fan-face"') + '</div>';
  });
  mh.innerHTML = hh + '</div>';
  mh.querySelectorAll('.fan-card').forEach(el => el.addEventListener('pointerdown', () => {
    if (!isMyPlayTurn()) return;
    playSe('select'); sel.card = el.dataset.type; sel.declared = el.dataset.type;
    openPlayDeclare(el.dataset.type);
  }));
  }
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
    $('result-text').textContent = (loser ? loser.name : '?') + ' の負け'; $('result-reason').textContent = reasons[v.loseReason] || '';
    $('btn-rematch').classList.toggle('hidden', !v.isHost);
    ro.classList.remove('hidden');
  } else ro.classList.add('hidden');
}

function openFront(player) {
  if(!player)return; const counts={}; (player.front||[]).forEach(t=>counts[t]=(counts[t]||0)+1); const kinds=Object.keys(counts).length, body=$('front-popup-body');
  $('front-popup-title').textContent=player.name+'の場'; body.innerHTML='';
  L.TYPES.forEach(t=>{if(!counts[t])return;const row=document.createElement('div');row.className='front-row'+((counts[t]>=3||kinds>=7)?' danger':'');row.innerHTML=svgFor(t)+' '+L.TYPE_NAMES[t]+' ×'+counts[t];body.appendChild(row);});
  const hand=document.createElement('div');hand.textContent='手札 '+player.handCount+'枚';body.appendChild(hand);popupGuard = Date.now(); $('front-popup').classList.remove('hidden');
}

function openPlayDeclare(cardType) {
  playStep = { card: cardType, declared: cardType }; $('play-popup-title').textContent = '何と宣言しますか';
  const body = $('play-popup-body'); body.innerHTML = declGridHtml(null); popupGuard = Date.now(); $('play-popup').classList.remove('hidden');
  body.querySelectorAll('[data-decl]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); playStep.declared = b.dataset.decl; sel.declared = playStep.declared; playSe('select'); openPlayTarget(); }));
}
function openPlayTarget() {
  $('play-popup-title').textContent = '誰に渡しますか'; const body = $('play-popup-body'); body.innerHTML = '';
  view.players.filter(p => p.id !== view.myId).forEach(p => {
    const counts = {}; (p.front || []).forEach(t => counts[t] = (counts[t] || 0) + 1);
    const kinds = Object.keys(counts).length, danger = Object.values(counts).some(n => n >= 3) || kinds >= 7;
    const row = document.createElement('div'); row.className = 'play-target-row' + (danger ? ' danger' : '');
    row.innerHTML = '<span class="nm" style="--pc:' + PLAYER_COLORS[Math.max(0, view.players.findIndex(x => x.id === p.id)) % PLAYER_COLORS.length] + '">' + p.name + '</span><span>手札 ' + p.handCount + '枚</span><span class="mini">' + L.TYPES.filter(t => counts[t]).map(t => svgFor(t) + '×' + counts[t]).join(' ') + '</span>';
    row.addEventListener('pointerdown', () => { sendAction({t:'play', card:playStep.card, to:p.id, declared:playStep.declared}); playSe('pass'); $('play-popup').classList.add('hidden'); resetSel(); }); body.appendChild(row);
  });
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
    ap.innerHTML = '<div class="panel-label">手札からカードを選んでください</div>';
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
  bar.innerHTML = '<span class="stamp-label">スタンプ</span>' + STAMP_ART.map((s, i) => '<button data-stamp="' + i + '">' + s + '</button>').join('') +
    '<button id="btn-leave-game" class="btn small leave-btn">退室</button>';
  bar.querySelectorAll('[data-stamp]').forEach(b => b.addEventListener('click', () => {
    const now = Date.now();
    if (now < stampCooldownUntil) return;
    stampCooldownUntil = now + 3000;
    sendStamp(parseInt(b.getAttribute('data-stamp'), 10));
    bar.querySelectorAll('[data-stamp]').forEach(x => { x.disabled = true; });
    setTimeout(() => bar.querySelectorAll('[data-stamp]').forEach(x => { x.disabled = false; }), 3000);
  }));
  $('btn-leave-game').addEventListener('click', leaveGame);
}

/* ---------- ゲーム中の退室 ---------- */
function leaveGame() {
  if (!window.confirm('対局を退室しますか？')) return;
  if (isHost && hostState) {
    // ホスト退室はゲーム即無効。残ったゲストへ先に通知する
    hostState.members.forEach(m => {
      if (m.id !== myId && m.conn && m.connected) { try { m.conn.send({ t: 'hostLeft' }); } catch (e) { /* ignore */ } }
    });
  }
  // ゲストの退室は切断と同じ扱い（ホスト側は60秒再接続待ち→無効）。
  // どちらの場合も本人は待ち時間なく即タイトルへ戻る
  location.href = location.pathname;
}
let invalidShown = false;
function showGameInvalid(message) {
  if (invalidShown) return;
  if (view && view.phase !== 'lobby') {
    invalidShown = true;
    $('wait-text').textContent = message;
    $('wait-overlay').classList.remove('hidden');
    setTimeout(() => { location.href = location.pathname; }, 3500);
  }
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
  $('front-popup-close').addEventListener('click', () => $('front-popup').classList.add('hidden'));
  $('front-popup').addEventListener('click', e => { if (e.target === $('front-popup') && Date.now() - popupGuard > 400) $('front-popup').classList.add('hidden'); });
  $('play-popup-close').addEventListener('click', () => { $('play-popup').classList.add('hidden'); resetSel(); renderGame(); });
  $('play-popup').addEventListener('click', e => { if (e.target === $('play-popup') && Date.now() - popupGuard > 400) { $('play-popup').classList.add('hidden'); resetSel(); renderGame(); } });
  $('input-name').value = saved.name || '';
  $('chk-se').checked = !!saved.se;
  $('chk-bgm').checked = !!saved.bgm;
  const params = new URLSearchParams(location.search);
  const roomParam = params.get('room');
  if (roomParam) $('input-code').value = normalizeCode(roomParam);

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
    const code = normalizeCode($('input-code').value);
    if (!saved.name) { $('title-msg').textContent = '名前を入力してください'; return; }
    if (code.length !== 6) { $('title-msg').textContent = '招待コードは6文字です'; return; }
    $('title-msg').textContent = '接続しています…';
    joinRoom(code);
  });
  $('btn-devmode').addEventListener('click', () => {
    devMode = !devMode;
    $('dev-badge').classList.toggle('hidden', !devMode);
    $('btn-devmode').classList.toggle('dev-on', devMode);
    // 対局中はCPUを外さない（ロビーでのみ一括解除）
    if (!devMode && hostState && hostState.phase === 'lobby') clearCpus();
    render();
  });
  $('btn-add-cpu').addEventListener('click', () => { addCpu(); renderRoom(); });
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
