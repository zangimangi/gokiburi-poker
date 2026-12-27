'use strict';
/* ゴキブリポーカー v1.4.7 - PeerJS ホスト権威クライアント */
const APP_VERSION = '1.4.7';
/* v1.4.7: ダブルタップズーム防止の JS ガード（CSS の touch-action: manipulation を補強）。
   iOS Safari、特にホーム画面版では CSS だけでは止め切れないケースがあるため、
   前回 touchend から 300ms 以内の 2 回目の touchend を preventDefault して、
   ズームの引き金になる後続の click を打ち消す。
   - マルチタッチ（ピンチ中／ピンチ終了時）は対象外: 指がまだ残っている touchend では発動しない
   - 入力欄（input/textarea/select/contenteditable）は除外する
   - gesturestart は使わない（ピンチズームを残すため）
   - 副作用: ボタン類の click は 300ms 以内の連打では 2 回目が抑止される（許容範囲）。
     手札選択や紋章タップ等の pointerdown 処理は、touchend の preventDefault では止まらない */
(function () {
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => {
    if (e.touches && e.touches.length > 0) { lastTouchEnd = 0; return; }
    const tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input, textarea, select, [contenteditable]')) { lastTouchEnd = 0; return; }
    const now = Date.now();
    if (now - lastTouchEnd <= 300) { e.preventDefault(); lastTouchEnd = 0; }
    else lastTouchEnd = now;
  }, { passive: false });
})();
const L = window.GameLogic;
const PEER_PREFIX = 'gokiburi-poker-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYER_COLORS = ['#e4572e','#2e86e4','#3fae4a','#d9a41c','#9b4de4','#e44e9b'];
const STAMP_ART = [
  '<svg viewBox="0 0 48 48" aria-label="ニヤリ"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><g stroke="#2e1c0e" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M10 15 L20 17"/><path d="M28 17 L38 15"/><path d="M11 22 L19 23"/><path d="M29 23 L37 22"/><path d="M15 32 Q25 38 34 30"/></g></svg>',
  '<svg viewBox="0 0 48 48" aria-label="ギモン"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><g stroke="#2e1c0e" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M10 12 L20 13"/><path d="M28 16 L38 18"/><path d="M29 23 L37 22"/><path d="M16 34 L32 31"/></g><circle cx="15" cy="21" r="2.6" fill="#2e1c0e"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="笑い"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><g stroke="#2e1c0e" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M10 23 Q15 15 20 23"/><path d="M28 23 Q33 15 38 23"/></g><path fill="#2e1c0e" d="M14 29 Q24 44 34 29 Q24 34 14 29Z"/><path fill="#d88f7a" d="M19 35 Q24 38 29 35 Q24 40 19 35Z"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="ウインク"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><g stroke="#2e1c0e" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M29 21 L38 21"/><path d="M15 31 Q24 37 33 30"/></g><circle cx="15" cy="21" r="2.6" fill="#2e1c0e"/><path fill="#e88a97" stroke="#2e1c0e" stroke-width="1.6" d="M29 32 q5 0 4 6 q-4 2 -6 -2 q0 -3 2 -4Z"/></svg>',
  '<svg viewBox="0 0 48 48" aria-label="キメ"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#1d130a" d="M6 16 L42 16 L40 26 Q33 30 26 24 L22 24 Q15 30 8 26Z"/><path fill="#93a5b5" d="M10 18 L20 18 L18 23 L9 23Z M27 18 L37 18 L30 23 L26 23Z"/><g stroke="#2e1c0e" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M16 35 Q25 39 34 33"/></g></svg>',
  '<svg viewBox="0 0 48 48" aria-label="うんち"><path fill="#4a3220" d="M24 2 34 4 42 11 46 21 44 32 37 42 27 46 16 44 7 37 3 27 5 16 12 7Z"/><path fill="#e0cd9e" d="M24 5 33 7 40 13 43 22 41 31 35 39 26 43 17 41 9 35 6 26 8 17 14 9Z"/><path fill="#d6c18e" d="M24 5 24 24 8 17 14 9Z M24 5 33 7 24 24Z M33 7 40 13 24 24Z M40 13 43 22 24 24Z M43 22 41 31 24 24Z M41 31 35 39 24 24Z M35 39 26 43 24 24Z M26 43 17 41 24 24Z M17 41 9 35 24 24Z M9 35 6 26 24 24Z M6 26 8 17 24 24Z"/><path fill="#71451f" d="m24 8 6 5-3 5 7 3 4 6-4 5 3 5-6 5H17l-5-5 2-5-4-5 3-7 8-3-2-4Z"/><path fill="#986331" d="m24 10 4 4-3 5 8 3 3 5-4 4 2 5-5 4-7-1-3-4 2-4-4-4 3-5 7-2-3-5Z"/><path fill="#fff" d="m16 26 6 0 1 6-6 1-2-4Z m11 0 6 0 1 6-6 1-2-4Z"/><path fill="#241a12" d="m18.5 27.5 2.4 1 0 2.4-2.4 0Z m11 0 2.4 1 0 2.4-2.4 0Z"/><g stroke="#241a12" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M19 37 Q24 40 29 37"/></g></svg>'
];
const STAMP_LABELS = ['ニヤリ','ギモン','笑い','ウインク','キメ','うんち'];
const REVEAL_MS = 2500, RECONNECT_MS = 60000;
/* v1.4.3: 判定が成立した公開表示は段階に分ける（コール表示→カード公開
   →結果表示）。合計 3.3秒。時間切れの自動解決（コールなし）と経緯表示
   （notice）は従来どおり REVEAL_MS の一括表示 */
const REVEAL_CALL_MS = 900, REVEAL_OPEN_MS = 900, REVEAL_RESULT_MS = 1500;
const REVEAL_STAGED_MS = REVEAL_CALL_MS + REVEAL_OPEN_MS + REVEAL_RESULT_MS;

