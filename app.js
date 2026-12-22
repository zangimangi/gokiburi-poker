'use strict';
/* ゴキブリポーカー v1.1.3 - PeerJS ホスト権威クライアント */
const APP_VERSION = '1.1.3';
const L = window.GameLogic;
const PEER_PREFIX = 'gokiburi-poker-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYER_COLORS = ['#e4572e','#2e86e4','#3fae4a','#d9a41c','#9b4de4','#e44e9b'];
const STAMP_ART = [
  '<svg viewBox="0 0 48 48" aria-label="ニヤリ"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#4a3220" d="m10 16 8-3 5 2-7 4Z m15 0 7-3 7 4-8 2Z m-12 7 7-2 4 2-7 3Z m13 0 6-2 5 1-5 3Z m-10 9 6 1 6-3 2 2-6 4-7-1Z"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="疑い"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#4a3220" d="m9 15 8-5 10 1-8 5Z m17 5 8-2 5 3-8 2Z m-11 3 7-2 4 2-7 3Z m14 0 6 1 3 2-7 1Z m-13 11 7-2 2-3 2 1-2 6-7 1Z"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="笑顔"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#4a3220" d="m10 22 5-5 6 5-3 2-4-3-3 3Z m17 0 6-5 5 5-3 2-3-3-4 3Z m-12 7 7 3 4 1 5-1 7-3-2 7-7 5-7-2-6-5Z"/><path fill="#d88f7a" d="m9 29 3-2 2 3-3 2Z m25 1 2-3 3 2-2 3Z"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="ウインク"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#4a3220" d="m10 20 5 4 6-2-2 4-6 1-4-3Z m16 2 6-5 6 2-6 1-4 5Z m-10 8 7 2 8-2-2 4-7 2-6-3Z"/><path fill="#e88a97" d="m20 33 8-2 1 7-4 4-4-3Z"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="サングラス"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#241a12" d="m5 16 17 1 2 9-3 7-8 1-7-5-3-8Z m38 0-17 1-2 9 3 7 8 1 7-5 3-8Z m-20 5 2 1 2-1Z"/><path fill="#75684f" d="m8 19 9 1 3 2-10-1Z m22 1 10-1-2 2-9 1Z"/><path fill="#4a3220" d="m15 36 5 2 5 0 7-2-2 4-7 2-6-2Z"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="うんち"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#71451f" d="m24 8 6 5-3 5 7 3 4 6-4 5 3 5-6 5H17l-5-5 2-5-4-5 3-7 8-3-2-4Z"/><path fill="#986331" d="m24 10 4 4-3 5 8 3 3 5-4 4 2 5-5 4-7-1-3-4 2-4-4-4 3-5 7-2-3-5Z"/><path fill="#b37b3f" d="m24 10 4 4-3 5 5 1-4 3-6-2 4-4Z m-8 15 5 2-2 4-4-1Z m13 8 7-2-2 5-5 2Z"/><path fill="#fff" d="m17 27 5 0 1 5-5 1-2-3Z m10 0 5 0 1 5-5 1-2-3Z"/><path fill="#241a12" d="m19 28 2 1 0 2-2 0Z m11 0 2 1 0 2-2 0Z m-7 8 3 1 3-1-1 2-3 1-2-1Z"/></svg>'
];
const REVEAL_MS = 3000, RECONNECT_MS = 60000;
const HAND_STACK_THRESHOLD = 13; // 手札がこの枚数以上なら種類別スタック表示に切り替える

