// Ana oyun: sahne, kamera, çarpışma, raund akışı ve arayüz.
THREE.ColorManagement.legacyMode = false; // renkleri sRGB olarak yorumla (daha doğru, doygun renkler)
const FIGHTERS = {
  kaan: { name: 'KAAN', energy: 0x39c6ff, style: { skin: 0xd9a07a, gi: 0xece6d8, gi2: 0xe2dccd, belt: 0x16161a, glove: 0xc0181e, band: 0xd8141c,
    hair: 0x1b1310, hairStyle: 'spiky', trim: 0xa8a090, wrap: 0xf2eee4, sleeves: false } },
  kurt: { name: 'KURT', energy: 0xc04bff, style: { skin: 0xb97a55, gi: 0x232a44, gi2: 0x1a1f33, belt: 0xd4a630, glove: 0x2a66d8, band: 0x8a2be2,
    hair: 0xd8dbe6, hairStyle: 'long', trim: 0xd4a630, wrap: 0x3a3f58, sleeves: true, boots: true } },
};

class Game {
  constructor() {
    this.canvas = document.getElementById('c');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 120);
    this.camBase = new THREE.Vector3(0, 2.25, 11);
    this.camLook = new THREE.Vector3(0, 1.5, 0);
    this.fx = new Effects(this.scene);
    this.stage = buildStage(this.scene, r);
    this.projectiles = [];
    this.fighters = [new Fighter(this, FIGHTERS.kaan), new Fighter(this, FIGHTERS.kurt)];
    [this.p1, this.p2] = this.fighters;
    this.hitstop = 0; this.freeze = 0; this.freezeOwner = null; this.shakeAmt = 0; this.timeScale = 1; this.slowT = 0;
    this.phase = 'title'; this.phaseT = 0; this.time = 0; this.acc = 0; this.frame = 0;
    this.difficulty = 'orta';
    this.wins = [0, 0]; this.round = 1; this.timer = 99;
    this.dimmer = document.getElementById('dim');
    this.hud = {
      root: document.getElementById('hud'),
      hp: [document.querySelector('#p1 .hp-fill'), document.querySelector('#p2 .hp-fill')],
      lag: [document.querySelector('#p1 .hp-lag'), document.querySelector('#p2 .hp-lag')],
      meter: [document.querySelector('#p1m .meter-fill'), document.querySelector('#p2m .meter-fill')],
      meterBox: [document.getElementById('p1m'), document.getElementById('p2m')],
      wins: [document.querySelector('#p1 .wins'), document.querySelector('#p2 .wins')],
      timer: document.getElementById('timer'),
      combo: [document.getElementById('combo1'), document.getElementById('combo2')],
      announce: document.getElementById('announce'),
      moveName: [document.getElementById('move1'), document.getElementById('move2')],
    };
    this.lagHp = [100, 100];
    this.setupDemo();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindUI();
    this.last = performance.now();
    requestAnimationFrame(t => this.loop(t));
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // Sabit kamera: tüm arena her en-boy oranında görünür kalır (kaydırma yok)
    const halfW = ARENA + 0.9, tanH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camBase.z = Math.max(10.5, halfW / (tanH * this.camera.aspect));
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------ Menü ve akış
  bindUI() {
    const diffs = [...document.querySelectorAll('.diff')];
    const setDiff = d => { this.difficulty = d; diffs.forEach(b => b.classList.toggle('sel', b.dataset.d === d)); };
    diffs.forEach(b => b.addEventListener('click', () => { Sound.init(); Sound.play('select'); setDiff(b.dataset.d); }));
    document.getElementById('startBtn').addEventListener('click', () => this.startMatch());
    document.getElementById('resumeBtn').addEventListener('click', () => this.togglePause());
    document.getElementById('menuBtn').addEventListener('click', () => this.toTitle());
    document.getElementById('againBtn').addEventListener('click', () => this.startMatch());
    document.getElementById('menuBtn2').addEventListener('click', () => this.toTitle());
    Input.onKey((code) => {
      Sound.init();
      if (code === 'KeyM') { const on = Sound.toggleMusic(); this.toast(on ? 'Müzik açık' : 'Müzik kapalı'); return; }
      if (this.phase === 'title') {
        const order = ['kolay', 'orta', 'zor'], i = order.indexOf(this.difficulty);
        if (code === 'ArrowLeft' || code === 'KeyA') { setDiff(order[Math.max(0, i - 1)]); Sound.play('select'); }
        if (code === 'ArrowRight' || code === 'KeyD') { setDiff(order[Math.min(2, i + 1)]); Sound.play('select'); }
        if (code === 'Enter' || code === 'Space') this.startMatch();
        return;
      }
      if (this.phase === 'matchOver') {
        if (code === 'Enter' || code === 'Space') this.startMatch();
        if (code === 'Escape') this.toTitle();
        return;
      }
      if (code === 'Escape' || code === 'KeyP') this.togglePause();
    });
  }

