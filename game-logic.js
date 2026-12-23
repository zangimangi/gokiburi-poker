/* ゴキブリポーカー 純粋ロジック (UMD風: ブラウザ window.GameLogic / Node module.exports) */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GameLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TYPES = ['cockroach', 'rat', 'bat', 'fly', 'frog', 'spider', 'scorpion', 'stinkbug'];
  const TYPE_NAMES = {
    cockroach: 'ゴキブリ', rat: 'ネズミ', bat: 'コウモリ', fly: 'ハエ',
    frog: 'カエル', spider: 'クモ', scorpion: 'サソリ', stinkbug: 'カメムシ'
  };

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildDeck() {
    const deck = [];
    TYPES.forEach(t => { for (let i = 0; i < 8; i++) deck.push(t); });
    return deck;
  }

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /**
   * ゲーム状態を作る。
   * playerIds: 2〜6件。starterIndex: 最初の出し手（未指定なら rng で決める）
   * phase: 'play' (出し手が出す番) / 'decide' (受け手の番) / 'reveal' (公開表示) / 'over'
   */
  function createGame(playerIds, rng, starterIndex) {
    if (!Array.isArray(playerIds) || playerIds.length < 2 || playerIds.length > 6) {
      throw new Error('players must be 2..6');
    }
    rng = rng || Math.random;
    const deck = shuffle(buildDeck(), rng);
    const n = playerIds.length;
    const per = Math.floor(64 / n);
    let rest = 64 - per * n;
    const starter = (typeof starterIndex === 'number') ? starterIndex : Math.floor(rng() * n);
    const players = playerIds.map(id => ({ id: id, hand: [], front: [] }));
    let idx = 0;
    for (let p = 0; p < n; p++) {
      for (let i = 0; i < per; i++) players[p].hand.push(deck[idx++]);
    }
    // 最初の出し手に余りから+1枚（余りがある場合だけ）
    if (rest > 0) { players[starter].hand.push(deck[idx++]); rest--; }
    const state = {
      players: players,
      starterIndex: starter,
      current: null,        // {card, declared, from, to, actors:[id...]}
      phase: 'play',
      loser: null,          // player id
      loseReason: null,     // 'four' | 'eight' | 'nohand'
      lastReveal: null,     // {card, placedTo, correct|null}
      nextStarter: null,
      overAfterReveal: false,
      notice: null
    };
    // 出す番で手札0枚なら敗北（初期配布では起きないが状態遷移として担保）
    if (players[starter].hand.length === 0) {
      state.loser = players[starter].id; state.loseReason = 'nohand'; state.phase = 'over';
    }
    return state;
  }

  function playerOf(state, id) { return state.players.find(p => p.id === id); }

  function frontCounts(player) {
    const c = {};
    TYPES.forEach(t => { c[t] = 0; });
    player.front.forEach(t => { c[t]++; });
    return c;
  }

  // 敗北条件（同種4枚 / 8種各1枚）を満たすか。満たせば理由を返す
  function loseReasonFor(player) {
    const c = frontCounts(player);
    for (const t of TYPES) if (c[t] >= 4) return 'four';
    if (TYPES.every(t => c[t] >= 1)) return 'eight';
    return null;
  }

  function startDispute(state, fromId, card, toId, declared) {
    if (state.phase !== 'play') throw new Error('not play phase');
    const from = playerOf(state, fromId);
    if (!from) throw new Error('unknown from');
    if (fromId === toId) throw new Error('cannot pass to self');
    if (!playerOf(state, toId)) throw new Error('unknown to');
    const hi = from.hand.indexOf(card);
    if (hi < 0) throw new Error('card not in hand');
    from.hand.splice(hi, 1);
    state.current = { card: card, declared: declared, from: fromId, to: toId, actors: [fromId] };
    state.phase = 'decide';
    return state;
  }

  // 受け手が回せる相手一覧（自分と、すでにこの押し付け合いで出し手になった人を除く）
  function allowedPassTargets(state, receiverId) {
    if (!state.current) return [];
    const actors = state.current.actors;
    return state.players.map(p => p.id).filter(id => id !== receiverId && actors.indexOf(id) < 0);
  }

  function canPass(state, receiverId) {
    return state.phase === 'decide' && state.current && state.current.to === receiverId &&
      allowedPassTargets(state, receiverId).length > 0;
  }

  // カードを誰かの前に置き、次の出し手と敗北を確定する共通処理
  function placeCard(state, placedToId) {
    const cur = state.current;
    const target = playerOf(state, placedToId);
    target.front.push(cur.card);
    state.lastReveal = { card: cur.card, declared: cur.declared, placedTo: placedToId, from: cur.from, to: cur.to };
    state.current = null;
    const reason = loseReasonFor(target);
    if (reason) {
      state.loser = placedToId; state.loseReason = reason; state.phase = 'reveal';
      state.overAfterReveal = true;
      state.nextStarter = null;
    } else {
      state.phase = 'reveal';
      state.overAfterReveal = false;
      state.nextStarter = placedToId;
    }
    return state;
  }

  // 公開表示が終わったら次へ。次の出し手が手札0枚なら敗北
  function advanceAfterReveal(state) {
    if (state.phase !== 'reveal') return state;
    if (state.overAfterReveal) {
      state.phase = 'over';
      state.overAfterReveal = false;
      state.notice = null;
      return state;
    }
    const nextId = state.nextStarter;
    const next = playerOf(state, nextId);
    state.starterIndex = state.players.indexOf(next);
    state.nextStarter = null;
    if (next.hand.length === 0) {
      state.loser = nextId; state.loseReason = 'nohand';
      state.notice = { kind: 'nohand', playerId: nextId };
      state.overAfterReveal = true;
    } else {
      state.phase = 'play';
    }
    return state;
  }

  /**
   * 判定。claimTrue=true は「宣言は本当」と答えたこと。
   * 正解なら直前の出し手が、外れたら受け手がカードを置く。
   */
  function judge(state, receiverId, claimTrue) {
    if (state.phase !== 'decide' || !state.current) throw new Error('not decide phase');
    const cur = state.current;
    if (cur.to !== receiverId) throw new Error('not receiver');
    const isTrue = cur.card === cur.declared;
    const correct = isTrue === !!claimTrue;
    const placedTo = correct ? cur.from : receiverId;
    placeCard(state, placedTo);
    state.lastReveal.correct = correct;
    /* v1.4.3: コール自体も公開情報として lastReveal に残す（表示の段階分け
       専用。勝敗・配置の判定には使わない）。時間切れの自動解決では
       claim は付かない（コールが存在しないため） */
    state.lastReveal.claim = !!claimTrue;
    return state;
  }

  /** 回す。受け手が新しい出し手になる。 */
  function passOn(state, receiverId, toId, newDeclared) {
    if (state.phase !== 'decide' || !state.current) throw new Error('not decide phase');
    const cur = state.current;
    if (cur.to !== receiverId) throw new Error('not receiver');
    const allowed = allowedPassTargets(state, receiverId);
    if (allowed.length === 0) throw new Error('must judge');
    if (allowed.indexOf(toId) < 0) throw new Error('target not allowed');
    cur.actors.push(receiverId);
    cur.from = receiverId;
    cur.to = toId;
    cur.declared = newDeclared;
    return state;
  }

  /**
   * 時間切れ自動解決。
   * phase 'play': 出し手のランダムな手札1枚を本当宣言でランダムな相手へ出す
   * phase 'decide': 受け手が判定せず自分が引き取る
   */
  function timeoutResolve(state, rng) {
    rng = rng || Math.random;
    if (state.phase === 'play') {
      const starter = state.players[state.starterIndex];
      if (!starter || starter.hand.length === 0) return state;
      const card = starter.hand[Math.floor(rng() * starter.hand.length)];
      const others = state.players.filter(p => p.id !== starter.id);
      const to = others[Math.floor(rng() * others.length)];
      startDispute(state, starter.id, card, to.id, card);
      state.timedOut = true;
      return state;
    }
    if (state.phase === 'decide' && state.current) {
      const receiverId = state.current.to;
      placeCard(state, receiverId);
      state.lastReveal.correct = false;
      state.lastReveal.timedOut = true;
      return state;
    }
    return state;
  }

  return {
    TYPES: TYPES, TYPE_NAMES: TYPE_NAMES,
    buildDeck: buildDeck, mulberry: mulberry,
    createGame: createGame, playerOf: playerOf, frontCounts: frontCounts,
    loseReasonFor: loseReasonFor, startDispute: startDispute,
    allowedPassTargets: allowedPassTargets, canPass: canPass,
    judge: judge, passOn: passOn, advanceAfterReveal: advanceAfterReveal,
    timeoutResolve: timeoutResolve
  };
});
