'use strict';
const assert = require('assert');
const L = require('../game-logic.js');

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('PASS ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); }
}
const ids = n => Array.from({ length: n }, (_, i) => 'p' + i);

// 配布枚数（+1枚補充含む）
const expected = { 2: 32, 3: 21, 4: 16, 5: 12, 6: 10 };
for (let n = 2; n <= 6; n++) {
  test('配布枚数 ' + n + '人', () => {
    const s = L.createGame(ids(n), L.mulberry(42), 0);
    s.players.forEach((p, i) => {
      const rest = 64 - Math.floor(64 / n) * n;
      const want = expected[n] + (i === 0 && rest > 0 ? 1 : 0);
      assert.strictEqual(p.hand.length, want, 'player ' + i);
    });
    const total = s.players.reduce((a, p) => a + p.hand.length, 0);
    assert.ok(total <= 64);
    // 山の重複なし: 全手札の種類別合計が各8以下
    const c = {};
    s.players.forEach(p => p.hand.forEach(t => { c[t] = (c[t] || 0) + 1; }));
    Object.values(c).forEach(v => assert.ok(v <= 8));
  });
}

test('回す先制限（出し手になった人には渡せない）', () => {
  const s = L.createGame(ids(4), L.mulberry(1), 0);
  const card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', card);
  // p1 は p0（既に出し手）へは回せない。p2/p3 のみ可
  assert.deepStrictEqual(L.allowedPassTargets(s, 'p1').sort(), ['p2', 'p3']);
  assert.throws(() => L.passOn(s, 'p1', 'p0', card));
  L.passOn(s, 'p1', 'p2', card);
  // p2 は p0,p1 へ回せない
  assert.deepStrictEqual(L.allowedPassTargets(s, 'p2'), ['p3']);
});

test('最後の受け手は判定必須', () => {
  const s = L.createGame(ids(3), L.mulberry(2), 0);
  const card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', card);
  L.passOn(s, 'p1', 'p2', card);
  assert.strictEqual(L.canPass(s, 'p2'), false);
  assert.throws(() => L.passOn(s, 'p2', 'p0', card));
  L.judge(s, 'p2', true); // 例外なく判定できる
  assert.ok(s.phase === 'reveal' || s.phase === 'over');
});

test('2人対戦では受け手は回せない', () => {
  const s = L.createGame(ids(2), L.mulberry(3), 0);
  const card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', card);
  assert.strictEqual(L.canPass(s, 'p1'), false);
  assert.throws(() => L.passOn(s, 'p1', 'p0', card));
});

test('判定が正解なら出し手が、外れなら受け手が置く', () => {
  // 本当の宣言に「本当」= 正解 → 出し手が置く
  let s = L.createGame(ids(3), L.mulberry(4), 0);
  let card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', card);
  L.judge(s, 'p1', true);
  assert.deepStrictEqual(s.players[0].front, [card]);
  assert.strictEqual(s.nextStarter, 'p0');
  // 嘘の宣言に「本当」= 不正解 → 受け手が置く
  s = L.createGame(ids(3), L.mulberry(4), 0);
  card = s.players[0].hand[0];
  const lie = L.TYPES.find(t => t !== card);
  L.startDispute(s, 'p0', card, 'p1', lie);
  L.judge(s, 'p1', true);
  assert.deepStrictEqual(s.players[1].front, [card]);
  assert.strictEqual(s.nextStarter, 'p1');
  // 嘘の宣言に「嘘」= 正解 → 出し手が置く
  s = L.createGame(ids(3), L.mulberry(4), 0);
  card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', lie);
  L.judge(s, 'p1', false);
  assert.deepStrictEqual(s.players[0].front, [card]);
});