  show(id, on) { document.getElementById(id).classList.toggle('hidden', !on); }

  toast(msg) {
    const t = document.getElementById('toast'); t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }

  setupDemo() {
    // Başlık ekranında iki yapay zekâ arka planda dövüşür
    this.ctrl = [new AIController('orta'), new AIController('orta')];
    this.resetRound(true);
    this.phase = 'title';
    this.show('title', true); this.hud.root.classList.add('hidden');
  }

  toTitle() {
    this.show('pause', false); this.show('over', false);
    this.wins = [0, 0];
    this.setupDemo();
  }

  startMatch() {
    Sound.init(); Sound.startMusic(); Sound.play('gong');
    this.show('title', false); this.show('over', false); this.show('pause', false);
    this.hud.root.classList.remove('hidden');
    this.ctrl = [new PlayerController(), new AIController(this.difficulty)];
    this.wins = [0, 0]; this.round = 1;
    this.p1.meter = 0; this.p2.meter = 0;
    this.startRound();
  }

  resetRound(demo = false) {
    for (const p of this.projectiles) p.destroy(false);
    this.projectiles = [];
    this.p1.reset(-2.3, 1); this.p2.reset(2.3, -1);
    this.timer = 99; this.lagHp = [100, 100];
    this.hitstop = 0; this.freeze = 0; this.timeScale = 1; this.slowT = 0;
    this.dimmer.style.opacity = 0;
    if (demo) { this.p1.meter = 0; this.p2.meter = 0; }
  }

  startRound() {
    this.resetRound();
    this.phase = 'intro'; this.phaseT = 0;
    this.p1.setState('intro'); this.p2.setState('intro');
    this.renderWins();
  }

  togglePause() {
    if (this.phase === 'paused') { this.phase = this.pausedFrom; this.show('pause', false); Input.clear(); }
    else if (['fight', 'intro', 'ko'].includes(this.phase)) { this.pausedFrom = this.phase; this.phase = 'paused'; this.show('pause', true); }
  }

  announce(text, cls = '', dur = 1400) {
    const a = this.hud.announce;
    a.innerHTML = text; a.className = ''; void a.offsetWidth; a.className = 'show ' + cls;
    clearTimeout(this._annT);
    this._annT = setTimeout(() => { a.className = ''; }, dur);
  }

  // ------------------------------------------------ Olay geri çağrıları (Fighter tarafından)
  onSpecial(f, m) {
    const i = this.fighters.indexOf(f);
    const el = this.hud.moveName[i];
    el.textContent = m.name + '!'; el.className = 'movename'; void el.offsetWidth; el.className = 'movename show';
    Sound.play('special');
  }

  onSuperStart(f) {
    this.freeze = 45; this.freezeOwner = f;
    Sound.play('superFlash');
    this.fx.burst(f.pos3(1.1), f.cfg.energy, 50, 6);
    this.dimmer.style.opacity = 0.65;
  }

  spawnProjectile(f) {
    const p = new Projectile(this, f, f.x + f.facing * 0.85, 1.25, f.facing, f.cfg.energy);
    this.projectiles.push(p);
    Sound.play('fireball');
    this.fx.burst(new THREE.Vector3(p.x, p.y, 0.2), f.cfg.energy, 16, 3);
  }

  onHit(att, def, point, m, dmg) {
    const power = m.power || 1;
    this.hitstop = Math.max(this.hitstop, m.stop || 6);
    this.fx.hitSpark(point, power > 1.25 ? 0xffe070 : 0xffa030, power);
    if (power > 1.2) this.fx.hitSpark(point, att.cfg.energy, 0.7);
    this.shake(0.05 * power + (m.kd ? 0.08 : 0));
    Sound.play('hit', power);
    const i = this.fighters.indexOf(att);
    if (def.combo >= 2) {
      const el = this.hud.combo[i];
      el.innerHTML = `<b>${def.combo}</b> VURUŞ<br><span>KOMBO!</span>`;
      el.className = 'combo'; void el.offsetWidth; el.className = 'combo show';
      clearTimeout(el._t); el._t = setTimeout(() => el.className = 'combo', 1300);
    }
    if (def.hp <= 0 && this.phase === 'fight') this.onKO(att, def);
  }

