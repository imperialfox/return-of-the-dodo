// Collects raw device state into the arrays Blood reads. No meaning is attached here; see game/app/input.blood.
const KEYS = { Comma: 47, Period: 48, Slash: 49, Semicolon: 50, Quote: 51, BracketLeft: 52, BracketRight: 53, Minus: 54, Equal: 55, Backquote: 56, Space: 36, Tab: 37, Escape: 38, Enter: 39, NumpadEnter: 39, ShiftLeft: 40, ShiftRight: 40, ControlLeft: 41, ControlRight: 41, ArrowUp: 42, ArrowDown: 43, ArrowLeft: 44, ArrowRight: 45, Backspace: 46, Delete: 46 };
for (let i = 0; i < 26; i++) KEYS['Key' + String.fromCharCode(65 + i)] = i;
for (let i = 0; i < 10; i++) KEYS['Digit' + i] = 26 + i;
// Still heard while Ctrl is held, because Ctrl creeps. Other Ctrl shortcuts stay the browser's.
const WALK = new Set([0, 3, 18, 22, 36, 40, 42, 43, 44, 45]);
export const FLOATS = 16 + 10 * 4 + 6 + 1, WORDS = 12; // six for the live readout, filled in by main.js, then the pinch

export class Input {
  constructor(canvas, wake, field) {
    this.held = [0, 0]; this.hits = [0, 0]; this.mouse = 0; this.clicks = 0; this.moved = false;
    this.mx = -99; this.my = -99; this.wheel = 0; this.roll = 0; this.pinch = 0; this.touches = new Map(); this.f = new Float32Array(FLOATS); this.w = new Uint32Array(WORDS); this.seen = new Map(); this.slot = -1; this.pad = null;
    const on = (t, n, f, o) => t.addEventListener(n, f, o);
    on(window, 'keydown', (e) => {
      wake();
      const k = KEYS[e.code];
      // While a question is being typed only the keys that leave the text box are the game's.
      if (field && document.activeElement === field) {
        // The key that opened the wiki may still be down.
        if (e.repeat && k !== undefined && this.held[k >> 5] >>> (k & 31) & 1) { e.preventDefault(); return; }
        if (e.isComposing || !([38, 39, 42, 43].includes(k) || k === 37 && this.tabs)) { if (k === 37) e.preventDefault(); return; }
        // On a phone, Enter only puts the keyboard away, so the answers can be seen.
        if (k === 39 && this.thumbs) { e.preventDefault(); field.blur(); return; }
        if (k === 39 && this.loose) field.blur();
      }
      // The builder's undo and redo by the keys every other editor has for it.
      else if (this.edits && (e.metaKey || e.ctrlKey) && !e.altKey && (k === 25 || k === 24)) { e.preventDefault(); this.hits[0] |= 1 << (e.shiftKey ? 24 : k); return; }
      if (k === undefined || e.metaKey || e.altKey || (e.ctrlKey && k !== 41 && !WALK.has(k))) return;
      e.preventDefault();
      // A repeat is no new press, but the key is down: it may have been let go of here when the focus left and came back.
      this.held[k >> 5] |= 1 << (k & 31);
      if (!e.repeat) this.hits[k >> 5] |= 1 << (k & 31);
    });
    on(window, 'keyup', (e) => { const k = KEYS[e.code]; if (k !== undefined) this.held[k >> 5] &= ~(1 << (k & 31)); if (e.key === 'Meta') this.held = [0, 0]; });
    // A release that happened over another page or a system menu is never told, but the next move shows it.
    const point = (e) => { this.mx = e.clientX; this.my = e.clientY; };
    on(window, 'mousemove', (e) => { point(e); if (!e.buttons) this.mouse = 0; if (e.movementX || e.movementY) this.moved = true; });
    on(canvas, 'mousedown', (e) => { this.thumbs = false; wake(); point(e); e.preventDefault(); if (this.loose) field?.blur(); this.listen(field); const b = [1, 4, 2][e.button] || 0; this.mouse |= b; this.clicks |= b; this.moved = true; });
    on(window, 'mouseup', (e) => { point(e); this.mouse &= ~([1, 4, 2][e.button] || 0); wake(); });
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    // A pinch on a trackpad arrives as a wheel with Ctrl, which nobody is holding. Left alone it would zoom the whole page.
    on(canvas, 'wheel', (e) => { e.preventDefault(); if (e.ctrlKey && !(this.held[1] >>> 9 & 1)) { this.pinch += e.deltaY; return; } this.wheel += Math.sign(e.deltaY); this.roll += e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1); }, { passive: false });
    const touch = (e) => {
      this.thumbs = true;
      if (e.type === 'touchstart') field?.blur();
      if (e.cancelable) e.preventDefault();
      for (const t of e.changedTouches) {
        const q = this.touches.get(t.identifier);
        if (e.type === 'touchstart') this.touches.set(t.identifier, { x: t.clientX, y: t.clientY, told: false, done: false });
        else if (q) { q.x = t.clientX; q.y = t.clientY; if (e.type !== 'touchmove') q.done = true; }
      }
      if (e.type !== 'touchmove') wake();
    };
    for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) on(canvas, n, touch, { passive: false });
    for (const n of ['gesturestart', 'dblclick', 'selectstart']) on(document, n, (e) => { if (e.target !== field) e.preventDefault(); });
    // Safari tells of a pinch in its own way. On a phone the fingers themselves are reported, so there it is ignored.
    let size = 1;
    on(document, 'gesturestart', () => { size = 1; });
    on(document, 'gesturechange', (e) => { e.preventDefault(); if (!this.touches.size && e.scale > 0) this.pinch -= Math.log(e.scale / size) * 100; size = e.scale || 1; });
    if (field) on(field, 'touchstart', () => { this.thumbs = true; wake(); }, { passive: true });
    on(window, 'blur', () => this.release());
  }

  /** Inside another page the keys go to whichever page was clicked last, and a click we have claimed does not count as one. So ask for them. */
  listen(field) { if (!document.hasFocus()) { window.focus(); if (document.activeElement === field) field?.focus({ preventScroll: true }); } }

  /** Let go of everything, so nothing sticks when the window loses focus. */
  release() { this.held = [0, 0]; this.mouse = 0; for (const t of this.touches.values()) t.done = true; }

  /** One controller can be listed twice, and an old one can stay on the list, so listen to whichever was last touched. */
  pick() {
    const pads = Array.from(navigator.getGamepads?.() || []).map((p, i) => [i, p]).filter(([, p]) => p && p.connected && p.buttons.length >= 10), now = new Map();
    for (const [i, p] of pads) {
      const state = [...p.axes, ...p.buttons.map((b) => b.value)], was = this.seen.get(i);
      const touched = was && state.some((v, k) => Math.abs(v - (was[k] ?? 0)) > 0.2);
      if (touched) this.slot = i;
      now.set(i, was && !touched ? was : state);
    }
    this.seen = now;
    return (pads.find(([i]) => i === this.slot) || pads[0])?.[1];
  }

  read(width, height, safe, hidden, taped, scored, inuse) {
    const { f, w } = this;
    f.fill(0); w.fill(0);
    f.set([width, height, ...safe, this.mx, this.my, this.wheel]);
    w.set([this.held[0] >>> 0, this.held[1] >>> 0, this.hits[0] >>> 0, this.hits[1] >>> 0, this.mouse, this.clicks]);
    const pad = this.pick();
    if (pad) {
      for (let i = 0; i < 4; i++) f[9 + i] = pad.axes[i] || 0;
      f[13] = pad.buttons[6]?.value || 0; f[14] = pad.buttons[7]?.value || 0;
      let b = 0;
      pad.buttons.forEach((q, i) => { if (q.pressed && i < 17 && i !== 6 && i !== 7) b |= 1 << i; });
      w[6] = b;
    }
    f[15] = this.roll; f[FLOATS - 1] = this.pinch;
    // The controller in use has gone to sleep or lost its link: stop the raid, as when the page is hidden, until its player is back.
    const dropped = this.pad && !pad && inuse;
    this.pad = pad || null;
    let n = 0;
    for (const [id, t] of this.touches) {
      if (n === 10) break;
      // A tap shorter than a frame is still a press and then a release.
      const state = !t.told ? 1 : t.done ? 3 : 2;
      f.set([id % 100000, t.x, t.y, state], 16 + n++ * 4);
      if (state === 3) this.touches.delete(id);
      t.told = true;
    }
    w[7] = n;
    w[8] = (this.moved && !n ? 1 : 0) | (hidden || dropped ? 2 : 0) | (taped ? 4 : 0) | (scored ? 8 : 0) | (this.linked ? 16 : 0);
    this.hits = [0, 0]; this.clicks = 0; this.moved = false; this.wheel = 0; this.roll = 0; this.pinch = 0;
  }

  /** Shake a phone in the hand. Safari on an iPhone cannot. A controller lying plugged in beside it is left alone. */
  buzz(ms) { if (ms && this.touches.size) navigator.vibrate?.(ms); }

  /** Turn the controller's motors: a byte each for the heavy one, the light one, the right trigger and the left, for `ms`. A new effect takes over from the last. */
  shake(levels, ms) {
    const act = this.pad?.vibrationActuator;
    if (!ms || !act?.playEffect) return;
    if (!levels && act.reset) { act.reset()?.catch?.(() => {}); return; }
    const [strongMagnitude, weakMagnitude, rightTrigger, leftTrigger] = [0, 8, 16, 24].map((b) => (levels >>> b & 255) / 255), triggers = act.effects?.includes?.('trigger-rumble');
    act.playEffect(triggers ? 'trigger-rumble' : 'dual-rumble', { duration: ms, strongMagnitude, weakMagnitude, ...(triggers && { rightTrigger, leftTrigger }) })?.catch?.(() => {});
  }
}
