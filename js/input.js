// Klavye girişi: basılı tuşlar, bu karede basılanlar, hareket (motion) tamponu ve çift dokunuş atılma.
const Input = (() => {
  const held = new Set();
  let pressedQueue = new Set();
  const listeners = [];

  const MAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    KeyZ: 'punch', KeyJ: 'punch',
    KeyX: 'kick', KeyK: 'kick',
    KeyC: 'block', KeyL: 'block',
  };

  window.addEventListener('keydown', e => {
    const a = MAP[e.code];
    if (a || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    if (a) { held.add(a); pressedQueue.add(a); }
    listeners.forEach(fn => fn(e.code, a));
  });
  window.addEventListener('keyup', e => { const a = MAP[e.code]; if (a) held.delete(a); });
  window.addEventListener('blur', () => held.clear());

  return {
    held, MAP,
    onKey(fn) { listeners.push(fn); },
    // Mantık karesinde bir kez çağrılır; o kareye ait "yeni basılan" tuşları döndürür.
    consumePressed() { const p = pressedQueue; pressedQueue = new Set(); return p; },
    clear() { pressedQueue.clear(); },
  };
})();

// Oyuncu kontrolcüsü: tuşları, dövüşçünün baktığı yöne göre "ileri/geri" niyetine çevirir
// ve özel hareket kombinasyonlarını tanır.
class PlayerController {
  constructor() {
    this.frame = 0;
    this.buf = [];        // {d: numpad yön, f: kare}
    this.lastDir = 5;
    this.lastTap = { left: -99, right: -99 };
    this.punchF = -99; this.kickF = -99;
  }

  static numpad(fwd, back, up, down) {
    const h = fwd ? 1 : back ? -1 : 0;
    const v = up ? 1 : down ? -1 : 0;
    return 5 + h + v * 3;
  }

  // Tampondaki yön girişlerinde, verilen adımların sırayla (en fazla `win` kare içinde) olup olmadığı.
  motion(steps, win) {
    let si = steps.length - 1;
    for (let i = this.buf.length - 1; i >= 0 && si >= 0; i--) {
      const e = this.buf[i];
      if (this.frame - e.f > win) break;
      if (steps[si].includes(e.d)) si--;
    }
    return si < 0;
  }

  think(me) {
    this.frame++;
    const H = Input.held, P = Input.consumePressed();
    const face = me.facing;
    const fwdKey = face > 0 ? 'right' : 'left', backKey = face > 0 ? 'left' : 'right';
    const fwd = H.has(fwdKey) && !H.has(backKey), back = H.has(backKey) && !H.has(fwdKey);
    const up = H.has('up'), down = H.has('down');
    const d = PlayerController.numpad(fwd, back, up, down);
    if (d !== this.lastDir) { this.buf.push({ d, f: this.frame }); if (this.buf.length > 32) this.buf.shift(); this.lastDir = d; }

    const intent = { fwd, back, up, down, block: H.has('block'), punch: P.has('punch'), kick: P.has('kick'), special: null, upPressed: P.has('up') };

    // Çift dokunuşla atılma (→→ / ←←)
    for (const k of ['left', 'right']) {
      if (P.has(k)) {
        if (this.frame - this.lastTap[k] < 14) {
          intent.special = (k === fwdKey) ? 'dashF' : 'dashB';
          this.lastTap[k] = -99;
        } else this.lastTap[k] = this.frame;
      }
    }
    if (P.has('left') && P.has('right')) intent.special = null;
    if (down || up) { this.lastTap.left = this.lastTap.right = -99; if (intent.special === 'dashF' || intent.special === 'dashB') intent.special = null; }

    if (intent.punch) this.punchF = this.frame;
    if (intent.kick) this.kickF = this.frame;
    const both = (intent.punch || intent.kick) && Math.abs(this.punchF - this.kickF) <= 3;

    if (both && me.meter >= 100) intent.special = 'super';
    else if (intent.punch && intent.block) intent.special = 'throw';
    else if (intent.punch && this.motion([[6], [2, 1, 3], [3, 6]], 18)) intent.special = 'dragon';
    else if (intent.punch && this.motion([[2, 1, 3], [6, 3]], 16) && this.buf.length && [6, 3, 9].includes(this.lastDir) ) intent.special = 'fireball';
    else if (intent.punch && this.motion([[2], [3], [6]], 18)) intent.special = 'fireball';
    else if (intent.kick && this.motion([[2, 1, 3], [4, 1]], 16) && [4, 1, 7].includes(this.lastDir)) intent.special = 'hurricane';
    return intent;
  }
}