  onBlock(att, def, point, m) {
    this.hitstop = Math.max(this.hitstop, Math.max(3, (m.stop || 6) - 2));
    this.fx.blockSpark(point);
    Sound.play('block');
    if (att.move && att.move.isSuper) { att.mf = 71; att.vx = 0; }
    if (def.hp <= 0 && this.phase === 'fight') this.onKO(att, def);
  }

  shake(a) { this.shakeAmt = Math.min(0.45, Math.max(this.shakeAmt, a)); }

  onKO(winner, loser) {
    this.phase = 'ko'; this.phaseT = 0; this.koWinner = winner;
    this.slowT = 1.3; this.timeScale = 0.25;
    this.announce('NAKAVT!', 'ko', 2200);
    Sound.play('ko'); Sound.announce('Nakavt!');
    this.fx.burst(loser.pos3(1.2), 0xffffff, 60, 9);
    this.shake(0.4);
  }

  // ------------------------------------------------ Mantık adımı (60 Hz)
  step() {
    this.frame++;
    const [a, b] = this.fighters;
    const fight = this.phase === 'fight' || this.phase === 'title';
    const intents = [EMPTY_INTENT, EMPTY_INTENT];
    if (fight) {
      intents[0] = this.ctrl[0].think(a, b, this);
      intents[1] = this.ctrl[1].think(b, a, this);
    } else if (this.ctrl[0] instanceof PlayerController) Input.consumePressed();

    if (this.freeze > 0) {
      // süper başlangıç donması: yalnızca süper yapan hareket eder
      this.freeze--;
      const o = this.freezeOwner;
      o.update(EMPTY_INTENT);
      if (this.freeze === 0) this.dimmer.style.opacity = 0;
      if (this.freeze % 2 === 0) this.fx.aura(o.pos3(), o.cfg.energy, 4, 0.9);
      for (const f of this.fighters) f.animate(f !== o);
      return;
    }
    if (this.hitstop > 0) {
      this.hitstop--;
      for (const f of this.fighters) f.animate(true);
      const d = this.fighters.find(f => f.flash > 0);
      if (d) d.m.root.position.x += (Math.random() - 0.5) * 0.06;
      return;
    }

    a.update(intents[0]); b.update(intents[1]);
    this.resolveBodies();
    a.animate(); b.animate();
    this.checkHits(a, b); this.checkHits(b, a);
    this.updateProjectiles();

    // yönler: yalnızca serbest durumdayken rakibe dön
    for (const f of this.fighters) {
      const o = f.opp;
      if (['idle', 'walk', 'crouch', 'block', 'crouchBlock', 'land', 'intro'].includes(f.state) && f.grounded && Math.abs(o.x - f.x) > 0.05) f.facing = Math.sign(o.x - f.x);
    }

    // süper hazır aurası
    for (const f of this.fighters) if (f.meter >= 100 && this.frame % 6 === 0) this.fx.aura(f.pos3(), f.cfg.energy, 1, 0.7);

    this.updatePhase();
  }

  resolveBodies() {
    const [a, b] = this.fighters;
    const skip = s => ['thrown', 'superCombo', 'down', 'ko', 'getup'].includes(s);
    if (!skip(a.state) && !skip(b.state)) {
      const dx = b.x - a.x, minD = 0.72;
      const vOverlap = a.y < b.y + 1.35 && b.y < a.y + 1.35;
      if (Math.abs(dx) < minD && vOverlap) {
        const dir = Math.sign(dx) || (a.facing);
        const push = (minD - Math.abs(dx)) / 2;
        a.x -= dir * push; b.x += dir * push;
        for (const [f, o] of [[a, b], [b, a]]) {
          if (f.x < -ARENA) { o.x += (-ARENA - f.x); f.x = -ARENA; }
          if (f.x > ARENA) { o.x -= (f.x - ARENA); f.x = ARENA; }
        }
      }
    }
    // köşede geri itme saldırgana aktarılır
    for (const [d, att] of [[a, b], [b, a]]) {
      if ((d.state === 'hit' || d.state === 'blockstun') && Math.abs(d.x) >= ARENA - 0.001 && Math.sign(d.vx) === Math.sign(d.x) && att.grounded) {
        att.x -= d.vx * DT * 0.9; att.x = Math.max(-ARENA, Math.min(ARENA, att.x));
      }
    }
  }