/* ---------- カード絵 (リアル寄りSVG, 種類ごとに形・色固定) ---------- */
const ART = {
  cockroach: { color: '#c05a1e', body: '<defs><radialGradient id="cr-body" cx="42%" cy="30%" r="80%"><stop offset="0%" stop-color="#8a4a1e"/><stop offset="55%" stop-color="#5d2f12"/><stop offset="100%" stop-color="#3c1d0a"/></radialGradient><linearGradient id="cr-pro" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#9c5a24"/><stop offset="100%" stop-color="#5d2f12"/></linearGradient></defs><ellipse cx="32" cy="35" rx="17" ry="24" fill="#000" opacity=".16"/><g stroke="#2e1808" stroke-linecap="round" fill="none"><path d="M25 16 L14 8 L6 9" stroke-width="2.4"/><path d="M39 16 L50 8 L58 9" stroke-width="2.4"/><path d="M21 28 L8 24 L2 28" stroke-width="2.4"/><path d="M43 28 L56 24 L62 28" stroke-width="2.4"/><path d="M22 44 L10 50 L5 58" stroke-width="2.4"/><path d="M42 44 L54 50 L59 58" stroke-width="2.4"/><path d="M14 8 L11 4 M8 24 L5 21 M10 50 L6 49" stroke-width=".8" opacity=".7"/><path d="M50 8 L53 4 M56 24 L59 21 M54 50 L58 49" stroke-width=".8" opacity=".7"/></g><path d="M27 9 C 18 3 9 1 3 2" stroke="#3a2210" stroke-width="1.1" fill="none" stroke-dasharray="2.4 1.5"/><path d="M37 9 C 46 3 55 1 61 2" stroke="#3a2210" stroke-width="1.1" fill="none" stroke-dasharray="2.4 1.5"/><path d="M32 13 C 42 13 46 25 45.5 37 C 45 49 39.5 58.5 32 58.5 C 24.5 58.5 19 49 18.5 37 C 18 25 22 13 32 13 Z" fill="url(#cr-body)" stroke="#241204" stroke-width=".7"/><g stroke="rgba(0,0,0,.28)" stroke-width=".8" fill="none"><path d="M19.5 32 Q32 36 44.5 32"/><path d="M19 38 Q32 42 45 38"/><path d="M19.8 44 Q32 48 44.2 44"/><path d="M21 50 Q32 53.5 43 50"/></g><path d="M32 22 L32 57" stroke="rgba(15,6,1,.55)" stroke-width="1"/><g stroke="rgba(255,205,140,.16)" stroke-width=".7" fill="none"><path d="M27 24 C 25 34 25 46 27 55"/><path d="M37 24 C 39 34 39 46 37 55"/></g><path d="M22.5 14.5 C 22.5 8 27 5 32 5 C 37 5 41.5 8 41.5 14.5 C 41.5 19 37.5 21.5 32 21.5 C 26.5 21.5 22.5 19 22.5 14.5 Z" fill="url(#cr-pro)" stroke="#241204" stroke-width=".7"/><path d="M28.5 8.5 C 28 12 28 16 28.8 19.5" stroke="#2e1808" stroke-width="1.7" fill="none"/><path d="M35.5 8.5 C 36 12 36 16 35.2 19.5" stroke="#2e1808" stroke-width="1.7" fill="none"/><path d="M29 4.6 L28.4 2.6 M35 4.6 L35.6 2.6" stroke="#241204" stroke-width="1.1"/><ellipse cx="25.5" cy="30" rx="4.6" ry="12" fill="#fff" opacity=".15" transform="rotate(-11 25.5 30)"/><ellipse cx="38.5" cy="45" rx="3" ry="7" fill="#fff" opacity=".09" transform="rotate(8 38.5 45)"/><path d="M29.5 58.5 L28.6 61 M34.5 58.5 L35.4 61" stroke="#2e1808" stroke-width="1.2"/>' },
  rat: { color: '#9aa3ad', body: '<defs><radialGradient id="rt-body" cx="40%" cy="35%" r="85%"><stop offset="0%" stop-color="#9aa1a9"/><stop offset="60%" stop-color="#767e87"/><stop offset="100%" stop-color="#565e66"/></radialGradient></defs><ellipse cx="31" cy="38" rx="20" ry="14" fill="#000" opacity=".15" transform="rotate(-14 31 38)"/><path d="M44 41 C 56 45 61 37 58.5 28 C 56.5 21.5 50.5 19 48 22.5" fill="none" stroke="#a96e79" stroke-width="3.4" stroke-linecap="round"/><path d="M44 41 C 56 45 61 37 58.5 28 C 56.5 21.5 50.5 19 48 22.5" fill="none" stroke="#8a5560" stroke-width="3.6" stroke-dasharray="1.4 2.8" opacity=".45"/><path d="M44 41 C 55 44 59.5 37 57.5 29" fill="none" stroke="#dda7ae" stroke-width="1.1" opacity=".8"/><ellipse cx="31" cy="36" rx="19.5" ry="13" fill="url(#rt-body)" transform="rotate(-14 31 36)"/><g stroke-linecap="round" opacity=".5"><path d="M20 28 L27 26 M24 24 L30 23 M30 24 L36 24 M36 26 L42 27 M18 33 L25 31 M26 30 L33 29 M34 30 L41 31 M17 39 L24 37 M25 36 L32 35 M33 36 L40 37 M20 44 L27 41 M28 41 L35 40 M38 42 L44 43" stroke="#c3c9cf" stroke-width=".8"/><path d="M22 30 L29 28 M28 33 L35 32 M21 36 L28 34 M30 39 L37 38 M25 43 L31 41 M36 33 L42 34" stroke="#4c545c" stroke-width=".8"/></g><path d="M15 30 C 10 29 6.5 30.5 4.5 33 C 6.5 36.5 10.5 38 15 37.5 C 18 37 19 34 18.5 32.5 C 18 30.8 16.8 30.2 15 30 Z" fill="#848c94"/><circle cx="17" cy="21.5" r="5" fill="#7d858e"/><circle cx="17" cy="21.5" r="3" fill="#d8a0a8"/><circle cx="17" cy="21.5" r="1.6" fill="#b57a84"/><circle cx="24.5" cy="18" r="4.4" fill="#78818a"/><circle cx="24.5" cy="18" r="2.5" fill="#cf969e"/><circle cx="11.8" cy="29.5" r="1.9" fill="#14161a"/><circle cx="11.2" cy="28.8" r=".65" fill="#fff"/><circle cx="5" cy="33.5" r="1.7" fill="#d89aa2"/><g stroke="#efe9dc" stroke-width=".55" opacity=".85" fill="none"><path d="M6 31 L-1 27 M6 33 L-1 32 M6.5 35 L0 38 M7 30 L1 24"/></g><g fill="#c99aa0"><ellipse cx="20" cy="48.5" rx="3.4" ry="1.9"/><ellipse cx="41" cy="47" rx="3.4" ry="1.9"/><ellipse cx="15.5" cy="41" rx="3" ry="1.7"/></g><g stroke="#a87a80" stroke-width=".55"><path d="M17.5 48 L16.8 50 M20 48.6 L19.8 50.6 M22.5 48.2 L23 50.2 M38.5 46.5 L38 48.5 M41 47 L41 49.2 M43.5 46.7 L44.2 48.7"/></g><path d="M9 36.5 L11.5 39.5 M12 37 L14 40" stroke="#e8e2d5" stroke-width=".7" fill="none"/>' },
  bat: { color: '#7a4fd0', body: '<defs><radialGradient id="bt-wing" cx="50%" cy="40%" r="75%"><stop offset="0%" stop-color="#54364f"/><stop offset="100%" stop-color="#2a1a2c"/></radialGradient><radialGradient id="bt-fur" cx="45%" cy="30%" r="80%"><stop offset="0%" stop-color="#6b5138"/><stop offset="100%" stop-color="#38281a"/></radialGradient></defs><path d="M30 28 C 21 16 9 11 2 13 C 6 19 5.5 23 3 27 C 8 27.5 10.5 30 11 35 C 16 32.5 19 34.5 20.5 40 C 25 35 28.5 32 31 33 Z" fill="url(#bt-wing)"/><path d="M34 28 C 43 16 55 11 62 13 C 58 19 58.5 23 61 27 C 56 27.5 53.5 30 53 35 C 48 32.5 45 34.5 43.5 40 C 39 35 35.5 32 33 33 Z" fill="url(#bt-wing)"/><g stroke="#180d1a" stroke-width=".85" opacity=".65" fill="none"><path d="M30 29 L3 13.5 M30 30 L3.5 27 M30 31 L11 34.5 M30 32 L20 39.5"/><path d="M34 29 L61 13.5 M34 30 L60.5 27 M34 31 L53 34.5 M34 32 L44 39.5"/></g><g stroke="#0f0810" stroke-width=".5" opacity=".5" fill="none"><path d="M29 26 C 20 22 12 21 6 22 M29 29 C 21 28 14 29 8 31 M35 26 C 44 22 52 21 58 22 M35 29 C 43 28 50 29 56 31"/></g><ellipse cx="32" cy="36" rx="7.5" ry="11.5" fill="url(#bt-fur)"/><g stroke="#241708" stroke-width=".7" opacity=".6"><path d="M28 30 L27 36 M32 29 L32 37 M36 30 L37 36 M28.5 40 L28 44 M35.5 40 L36 44"/></g><path d="M26.5 19 L24.5 6.5 L31 13.5 Z" fill="#33241a"/><path d="M27.2 16.5 L26.2 10 L29.8 14 Z" fill="#8a5f56"/><path d="M37.5 19 L39.5 6.5 L33 13.5 Z" fill="#33241a"/><path d="M36.8 16.5 L37.8 10 L34.2 14 Z" fill="#8a5f56"/><circle cx="32" cy="21" r="6.8" fill="#4c3823"/><circle cx="29.3" cy="20.8" r="1.05" fill="#0d0a08"/><circle cx="34.7" cy="20.8" r="1.05" fill="#0d0a08"/><circle cx="28.95" cy="20.4" r=".3" fill="#fff" opacity=".65"/><circle cx="34.35" cy="20.4" r=".3" fill="#fff" opacity=".65"/><path d="M26.8 18.2 L31 19.6 M37.2 18.2 L33 19.6" stroke="#1c1005" stroke-width=".95" fill="none"/><path d="M30 23.5 Q32 22.4 34 23.5 Q32 25 30 23.5 Z" fill="#241708"/><path d="M28.6 26.6 Q32 28.6 35.4 26.6" stroke="#1c1005" stroke-width=".8" fill="none"/><path d="M30.2 27.6 L30.7 29.6 L31.2 27.7 Z M32.8 27.7 L33.3 29.6 L33.8 27.6 Z" fill="#e8e2d2"/><path d="M28.5 47 L27 50.5 M35.5 47 L37 50.5" stroke="#241708" stroke-width="1.1" fill="none"/>' },
  fly: { color: '#58b368', body: '<defs><radialGradient id="fl-eye" cx="38%" cy="32%" r="75%"><stop offset="0%" stop-color="#d84a35"/><stop offset="55%" stop-color="#a82c1e"/><stop offset="100%" stop-color="#6e150d"/></radialGradient><pattern id="fl-fac" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".95" fill="none" stroke="rgba(40,5,0,.4)" stroke-width=".4"/></pattern><linearGradient id="fl-ab" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#77754f"/><stop offset="100%" stop-color="#45452c"/></linearGradient></defs><ellipse cx="32" cy="36" rx="15" ry="20" fill="#000" opacity=".14"/><g fill="#e9f2ef" opacity=".42" stroke="#93aca4" stroke-width=".5"><path d="M26 24 C 14 8 6 5 3 9 C 1 15 8 27 18 33 C 23 36 27 32 26 24 Z"/><path d="M38 24 C 50 8 58 5 61 9 C 63 15 56 27 46 33 C 41 36 37 32 38 24 Z"/></g><g stroke="#7e968d" stroke-width=".55" fill="none" opacity=".8"><path d="M24 22 C 17 14 11 9 6 8 M25 27 C 18 22 11 18 5 16 M39 22 C 47 14 53 9 58 8 M39 27 C 46 22 53 18 59 16"/></g><g stroke="#23231a" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M25 26 L14 20 L8 22 M23 34 L10 34 L4 38 M25 42 L13 49 L9 56"/><path d="M39 26 L50 20 L56 22 M41 34 L54 34 L60 38 M39 42 L51 49 L55 56"/></g><g stroke="#23231a" stroke-width=".6" opacity=".7"><path d="M14 20 L12 17 M10 34 L7 32 M13 49 L10 48 M50 20 L52 17 M54 34 L57 32 M51 49 L54 48"/></g><ellipse cx="32" cy="31" rx="9.5" ry="10.5" fill="#5d6650"/><g stroke="#2f3524" stroke-width="1.6" opacity=".8" fill="none"><path d="M27 22.5 L26.5 39 M37 22.5 L37.5 39"/></g><g stroke="#14150e" stroke-width=".75"><path d="M27 24 L24 20 M31 22 L29.5 18 M37 24 L40 20 M33 22 L34.5 18"/></g><ellipse cx="32" cy="46.5" rx="10.5" ry="11" fill="url(#fl-ab)"/><g stroke="rgba(10,10,4,.4)" stroke-width="1" fill="none"><path d="M22.5 41 Q32 44.5 41.5 41"/><path d="M22 47 Q32 50.5 42 47"/><path d="M23.5 52.5 Q32 55.5 40.5 52.5"/></g><g stroke="#191a10" stroke-width=".55" opacity=".8"><path d="M23 40 L20.5 38 M41 40 L43.5 38 M22.5 47 L20 46 M41.5 47 L44 46 M24 53 L22 55 M40 53 L42 55"/></g><circle cx="32" cy="17.5" r="8.6" fill="#4a4234"/><ellipse cx="26.2" cy="15.5" rx="4.9" ry="6" fill="url(#fl-eye)" transform="rotate(-14 26.2 15.5)"/><ellipse cx="37.8" cy="15.5" rx="4.9" ry="6" fill="url(#fl-eye)" transform="rotate(14 37.8 15.5)"/><ellipse cx="26.2" cy="15.5" rx="4.9" ry="6" fill="url(#fl-fac)" transform="rotate(-14 26.2 15.5)"/><ellipse cx="37.8" cy="15.5" rx="4.9" ry="6" fill="url(#fl-fac)" transform="rotate(14 37.8 15.5)"/><ellipse cx="24.6" cy="12.4" rx="1.5" ry="2.2" fill="#fff" opacity=".4" transform="rotate(-18 24.6 12.4)"/><ellipse cx="36.2" cy="12.4" rx="1.5" ry="2.2" fill="#fff" opacity=".4" transform="rotate(18 36.2 12.4)"/><circle cx="32" cy="12.8" r=".95" fill="#17130c"/><circle cx="29.6" cy="13.6" r=".7" fill="#17130c"/><circle cx="34.4" cy="13.6" r=".7" fill="#17130c"/><path d="M29.5 10.5 L27.8 7.5 M34.5 10.5 L36.2 7.5" stroke="#17130c" stroke-width=".8" fill="none"/><path d="M30 23.5 Q32 26.5 34 23.5 L33.4 27 L30.6 27 Z" fill="#33291d"/>' },
  frog: { color: '#37c978', body: '<defs><radialGradient id="fr-body" cx="42%" cy="30%" r="82%"><stop offset="0%" stop-color="#74ba58"/><stop offset="60%" stop-color="#4c8f3c"/><stop offset="100%" stop-color="#33652a"/></radialGradient><radialGradient id="fr-eye" cx="38%" cy="32%" r="75%"><stop offset="0%" stop-color="#f2d67c"/><stop offset="60%" stop-color="#c79a35"/><stop offset="100%" stop-color="#8a6414"/></radialGradient></defs><ellipse cx="32" cy="35" rx="19" ry="22" fill="#000" opacity=".14"/><path d="M19 40 C 10 38 5 44 6 50 L13 47 C 12 52 14 55 18 54 L22 47 Z" fill="#3f7d31"/><path d="M45 40 C 54 38 59 44 58 50 L51 47 C 52 52 50 55 46 54 L42 47 Z" fill="#3f7d31"/><g stroke="#33652a" stroke-width="1.5" fill="none"><path d="M13 47 L7 52 M16 46 L12 53 M19 45 L17 53"/><path d="M51 47 L57 52 M48 46 L52 53 M45 45 L47 53"/></g><g fill="#8fce76"><circle cx="6.5" cy="52.5" r="1.6"/><circle cx="11.5" cy="53.5" r="1.6"/><circle cx="16.5" cy="53.8" r="1.6"/><circle cx="57.5" cy="52.5" r="1.6"/><circle cx="52.5" cy="53.5" r="1.6"/><circle cx="47.5" cy="53.8" r="1.6"/></g><path d="M32 11 C 44 11 50.5 22 49.5 35 C 48.5 48 41 56 32 56 C 23 56 15.5 48 14.5 35 C 13.5 22 20 11 32 11 Z" fill="url(#fr-body)"/><g fill="#2c5a22" opacity=".45"><path d="M22 22 q3-2 5 0 q-2 3-5 0Z"/><path d="M40 26 q3-2 5 1 q-3 2-5-1Z"/><path d="M24 40 q4-2 6 1 q-3 3-6-1Z"/><path d="M38 44 q3-2 5 0 q-2 3-5 0Z"/><path d="M29 30 q2.5-1.5 4 .5 q-2 2.5-4-.5Z"/><path d="M19 32 q2.5-1 4 .8 q-2.4 2-4-.8Z"/><path d="M44 36 q2.5-1 4 .8 q-2.4 2-4-.8Z"/></g><g fill="#86cc6c" stroke="rgba(20,50,10,.25)" stroke-width=".4"><circle cx="21" cy="17" r="1.4"/><circle cx="43" cy="19" r="1.2"/><circle cx="26" cy="47" r="1.5"/><circle cx="39" cy="50" r="1.3"/><circle cx="18" cy="27" r="1.1"/><circle cx="46" cy="30" r="1.4"/><circle cx="31" cy="38" r="1.2"/><circle cx="36" cy="20" r="1"/><circle cx="27" cy="24" r="1.1"/><circle cx="42" cy="41" r="1.1"/></g><path d="M21 24 C 18 30 18 38 20 44" stroke="#2c5a22" stroke-width="1" fill="none" opacity=".5"/><path d="M43 24 C 46 30 46 38 44 44" stroke="#2c5a22" stroke-width="1" fill="none" opacity=".5"/><path d="M20 27 L14 31 L12 37 M44 27 L50 31 L52 37" stroke="#3f7d31" stroke-width="2.2" fill="none" stroke-linecap="round"/><g stroke="#33652a" stroke-width="1.1"><path d="M12 37 L8.5 39 M13 38.5 L10 41.5 M15 39.5 L13 43"/><path d="M52 37 L55.5 39 M51 38.5 L54 41.5 M49 39.5 L51 43"/></g><ellipse cx="32" cy="49" rx="8.5" ry="6" fill="#cfe3a1" opacity=".55"/><circle cx="23.5" cy="13.5" r="5.4" fill="#5da348"/><circle cx="40.5" cy="13.5" r="5.4" fill="#5da348"/><circle cx="23.5" cy="13" r="3.7" fill="url(#fr-eye)"/><circle cx="40.5" cy="13" r="3.7" fill="url(#fr-eye)"/><ellipse cx="23.5" cy="13.2" rx="2.6" ry="1.15" fill="#0c0f04"/><ellipse cx="40.5" cy="13.2" rx="2.6" ry="1.15" fill="#0c0f04"/><circle cx="22.3" cy="11.6" r=".5" fill="#fff" opacity=".55"/><circle cx="39.3" cy="11.6" r=".5" fill="#fff" opacity=".55"/><circle cx="29" cy="10.6" r=".65" fill="#24511c"/><circle cx="35" cy="10.6" r=".65" fill="#24511c"/><ellipse cx="25" cy="31" rx="5.5" ry="10.5" fill="#fff" opacity=".13" transform="rotate(-13 25 31)"/><ellipse cx="38" cy="40" rx="3.4" ry="7" fill="#fff" opacity=".1" transform="rotate(10 38 40)"/><g fill="#2c5a22" opacity=".5"><circle cx="20" cy="46" r="1.6"/><circle cx="44" cy="22" r="1.5"/><circle cx="33" cy="52" r="1.4"/><circle cx="17" cy="36" r="1.3"/><circle cx="47" cy="44" r="1.4"/></g><g fill="#7cc465" stroke="rgba(20,50,10,.3)" stroke-width=".4"><circle cx="35" cy="34" r="1.6"/><circle cx="23" cy="51" r="1.4"/><circle cx="45" cy="49" r="1.3"/><circle cx="19" cy="20" r="1.2"/></g><path d="M24 16.5 Q32 19 40 16.5" stroke="#2c5a22" stroke-width=".8" fill="none" opacity=".55"/>' },
  spider: { color: '#a3adb8', body: '<defs><radialGradient id="sp-ab" cx="42%" cy="30%" r="82%"><stop offset="0%" stop-color="#5a5044"/><stop offset="60%" stop-color="#3a332a"/><stop offset="100%" stop-color="#211c16"/></radialGradient></defs><ellipse cx="32" cy="36" rx="17" ry="21" fill="#000" opacity=".15"/><g fill="none" stroke-linecap="round"><path d="M27 20 L15 9 L6 10" stroke="#241f19" stroke-width="2.6"/><path d="M37 20 L49 9 L58 10" stroke="#241f19" stroke-width="2.6"/><path d="M24 27 L9 19 L2 22" stroke="#241f19" stroke-width="2.5"/><path d="M40 27 L55 19 L62 22" stroke="#241f19" stroke-width="2.5"/><path d="M24 34 L8 33 L2 39" stroke="#241f19" stroke-width="2.4"/><path d="M40 34 L56 33 L62 39" stroke="#241f19" stroke-width="2.4"/><path d="M26 41 L13 50 L9 59" stroke="#241f19" stroke-width="2.4"/><path d="M38 41 L51 50 L55 59" stroke="#241f19" stroke-width="2.4"/></g><g stroke="#0f0c09" stroke-width=".6" opacity=".75"><path d="M18 12 L16 9 M11 10 L9 7 M12 21 L9 19 M6 34 L3 33 M16 47 L13 46 M46 12 L48 9 M53 10 L55 7 M52 21 L55 19 M58 34 L61 33 M48 47 L51 46"/></g><g stroke="#6b5f4c" stroke-width="1" opacity=".8"><path d="M15 9.5 L15.8 12 M49 9.5 L48.2 12 M9 19.5 L9.8 22 M55 19.5 L54.2 22"/></g><ellipse cx="32" cy="42" rx="13.5" ry="15.5" fill="url(#sp-ab)"/><path d="M32 29 C 29 36 29 48 32 55 C 35 48 35 36 32 29 Z" fill="#8a7a5c" opacity=".38"/><g fill="#8a7a5c" opacity=".3"><path d="M24 34 q3-2 5 0 q-2.5 2.5-5 0Z"/><path d="M35 34 q3-2 5 0 q-2.5 2.5-5 0Z"/><path d="M23 44 q3-2 5 0 q-2.5 2.5-5 0Z"/><path d="M36 44 q3-2 5 0 q-2.5 2.5-5 0Z"/></g><g stroke="#0f0c09" stroke-width=".55" opacity=".65"><path d="M21 34 L18.5 32 M20 40 L17.5 39 M21 47 L18.5 47 M43 34 L45.5 32 M44 40 L46.5 39 M43 47 L45.5 47 M26 55 L24.5 57.5 M38 55 L39.5 57.5"/></g><ellipse cx="32" cy="23.5" rx="8.6" ry="8.2" fill="#38312a"/><path d="M32 18 L32 27" stroke="#171310" stroke-width=".9"/><path d="M28 14.5 L27 10.5 M36 14.5 L37 10.5" stroke="#241f19" stroke-width="1.6" fill="none"/><path d="M27.2 11.5 L26 14.8 M36.8 11.5 L38 14.8" stroke="#100d0a" stroke-width="1.1" fill="none"/><circle cx="30" cy="16.8" r="1.55" fill="#0a0908"/><circle cx="34" cy="16.8" r="1.55" fill="#0a0908"/><circle cx="27.2" cy="17.8" r="1" fill="#0a0908"/><circle cx="36.8" cy="17.8" r="1" fill="#0a0908"/><circle cx="29.6" cy="16.3" r=".5" fill="#fff" opacity=".9"/><circle cx="33.6" cy="16.3" r=".5" fill="#fff" opacity=".9"/><circle cx="28.6" cy="19.6" r=".62" fill="#0a0908"/><circle cx="35.4" cy="19.6" r=".62" fill="#0a0908"/><circle cx="31" cy="15.4" r=".62" fill="#0a0908"/><circle cx="33" cy="15.4" r=".62" fill="#0a0908"/><path d="M30.5 57.5 L32 60.5 L33.5 57.5" fill="#241f19"/><ellipse cx="27" cy="36" rx="4" ry="9" fill="#fff" opacity=".08" transform="rotate(-10 27 36)"/>' },
  scorpion: { color: '#e08a1e', body: '<defs><linearGradient id="sc-seg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#9c6a24"/><stop offset="100%" stop-color="#6b4210"/></linearGradient><radialGradient id="sc-body" cx="42%" cy="28%" r="85%"><stop offset="0%" stop-color="#a8742a"/><stop offset="100%" stop-color="#66400f"/></radialGradient></defs><ellipse cx="32" cy="34" rx="15" ry="20" fill="#000" opacity=".15"/><g fill="url(#sc-seg)" stroke="#3d2708" stroke-width=".6"><ellipse cx="34" cy="52" rx="5" ry="4.2" transform="rotate(-24 34 52)"/><ellipse cx="40.5" cy="47.5" rx="4.8" ry="4" transform="rotate(-48 40.5 47.5)"/><ellipse cx="45.5" cy="41" rx="4.6" ry="3.8" transform="rotate(-72 45.5 41)"/><ellipse cx="48.6" cy="33.5" rx="4.4" ry="3.6" transform="rotate(-96 48.6 33.5)"/><ellipse cx="49.6" cy="25.5" rx="4.2" ry="3.4" transform="rotate(-118 49.6 25.5)"/></g><path d="M50 21 C 52.4 14.8 50.4 9.4 45.8 6.8 C 47.6 11.6 46.9 14.8 44.8 17.6 C 46.4 19.4 48.4 20.4 50 21 Z" fill="#33200a"/><path d="M45.5 7.5 C 44.6 11 44.4 13.6 44.8 17.6" stroke="#2c1a04" stroke-width=".8" fill="none"/><g stroke="#4a2f0c" stroke-width="1.7" stroke-linecap="round" fill="none"><path d="M23 27 L12 24 L5 27 M22 34 L10 34 L3 38 M22 41 L11 44 L6 50 M41 27 L52 24 L59 27 M42 34 L54 34 L61 38 M42 41 L53 44 L58 50"/></g><path d="M23 20 C 19 16 15 14 11.5 14.5 L13 9 C 13.4 6.8 12 4.8 9.8 5.2 C 7.8 5.6 7 8 7.6 10.6 L8.2 13.2 C 5.6 13.4 4 15.4 4.6 18 C 5.2 20.8 8 22.6 12 22.8 C 16 23 20 22 23 20 Z" fill="#75500f" stroke="#3d2708" stroke-width=".5"/><path d="M41 20 C 45 16 49 14 52.5 14.5 L51 9 C 50.6 6.8 52 4.8 54.2 5.2 C 56.2 5.6 57 8 56.4 10.6 L55.8 13.2 C 58.4 13.4 60 15.4 59.4 18 C 58.8 20.8 56 22.6 52 22.8 C 48 23 44 22 41 20 Z" fill="#75500f" stroke="#3d2708" stroke-width=".5"/><path d="M10 8.2 C 13 8.6 16.5 10.8 19 14 C 15.5 16.4 10.8 16 8.2 13.8 C 7.4 11.4 8 9.2 10 8.2 Z" fill="#8a5f1c"/><path d="M54 8.2 C 51 8.6 47.5 10.8 45 14 C 48.5 16.4 53.2 16 55.8 13.8 C 56.6 11.4 56 9.2 54 8.2 Z" fill="#8a5f1c"/><path d="M25 17 L19 8 M39 17 L45 8" stroke="#4a2f0c" stroke-width="2.4" stroke-linecap="round"/><path d="M32 16 C 38 16 41 21 41.5 27 L42 47 C 42 53 38 57 32 57 C 26 57 22 53 22 47 L22.5 27 C 23 21 26 16 32 16 Z" fill="url(#sc-body)" stroke="#3d2708" stroke-width=".6"/><g stroke="rgba(30,16,2,.5)" stroke-width="1.1" fill="none"><path d="M22.8 33 Q32 36 41.2 33"/><path d="M22.6 39.5 Q32 42.5 41.4 39.5"/><path d="M22.8 46 Q32 49 41.2 46"/><path d="M24 52 Q32 54.5 40 52"/></g><path d="M24.5 17.5 C 27 14.8 37 14.8 39.5 17.5 L39 23 L25 23 Z" fill="#8a5f1c" stroke="#3d2708" stroke-width=".5"/><circle cx="30.6" cy="18.6" r=".85" fill="#120a02"/><circle cx="33.4" cy="18.6" r=".85" fill="#120a02"/><circle cx="26.8" cy="19.6" r=".6" fill="#120a02"/><circle cx="37.2" cy="19.6" r=".6" fill="#120a02"/><ellipse cx="28" cy="27" rx="3.6" ry="8" fill="#fff" opacity=".1" transform="rotate(-8 28 27)"/>' },
  stinkbug: { color: '#7ac74f', body: '<defs><radialGradient id="sb-body" cx="42%" cy="28%" r="85%"><stop offset="0%" stop-color="#87764a"/><stop offset="60%" stop-color="#655631"/><stop offset="100%" stop-color="#453820"/></radialGradient></defs><ellipse cx="32" cy="34" rx="16" ry="24" fill="#000" opacity=".15"/><g stroke="#33291a" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M23 18 L12 13 L6 15 M20 30 L8 27 L3 31 M21 42 L10 47 L6 54"/><path d="M41 18 L52 13 L58 15 M44 30 L56 27 L61 31 M43 42 L54 47 L58 54"/></g><path d="M32 7 C 40.5 7 46.5 13.5 47.2 23 C 47.8 37 42 51 32 57.5 C 22 51 16.2 37 16.8 23 C 17.5 13.5 23.5 7 32 7 Z" fill="url(#sb-body)" stroke="#2c2312" stroke-width=".7"/><g><path d="M17.6 26 L21 25 L21 30 L17.8 31 Z" fill="#c9b98a"/><path d="M17.8 33.5 L21 33 L21 38 L18.4 39.5 Z" fill="#3a2f1c"/><path d="M19 42 L21.5 41 L22 46 L20 48 Z" fill="#c9b98a"/><path d="M46.4 26 L43 25 L43 30 L46.2 31 Z" fill="#c9b98a"/><path d="M46.2 33.5 L43 33 L43 38 L45.6 39.5 Z" fill="#3a2f1c"/><path d="M45 42 L42.5 41 L42 46 L44 48 Z" fill="#c9b98a"/></g><path d="M18.5 21.5 Q32 26 45.5 21.5" stroke="rgba(20,14,4,.55)" stroke-width="1.1" fill="none"/><path d="M24 22.5 L40 22.5 L32 45 Z" fill="#71613c" stroke="rgba(20,14,4,.4)" stroke-width=".7"/><path d="M32 24 L32 43.5" stroke="rgba(20,14,4,.4)" stroke-width=".8"/><path d="M28 45 L36 45 L34.5 56 C 33.5 57.5 30.5 57.5 29.5 56 Z" fill="#a08e64" opacity=".6"/><g stroke="rgba(40,30,12,.5)" stroke-width=".5"><path d="M30 46.5 L31 55 M34 46.5 L33 55"/></g><g fill="#241c0e" opacity=".55"><circle cx="24" cy="14" r=".9"/><circle cx="29" cy="11" r=".7"/><circle cx="36" cy="12" r=".8"/><circle cx="41" cy="16" r=".9"/><circle cx="22" cy="27" r=".8"/><circle cx="42" cy="28" r=".8"/><circle cx="27" cy="33" r=".7"/><circle cx="37" cy="36" r=".8"/><circle cx="30" cy="27" r=".6"/><circle cx="25" cy="47" r=".8"/><circle cx="39" cy="47" r=".7"/></g><g fill="#d9c894" opacity=".5"><circle cx="27" cy="17" r=".7"/><circle cx="38" cy="20" r=".6"/><circle cx="24" cy="37" r=".6"/><circle cx="40" cy="40" r=".7"/><circle cx="33" cy="30" r=".55"/></g><path d="M26 8.5 C 20 4 14 2.5 9 3.5" stroke="#33291a" stroke-width="1.1" fill="none" stroke-dasharray="2.6 1.6"/><path d="M38 8.5 C 44 4 50 2.5 55 3.5" stroke="#33291a" stroke-width="1.1" fill="none" stroke-dasharray="2.6 1.6"/><circle cx="26.8" cy="9.8" r="1.5" fill="#3d1408"/><circle cx="37.2" cy="9.8" r="1.5" fill="#3d1408"/><ellipse cx="26" cy="30" rx="4" ry="10" fill="#fff" opacity=".09" transform="rotate(-10 26 30)"/>' }
};
let svgUid = 0;
function svgFor(type, cls) {
  /* グラデーション等の id はインスタンスごとに一意化する。同じ id の
     まま複製すると、ブラウザは文書内で最初の定義を参照するが、タイトル
     画面（非表示）内の紋章SVGが最初の定義になると、対局中のカード絵の
     塗りが解決できず抜けてしまうため（v1.3.4 で発見・修正） */
  svgUid++;
  const body = ART[type].body
    .replace(/id="([a-z]+)-/g, 'id="$1-' + svgUid + '-')
    .replace(/url\(#([a-z]+)-/g, 'url(#$1-' + svgUid + '-');
  return '<svg class="' + (cls || '') + '" viewBox="0 0 64 64" aria-label="' + L.TYPE_NAMES[type] + '">' + body + '</svg>';
}
function cardFaceHtml(type) { return '<div class="cardface" data-t="' + type + '">' + svgFor(type) + '<div class="cband" style="background:' + ART[type].color + '"><span>' + L.TYPE_NAMES[type] + '</span></div></div>'; }

/* ---------- 保存 ---------- */
const SAVE_KEY = 'gokiburi-poker-v1';
let saved = { name: '', se: true, bgm: true, token: '', timer: 60, room: '' };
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
  /* ルールへの導線は全画面共通で右上角に固定（ルール画面自体では隠す）。
     ゲーム画面では右上クラスタ（II・履歴・退室）の右端に並べるため、
     ボタンのノード自体をクラスタへ移し、他画面では元の位置へ戻す */
  const rg = $('btn-rules-global');
  if (rg) {
    rg.classList.toggle('hidden', id === 'screen-rules');
    const cluster = $('game-top-right');
    if (id === 'screen-game' && cluster && rg.parentNode !== cluster) cluster.appendChild(rg);
    else if (id !== 'screen-game' && rg.parentNode !== document.body) document.body.insertBefore(rg, $('screen-title'));
  }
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
    /* v1.4.3: 判定公開の段階表示。revealStage は 0=段階なし（従来表示）/
       1=コール表示 / 2=カード公開 / 3=結果表示。revealTotal はその公開
       フェーズ全体の長さ(ms)。revealKey は段階境界の予約送信の世代 */
    revealStage: 0, revealTotal: REVEAL_MS, revealKey: 0,
    stamps: {}, // id -> {idx, until}
    /* ターン履歴（公開済みイベントのみで構築する。宣言・回し・判定・引き取りは
       全員に見えている情報であり、カードの中身は公開された時点で初めて載せる。
       他人の手札や未公開のカードの中身は履歴にも載せない） */
    history: [],      // 完了したターンの記録
    pendingTurn: null, // 進行中の押し付け合い {segments:[{from,to,declared,auto}]}
    noticeLogged: false
  };
}
/* 進行中の押し付け合いを履歴として確定する */
function hostFinishTurn(extra) {
  const hs = hostState;
  const entry = { segments: hs.pendingTurn ? hs.pendingTurn.segments.slice() : [] };
  Object.assign(entry, extra);
  hs.history.push(entry);
  if (hs.history.length > 60) hs.history = hs.history.slice(-60);
  hs.pendingTurn = null;
}
function hostAddSelf() {
  hostState.members.push({ id: myId, name: saved.name || 'ホスト', conn: null, connected: true });
}
function hostBroadcast() {
  hostSyncRevealStage();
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
    history: hs.history.slice(-40),
    pendingTurn: hs.pendingTurn,
    timeLeft: hs.deadline ? Math.max(0, Math.ceil((hs.deadline - Date.now()) / 1000)) : null,
    reconnectLeft: hs.timerKind === 'reconnect' ? Math.max(0, Math.ceil((hs.reconnectDeadline - Date.now()) / 1000)) : null,
    disconnectedName: null
  };
  if (hs.disconnectedId) {
    const dm = hs.members.find(m => m.id === hs.disconnectedId);
    base.disconnectedName = dm ? dm.name : '';
  }
  base.revealStage = hs.revealStage; // v1.4.3: 判定公開の段階（全員で同期）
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
  base.notice = g.notice || null;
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
  if (hs.game.phase === 'reveal') hostStartTimer('reveal', (hs.revealTotal || REVEAL_MS) / 1000);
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
  hs.history = []; hs.pendingTurn = null; hs.noticeLogged = false;
  hs.revealStage = 0; hs.revealTotal = REVEAL_MS; hs.revealKey++;
  if (hs.game.phase === 'over' && hs.game.loseReason === 'nohand') {
    hs.history.push({ kind: 'nohand', playerId: ids[hs.game.starterIndex] });
  }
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
      hs.pendingTurn = { segments: [{ from: fromId, to: msg.to, declared: msg.declared, auto: false }] };
      hostBeginTurnTimer();
    } else if (msg.t === 'judge' && g.phase === 'decide') {
      L.judge(g, fromId, msg.claimTrue);
      hostFinishTurn({ judge: fromId, claim: !!msg.claimTrue, correct: g.lastReveal.correct, card: g.lastReveal.card, placedTo: g.lastReveal.placedTo, timedOut: false });
      afterResolve();
    } else if (msg.t === 'pass' && g.phase === 'decide') {
      L.passOn(g, fromId, msg.to, msg.declared);
      if (hs.pendingTurn) hs.pendingTurn.segments.push({ from: fromId, to: msg.to, declared: msg.declared, auto: false });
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
/* v1.4.3: 判定が成立した公開フェーズの段階表示を準備する。
   コール（claim）がある公開だけを段階化し、段階1（コール表示）から
   始める。段階の境界ではビューを送り直して全員の表示を揃え、カードを
   めくる音は段階2（カード公開）の境界で鳴らす。時間切れの自動解決
   （コールなし）は段階化せず従来の一括表示にする */
function hostSetupReveal() {
  const hs = hostState, g = hs.game;
  const lr = g && g.lastReveal;
  const staged = !!(g && g.phase === 'reveal' && lr && typeof lr.claim === 'boolean' && !lr.timedOut);
  hs.revealStage = staged ? 1 : 0;
  hs.revealTotal = staged ? REVEAL_STAGED_MS : REVEAL_MS;
  if (!staged) return false;
  const key = ++hs.revealKey;
  [REVEAL_CALL_MS, REVEAL_CALL_MS + REVEAL_OPEN_MS].forEach((ms, i) => {
    setTimeout(() => {
      if (hostState !== hs || hs.revealKey !== key || !hs.game || hs.game.phase !== 'reveal') return;
      if (i === 1) hostBroadcastSound('flip');
      hostBroadcast();
    }, ms);
  });
  return true;
}
/* 段階は締切までの残り時間から逆算する。CPU一時停止や切断待ちで締切が
   凍結・延長されても、段階は表示とずれない */
function hostSyncRevealStage() {
  const hs = hostState;
  if (!hs || !hs.revealStage || hs.timerKind !== 'reveal' || !hs.deadline) return;
  const elapsed = hs.revealTotal - Math.max(0, hs.deadline - Date.now());
  hs.revealStage = elapsed < REVEAL_CALL_MS ? 1 : elapsed < REVEAL_CALL_MS + REVEAL_OPEN_MS ? 2 : 3;
}
function afterResolve() {
  const g = hostState.game;
  if (g.phase === 'over') {
    hostState.phase = 'over'; hostClearTimer();
    hostState.revealStage = 0; hostState.revealTotal = REVEAL_MS;
    hostBroadcastSound('lose');
  } else {
    const staged = hostSetupReveal();
    hostBeginTurnTimer(); // reveal（段階表示なら合計3.3秒、従来は2.5秒）
    if (!staged) hostBroadcastSound('flip');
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
      hs.history = []; hs.pendingTurn = null; hs.noticeLogged = false;
      hs.members = hs.members.filter(m => m.connected || m.id === myId);
      hostBroadcast();
    } else hostBroadcast();
    return;
  }
  if (!hs.deadline) return;
  /* CPU一時停止中は締切を先送りし続け、制限時間・公開タイマーを凍結する */
  if (devPaused) { hs.deadline += 500; return; }
  if (Date.now() < hs.deadline) { hostBroadcast(); return; }
  // 時間切れ / 公開終了
  const kind = hs.timerKind; hostClearTimer();
  if (kind === 'reveal' && hs.game) {
    L.advanceAfterReveal(hs.game);
    hs.revealStage = 0; hs.revealTotal = REVEAL_MS; // 段階表示はこの公開で終了
    /* 出す番で手札0枚の敗北は、経緯表示（notice）が出た時点で履歴に残す */
    if (hs.game.notice && hs.game.notice.kind === 'nohand' && !hs.noticeLogged) {
      hs.noticeLogged = true;
      hs.history.push({ kind: 'nohand', playerId: hs.game.notice.playerId });
    }
    if (hs.game.phase === 'over') { hs.phase = 'over'; hostBroadcastSound('lose'); }
    else hostBeginTurnTimer();
  } else if (kind === 'turn' && hs.game) {
    const before = hs.game.phase;
    L.timeoutResolve(hs.game, Math.random);
    if (before === 'play' && hs.game.current) {
      /* 時間切れの自動で出した1手も公開イベントとして履歴の対象にする */
      hs.pendingTurn = { segments: [{ from: hs.game.current.from, to: hs.game.current.to, declared: hs.game.current.declared, auto: true }] };
    } else if (before === 'decide' && hs.game.lastReveal) {
      hostFinishTurn({ judge: null, claim: null, correct: null, card: hs.game.lastReveal.card, placedTo: hs.game.lastReveal.placedTo, timedOut: true });
    }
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
let setDevMode = () => {}; // 実体は初期化時に登録（隠しコマンドから切り替える）
const cpus = {}; // id -> {id, name, conn, view, pendingKey, actedKey, timer}

/* 開発者モード用: CPUの行動とタイマー進行の一時停止（検証時に画面を止めるため） */
let devPaused = false;
function toggleCpuPause() {
  devPaused = !devPaused;
  /* 両ボタンとも「II」表記のまま、状態は見た目（paused）と title で示す
     （v1.3.3 で設定タブ内のボタンもアイコン化したため文言は入れ替えない） */
  const b = $('btn-cpu-pause');
  if (b) { b.classList.toggle('paused', devPaused); b.title = devPaused ? 'CPU再開' : 'CPU一時停止'; }
  const sb = $('btn-set-pause');
  if (sb) { sb.classList.toggle('paused', devPaused); sb.title = devPaused ? 'CPU再開' : 'CPU一時停止'; }
  document.body.classList.toggle('cpu-paused', devPaused);
  if (devPaused) {
    Object.values(cpus).forEach(c => {
      if (c.timer) { clearTimeout(c.timer); c.timer = null; }
      c.pendingKey = null;
    });
  } else {
    Object.values(cpus).forEach(c => cpuSchedule(c));
  }
}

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
  if (devPaused) return;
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
/* v1.4.1: ルール画面を開いている間に届いたビューの画面遷移先を保持する。
   ルールを閉じた時点でここへ遷移し、通常の追随に戻る */
let guestPendingScreen = null;
function applyGuestView(v) {
  view = v;
  const target = view.phase === 'lobby' ? 'screen-room'
    : (view.phase === 'game' || view.phase === 'over') ? 'screen-game' : null;
  if (target) {
    const active = document.querySelector('.screen.active');
    /* v1.4.1: ルール画面を開いている間は、ホストからの配信のたびに
       画面が切り替わってルールが閉じてしまうため、遷移を保留する。
       ビュー自体は保持し、ルールを閉じた後に保留先へ追随する */
    if (active && active.id === 'screen-rules') guestPendingScreen = target;
    else { guestPendingScreen = null; show(target); }
  }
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

/* 場の表示（自分の場・相手の場ポップアップ共通）:
   一行一種類。小型カードを重ねたデザイン＋種類名＋枚数を文字で出す */
function frontRowsHtml(front) {
  const c = {};
  front.forEach(t => { c[t] = (c[t] || 0) + 1; });
  const kinds = Object.keys(c).length;
  let html = '<div class="front-rows">';
  L.TYPES.forEach(t => {
    if (!c[t]) return;
    const isDanger = c[t] >= 3 || kinds >= 7;
    const shown = Math.min(c[t], 4);
    let cards = '';
    for (let i = 0; i < shown; i++) {
      cards += '<span class="mini-card" style="z-index:' + (i + 1) + '">' +
        cardFaceHtml(t).replace('class="cardface"', 'class="cardface front-face"') + '</span>';
    }
    html += '<div class="front-row2' + (isDanger ? ' is-danger' : '') + '">' +
      '<span class="overlap">' + cards + '</span>' +
      '<span class="fr-name">' + L.TYPE_NAMES[t] + '</span>' +
      '<span class="fr-count">×' + c[t] + '</span></div>';
  });
  return html + '</div>';
}

function renderGame() {
  const v = view;
  if (!v || !v.players) return;
  const colorOf = id => PLAYER_COLORS[Math.max(0, v.players.findIndex(x => x.id === id)) % PLAYER_COLORS.length];
  const mine = isMyPlayTurn() || isMyDecideTurn();
  /* 制限時間切れ等で自分の番が終わっていたら、開いたままの出す/回すポップアップを
     閉じてから自動解決の表示に進む（裏で進行してモーダルだけ残る状態をなくす） */
  if (!$('play-popup').classList.contains('hidden') && !mine) {
    $('play-popup').classList.add('hidden'); $('play-popup').classList.remove('target-mode', 'aiming'); passStep = null; resetSel();
  }
  /* 判定ポップアップ: 自分の判定ターンが始まったら自動で開き、
     ターンが終わったら閉じる。途中で閉じても同じターンでは自動で開き直さない */
  const myDecideNow = isMyDecideTurn();
  if (myDecideNow && !renderGame._wasDecide) judgeOpen = true;
  if (!myDecideNow) judgeOpen = false;
  renderGame._wasDecide = myDecideNow;
  /* 自分の番の知らせは効果音のみ（自分のUIを囲う色枠は付けない） */
  const activeKey = v.current && [v.current.from,v.current.to,v.current.declared,(v.current.actors||[]).length].join('|');
  if (activeKey && activeKey !== renderGame._currentKey) { const d=$('decl-overlay'); $('decl-big').textContent=L.TYPE_NAMES[v.current.declared]+'！'; d.classList.remove('hidden'); setTimeout(()=>d.classList.add('hidden'),900); }
  const wasMine=!!renderGame._mine; if(mine&&!wasMine) playSe('knock'); renderGame._mine=mine;
  renderGame._currentKey = activeKey;
  /* 上段の相手チップ列は v1.3.0 で廃止。相手のステータス（手札枚数・場の
     内訳）は、人影／名前ラベルのタップで開く相手の場ポップアップでのみ
     見せる。ターン表示は席名ラベルの強調と、v1.4.0 で復活した行動
     バナーの手番表示（下の流れ表示の分岐）が担う */
  /* 中段: 流れ（文言のみ。今のカード自体は背景テーブルの上に伏せて
     置かれる表示に一本化したため、流れ欄にカードは置かない（v1.3.4） */
  const flow = $('flow-text');
  const flowSig = [v.gamePhase, v.revealStage || 0,
    v.current ? [v.current.from, v.current.to, v.current.declared, (v.current.actors || []).length].join('>') : '',
    v.lastReveal ? [v.lastReveal.card, v.lastReveal.placedTo].join('>') : '',
    v.notice ? [v.notice.kind, v.notice.playerId].join('>') : '',
    v.starterId || '', sel.peeked || ''].join('|');
  if (regionChanged('flow', flowSig)) {
  if (v.gamePhase === 'reveal' && v.notice) {
    const noticed = v.players.find(p => p.id === v.notice.playerId);
    flow.textContent = (noticed ? noticed.name : '') + ' は出す番ですが、手札が1枚もありません';
  } else if (v.gamePhase === 'reveal' && v.lastReveal) {
    const placed = v.players.find(p => p.id === v.lastReveal.placedTo);
    /* v1.4.3: 段階1・2（コール表示・カード公開）の間は結果をまだ出さず、
       判定した人のコールだけを流れ表示にも出す。結果文は段階3から */
    if (typeof v.lastReveal.claim === 'boolean' && !v.lastReveal.timedOut && (v.revealStage || 3) < 3) {
      const judge = v.players.find(p => p.id === v.lastReveal.to);
      flow.innerHTML = '<b></b> は <span class="decl"></span> と判定しました';
      flow.querySelector('b').textContent = judge ? judge.name : '?';
      flow.querySelector('.decl').textContent = '『' + (v.lastReveal.claim ? '本当' : '嘘') + '』';
    } else {
      flow.innerHTML = '正体は <span class="decl"></span> でした。' + (placed ? placed.name : '') + ' が引き取りました' +
        ' <span class="turn-note"></span>';
      flow.querySelector('.decl').textContent = L.TYPE_NAMES[v.lastReveal.card];
      /* v1.4.0: 公開中は結果表示を優先しつつ、次に誰の番かも併記する
         （引き取った人が次の出し手）。公開カードは中央の拡大表示だけに
         する（流れ欄の小サムネイルは席と結び付かず浮いて見えるため置かない） */
      flow.querySelector('.turn-note').textContent = placed ? '― 次は ' + placed.name + ' の番です' : '';
    }
  } else if (v.current) {
    const from = v.players.find(p => p.id === v.current.from);
    const to = v.players.find(p => p.id === v.current.to);
    flow.innerHTML = '<b></b> → <b></b> へ <span class="decl"></span> と宣言' +
      (v.gamePhase === 'decide' ? ' <span class="turn-note"></span>' : '');
    const bs = flow.querySelectorAll('b');
    bs[0].textContent = from ? from.name : '?'; bs[1].textContent = to ? to.name : '?';
    flow.querySelector('.decl').textContent = '「' + L.TYPE_NAMES[v.current.declared] + '」';
    /* v1.4.0: 判定フェーズは宣言表示を優先し、判定する人（受け手）を
       併記する。バナーから「今誰の番か」が常に分かるようにするため */
    if (v.gamePhase === 'decide') {
      flow.querySelector('.turn-note').textContent = to ? '― ' + to.name + ' の判定です' : '';
    }
  } else if (v.gamePhase === 'play') {
    /* v1.4.0（ユーザー指示）: 行動バナーに「誰の番か」を表示する。
       これは v1.3.2 (1) のターンバナー廃止と v1.3.3 (4) の「流れ表示の
       ターン告知は出さない」を置き換える（最新のユーザー指示が優先）。
       出すフェーズは出し手の番であることを示し、宣言・結果の表示中は
       そちらを優先して手番を併記する（上の分岐）。席名ラベルの強調
       （.seat-name.turn）も従来どおり維持する */
    const starter = v.players.find(p => p.id === v.starterId);
    flow.textContent = starter ? starter.name + ' の番です（カードを出す）' : '';
  } else flow.textContent = '';
  }
  if (activeKey && activeKey !== renderGame._slideKey) { playSe('pass'); }
  renderGame._slideKey=activeKey;
  const ov=$('reveal-overlay');
  const lrNow=v.lastReveal;
  /* v1.4.3: 判定が成立した公開は段階表示（1=コールのみ / 2=カード公開 /
     3=結果）。段階はホストが決めてビューに載せるので全員が同じ順序で見る。
     時間切れ（コールなし）・経緯表示は段階なし（rvStage=0）で従来表示 */
  const stagedRv = v.gamePhase==='reveal' && lrNow && typeof lrNow.claim==='boolean' && !lrNow.timedOut;
  const rvStage = stagedRv ? (v.revealStage || 3) : 0;
  if(v.gamePhase==='reveal'&&(v.notice||lrNow)){
    ov.classList.remove('hidden');
    /* 公開カードは公開内容が変わった時だけ作り直す。再描画のたびに innerHTML を
       差し替えると flip-in アニメーションが再起動して点滅して見えるため。
       v1.4.3: 段階もキーに含め、段階が進んだ時だけ作り直す */
    const rk=v.notice ? 'notice>'+v.notice.kind+'>'+v.notice.playerId : 'reveal>'+lrNow.card+'>'+lrNow.declared+'>s'+rvStage;
    if(renderGame._revealKey!==rk){
      renderGame._revealKey=rk;
      if(v.notice){
        const noticed=v.players.find(p=>p.id===v.notice.playerId);
        $('reveal-card').innerHTML='';
        $('reveal-word').classList.remove('call-true','call-false','call-slam');
        $('reveal-word').textContent=(noticed?noticed.name:'')+' は出す番で手札がありません';
      }else if(stagedRv && rvStage===1){
        /* 段階1: コールだけを先に出す。カードはまだ伏せたままにし、
           結果（本当だったか）は出さない。コールの言葉と色分け・
           スラム表示は v1.4.2 の判定コールと同じ見せ方を使う */
        $('reveal-card').innerHTML='<div class="cardback reveal-back"></div>';
        const rw=$('reveal-word');
        rw.textContent=lrNow.claim?'本当！':'嘘！';
        rw.classList.remove('call-true','call-false','call-slam'); void rw.offsetWidth;
        rw.classList.add(lrNow.claim?'call-true':'call-false','call-slam');
      }else if(stagedRv && rvStage===2){
        /* 段階2: カードだけをめくって見せる。結果の言葉はまだ出さない */
        $('reveal-card').innerHTML=cardFaceHtml(lrNow.card);
        const rw=$('reveal-word');
        rw.textContent='';
        rw.classList.remove('call-true','call-false','call-slam');
      }else{
        $('reveal-card').innerHTML=cardFaceHtml(lrNow.card);
        /* v1.4.2: 判定結果の言葉（本当！／ウソ！）を色分けし（本当=琥珀金、
           ウソ=赤茶）、叩きつけるステップアニメーションで表示する */
        const rw=$('reveal-word'); const wasTrue=lrNow.card===lrNow.declared;
        rw.textContent=wasTrue?'本当！':'ウソ！';
        rw.classList.remove('call-true','call-false','call-slam'); void rw.offsetWidth;
        rw.classList.add(wasTrue?'call-true':'call-false','call-slam');
      }
    }
  }else{ov.classList.add('hidden');renderGame._revealKey=null;}
  /* v1.4.3 段階3（結果表示）: カードを受け取る側を強調する。他プレイヤー
     は人影ハイライト（visual3d の 'reveal' オーナー。席名ラベルの強調も
     visual3d 側）とし、自分が受け取る場合は自分の場パネルを光らせる。
     段階1・2と経緯表示（notice）では強調しない */
  const hlId = (v.gamePhase==='reveal' && lrNow && !v.notice && (!stagedRv || rvStage>=3)) ? lrNow.placedTo : null;
  if (hlId !== (renderGame._revealHl || null)) {
    /* v1.4.4: スマホ版では自分の場パネルが無いため、左下の自分の場
       ボタン側にも同じ強調クラスを付け外しする（PCではボタンは
       非表示なので見た目に影響しない） */
    if (renderGame._revealHl && renderGame._revealHl === v.myId) { $('my-front').classList.remove('front-highlight'); $('my-front-btn').classList.remove('front-highlight'); }
    if (window.__revealHighlight) window.__revealHighlight(null);
    renderGame._revealHl = hlId;
    if (hlId && hlId === v.myId) { $('my-front').classList.add('front-highlight'); $('my-front-btn').classList.add('front-highlight'); }
    else if (hlId && window.__revealHighlight) window.__revealHighlight(hlId);
  }
  /* 制限時間は懐中時計で示す: 針が1周=制限時間全体、周囲の弧が残量。
     残り10秒で赤く光り、秒数を時計の中に出す。「なし」では時計自体を出さない */
  const watch=$('timer-watch'),showTimer=v.reconnectLeft==null&&v.timerSec>0&&(v.gamePhase==='play'||v.gamePhase==='decide');
  watch.classList.toggle('hidden',!showTimer);
  if(showTimer){
    const frac=Math.max(0,Math.min(1,v.timeLeft/v.timerSec));
    const hand=$('watch-hand'); if(hand) hand.setAttribute('transform','rotate('+((1-frac)*360).toFixed(1)+' 50 68)');
    const arc=$('watch-arc'); if(arc){const C=2*Math.PI*39.5; arc.style.strokeDasharray=(frac*C).toFixed(1)+' '+C.toFixed(1);}
    watch.classList.toggle('low',v.timeLeft<=10);
    $('watch-sec').textContent=v.timeLeft<=10?String(v.timeLeft):'';
    $('timer-text').textContent='';
  }
  /* 下段: 自分の場（要約は全種類を正しく表示し、タップで内訳ポップアップを開く） */
  const mf = $('my-front');
  const myStamp = v.stamps && v.stamps[v.myId];
  const myStampActive = myStamp && myStamp.until > Date.now();
  const myFrontSig = v.myFront.join(',') + '|stamp:' + (myStampActive ? myStamp.idx : '-') + '|hand:' + v.myHand.length;
  if (regionChanged('myfront', myFrontSig)) {
    let fh = '<h4>自分の場（' + v.myFront.length + '枚）</h4>';
    fh += v.myFront.length === 0 ? '<div>まだありません</div>' : frontRowsHtml(v.myFront);
    /* 自分の手札の残り枚数は自分の場の下部に常時表示する（v1.3.3）。
       枚数が変わるたびに再描画されるよう署名にも手札枚数を含めている */
    fh += '<div class="my-hand-count">手札 あと ' + v.myHand.length + '枚</div>';
    mf.innerHTML = fh;
    /* 自分のスタンプも visual3d.js が吹き出しで表示する */
    /* v1.4.4: スマホ版の左下ボタン（自分の場／残り手札）も同じ署名で
       更新する。文言はスマホ版のみ「残り手札（N枚）」に変わる */
    $('my-front-btn-front').textContent = '自分の場（' + v.myFront.length + '枚）';
    $('my-front-btn-hand').textContent = '残り手札（' + v.myHand.length + '枚）';
  }
  /* 自分の手札 */
  const mh = $('my-hand');
  const handMap = {};
  v.myHand.forEach(t => { handMap[t] = (handMap[t] || 0) + 1; });
  const handSig = v.myHand.join(',') + '|turn:' + (isMyPlayTurn() ? 1 : 0) + '|sel:' + (sel.card || '') + '|' + sel.mode;
  if (regionChanged('myhand', handSig)) {
  /* 一人称で「手に持った」扇状表示。全枚数で扇を維持するため、種類ごとに
     1グループとし、同種は最大3枚まで少しずらして重ね、枚数バッジを付ける。
     グループ数が増えるほどカードを小さくし、横幅に収める。
     カーソルを合わせたグループは .fan-lift が浮き上がって強調される（CSS）。 */
  const fanTypes = L.TYPES.filter(t => handMap[t]);
  const k = Math.max(1, fanTypes.length);
  const uS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1;
  const availW = Math.max(140, mh.clientWidth - 10);
  /* PC版（幅1000px以上）は CSS変数 --card-scale=2.2 でカードを2.2倍にする（v1.3.2） */
  const cardScale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--card-scale')) || 1;
  let cw = Math.max(34, Math.min(Math.floor(70 * uS * cardScale), Math.floor(availW / k * 1.5 * cardScale)));
  /* 扇の総幅が手札エリアに収まるよう、重なり幅（--fan-overlap）から上限を計算する */
  const fanOverlap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fan-overlap'));
  if (k > 1 && isFinite(fanOverlap)) {
    const fit = Math.floor(availW / (1 + (k - 1) * (1 + fanOverlap)));
    cw = Math.min(cw, Math.max(34, fit));
  }
  /* v1.4.1: スマホ版のみ手札カードを縮小する（実機報告: 手札と自分の場が
     被る。2人戦・667×375 で扇の左端が場の右端を 28.8px×68.9px 覆って
     いた）。CSS のスマホ判定（幅700px以下／タッチ端末かつ高さ540px以下）
     と同じ条件で扇全体（回転半径を含む）を小さくし、場との重なりを
     解消する。PC幅は変更しない */
  if (window.matchMedia('(max-width: 700px), (pointer: coarse) and (max-height: 540px)').matches) {
    cw = Math.max(30, Math.floor(cw * 0.84));
  }
  const ch = Math.round(cw * 76 / 58);
  const spread = Math.min(48, k * 8);
  /* 「自分の手札（X枚）」の見出しは置かない（v1.3.4）。手札枚数の表示は
     自分の場の下部「手札 あと N枚」（v1.3.3 項目2）に一本化する */
  let hh = '<div class="fan-wrap held-fan" style="--cw:' + cw + 'px">';
  fanTypes.forEach((t, gi) => {
    const angle = k > 1 ? -spread / 2 + spread * gi / (k - 1) : 0;
    const n = handMap[t];
    const layers = Math.min(n, 3);
    let cards = '';
    for (let li = layers - 1; li >= 0; li--) {
      cards += '<div class="fan-layer" style="--lx:' + (li * 4) + 'px;--ly:' + (li * -3) + 'px;--lr:' + (li * 3) + 'deg">' +
        cardFaceHtml(t).replace('class="cardface"', 'class="cardface fan-face" style="width:' + cw + 'px;height:' + ch + 'px"') + '</div>';
    }
    const isSel = isMyPlayTurn() && sel.card === t;
    hh += '<div class="fan-card' + (isSel ? ' selected' : '') + '" data-type="' + t + '" style="--rot:' + angle + 'deg;z-index:' + (isSel ? 40 : gi + 1) + '">' +
      '<div class="fan-lift" style="width:' + cw + 'px;height:' + ch + 'px">' + cards + '</div>' +
      (n > 1 ? '<span class="stack-badge">×' + n + '</span>' : '') + '</div>';
  });
  mh.innerHTML = hh + '</div>';
  mh.querySelectorAll('.fan-card').forEach(el => el.addEventListener('pointerdown', () => {
    if (!isMyPlayTurn()) return;
    playSe('select'); sel.card = el.dataset.type; sel.declared = el.dataset.type;
    openPlayDeclare(el.dataset.type);
  }));
  }
  $('btn-open-judge').classList.toggle('hidden', !(isMyDecideTurn() && !judgeOpen));
  renderJudgePopup();
  renderStamps();
  /* ターンバナーは v1.3.2 で廃止（ユーザー指示）。誰の番かは席名ラベルの
     強調（.seat-name.turn）と中段の流れ表示で示す */
  /* 履歴ポップアップを開いている間は最新の履歴に追随する */
  if (!$('history-popup').classList.contains('hidden')) renderHistory();
  /* CPU一時停止ボタンは開発者モード＋ホスト＋CPU在席のときだけ出す
     （v1.3.5: 右上縦一列クラスタの II のみ。設定タブは廃止した） */
  const cpuPauseShow = devMode && isHost && Object.keys(cpus).length > 0;
  const cpb = $('btn-cpu-pause');
  if (cpb) cpb.classList.toggle('hidden', !cpuPauseShow);
  const spb = $('btn-set-pause');
  if (spb) spb.classList.toggle('hidden', !cpuPauseShow);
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

/* 自分の場ポップアップを開く（PC: 自分の場パネル／スマホ: 左下ボタン共通） */
function openOwnFront() {
  if (!view || !view.players) return;
  const me = view.players.find(p => p.id === view.myId);
  if (me) openFront({ name: me.name, front: view.myFront || [], handCount: view.myHand ? view.myHand.length : me.handCount });
}

function openFront(player) {
  if(!player)return; const body=$('front-popup-body');
  $('front-popup-title').textContent=player.name+'の場';
  /* 自分の場と同じ行形式（重なったカード＋名前＋枚数）で相手の場も見せる */
  body.innerHTML = (player.front && player.front.length)
    ? frontRowsHtml(player.front)
    : '<div>まだありません</div>';
  const hand=document.createElement('div');hand.className='front-hand-count';hand.textContent='手札 '+player.handCount+'枚';body.appendChild(hand);
  popupGuard = Date.now(); $('front-popup').classList.remove('hidden');
  /* v1.4.0: 場を見ている間、そのプレイヤーの人影を背景シーンで
     ハイライトする（自分の場では対象がいないので消灯する） */
  if (window.__frontHighlight) window.__frontHighlight(view && player.id !== view.myId ? player.id : null);
}

/* ---------- ターン履歴（公開済みイベントのみ） ----------
   ホストが宣言・回し・判定・引き取り等の公開イベントだけで構築した
   記録（view.history / view.pendingTurn）をターン単位で表示する。
   常時表示はせず、右上縦一列の「履歴」ボタンからポップアップで開く（全幅共通、v1.3.5）。
   他人の手札や未公開のカードの中身は履歴にも含まれない。 */
function histName(id) {
  const p = view && view.players ? view.players.find(x => x.id === id) : null;
  return p ? p.name : '?';
}
function histEsc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function historyEntryHtml(e, n) {
  if (e.kind === 'nohand') {
    return '<div class="hist-entry"><div class="hist-head">ターン' + n + '</div>' +
      '<div class="hist-seg">' + histEsc(histName(e.playerId)) + ' は出す番で手札がありませんでした</div></div>';
  }
  let h = '<div class="hist-entry' + (e.pending ? ' hist-pending' : '') + '"><div class="hist-head">ターン' + n + (e.pending ? '（進行中）' : '') + '</div>';
  (e.segments || []).forEach((s, i) => {
    h += '<div class="hist-seg">' + histEsc(histName(s.from)) + ' が「' + L.TYPE_NAMES[s.declared] + '」と宣言して ' +
      histEsc(histName(s.to)) + ' へ' + (i === 0 ? '出した' : '回した') + (s.auto ? '（時間切れで自動）' : '') + '</div>';
  });
  if (e.pending) {
    h += '<div class="hist-res">判定待ちです</div>';
  } else if (e.timedOut) {
    h += '<div class="hist-res">時間切れのため判定なし。実際のカードは「' + L.TYPE_NAMES[e.card] + '」。' + histEsc(histName(e.placedTo)) + ' が引き取って置きました</div>';
  } else if (e.judge) {
    h += '<div class="hist-res">' + histEsc(histName(e.judge)) + ' は『' + (e.claim ? '本当' : '嘘') + '』と判定 → ' +
      (e.correct ? '正解' : '不正解') + '。実際のカードは「' + L.TYPE_NAMES[e.card] + '」。' + histEsc(histName(e.placedTo)) + ' が置きました</div>';
  }
  return h + '</div>';
}
function renderHistory() {
  const body = $('history-popup-body');
  if (!body || !view) return;
  const list = view.history || [];
  let html = '';
  list.forEach((e, i) => { html += historyEntryHtml(e, i + 1); });
  if (view.pendingTurn && view.pendingTurn.segments && view.pendingTurn.segments.length) {
    html += historyEntryHtml({ segments: view.pendingTurn.segments, pending: true }, list.length + 1);
  }
  body.innerHTML = html || '<div class="hist-empty">まだ履歴がありません</div>';
  body.scrollTop = body.scrollHeight;
}
function openHistory() {
  renderHistory();
  popupGuard = Date.now();
  $('history-popup').classList.remove('hidden');
}

/* ---------- テーブル上のカード（背景テーブルに置かれた今のカード） ----------
   今のカードは、背景の3Dテーブルの上に伏せて置かれた状態で見せる。
   対局中の受け渡しカードは常時ここに出す（v1.3.4 で流れ欄のカード
   表示を廃止し、テーブル上の表示に一本化した）。出す操作中はその
   カードの表、回す操作中は（中を見た場合のみ）表、見ていない場合と
   通常の受け渡し中は裏向きで置く。中を見た受け手本人には、手前の
   縁が持ち上がる peek 表現で出す。 */
let tableCardSig = '';
let tableChainKey = '';
function syncTableCard() {
  const el = $('table-card');
  if (!el) return;
  let html = '';
  if (!$('play-popup').classList.contains('hidden') && playStep && playStep.card && isMyPlayTurn()) {
    html = cardFaceHtml(playStep.card).replace('cardface', 'cardface table-face');
  } else if (passStep && (passStep.stage === 'declare' || passStep.stage === 'target')) {
    html = passStep.peeked
      ? cardFaceHtml(passStep.peeked).replace('cardface', 'cardface table-face')
      : '<div class="cardback table-back"></div>';
  } else if (view && view.gamePhase === 'decide' && view.current) {
    const peekedByMe = view.current.to === view.myId && sel.peeked;
    html = '<div class="cardback table-back' + (peekedByMe ? ' peeked' : '') + '"></div>';
  }
  /* 受け渡しが進んだら、カードが置き直されるアニメーションを再生する */
  const chainKey = (view && view.current)
    ? [view.current.from, view.current.to, (view.current.actors || []).length].join('>') : '';
  if (chainKey !== tableChainKey) {
    tableChainKey = chainKey;
    if (chainKey && html) { el.classList.remove('place-anim'); void el.offsetWidth; el.classList.add('place-anim'); }
  }
  const sig = html ? html.length + html.slice(0, 60) : '';
  if (sig !== tableCardSig) { tableCardSig = sig; el.innerHTML = html; }
  el.classList.toggle('hidden', !html);
}
setInterval(syncTableCard, 250);

function openPlayDeclare(cardType) {
  $('play-popup').classList.remove('target-mode', 'aiming');
  playStep = { card: cardType, declared: cardType };
  $('play-popup-title').textContent = '「' + L.TYPE_NAMES[cardType] + '」を何と宣言しますか';
  const body = $('play-popup-body');
  /* 選んでいるカードを明示し、宣言グリッドでは初期値（実際の種類）を選択中として強調する */
  body.innerHTML = '<div class="play-card-info"><span>出すカード</span>' + cardFaceHtml(cardType) + '<span class="play-card-name">' + L.TYPE_NAMES[cardType] + '</span></div>' + declGridHtml(playStep.declared);
  popupGuard = Date.now(); $('play-popup').classList.remove('hidden');
  /* v1.4.1: 宣言の確定は pointerdown でなく click（タップ完了）で受ける。
     pointerdown の瞬間にステージが切り替わるとポップアップが上部ドックへ
     移動し、同じタップの後半（click）が背面へ再配送される実機ブラウザが
     あり、背面 click でポップアップが閉じて相手選択へ進めなかった。
     click で受ければ切り替えはタップ完了後になり再配送は起きない */
  body.querySelectorAll('[data-decl]').forEach(b => b.addEventListener('click', () => { playStep.declared = b.dataset.decl; sel.declared = playStep.declared; playSe('select'); openPlayTarget(); }));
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
  /* 対象選択は一人称の矢印で席まで示す（visual3d.js の __aimAt）。
     行に触れた／合わせた時点で矢印を出し、確定タップでは矢印を
     見せてから少し遅れて送信する（連鎖表示の矢印とは別表現） */
  row.addEventListener('pointerenter', () => { if (window.__aimAt) window.__aimAt(p.id); });
  /* 行から離れたら矢印と人影ハイライトを消す（確定操作中は維持する） */
  row.addEventListener('pointerleave', () => { if (!row.dataset.done && window.__aimOff) window.__aimOff(); });
  row.addEventListener('pointerdown', () => {
    if (row.dataset.done) return;
    row.dataset.done = '1';
    if (window.__aimAt) window.__aimAt(p.id);
    setTimeout(() => { if (window.__aimOff) window.__aimOff(); onPick(p); }, 450);
  });
  return row;
}
function openPlayTarget() {
  /* v1.4.1: ステージ切り替え時にもガードを更新する。従来は宣言ステージを
     開いた時しか更新されず、切り替え直後に背面へ届いた click（タップの
     後半の再配送など）が「400ms経過」と判定されて閉じてしまっていた */
  popupGuard = Date.now();
  /* v1.4.0 A案: 相手選択中はポップアップを上部ドック＋半透明にして
     テーブル中央と矢印を開ける（target-mode は対象選択の間だけ） */
  $('play-popup').classList.add('target-mode');
  $('play-popup-title').textContent = '誰に渡しますか'; const body = $('play-popup-body'); body.innerHTML = '';
  view.players.filter(p => p.id !== view.myId).forEach(p => {
    body.appendChild(buildTargetRow(p, picked => {
      sendAction({ t: 'play', card: playStep.card, to: picked.id, declared: playStep.declared });
      playSe('pass'); $('play-popup').classList.add('hidden'); $('play-popup').classList.remove('target-mode', 'aiming'); resetSel();
    }));
  });
}

/* ---------- 判定ポップアップ（本当／嘘／回す） ----------
   自分の判定ターンではポップアップで判定する。プレイヤーは自由に
   閉じて場を確認し、操作パネルのボタンからいつでも開き直せる。
   制限時間はホスト側で従来どおり進み、時間切れ時は renderGame の
   ガード（自分の番でなければ閉じる）でポップアップも閉じられる。 */
let judgeOpen = false;
function renderJudgePopup() {
  const jp = $('judge-popup');
  if (!jp) return;
  if (!isMyDecideTurn() || !judgeOpen) { jp.classList.add('hidden'); return; }
  const v = view, cur = v.current;
  const sig = [cur.from, cur.declared, cur.canPass ? 1 : 0, (cur.actors || []).length].join('|');
  if (regionChanged('judge', sig)) {
    const from = v.players.find(p => p.id === cur.from);
    $('judge-popup-title').textContent = (from ? from.name : '?') + ' の宣言「' + L.TYPE_NAMES[cur.declared] + '」';
    const body = $('judge-popup-body');
    body.innerHTML =
      '<button id="judge-true" class="btn primary">本当</button>' +
      '<button id="judge-false" class="btn primary">嘘</button>' +
      (cur.canPass ? '<button id="judge-pass" class="btn">回す</button>'
                   : '<div class="panel-label">回せる相手がいないため判定必須</div>');
    $('judge-true').addEventListener('pointerdown', () => { judgeOpen = false; jp.classList.add('hidden'); sendAction({ t: 'judge', claimTrue: true }); resetSel(); });
    $('judge-false').addEventListener('pointerdown', () => { judgeOpen = false; jp.classList.add('hidden'); sendAction({ t: 'judge', claimTrue: false }); resetSel(); });
    const pb = $('judge-pass');
    if (pb) pb.addEventListener('pointerdown', () => { judgeOpen = false; jp.classList.add('hidden'); openPassPopup(); });
  }
  jp.classList.remove('hidden');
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
  /* v1.4.1: ステージ遷移のたびにガードを更新する（openPlayTarget と同じ理由） */
  popupGuard = Date.now();
  const body = $('play-popup-body');
  /* A案のドック＋半透明は対象選択ステージの間だけ（v1.4.0） */
  $('play-popup').classList.toggle('target-mode', passStep.stage === 'target');
  if (passStep.stage !== 'target') $('play-popup').classList.remove('aiming');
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
    /* v1.4.1: 回す宣言も click（タップ完了）で受ける（出す操作と同じ理由） */
    body.querySelectorAll('[data-decl]').forEach(b => b.addEventListener('click', () => {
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
        $('play-popup').classList.add('hidden'); $('play-popup').classList.remove('target-mode', 'aiming');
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
/* スタンプパネルは左側の右向き三角（#stamp-toggle）を押したときだけ、
   左端からスライドして出てくる。送信すると自動で閉じる（従来どおり） */
function setStampPanel(open) {
  const bar = $('stamp-bar'), tog = $('stamp-toggle');
  if (!bar || !tog) return;
  bar.classList.toggle('hidden', !open);
  tog.setAttribute('aria-expanded', open ? 'true' : 'false');
  tog.textContent = open ? '◀' : '▶';
}
function renderStamps() {
  const panel = $('stamp-panel');
  if (!panel || panel.dataset.built) return;
  panel.dataset.built = '1';
  panel.innerHTML = STAMP_ART.map((s, i) => '<button data-stamp="' + i + '">' + s + '<span class="stamp-name">' + STAMP_LABELS[i] + '</span></button>').join('');
  panel.querySelectorAll('[data-stamp]').forEach(b => b.addEventListener('click', () => {
    const now = Date.now();
    if (now < stampCooldownUntil) return;
    stampCooldownUntil = now + 3000;
    sendStamp(parseInt(b.getAttribute('data-stamp'), 10));
    setStampPanel(false);
    panel.querySelectorAll('[data-stamp]').forEach(x => { x.disabled = true; });
    setTimeout(() => panel.querySelectorAll('[data-stamp]').forEach(x => { x.disabled = false; }), 3000);
  }));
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
  $('front-popup-close').addEventListener('click', () => { $('front-popup').classList.add('hidden'); if (window.__frontHighlight) window.__frontHighlight(null); });
  $('front-popup').addEventListener('click', e => { if (e.target === $('front-popup') && Date.now() - popupGuard > 400) { $('front-popup').classList.add('hidden'); if (window.__frontHighlight) window.__frontHighlight(null); } });
  $('play-popup-close').addEventListener('click', () => { $('play-popup').classList.add('hidden'); $('play-popup').classList.remove('target-mode', 'aiming'); passStep = null; resetSel(); if (window.__aimOff) window.__aimOff(); if (isMyDecideTurn()) judgeOpen = true; renderGame(); });
  $('play-popup').addEventListener('click', e => { if (e.target === $('play-popup') && Date.now() - popupGuard > 400) { $('play-popup').classList.add('hidden'); $('play-popup').classList.remove('target-mode', 'aiming'); passStep = null; resetSel(); if (window.__aimOff) window.__aimOff(); if (isMyDecideTurn()) judgeOpen = true; renderGame(); } });
  /* 判定ポップアップは自由に閉じられる（判定はフローティングボタンから開き直す） */
  $('judge-popup-close').addEventListener('click', () => { judgeOpen = false; $('judge-popup').classList.add('hidden'); renderGame(); });
  $('btn-open-judge').addEventListener('pointerdown', () => { judgeOpen = true; renderJudgePopup(); renderGame(); });
  $('history-popup-close').addEventListener('click', () => $('history-popup').classList.add('hidden'));
  $('history-popup').addEventListener('click', e => { if (e.target === $('history-popup') && Date.now() - popupGuard > 400) $('history-popup').classList.add('hidden'); });
  $('btn-leave-confirm').addEventListener('click', doLeave);
  $('btn-leave-cancel').addEventListener('click', () => $('leave-popup').classList.add('hidden'));
  $('leave-popup').addEventListener('click', e => { if (e.target === $('leave-popup') && Date.now() - popupGuard > 400) $('leave-popup').classList.add('hidden'); });
  /* 自分の場タップで内訳ポップアップを開く（#my-front 自体は静的要素なので一度だけ登録） */
  $('my-front').addEventListener('click', openOwnFront);
  /* v1.4.4: スマホ版の左下ボタンも同じポップアップを開く */
  $('my-front-btn').addEventListener('click', openOwnFront);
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
  /* 開発者モードは隠しコマンドで切り替える（通常画面に導線は置かない）。
     タイトル看板の紋章（ゴキブリの絵）を2.5秒以内に5回タップすると ON/OFF が切り替わる */
  setDevMode = on => {
    devMode = !!on;
    $('dev-badge').classList.toggle('hidden', !devMode);
    /* バッジが上段の相手名に重ならないよう、ON時はゲーム画面の上段を右へずらす */
    document.body.classList.toggle('dev-on', devMode);
    // 対局中はCPUを外さない（ロビーでのみ一括解除）
    if (!devMode && hostState && hostState.phase === 'lobby') clearCpus();
    render();
  };
  /* 隠しコマンド: 紋章を続けて5回タップ/クリックする。
     v1.3.6: 数え方を「前回から1秒以内の連続タップが5回」に変更した。
     旧方式（最初のタップから2.5秒以内に5回）は、実機Chromeで通常の
     速さのシングルクリック5回だと総枠を超えて有効化できず、速い
     ダブルクリック混じりでしか入らなかった。間隔ベースなら通常の
     5回タップで確実に入り、ゆっくりした偶然のタップでは入らない */
  let emblemTaps = 0, emblemLast = 0;
  $('title-emblem').addEventListener('pointerdown', () => {
    const now = Date.now();
    emblemTaps = (now - emblemLast < 1000) ? emblemTaps + 1 : 1;
    emblemLast = now;
    if (emblemTaps >= 5) {
      emblemTaps = 0;
      setDevMode(!devMode);
      $('title-msg').textContent = devMode ? '開発者モードをONにしました' : '開発者モードをOFFにしました';
    }
  });
  $('btn-add-cpu').addEventListener('click', () => { addCpu(); renderRoom(); });
  refreshInstallButton();
  $('btn-install').addEventListener('click', onInstallClick);
  $('btn-install-close').addEventListener('click', () => $('install-sheet').classList.add('hidden'));
  $('install-sheet').addEventListener('click', e => { if (e.target === $('install-sheet')) $('install-sheet').classList.add('hidden'); });
  $('btn-rules-global').addEventListener('click', () => show('screen-rules'));
  /* ゲーム画面の右上縦一列クラスタ（II・履歴・退室・ルール）と左端の
     スタンプ三角。いずれも静的要素なので一度だけ登録する
     （設定タブは v1.3.5 で廃止。btn-set-* は到達不能のまま残置） */
  $('stamp-toggle').addEventListener('click', () => setStampPanel($('stamp-bar').classList.contains('hidden')));
  $('btn-history').addEventListener('click', openHistory);
  $('btn-cpu-pause').addEventListener('click', toggleCpuPause);
  /* 退室は反応を pointerdown で受け、確認はアプリ内ポップアップで行う */
  $('btn-leave-game').addEventListener('pointerdown', openLeavePopup);
  $('btn-settings').addEventListener('click', () => $('settings-panel').classList.toggle('hidden'));
  $('btn-set-rules').addEventListener('click', () => { $('settings-panel').classList.add('hidden'); show('screen-rules'); });
  $('btn-set-history').addEventListener('click', () => { $('settings-panel').classList.add('hidden'); openHistory(); });
  $('btn-set-pause').addEventListener('click', () => { toggleCpuPause(); $('settings-panel').classList.add('hidden'); });
  $('btn-set-leave').addEventListener('pointerdown', () => { $('settings-panel').classList.add('hidden'); openLeavePopup(); });
  /* タイトル看板の紋章: ローポリのゴキブリ絵を看板に載せる */
  const emblem = $('title-emblem');
  if (emblem) emblem.innerHTML = svgFor('cockroach');
  /* 懐中時計もポリゴン表現に統一する: SVGの円（胴・文字盤・吊り輪）を
     多角形に置き換える。残量の弧だけは長さ計算のため円のままにする */
  document.querySelectorAll('#timer-watch circle[data-poly]').forEach(c => {
    const NS = 'http://www.w3.org/2000/svg';
    const cx = parseFloat(c.getAttribute('cx')), cy = parseFloat(c.getAttribute('cy')), r = parseFloat(c.getAttribute('r'));
    const n = parseInt(c.getAttribute('data-poly'), 10) || 12;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2 + Math.PI / n;
      pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
    }
    const p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', pts.join(' '));
    if (c.getAttribute('class')) p.setAttribute('class', c.getAttribute('class'));
    c.parentNode.replaceChild(p, c);
  });
  /* 懐中時計の目盛り（12本）を生成する */
  const ticks = $('watch-ticks');
  if (ticks) {
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 12; i++) {
      const ln = document.createElementNS(NS, 'line');
      const major = i % 3 === 0;
      ln.setAttribute('x1', '50'); ln.setAttribute('y1', major ? '36.5' : '38.5');
      ln.setAttribute('x2', '50'); ln.setAttribute('y2', '41.5');
      ln.setAttribute('class', major ? 'tick-major' : 'tick-minor');
      ln.setAttribute('transform', 'rotate(' + (i * 30) + ' 50 68)');
      ticks.appendChild(ln);
    }
  }
  $('btn-rules-back').addEventListener('click', () => {
    /* v1.4.1: ルール表示中に保留された画面遷移があればそちらへ追随する */
    if (guestPendingScreen) { const t = guestPendingScreen; guestPendingScreen = null; show(t); render(); return; }
    show(prevScreen === 'screen-rules' ? 'screen-title' : prevScreen);
  });
  $('select-timer').addEventListener('change', e => {
    if (!isHost) return;
    saved.timer = parseInt(e.target.value, 10); persist();
    if (hostState) { hostState.timerSec = saved.timer; hostBroadcast(); }
  });
  /* 表示中のID（招待コード）はタップでコピーできる。コピーできたことは
     メッセージで知らせる。招待URLのコピーと合わせて copyText に集約する */
  const copyText = (text, doneMsg) => {
    const done = () => { $('room-msg').textContent = doneMsg; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  };
  const fallbackCopy = text => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { /* ignore */ }
  };
  $('btn-copy-url').addEventListener('click', () => {
    const url = location.origin + location.pathname + '?room=' + roomCode;
    copyText(url, '招待URLをコピーしました');
  });
  $('room-code').addEventListener('click', () => {
    if (roomCode) copyText(roomCode, '招待コード「' + roomCode + '」をコピーしました');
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