/* ---------- カード絵 (ローポリSVG, 種類ごとに形・色固定) ---------- */
const ART = {
  cockroach: { color: '#c05a1e', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="#382014" d="M20 24 Q32 17 44 24 L47 46 32 59 17 46Z"/><path fill="#6a351a" d="M32 23 L44 25 46 44 32 56Z"/><path fill="#94501f" d="M18 25 30 22 32 55 19 44Z"/><path fill="#c17a32" d="M21 21 32 16 43 21 41 31 32 28 23 31Z"/><path fill="#d29345" d="M21 21 32 16 32 27 23 29Z"/><path fill="#512913" d="M32 28 41 31 43 45 32 55Z"/><path fill="#ad6328" d="M23 31 32 28 32 55 20 44Z"/><path fill="none" stroke="#321b11" d="M32 28 32 55"/><path fill="#583019" d="M20 33 8 28 4 31 17 38Z M19 40 5 41 3 45 19 45Z M21 47 10 56 11 60 25 51Z M44 33 56 28 60 31 47 38Z M45 40 59 41 61 45 45 45Z M43 47 54 56 53 60 39 51Z"/><path fill="#a7652c" d="M7 29 17 34 14 36 4 31Z M5 42 17 42 15 44 3 45Z M11 56 21 49 22 51 12 59Z M57 29 47 34 50 36 60 31Z M59 42 47 42 49 44 61 45Z M53 56 43 49 42 51 52 59Z"/><path fill="none" stroke="#4a2918" stroke-width="1.2" d="M24 19 18 7 12 3 M28 18 25 7 22 2 M40 19 46 7 52 3 M36 18 39 7 42 2"/><path fill="#a66a32" d="M18 7 12 3 13 5 19 9Z M25 7 22 2 23 5 27 9Z M46 7 52 3 51 5 45 9Z M39 7 42 2 41 5 37 9Z"/><path fill="#b06a2c" d="M19 48 22 51 18 58 14 60Z M45 48 42 51 46 58 50 60Z"/></g>' },
  rat: { color: '#9aa3ad', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="none" stroke="#bd7886" stroke-width="2.4" d="M43 43 Q59 48 57 35 Q56 27 51 25 Q47 23 49 19"/><path fill="none" stroke="#e0a0aa" stroke-width=".7" d="M43 43 Q59 48 57 35"/><path fill="#7f8992" d="M14 35 Q22 25 39 31 L48 38 43 48 22 51 13 44Z"/><path fill="#aab2ba" d="M14 35 23 29 32 33 27 43 16 44Z"/><path fill="#929ca5" d="M32 33 44 35 48 39 42 45 28 43Z"/><path fill="#b7bec4" d="M21 31 33 32 27 39 17 38Z"/><path fill="#aab3bc" d="M11 31 15 26 23 29 25 36 19 41 12 38Z"/><path fill="#b9c1c7" d="M12 25 Q8 16 15 15 Q23 17 22 27Z"/><path fill="#d9929e" d="M14 24 Q12 19 16 19 L19 25Z"/><path fill="#aab3bc" d="M12 36 5 33 2 35 11 40Z"/><path fill="#c18b93" d="M4 34 1 33 2 35 6 36Z"/><path fill="#c18b93" d="M11 39 5 40 2 39 9 37Z"/><path fill="#66717a" d="M22 46 29 47 27 53 23 53Z M39 45 45 43 47 49 43 51Z M17 44 22 45 20 51 16 51Z M43 43 47 42 50 47 46 49Z"/><path fill="#e4e7e9" d="M8 34 2 32 7 35Z M8 37 2 38 8 38Z"/><path fill="#313941" d="M14 32 17 31 18 34 15 35Z"/><path fill="#d78e9b" d="M10 39 12 40 10 42 8 41Z"/></g>' },
  bat: { color: '#7a4fd0', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="#39243e" d="M29 29 8 12 12 28 3 22 8 42 18 36 23 47 30 40Z M35 29 56 12 52 28 61 22 56 42 46 36 41 47 34 40Z"/><path fill="#67405f" d="M29 31 12 15 17 31 8 26 11 39 20 34 25 43 30 38Z M35 31 52 15 47 31 56 26 53 39 44 34 39 43 34 38Z"/><path fill="#4b2d4c" d="M18 31 27 35 23 47 18 37 10 42 8 35Z M46 31 37 35 41 47 46 37 54 42 56 35Z"/><path fill="#79517b" d="M25 30 32 26 39 30 40 43 32 49 24 43Z"/><path fill="#654065" d="M25 30 32 26 32 46 24 42Z"/><path fill="#583653" d="M26 28 24 16 30 22 32 28 34 22 40 16 38 28Z"/><path fill="#986a91" d="M26 28 24 16 30 22Z M38 28 40 16 34 22Z"/><path fill="#30213a" d="M27 33 30 32 30 35 27 35Z M34 32 37 33 37 35 34 35Z"/><path fill="#40283d" d="M26 42 23 51 26 55 29 50 32 53 35 50 38 55 41 51 38 42Z"/><path fill="#7a4fd0" d="M8 12 12 28 3 22Z M56 12 52 28 61 22Z"/></g>' },
  fly: { color: '#58b368', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="#d8e3df" fill-opacity=".55" d="M27 31 12 14 7 17 16 34 26 38Z M37 31 52 14 57 17 48 34 38 38Z"/><path fill="none" stroke="#8eaaa4" stroke-width=".7" d="M27 31 12 14M25 35 9 19M37 31 52 14M39 35 55 19"/><path fill="#60796a" d="M23 28 32 23 41 28 39 39 32 44 25 39Z"/><path fill="#78917a" d="M24 28 32 24 32 38 26 39Z"/><path fill="#546657" d="M25 39 39 39 42 52 32 59 22 52Z"/><path fill="#75856b" d="M25 40 32 42 32 56 23 51Z"/><path fill="#87906d" d="M32 42 39 40 41 51 32 56Z"/><path fill="#a8322a" d="M25 24 21 20 20 15 24 12 29 14 31 19 29 24Z M39 24 43 20 44 15 40 12 35 14 33 19 35 24Z"/><path fill="#d44a38" d="M24 15 28 14 30 18 26 20 22 18Z M40 15 36 14 34 18 38 20 42 18Z"/><path fill="#ef8061" d="M24 15 26 14 27 16 25 17Z M40 15 38 14 37 16 39 17Z"/><path fill="#405047" d="M22 43 15 47 14 49 24 47Z M24 48 17 55 18 57 27 51Z M42 43 49 47 50 49 40 47Z M40 48 47 55 46 57 37 51Z"/></g>' },
  frog: { color: '#37c978', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="#39834d" d="M17 39 9 42 4 51 10 57 20 53 25 47Z M47 39 55 42 60 51 54 57 44 53 39 47Z"/><path fill="#63ba63" d="M9 49 5 51 10 55 17 52Z M55 49 59 51 54 55 47 52Z"/><path fill="#38a75b" d="M13 32 19 24 45 24 51 32 47 46 39 53 25 53 17 46Z"/><path fill="#59ca68" d="M13 32 19 24 32 27 30 44 18 43Z"/><path fill="#45b95f" d="M32 27 45 24 51 32 46 43 34 44Z"/><path fill="#bddb99" d="M20 40 32 42 44 40 42 49 32 53 22 49Z"/><path fill="#d7e8ad" d="M20 40 32 42 31 50 22 47Z"/><path fill="#56bd63" d="M17 27 18 20 23 17 28 20 28 28Z M36 28 36 20 41 17 46 20 47 27Z"/><path fill="#88d66b" d="M18 21 23 18 25 23 20 25Z M37 21 41 18 44 21 42 25Z"/><path fill="#354b35" d="M20 22 25 21 26 25 21 26Z M39 22 44 21 43 26 38 25Z"/><path fill="#317a4c" d="M20 37 27 39 25 41 19 40Z M37 39 44 37 45 40 39 41Z"/></g>' },
  spider: { color: '#4a4f57', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="#343942" d="M26 32 16 22 8 19 5 22 14 27 22 37Z M24 37 12 33 4 35 3 39 13 39 23 43Z M24 43 14 47 8 55 10 59 17 53 27 49Z M38 32 48 22 56 19 59 22 50 27 42 37Z M40 37 52 33 60 35 61 39 51 39 41 43Z M40 43 50 47 56 55 54 59 47 53 37 49Z"/><path fill="#626974" d="M8 19 14 24 11 27 5 22Z M4 35 13 35 13 39 3 39Z M56 19 50 24 53 27 59 22Z M60 35 51 35 51 39 61 39Z"/><path fill="#393e46" d="M21 39 24 31 32 28 40 31 43 39 39 50 32 55 24 50Z"/><path fill="#555b64" d="M21 39 24 31 32 29 32 51 24 49Z"/><path fill="#424750" d="M23 22 27 17 37 17 41 22 39 31 32 35 25 31Z"/><path fill="#68707a" d="M24 23 28 18 32 18 32 32 26 29Z"/><path fill="#bd713c" d="M25 40 32 43 39 40 37 44 32 46 27 44Z"/><path fill="#252a31" d="M26 26 28 24 30 26 29 29Z M31 24 33 24 34 27 32 29Z M35 26 37 24 39 26 36 29Z"/><path fill="#77808a" d="M24 34 30 36 26 39Z M40 34 34 36 38 39Z"/></g>' },
  scorpion: { color: '#e08a1e', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="#bd671c" d="M40 32 49 27 54 20 53 14 48 10 42 12 39 17 42 21 47 18 49 14 52 16 51 21 46 26 37 28Z"/><path fill="#e09a35" d="M42 12 48 10 52 13 49 17 45 16 42 19 39 17Z"/><path fill="#492c1c" d="M48 10 54 8 51 15Z"/><path fill="#a95919" d="M17 31 9 24 5 17 8 13 14 17 18 24 23 28Z M17 43 9 48 5 55 8 59 14 55 19 48 24 46Z"/><path fill="#e79a32" d="M8 13 14 17 18 24 13 23 8 18Z M8 59 14 55 19 48 13 49 8 55Z"/><path fill="#d47a20" d="M20 29 31 25 42 30 43 41 36 48 23 46 17 39Z"/><path fill="#efa337" d="M20 29 31 25 32 39 22 40 17 36Z"/><path fill="#c4691c" d="M32 25 42 30 43 41 36 48 32 39Z"/><path fill="#e99831" d="M20 31 25 34 22 38 16 37 11 34 7 35 5 32 10 30 17 32Z M20 42 24 39 20 36 15 38 10 42 5 41 4 44 9 46 16 43Z"/><path fill="#8e4b18" d="M24 29 25 45 M30 26 31 46 M36 28 37 45"/><path fill="#d98525" d="M23 30 30 27 31 32 24 34Z M32 33 39 30 41 34 32 37Z M24 38 31 36 31 41 24 43Z M32 40 40 37 39 43 32 46Z"/></g>' },
  stinkbug: { color: '#7ac74f', body: '<g stroke="rgba(20,12,6,.35)" stroke-width=".5" stroke-linejoin="round"><path fill="#3f7539" d="M26 20 19 12 13 7 11 9 17 17 23 24Z M38 20 45 12 51 7 53 9 47 17 41 24Z"/><path fill="#83b855" d="M17 17 13 7 19 12 24 20Z M47 17 51 7 45 12 40 20Z"/><path fill="#527f3e" d="M22 27 10 24 5 27 18 32Z M20 38 8 42 5 46 20 43Z M42 27 54 24 59 27 46 32Z M44 38 56 42 59 46 44 43Z"/><path fill="#6aa747" d="M16 24 32 15 48 24 45 44 32 55 19 44Z"/><path fill="#84c15a" d="M16 24 32 15 32 49 20 43Z"/><path fill="#639b44" d="M32 15 48 24 44 43 32 49Z"/><path fill="#ba9c59" d="M32 22 41 28 32 48 23 28Z"/><path fill="#d0b56d" d="M32 22 32 45 24 29Z"/><path fill="#466f39" d="M24 25 32 19 40 25 39 28 32 24 25 28Z"/><path fill="#9acb66" d="M21 32 26 34 24 40 20 38Z M43 32 38 34 40 40 44 38Z"/></g>' }
};
function svgFor(type, cls) {
  return '<svg class="' + (cls || '') + '" viewBox="0 0 64 64" aria-label="' + L.TYPE_NAMES[type] + '">' + ART[type].body + '</svg>';
}
function cardFaceHtml(type) { return '<div class="cardface">' + svgFor(type) + '<div class="cband" style="background:' + ART[type].color + '"><span>' + L.TYPE_NAMES[type] + '</span></div></div>'; }

/* ---------- 保存 ---------- */
const SAVE_KEY = 'gokiburi-poker-v1';
let saved = { name: '', se: true, bgm: true, token: '', timer: 30, room: '' };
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
    pausedRemaining: 0, pausedKind: null, disconnectedId: null, reconnectDeadline: 0,
    stateSeq: 0, // 状態遷移ごとの連番。CPUのターン判定キーの一意性に使う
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
    seq: hs.stateSeq,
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
  hs.stateSeq++;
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
  hs.stateSeq++; // play/judge/pass が成立したら新しい判断ポイントとして連番を進める（peekは早期returnで対象外）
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
  hs.stateSeq++; // 時間切れ解決・公開終了も状態遷移として連番を進める
  hostBroadcast();
}, 500);

function hostOnDisconnect(member) {
  const hs = hostState;
  member.connected = false;
  if (hs.phase === 'game' && hs.game) {
    // 制限時間を止めて60秒待つ。再開時は全量ではなく残り時間から再開する
    if ((hs.timerKind === 'turn' || hs.timerKind === 'reveal') && hs.deadline) {
      hs.pausedRemaining = Math.max(0, hs.deadline - Date.now());
      hs.pausedKind = hs.timerKind;
    } else { hs.pausedRemaining = 0; hs.pausedKind = null; }
    hs.disconnectedId = member.id;
    hostStartTimer('reconnect', 0);
  }
  hostBroadcast();
}
function hostOnReconnect(member, conn) {
  const hs = hostState;
  member.conn = conn; member.connected = true;
  if (hs.timerKind === 'reconnect' && hs.disconnectedId === member.id) {
    hs.disconnectedId = null;
    const pk = hs.pausedKind, pr = hs.pausedRemaining;
    hs.pausedKind = null; hs.pausedRemaining = 0;
    hostClearTimer();
    if (pk === 'turn' && hs.timerSec > 0 && pr > 0) hostStartTimer('turn', pr / 1000);
    else if (pk === 'reveal' && pr > 0) hostStartTimer('reveal', pr / 1000);
    else hostBeginTurnTimer();
    hs.stateSeq++; // 再開時は新しい判断ポイントとして扱い、停止中に飲まれた行動も打ち直させる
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

function cpuDecide(v, cpu) {
  const cpuId = cpu.id;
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
    // ターンごとに方針を1回だけ決める（回すか／判定か、回すなら中を見るか）
    const key = cpuTurnKey(v);
    if (cpu.planKey !== key) {
      cpu.planKey = key;
      cpu.planPass = !!(v.current.canPass && (v.current.allowedTargets || []).length && Math.random() < 0.45);
      cpu.peekFirst = cpu.planPass && Math.random() < 0.6;
      cpu.peekDone = false; cpu.peekedCard = null;
    }
    if (cpu.planPass) {
      // 中を見る場合は、まず peek だけ送る（行動権は消費しない。結果が届いたら回す）
      if (cpu.peekFirst && !cpu.peekDone) return { t: 'peek' };
      const targets = v.current.allowedTargets || [];
      if (targets.length) {
        const to = targets[Math.floor(Math.random() * targets.length)];
        // 中を見た場合は、見た種類をそのまま宣言する（本当）ことが多い
        const declared = (cpu.peekedCard && Math.random() < 0.7) ? cpu.peekedCard
          : (Math.random() < 0.5 ? v.current.declared : L.TYPES[Math.floor(Math.random() * L.TYPES.length)]);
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
  // seq（ホストの状態遷移連番）を先頭に入れ、同じ条件のターンが再来しても
  // 「行動済み」と誤判定しないようにする（v1.1.3: CPU永久停止バグ修正）
  return ['seq' + (v.seq != null ? v.seq : ''), v.phase, v.gamePhase || '', v.starterId || '',
    c ? [c.from, c.to, c.declared, (c.actors || []).length].join('>') : '',
    v.myHand ? v.myHand.length : 0, v.loser || ''].join('|');
}
function cpuReceive(cpu, msg) {
  if (msg && msg.t === 'view') { cpu.view = msg.view; cpuSchedule(cpu); }
  else if (msg && msg.t === 'peekResult') {
    cpu.peekedCard = msg.card; cpu.peekDone = true;
    cpuSchedule(cpu);
  }
}
function cpuSchedule(cpu) {
  const v = cpu.view;
  if (!v || v.phase !== 'game') return;
  if (!cpuDecide(v, cpu)) return;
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
    const action = cpuDecide(fresh, cpu);
    if (!action) return;
    if (action.t === 'peek') {
      // peek は行動権を消費しない。peekResult が届いたら cpuReceive 経由で打ち直す
      hostOnGuestMessage(cpu.conn, { t: 'action', action: action });
      return;
    }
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
    name: 'CPU' + n, view: null, pendingKey: null, actedKey: null, timer: null,
    planKey: null, planPass: false, peekFirst: false, peekDone: false, peekedCard: null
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
let guestSession = false; // 一度入室が成立したか（自動再接続の対象判定）
function cleanupGuestPeer() {
  if (joinTimer) { clearTimeout(joinTimer); joinTimer = null; }
  if (hostConn) { try { hostConn.close(); } catch (e) { /* ignore */ } hostConn = null; }
  if (peer && !isHost) { try { peer.destroy(); } catch (e) { /* ignore */ } peer = null; }
}
function applyGuestView(v) {
  view = v;
  if (view.phase === 'lobby') show('screen-room');
  if (view.phase === 'game' || view.phase === 'over') show('screen-game');
  render();
}
function handleGuestAux(msg) {
  if (msg.t === 'hostLeft') showGameInvalid('ホストが退室したため、このゲームは無効になりました。');
  else if (msg.t === 'peekResult') onPeekResult(msg);
  else if (msg.t === 'se') playSe(msg.kind);
}
function joinRoom(code) {
  ensureAudio();
  if (typeof Peer === 'undefined') { $('title-msg').textContent = '通信ライブラリを読み込めませんでした。'; return; }
  const attempt = ++joinAttempt;
  roomCode = normalizeCode(code); isHost = false;
  stopGuestReconnect();
  guestSession = false;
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
      if (msg.t === 'view') applyGuestView(msg.view);
      else if (msg.t === 'joined') {
        joined = true;
        guestSession = true;
        saved.room = roomCode; persist(); // 自動再接続のためにルームコードを保持する
        if (joinTimer) { clearTimeout(joinTimer); joinTimer = null; }
        enterRoom();
      }
      else if (msg.t === 'joinError') { joined = true; failJoinSilent(msg.message); }
      else handleGuestAux(msg);
    });
    hostConn.on('error', err => {
      failJoin('接続エラーが発生しました（' + (err && err.type ? err.type : 'unknown') + '）。通信環境を確認して、もう一度お試しください。');
    });
    hostConn.on('iceStateChanged', state => {
      if (state !== 'failed') return;
      if (!joined) failJoin('相手と接続できませんでした。通信環境（Wi-Fi／モバイル回線）を確認して、もう一度お試しください。');
      else onHostGone();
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
  // 入室が成立していた場合は、60秒窓の間は自動再接続を試みる（コード再入力なし）
  if (guestSession && roomCode) { startGuestReconnect(); return; }
  showGameInvalid('ホストとの接続が切れたため、このゲームは無効になりました。');
}

/* ---------- ゲスト側の自動再接続（60秒窓） ---------- */
let reconnecting = false, guestReconnectMs = 60000;
let reconnectEndAt = 0, reconnectNextAt = 0, reconnectTimerId = null;
function startGuestReconnect() {
  if (reconnecting) return;
  if (!roomCode) { showGameInvalid('ホストとの接続が切れたため、このゲームは無効になりました。'); return; }
  reconnecting = true;
  reconnectEndAt = Date.now() + guestReconnectMs;
  reconnectNextAt = 0;
  showReconnectOverlay();
  reconnectTimerId = setInterval(guestReconnectTick, 250);
}
function guestReconnectTick() {
  if (!reconnecting) return;
  const now = Date.now();
  if (now >= reconnectEndAt) { failGuestReconnect(); return; }
  showReconnectOverlay();
  if (now >= reconnectNextAt) {
    reconnectNextAt = now + 4000;
    attemptGuestReconnect();
  }
}
function showReconnectOverlay() {
  const left = Math.max(0, Math.ceil((reconnectEndAt - Date.now()) / 1000));
  $('wait-text').textContent = '接続が切れました。再接続しています… 残り ' + left + '秒';
  $('wait-overlay').classList.remove('hidden');
}
function stopGuestReconnect() {
  reconnecting = false;
  if (reconnectTimerId) { clearInterval(reconnectTimerId); reconnectTimerId = null; }
}
function failGuestReconnect() {
  stopGuestReconnect();
  guestSession = false;
  saved.room = ''; persist();
  if (view && view.phase === 'lobby') { location.href = location.pathname; return; }
  showGameInvalid('ホストとの接続が切れたため、このゲームは無効になりました。');
}
function attemptGuestReconnect() {
  if (typeof Peer === 'undefined') return;
  if (peer) { try { peer.destroy(); } catch (e) { /* ignore */ } peer = null; }
  const p = new Peer();
  peer = p;
  p.on('open', () => {
    if (!reconnecting) return;
    const conn = p.connect(peerIdFor(roomCode), { reliable: true });
    hostConn = conn;
    conn.on('open', () => {
      if (reconnecting) conn.send({ t: 'join', token: myId, name: saved.name || 'ゲスト' });
    });
    conn.on('data', msg => {
      if (msg.t === 'view') {
        // 復帰成功。ホスト側はトークン照合でメンバーを復元し、状態を再送してくる
        const wasReconnecting = reconnecting;
        stopGuestReconnect();
        if (wasReconnecting) $('wait-overlay').classList.add('hidden');
        applyGuestView(msg.view);
      } else if (msg.t === 'joinError') {
        failGuestReconnect();
        $('title-msg').textContent = msg.message;
      } else handleGuestAux(msg);
    });
    conn.on('close', () => { /* 次のリトライに任せる */ });
    conn.on('error', () => { /* 次のリトライに任せる */ });
  });
  p.on('error', () => { /* 次のリトライに任せる */ });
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
/* 再描画の差分化: 領域ごとに内容シグネチャを持ち、変わった領域だけ作り直す。
   状態再送信（ホスト500ms周期など）でボタン要素が作り直されると、
   押下中（pointerdown→click の間）に要素が消えてクリックが成立しないため。 */
const regionSig = {};
function regionChanged(key, sig) {
  if (regionSig[key] === sig) return false;
  regionSig[key] = sig;
  return true;
}
window.addEventListener('resize', () => {
  Object.keys(regionSig).forEach(k => { delete regionSig[k]; });
  render();
});
function renderRoom() {
  const roomSig = (view.members || []).map(m => [m.id, m.name, m.connected ? 1 : 0].join(':')).join(';') +
    '|' + view.phase + '|' + (view.isHost ? 1 : 0) + '|' + (devMode ? 1 : 0);
  if (!regionChanged('room', roomSig)) return;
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
  const others = $('others-row');
  const stampSigOf = p => { const s = v.stamps && v.stamps[p.id]; return s && s.until > Date.now() ? s.idx : '-'; };
  const othersSig = v.players.filter(p => p.id !== v.myId).map(p =>
    [p.id, p.name, p.handCount, p.front.join(','), p.connected ? 1 : 0, stampSigOf(p)].join(':')).join(';') +
    '|turn:' + (v.current ? v.current.from + '>' + v.current.to : v.starterId + '/' + v.gamePhase) +
    '|sel:' + sel.mode + '/' + (sel.target || '');
  if (regionChanged('others', othersSig)) {
  others.innerHTML = '';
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
    div.addEventListener('pointerdown', () => { openFront(p); });
    others.appendChild(div);
  });
  }
  /* 中段: 流れ */
  const flow = $('flow-text'), fc = $('flow-card');
  const flowSig = [v.gamePhase,
    v.current ? [v.current.from, v.current.to, v.current.declared, (v.current.actors || []).length].join('>') : '',
    v.lastReveal ? [v.lastReveal.card, v.lastReveal.placedTo].join('>') : '',
    v.starterId || '', sel.peeked || ''].join('|');
  if (regionChanged('flow', flowSig)) {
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
  }
  if (activeKey && activeKey !== renderGame._slideKey) { fc.classList.remove('slide-in'); void fc.offsetWidth; fc.classList.add('slide-in'); playSe('pass'); }
  renderGame._slideKey=activeKey;
  const ov=$('reveal-overlay'); if(v.gamePhase==='reveal'&&v.lastReveal){ov.classList.remove('hidden');$('reveal-card').innerHTML=cardFaceHtml(v.lastReveal.card);$('reveal-word').textContent=v.lastReveal.card===v.lastReveal.declared?'本当！':'ウソ！';}else ov.classList.add('hidden');
  const bar=$('timer-bar'),fill=$('timer-bar-fill'),tt=$('timer-text'),showTimer=v.reconnectLeft==null&&v.timerSec>0&&(v.gamePhase==='play'||v.gamePhase==='decide');
  bar.classList.toggle('hidden',!showTimer); if(showTimer){fill.style.width=(v.timeLeft/v.timerSec*100)+'%';fill.classList.toggle('low',v.timeLeft<=10);tt.textContent=v.timeLeft<=10?v.timeLeft+'秒':'';}else tt.textContent='';
  /* 下段: 自分の場（要約は全種類を正しく表示し、タップで内訳ポップアップを開く） */
  const mf = $('my-front');
  const myStamp = v.stamps && v.stamps[v.myId];
  const myStampActive = myStamp && myStamp.until > Date.now();
  const myFrontSig = v.myFront.join(',') + '|stamp:' + (myStampActive ? myStamp.idx : '-');
  if (regionChanged('myfront', myFrontSig)) {
    let fh = '<h4>自分の場（' + v.myFront.length + '枚）</h4>';
    fh += v.myFront.length === 0 ? '<div>まだありません</div>' : countsHtml(v.myFront, true);
    mf.innerHTML = fh;
    if (myStampActive) {
      const sp = document.createElement('span');
      sp.className = 'stamp-pop'; sp.innerHTML = STAMP_ART[myStamp.idx];
      mf.appendChild(sp);
    }
  }
  /* 自分の手札 */
  const mh = $('my-hand');
  const handMap = {};
  v.myHand.forEach(t => { handMap[t] = (handMap[t] || 0) + 1; });
  const handSig = v.myHand.join(',') + '|turn:' + (isMyPlayTurn() ? 1 : 0) + '|sel:' + (sel.card || '') + '|' + sel.mode;
  if (regionChanged('myhand', handSig)) {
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
  }
  renderActionPanel();
  renderStamps();
  /* 切断待ち */
  const wo = $('wait-overlay');
  if (v.reconnectLeft != null) {
    $('wait-text').textContent = (v.disconnectedName || 'プレイヤー') + ' の再接続を待っています… 残り ' + v.reconnectLeft + '秒';
    wo.classList.remove('hidden');
  } else if (!invalidShown && !reconnecting) wo.classList.add('hidden');
  /* invalidShown 中（無効通知の表示中）と reconnecting 中（再接続表示中）は、定期再描画でメッセージを消さない */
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
  playStep = { card: cardType, declared: cardType };
  $('play-popup-title').textContent = '「' + L.TYPE_NAMES[cardType] + '」を何と宣言しますか';
  const body = $('play-popup-body');
  /* 選んでいるカードを明示し、宣言グリッドでは初期値（実際の種類）を選択中として強調する */
  body.innerHTML = '<div class="play-card-info"><span>出すカード</span>' + cardFaceHtml(cardType) + '<span class="play-card-name">' + L.TYPE_NAMES[cardType] + '</span></div>' + declGridHtml(playStep.declared);
  popupGuard = Date.now(); $('play-popup').classList.remove('hidden');
  body.querySelectorAll('[data-decl]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); playStep.declared = b.dataset.decl; sel.declared = playStep.declared; playSe('select'); openPlayTarget(); }));
}
/* 相手選択ポップアップの行（出す／回す共通）。場の種類別カウントをチップで明示する */
function buildTargetRow(p, onPick) {
  const counts = {}; (p.front || []).forEach(t => counts[t] = (counts[t] || 0) + 1);
  const kinds = Object.keys(counts).length, danger = Object.values(counts).some(n => n >= 3) || kinds >= 7;
  const row = document.createElement('div'); row.className = 'play-target-row' + (danger ? ' danger' : '');
  const chips = L.TYPES.filter(t => counts[t]).map(t =>
    '<span class="mini' + ((counts[t] >= 3 || kinds >= 7) ? ' danger' : '') + '">' + svgFor(t) + '×' + counts[t] + '</span>').join('');
  row.innerHTML = '<span class="nm" style="--pc:' + PLAYER_COLORS[Math.max(0, view.players.findIndex(x => x.id === p.id)) % PLAYER_COLORS.length] + '"></span><span>手札 ' + p.handCount + '枚</span><span class="front-counts">場 ' + (chips || '<span class="mini">なし</span>') + '</span>';
  row.querySelector('.nm').textContent = p.name;
  row.addEventListener('pointerdown', () => onPick(p));
  return row;
}
function openPlayTarget() {
  $('play-popup-title').textContent = '誰に渡しますか'; const body = $('play-popup-body'); body.innerHTML = '';
  view.players.filter(p => p.id !== view.myId).forEach(p => {
    body.appendChild(buildTargetRow(p, picked => {
      sendAction({ t: 'play', card: playStep.card, to: picked.id, declared: playStep.declared });
      playSe('pass'); $('play-popup').classList.add('hidden'); resetSel();
    }));
  });
}

/* ---------- 回すフロー（出す操作と同じポップアップ連鎖に統一） ----------
   ①中を見るか選ぶ → ②宣言を選ぶ → ③渡す相手を選ぶ（タップで確定） */
let passStep = null;
function openPassPopup() {
  if (!view || !view.current) return;
  passStep = { stage: 'peek', peeked: null, declared: view.current.declared };
  popupGuard = Date.now();
  renderPassPopup();
  $('play-popup').classList.remove('hidden');
}
function renderPassPopup() {
  if (!passStep) return;
  const body = $('play-popup-body');
  if (passStep.stage === 'peek') {
    $('play-popup-title').textContent = 'カードを回します';
    body.innerHTML = '<div class="pass-peek-btns"><button id="pass-see" class="btn">中を見る</button><button id="pass-blind" class="btn">見ずに回す</button></div>';
    $('pass-see').addEventListener('pointerdown', () => {
      if (isHost) {
        passStep.peeked = hostState.game.current.card;
        sel.peeked = passStep.peeked;
        if (passStep.declared === view.current.declared) passStep.declared = passStep.peeked;
        passStep.stage = 'declare';
        renderPassPopup(); renderGame();
      } else {
        passStep.stage = 'peeking';
        renderPassPopup();
        sendAction({ t: 'peek' }); // 結果は onPeekResult で受けて宣言ステップへ進む
      }
    });
    $('pass-blind').addEventListener('pointerdown', () => { passStep.stage = 'declare'; renderPassPopup(); });
    return;
  }
  if (passStep.stage === 'peeking') {
    $('play-popup-title').textContent = 'カードを回します';
    body.innerHTML = '<div class="panel-label">確認中…</div>';
    return;
  }
  if (passStep.stage === 'declare') {
    $('play-popup-title').textContent = '何と宣言して回しますか';
    let info = '';
    if (passStep.peeked) info = '<div class="play-card-info"><span>中身</span>' + cardFaceHtml(passStep.peeked) + '<span class="play-card-name">' + L.TYPE_NAMES[passStep.peeked] + '</span></div>';
    body.innerHTML = info + declGridHtml(passStep.declared);
    body.querySelectorAll('[data-decl]').forEach(b => b.addEventListener('pointerdown', e => {
      e.preventDefault();
      passStep.declared = b.dataset.decl; playSe('select');
      passStep.stage = 'target'; renderPassPopup();
    }));
    return;
  }
  if (passStep.stage === 'target') {
    $('play-popup-title').textContent = '誰に回しますか';
    body.innerHTML = '';
    (view.current.allowedTargets || []).forEach(tid => {
      const p = view.players.find(x => x.id === tid);
      if (!p) return;
      body.appendChild(buildTargetRow(p, picked => {
        sendAction({ t: 'pass', to: picked.id, declared: passStep.declared });
        playSe('pass');
        $('play-popup').classList.add('hidden');
        passStep = null; resetSel();
      }));
    });
  }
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
  /* 差分化: 状態が変わらない再描画ではボタン類を作り直さない。
     ボタンの反応も click ではなく pointerdown で受ける（項目1の対策） */
  let apSig;
  if (isMyPlayTurn()) apSig = 'play-label';
  else if (isMyDecideTurn()) apSig = 'decide|' + (v.current.canPass ? 1 : 0);
  else apSig = 'idle|' + v.gamePhase;
  if (!regionChanged('action', apSig)) return;
  if (isMyPlayTurn()) {
    ap.innerHTML = '<div class="panel-label">手札からカードを選んでください</div>';
    return;
  }
  if (isMyDecideTurn()) {
    const canPass = v.current.canPass;
    ap.innerHTML = '<div class="panel-label">宣言は本当か嘘か、または回す</div>' +
      '<button id="act-true" class="btn primary">本当</button>' +
      '<button id="act-false" class="btn primary">嘘</button>' +
      (canPass ? '<button id="act-pass" class="btn">回す</button>' : '<div class="panel-label">回せる相手がいないため判定必須</div>');
    $('act-true').addEventListener('pointerdown', () => { sendAction({ t: 'judge', claimTrue: true }); resetSel(); });
    $('act-false').addEventListener('pointerdown', () => { sendAction({ t: 'judge', claimTrue: false }); resetSel(); });
    const pb = $('act-pass');
    if (pb) pb.addEventListener('pointerdown', () => { openPassPopup(); });
    return;
  }
  ap.innerHTML = '<div class="panel-label">' + (v.gamePhase === 'reveal' ? '公開中…' : '他のプレイヤーの番です') + '</div>';
}

function onPeekResult(msg) {
  sel.peeked = msg.card;
  if (passStep && passStep.stage === 'peeking') {
    passStep.peeked = msg.card;
    if (passStep.declared === (view && view.current ? view.current.declared : null)) passStep.declared = msg.card;
    passStep.stage = 'declare';
    renderPassPopup();
    renderGame();
    return;
  }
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
  /* 退室ボタンも再描画差分化の対象。反応は pointerdown で受け、確認はアプリ内ポップアップで行う */
  $('btn-leave-game').addEventListener('pointerdown', openLeavePopup);
}

/* ---------- ゲーム中の退室 ---------- */
function openLeavePopup() {
  popupGuard = Date.now();
  $('leave-popup').classList.remove('hidden');
}
function doLeave() {
  $('leave-popup').classList.add('hidden');
  saved.room = ''; persist(); // 意図的な退室では自動再接続の対象から外す
  guestSession = false;
  stopGuestReconnect();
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

/* ---------- バージョン不一致の検出 ----------
   起動時と復帰時に、キャッシュを避けて version.json を取得し、
   実行中の版と食い違えば再読み込みを促す（ホーム画面版の旧版残り対策） */
function checkLatestVersion() {
  if (typeof fetch !== 'function') return;
  fetch('version.json?ts=' + Date.now(), { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      if (j && j.version && j.version !== APP_VERSION) {
        $('update-text').textContent = '新しいバージョン（v' + j.version + '）があります。再読み込みしてください。';
        $('update-banner').classList.remove('hidden');
      }
    })
    .catch(() => { /* 取得できない場合は何もしない */ });
}

/* ================= 初期化 ================= */
document.addEventListener('DOMContentLoaded', () => {
  checkLatestVersion();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkLatestVersion(); });
  $('btn-update-reload').addEventListener('click', () => location.reload());
  $('front-popup-close').addEventListener('click', () => $('front-popup').classList.add('hidden'));
  $('front-popup').addEventListener('click', e => { if (e.target === $('front-popup') && Date.now() - popupGuard > 400) $('front-popup').classList.add('hidden'); });
  $('play-popup-close').addEventListener('click', () => { $('play-popup').classList.add('hidden'); passStep = null; resetSel(); renderGame(); });
  $('play-popup').addEventListener('click', e => { if (e.target === $('play-popup') && Date.now() - popupGuard > 400) { $('play-popup').classList.add('hidden'); passStep = null; resetSel(); renderGame(); } });
  $('btn-leave-confirm').addEventListener('click', doLeave);
  $('btn-leave-cancel').addEventListener('click', () => $('leave-popup').classList.add('hidden'));
  $('leave-popup').addEventListener('click', e => { if (e.target === $('leave-popup') && Date.now() - popupGuard > 400) $('leave-popup').classList.add('hidden'); });
  /* 自分の場タップで内訳ポップアップを開く（#my-front 自体は静的要素なので一度だけ登録） */
  $('my-front').addEventListener('click', () => {
    if (!view || !view.players) return;
    const me = view.players.find(p => p.id === view.myId);
    if (me) openFront({ name: me.name, front: view.myFront || [], handCount: view.myHand ? view.myHand.length : me.handCount });
  });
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
    /* バッジが上段の相手名に重ならないよう、ON時はゲーム画面の上段を右へずらす */
    document.body.classList.toggle('dev-on', devMode);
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
  $('btn-leave-room').addEventListener('click', () => { saved.room = ''; persist(); location.href = location.pathname; });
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