  static circleRect(cx, cy, r, R) {
    const nx = Math.max(R.x0, Math.min(cx, R.x1)), ny = Math.max(R.y0, Math.min(cy, R.y1));
    return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r;
  }

  checkHits(att, def) {
    if (att.state !== 'attack' || !att.move) return;
    const m = att.move;
    if (!m.dmg || m.throw) return;
    const f = att.mf;
    if (f < m.S || f >= m.S + m.A) return;
    if (m.multi) { if (att.moveHits >= m.maxHits || f - att.lastHitF < m.multi) return; }
    else if (att.moveConnected) return;
    if (!def.canBeHit()) return;
    let hit = false, point;
    if (m.box) {
      const cx = att.x + att.facing * m.box.fx, cy = att.y + m.box.y;
      const R = def.hurt;
      hit = cx - m.box.w / 2 < R.x1 && cx + m.box.w / 2 > R.x0 && cy - m.box.h / 2 < R.y1 && cy + m.box.h / 2 > R.y0;
      point = new THREE.Vector3((att.x + def.x) / 2, Math.min(cy, R.y1 - 0.3), 0.35);
    } else {
      const lp = att.limbPos(m.limb);
      hit = Game.circleRect(lp.x, lp.y, m.r, def.hurt);
      point = new THREE.Vector3(Math.max(def.hurt.x0, Math.min(lp.x, def.hurt.x1)), lp.y, 0.35);
    }
    if (!hit) return;
    let data = m;
    if (m.multi) {
      att.moveHits++; att.lastHitF = f;
      if (att.moveHits >= m.maxHits) data = Object.assign({}, m, { kd: true, launch: 7, dmg: 6 });
    }
    const res = def.takeHit(att, data, point);
    if (res === 'none') return;
    att.moveConnected = true;
    if (m.onHit && res === 'hit') m.onHit(att, res);
    if (m.isSuper && res === 'hit' && def.hp > 0) att.startSuperCombo();
  }