test('v1.4.3: 判定では lastReveal.claim にコールが残り、時間切れでは残らない', () => {
  // claim は表示の段階分け専用で、配置・勝敗は従来どおり
  let s = L.createGame(ids(3), L.mulberry(4), 0);
  const card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', card);
  L.judge(s, 'p1', false);
  assert.strictEqual(s.lastReveal.claim, false);
  assert.strictEqual(s.lastReveal.correct, false); // 本当の宣言に「嘘」は不正解
  assert.strictEqual(s.lastReveal.placedTo, 'p1');
  // 時間切れの自動解決はコールが無いので claim は付かない
  s = L.createGame(ids(3), L.mulberry(4), 0);
  const c2 = s.players[0].hand[0];
  L.startDispute(s, 'p0', c2, 'p1', c2);
  L.timeoutResolve(s, L.mulberry(7));
  assert.strictEqual(s.lastReveal.timedOut, true);
  assert.strictEqual(s.lastReveal.claim, undefined);
});

function bareState(fronts) {
  // 敗北条件を直接確かめるための最小状態
  return {
    players: fronts.map((f, i) => ({ id: 'p' + i, hand: ['fly'], front: f.slice() })),
    starterIndex: 0, current: null, phase: 'play', loser: null, loseReason: null, lastReveal: null, nextStarter: null
  };
}

test('敗北条件1: 同種4枚', () => {
  const s = bareState([['rat', 'rat', 'rat'], []]);
  s.phase = 'play';
  // p0 が出し手で判定に負けて rat を置く状況を judge 経由で作る
  s.players[0].hand = ['rat'];
  L.startDispute(s, 'p0', 'rat', 'p1', 'fly'); // 嘘宣言
  L.judge(s, 'p1', false); // p1 が「嘘」と正解 → 出し手 p0 が置く
  assert.strictEqual(s.loser, 'p0');
  assert.strictEqual(s.loseReason, 'four');
  assert.strictEqual(s.phase, 'reveal');
  L.advanceAfterReveal(s);
  assert.strictEqual(s.phase, 'over');
});

test('敗北条件2: 8種各1枚', () => {
  const seven = L.TYPES.slice(0, 7);
  const s = bareState([seven, []]);
  s.players[0].hand = [L.TYPES[7]];
  L.startDispute(s, 'p0', L.TYPES[7], 'p1', 'fly');
  L.judge(s, 'p1', false);
  assert.strictEqual(s.loser, 'p0');
  assert.strictEqual(s.loseReason, 'eight');
});

test('敗北条件3: 出す番で手札0枚', () => {
  const s = bareState([[], []]);
  s.phase = 'reveal'; s.nextStarter = 'p1';
  s.players[1].hand = [];
  L.advanceAfterReveal(s);
  assert.strictEqual(s.loser, 'p1');
  assert.strictEqual(s.loseReason, 'nohand');
  assert.strictEqual(s.phase, 'reveal');
  assert.strictEqual(s.notice.kind, 'nohand');
  L.advanceAfterReveal(s);
  assert.strictEqual(s.phase, 'over');
});

test('時間切れ自動解決（出す側）: ランダム手札を本当宣言で相手へ', () => {
  const s = L.createGame(ids(4), L.mulberry(7), 0);
  const before = s.players[0].hand.length;
  L.timeoutResolve(s, L.mulberry(9));
  assert.strictEqual(s.phase, 'decide');
  assert.strictEqual(s.current.from, 'p0');
  assert.strictEqual(s.current.declared, s.current.card); // 本当宣言
  assert.strictEqual(s.players[0].hand.length, before - 1);
  assert.notStrictEqual(s.current.to, 'p0');
});

test('時間切れ自動解決（受ける側）: 判定せず自分が引き取る', () => {
  const s = L.createGame(ids(4), L.mulberry(11), 0);
  const card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', card);
  L.timeoutResolve(s, L.mulberry(13));
  assert.deepStrictEqual(s.players[1].front, [card]);
  assert.ok(s.phase === 'reveal' || s.phase === 'over');
  if (s.phase === 'reveal') assert.strictEqual(s.nextStarter, 'p1');
});

test('引き取った人が次の出し手になる（advance後）', () => {
  const s = L.createGame(ids(3), L.mulberry(21), 0);
  const card = s.players[0].hand[0];
  L.startDispute(s, 'p0', card, 'p1', card);
  L.judge(s, 'p1', true);
  L.advanceAfterReveal(s);
  assert.strictEqual(s.phase, 'play');
  assert.strictEqual(s.players[s.starterIndex].id, 'p0');
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
