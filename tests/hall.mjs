// The relay's rules by themselves: who may come in, one order for everybody, leaving and coming back. node tests/hall.mjs
import { Hall, turns } from '../relay/hall.js';
let bad = 0, t = 1000, n = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  hall: ${what}${ok ? '' : '  got ' + JSON.stringify(more)?.slice(0, 300)}`); if (!ok) bad++; };
const line = () => { const s = { got: [], open: true, send: (m) => s.got.push(JSON.parse(m)), close: () => { s.open = false; }, last: (k) => s.got.filter((m) => m.k === k).at(-1), all: (k) => s.got.filter((m) => m.k === k) }; return s; };
const who = (i) => `player-number-${i}-secret`, words = (k) => Buffer.from(new Uint32Array(3 * k).buffer).toString('base64');
const hi = (h, i, more = {}) => { const s = line(); h.hear(s, JSON.stringify({ k: 'hi', v: 1, id: who(i), b: 'aa', n: `Dodo ${i}`, p: 'x', f: 1, ...more })); t += 5; return s; };
const say = (h, s, m) => h.hear(s, JSON.stringify(m));
const hall = () => new Hall(() => t, () => [++n, 2]);

{ const h = hall(), a = hi(h, 1), b = hi(h, 2), c = hi(h, 3), d = hi(h, 4), e = hi(h, 5);
  check(a.last('lobby').me === 0 && d.last('lobby').me === 3 && a.last('lobby').seats.length === 4, 'four can wait', a.last('lobby'));
  check(e.last('full') && !e.open, 'a fifth cannot');
  say(h, b, { k: 'go' }); check(!b.last('go'), 'only the first may set out');
  say(h, a, { k: 'go' }); check([a, b, c, d].every((s, i) => s.last('go')?.home === i && s.last('go').s[0] === a.last('go').s[0]), 'everybody starts from the same thing');
  check([a, b, c, d].every((s) => s.last('go').pvp === 1), 'and by the same rule');
  { const q = hall(), l = hi(q, 1, { f: 5 }), m = hi(q, 2), x = hi(q, 3, { f: 9 }); check(!x.last('lobby'), 'nobody comes in with a trip there is none of'); check(m.last('lobby').pvp === 5, 'a night in the mill is known to all who wait', m.last('lobby').pvp); say(q, l, { k: 'go' }); check(m.last('go').pvp === 5, 'and carried to everybody', m.last('go').pvp); say(q, m, { k: 'set', f: 9 }); check(m.last('lobby').pvp !== 9, 'and nonsense is not'); }
  say(h, a, { k: 't', f: 0, w: words(3) }); say(h, b, { k: 't', f: 0, w: words(3) }); say(h, a, { k: 't', f: 3, w: words(2) });
  say(h, a, { k: 't', f: 3, w: words(2) }); say(h, c, { k: 't', f: 9, w: words(2) }); say(h, d, { k: 't', f: 0, w: 'AAAA' });
  const order = (s) => JSON.stringify(s.got.filter((m) => m.k === 't' || m.k === 'left' || m.k === 'back'));
  check(a.all('t').length === 3 && [b, c, d].every((s) => order(s) === order(a)), 'turns come in one order, and only those that follow on', a.all('t'));
  h.gone(d); const seen = b.got.length;
  t += 3000; say(h, a, { k: '.' }); say(h, b, { k: '.' }); say(h, c, { k: '.' });
  const d2 = hi(h, 4, { at: 1 });
  check(!d2.last('go') && d2.all('t').length === 2 && d2.last('live').next === 0 && !b.got.slice(seen).some((m) => m.k === 'left'), 'a short gap is filled', d2.got);
  h.gone(d2); for (let i = 0; i < 8; i++) { t += 1000; for (const s of [a, b, c]) say(h, s, { k: '.' }); }
  check(b.last('left')?.s === 3 && order(a).startsWith(order(b).slice(0, 20)), 'someone silent is left behind');
  const d3 = hi(h, 4, { at: 3 });
  check(d3.last('go').again && d3.last('go').home === 3 && d3.last('live').next === 125 && b.last('back').at === 125, 'and can come back later', d3.last('live'));
  check(order(d3) === order(a), 'having been told everything the others were');
  say(h, d3, { k: 't', f: 125, w: words(1) }); check(a.last('t').f === 125, 'and plays on');
  say(h, b, { k: 'home' }); check(a.last('left').s === 1 && b.last('lobby').out, 'one goes home and the rest are still out');
  say(h, b, { k: 't', f: 3, w: words(1) }); check(a.last('t').f === 125, 'and has no more say in it');
  say(h, b, { k: 'go' }); check(b.all('go').length === 1, 'nobody sets out while others are still there');
  for (const s of [a, c, d3]) say(h, s, { k: 'home' });
  say(h, a, { k: 'go' }); check(a.all('go').length === 1 && a.last('lobby').s.every((q) => q === 0 || q === 1), 'at home nobody is ready until they say so', a.last('lobby'));
  say(h, b, { k: 'at', w: [1, -2, 3] }); check(a.last('at')?.i === 1 && a.last('at').w[1] === -2 && !b.last('at'), 'and they see each other about', a.last('at'));
  say(h, b, { k: 'at', w: ['x'] }); check(a.all('at').length === 1, 'nonsense is not passed on');
  for (const s of [a, b, c, d3]) say(h, s, { k: 'set', r: 1, p: 'y'.repeat(9000) });
  say(h, b, { k: 'go' }); say(h, a, { k: 'go' }); check(a.all('go').length === 2 && a.last('go').crew[0].p.length === 9000, 'then they can all go again', a.last('lobby'));
}
{ const h = hall(), a = hi(h, 1), b = hi(h, 2, { b: 'bb' });
  check(a.last('lobby').seats.length === 1 && a.last('lobby').odd, 'different versions do not mix', a.last('lobby'));
  const c = hi(h, 3, { at: 7 }); check(c.last('over'), 'a raid that is gone is said to be gone');
  for (const m of ['nonsense', 'null', '{"k":"hi"}', 'x'.repeat(70000)]) { const s = line(); h.hear(s, m); check(!s.open, `turned away: ${m.slice(0, 12)}`); }
  for (let i = 0; i < 900 && a.open; i++) say(h, a, { k: '.' }); check(!a.open, 'a flood is cut off');
  const f = hi(h, 3); check(!c.open && f.open, 'the same player again replaces the old line');
}
{ const h = hall(), a = hi(h, 1), b = hi(h, 2); say(h, a, { k: 'go' });
  h.gone(a); const a2 = hi(h, 1, { h: 1, r: 0 });
  check(!a2.last('go') && b.last('left')?.s === 0 && a2.last('lobby').me === 0 && a2.last('lobby').s.join() === '0,2', 'somebody whose line dropped on the way home is home, and keeps their place', a2.last('lobby'));
}
{ const h = hall(), a = hi(h, 1), b = hi(h, 2), c = hi(h, 3);
  say(h, b, { k: 'at', w: [1], g: '3;;5;4;hello; there' }); check(a.last('at').g === '3;;5;4;hello; there', 'what somebody says goes with where they stand', a.last('at'));
  say(h, b, { k: 'at', w: [1], g: 'x'.repeat(400) }); check(a.last('at').g === '', 'and is short');
  say(h, b, { k: 'kick', i: 2 }); say(h, b, { k: 'lock', i: 1 }); check(c.open && !a.last('lobby').shut, 'only the one in charge has a say in who is here');
  say(h, a, { k: 'kick', i: 2 }); check(!c.open && c.last('out') && a.last('lobby').seats.length === 2, 'who can send somebody out', a.last('lobby'));
  const c2 = hi(h, 3); check(!c2.open && c2.last('out'), 'for good');
  say(h, a, { k: 'lock', i: 1 }); const d = hi(h, 4); check(!d.open && d.last('out') && b.last('lobby').shut, 'shut the door');
  h.gone(b); const b2 = hi(h, 2); check(b2.open, 'except to those who were in already');
  say(h, a, { k: 'host', i: 1 }); check(a.last('lobby').me === 1 && b2.last('lobby').me === 0, 'and put somebody else in charge', a.last('lobby'));
  say(h, a, { k: 'kick', i: 0 }); check(b2.open, 'after which it is up to them');
}
check(turns(words(4)) === 4 && turns('AAAA') === -1 && turns('!') === -1 && turns('') === 0, 'turns are counted');
console.log(bad ? `hall: ${bad} FAILED` : 'hall: all passed'); process.exit(bad ? 1 : 0);