  updateProjectiles() {
    const ps = this.projectiles;
    for (const p of ps) if (p.alive) p.update(DT);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const A = ps[i], B = ps[j];
      if (A.alive && B.alive && A.owner !== B.owner && Math.abs(A.x - B.x) < 0.5) { A.destroy(); B.destroy(); }
    }
    for (const p of ps) {
      if (!p.alive) continue;
      const d = p.owner.opp;
      if (d.canBeHit() && Game.circleRect(p.x, p.y, p.r, d.hurt)) {
        const res = d.takeHit(p.owner, FIREBALL_HIT, new THREE.Vector3(p.x, p.y, 0.35));
        if (res !== 'none') p.destroy();
      }
    }
    this.projectiles = ps.filter(p => p.alive);
  }

  // ------------------------------------------------ Raund akışı
  updatePhase() {
    this.phaseT++;
    const [a, b] = this.fighters;
    switch (this.phase) {
      case 'title':
        // demo: biri yenilince baştan
        if (a.hp <= 0 || b.hp <= 0) { if (!this.demoEnd) this.demoEnd = this.frame; if (this.frame - this.demoEnd > 200) { this.demoEnd = 0; this.resetRound(true); } }
        break;
      case 'intro':
        if (this.phaseT === 20) { this.announce(`RAUND ${this.round}`, 'round', 1300); Sound.announce(`Raund ${this.round}`); Sound.play('gong'); }
        if (this.phaseT === 100) { this.announce('DÖVÜŞ!', 'fight', 900); Sound.announce('Dövüş!'); Sound.play('hit', 1.6); }
        if (this.phaseT === 100) { a.setState('idle'); b.setState('idle'); }
        if (this.phaseT >= 110) { this.phase = 'fight'; this.phaseT = 0; }
        break;
      case 'fight':
        if (this.phaseT % 60 === 0) {
          this.timer--;
          if (this.timer <= 10 && this.timer > 0) Sound.play('tick');
          if (this.timer <= 0) this.onTimeOut();
        }
        break;
      case 'ko': {
        const loser = this.fighters.find(f => f !== this.koWinner);
        const settled = loser.state === 'ko' || (this.timeUp && this.phaseT > 60);
        const wIdle = this.koWinner && ['idle', 'crouch', 'walk', 'block', 'crouchBlock', 'land'].includes(this.koWinner.state);
        if (settled && !this.winShown && this.phaseT > 90 && (wIdle || this.phaseT > 240)) {
          this.winShown = true; this.phaseT = 0;
          if (this.koWinner) {
            this.koWinner.setState('win'); this.koWinner.vx = 0;
            const wi = this.fighters.indexOf(this.koWinner);
            this.wins[wi]++; this.renderWins();
            const perfect = this.koWinner.hp >= 100;
            this.announce(`${this.koWinner.name} KAZANDI${perfect ? '<br><small>MÜKEMMEL!</small>' : ''}`, 'win', 2200);
            Sound.announce(perfect ? `${this.koWinner.name} kazandı. Mükemmel!` : `${this.koWinner.name} kazandı`);
          } else { this.announce('BERABERE', 'win', 2000); }
        }
        if (this.winShown && this.phaseT > 170) {
          this.winShown = false; this.timeUp = false;
          if (this.wins[0] >= 2 || this.wins[1] >= 2) this.matchOver();
          else { this.round++; this.startRound(); }
        }
        break;
      }
    }
  }

  onTimeOut() {
    const [a, b] = this.fighters;
    this.phase = 'ko'; this.phaseT = 0; this.timeUp = true;
    this.koWinner = a.hp > b.hp ? a : b.hp > a.hp ? b : null;
    this.announce('SÜRE DOLDU!', 'ko', 1800);
    Sound.play('gong'); Sound.announce('Süre doldu');
  }

  matchOver() {
    this.phase = 'matchOver';
    const won = this.wins[0] >= 2;
    document.getElementById('overTitle').textContent = won ? 'ZAFER!' : 'YENİLDİN';
    document.getElementById('overTitle').className = won ? 'good' : 'bad';
    document.getElementById('overSub').textContent = won ? `KURT'u ${this.wins[0]}-${this.wins[1]} yendin! (${this.difficulty.toUpperCase()})` : `KURT bu sefer ${this.wins[1]}-${this.wins[0]} kazandı. Tekrar dene!`;
    this.show('over', true);
  }

  renderWins() {
    this.wins.forEach((w, i) => { this.hud.wins[i].innerHTML = [0, 1].map(k => `<i class="${k < w ? 'on' : ''}"></i>`).join(''); });
  }

  updateHUD(dt) {
    this.fighters.forEach((f, i) => {
      const hp = Math.max(0, f.hp);
      this.hud.hp[i].style.width = hp + '%';
      this.hud.hp[i].classList.toggle('low', hp < 30);
      if (f.state !== 'hit' && f.state !== 'fall' && f.state !== 'blockstun' && f.state !== 'thrown' || this.lagHp[i] - hp > 60) this.lagHp[i] += (hp - this.lagHp[i]) * Math.min(1, dt * 3);
      if (this.lagHp[i] < hp) this.lagHp[i] = hp;
      this.hud.lag[i].style.width = this.lagHp[i] + '%';
      this.hud.meter[i].style.width = f.meter + '%';
      this.hud.meterBox[i].classList.toggle('ready', f.meter >= 100);
    });
    this.hud.timer.textContent = Math.max(0, this.timer);
    this.hud.timer.classList.toggle('low', this.timer <= 10);
  }

  // ------------------------------------------------ Ana döngü
  loop(now) {
    requestAnimationFrame(t => this.loop(t));
    let dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (this.phase === 'paused') { this.renderer.render(this.scene, this.camera); return; }
    this.time += dt;
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.timeScale = 1; }
    this.acc += dt * this.timeScale;
    let n = 0;
    while (this.acc >= DT && n < 5) { this.step(); this.acc -= DT; n++; }
    if (n === 5) this.acc = 0;

    this.fx.update(dt * (this.timeScale < 1 ? 0.5 : 1));
    this.stage.update(dt, this.time);
    if (this.phase !== 'title') this.updateHUD(dt);

    // Kamera sabit; yalnızca darbe sarsıntısı ve çok hafif nefes
    const c = this.camera, s = this.shakeAmt;
    c.position.set(this.camBase.x + (Math.random() - 0.5) * s, this.camBase.y + (Math.random() - 0.5) * s + Math.sin(this.time * 0.7) * 0.02, this.camBase.z);
    c.lookAt(this.camLook.x + (Math.random() - 0.5) * s * 0.3, this.camLook.y, this.camLook.z);
    this.shakeAmt *= Math.pow(0.0005, dt);
    if (this.shakeAmt < 0.002) this.shakeAmt = 0;
    this.renderer.render(this.scene, c);
  }
}

window.addEventListener('load', () => { window.game = new Game(); });
