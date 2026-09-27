// Görsel efektler: kıvılcımlar, toz, aura, halkalar ve enerji topları.
function makeGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, inner); grd.addColorStop(0.25, mid); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeRingTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 30, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.7, 'rgba(255,255,255,0.9)');
  grd.addColorStop(0.8, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeStarTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.translate(64, 64);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    g.beginPath(); g.moveTo(0, -4); g.lineTo(i % 2 ? 40 : 64, 0); g.lineTo(0, 4); g.closePath(); g.fill();
  }
  g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}

class Effects {
  constructor(scene) {
    this.scene = scene;
    this.glowTex = makeGlowTexture();
    this.ringTex = makeRingTexture();
    this.starTex = makeStarTexture();
    this.pool = [];
    this.active = [];
    for (let i = 0; i < 420; i++) {
      const m = new THREE.SpriteMaterial({ map: this.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
      const s = new THREE.Sprite(m); s.visible = false; scene.add(s);
      this.pool.push(s);
    }
    this.lights = [];
    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 6, 2); scene.add(l); this.lights.push({ l, life: 0, max: 1, inten: 0 });
    }
    // Enerji topları için sabit ışık havuzu (ışık sayısı değişince gölgelendiriciler yeniden derlenmesin)
    this.projLights = [];
    for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 5, 2); scene.add(l); this.projLights.push({ l, owner: null }); }
  }

  spawn(o) {
    const s = this.pool.pop(); if (!s) return null;
    s.visible = true;
    s.material.map = o.tex || this.glowTex;
    s.material.color.set(o.color ?? 0xffffff);
    s.material.blending = o.normal ? THREE.NormalBlending : THREE.AdditiveBlending;
    s.material.opacity = o.opacity ?? 1;
    s.material.rotation = o.rot ?? Math.random() * 6.28;
    s.position.copy(o.pos);
    s.userData = {
      v: o.vel ? o.vel.clone() : new THREE.Vector3(), life: 0, max: o.life ?? 0.4,
      s0: o.size ?? 0.3, s1: o.size1 ?? 0, g: o.grav ?? 0, drag: o.drag ?? 0.9, op: o.opacity ?? 1, spin: o.spin ?? 0,
    };
    s.scale.setScalar(o.size ?? 0.3);
    this.active.push(s);
    return s;
  }

  flash(pos, color, inten = 6, life = 0.12) {
    const L = this.lights.find(x => x.life <= 0) || this.lights[0];
    L.l.position.copy(pos); L.l.color.set(color); L.inten = inten; L.life = life; L.max = life;
  }

  hitSpark(pos, color = 0xffc040, power = 1) {
    const n = Math.round(14 * power);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (3 + Math.random() * 7) * power;
      this.spawn({ pos, vel: new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp, (Math.random() - 0.5) * 4),
        color, size: 0.09 + Math.random() * 0.1, size1: 0.01, life: 0.25 + Math.random() * 0.2, grav: -9, drag: 0.86 });
    }
    this.spawn({ pos, tex: this.starTex, color: 0xffffff, size: 0.5 * power, size1: 1.4 * power, life: 0.14 });
    this.spawn({ pos, tex: this.starTex, color, size: 0.9 * power, size1: 1.8 * power, life: 0.2 });
    this.spawn({ pos, tex: this.ringTex, color, size: 0.2, size1: 1.9 * power, life: 0.22, rot: 0 });
    this.flash(pos, color, 8 * power, 0.15);
  }

  blockSpark(pos) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 4;
      this.spawn({ pos, vel: new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp, 0), color: 0x6fc8ff,
        size: 0.08, size1: 0.01, life: 0.2, drag: 0.85 });
    }
    this.spawn({ pos, tex: this.ringTex, color: 0x7fd4ff, size: 0.3, size1: 1.2, life: 0.18, rot: 0 });
    this.spawn({ pos, color: 0xbfe8ff, size: 0.8, size1: 0.1, life: 0.12 });
    this.flash(pos, 0x6fc8ff, 4, 0.1);
  }

  dust(pos, n = 8, strength = 1) {
    for (let i = 0; i < n; i++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.spawn({ pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.05, (Math.random() - 0.5) * 0.6)),
        vel: new THREE.Vector3(dir * (0.5 + Math.random() * 2.5) * strength, 0.3 + Math.random() * 1.2, (Math.random() - 0.5)),
        color: 0x8a7f99, normal: true, opacity: 0.35, size: 0.25, size1: 0.8 * strength, life: 0.6 + Math.random() * 0.3, drag: 0.92 });
    }
  }

  aura(pos, color, n = 2, spread = 0.5) {
    for (let i = 0; i < n; i++) {
      this.spawn({ pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * spread, Math.random() * 1.6, (Math.random() - 0.5) * spread)),
        vel: new THREE.Vector3(0, 1.5 + Math.random() * 2, 0), color, size: 0.2 + Math.random() * 0.15, size1: 0.02, opacity: 0.55,
        life: 0.5 + Math.random() * 0.3, drag: 0.96 });
    }
  }

  burst(pos, color, n = 40, sp = 8) {
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(sp * (0.4 + Math.random()));
      this.spawn({ pos, vel: v, color, size: 0.15 + Math.random() * 0.15, size1: 0.01, life: 0.5 + Math.random() * 0.4, drag: 0.9 });
    }
    this.spawn({ pos, tex: this.ringTex, color, size: 0.5, size1: 5, life: 0.4, rot: 0 });
    this.flash(pos, color, 12, 0.3);
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const s = this.active[i], u = s.userData;
      u.life += dt;
      const k = u.life / u.max;
      if (k >= 1) { s.visible = false; this.active.splice(i, 1); this.pool.push(s); continue; }
      u.v.y += u.g * dt;
      u.v.multiplyScalar(Math.pow(u.drag, dt * 60));
      s.position.addScaledVector(u.v, dt);
      s.scale.setScalar(u.s0 + (u.s1 - u.s0) * k);
      s.material.opacity = u.op * (1 - k * k);
      s.material.rotation += u.spin * dt;
    }
    for (const L of this.lights) {
      if (L.life > 0) { L.life -= dt; L.l.intensity = L.inten * Math.max(0, L.life / L.max); }
      else L.l.intensity = 0;
    }
  }
}

// Enerji topu (Ateş Topu özel hareketi)
class Projectile {
  constructor(game, owner, x, y, dir, color, opts = {}) {
    this.game = game; this.owner = owner; this.x = x; this.y = y; this.dir = dir;
    this.speed = opts.speed ?? 7.5; this.dmg = opts.dmg ?? 10; this.r = 0.32; this.alive = true; this.age = 0;
    this.color = color;
    this.id = Projectile.nextId = (Projectile.nextId || 0) + 1;
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: game.fx.glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(1.6);
    g.add(core, shell, halo);
    this.light = game.fx.projLights.find(x => !x.owner) || null;
    if (this.light) { this.light.owner = this; this.light.l.color.set(color); this.light.l.intensity = 3; }
    this.shell = shell; this.halo = halo;
    this.mesh = g;
    g.position.set(x, y, 0.2);
    game.scene.add(g);
  }

  update(dt) {
    this.age += dt;
    this.x += this.dir * this.speed * dt;
    this.mesh.position.set(this.x, this.y + Math.sin(this.age * 20) * 0.03, 0.2);
    if (this.light) this.light.l.position.copy(this.mesh.position);
    const p = 1 + Math.sin(this.age * 30) * 0.12;
    this.shell.scale.setScalar(p); this.halo.scale.setScalar(1.6 * p);
    this.shell.rotation.z += dt * 10;
    const fx = this.game.fx;
    fx.spawn({ pos: this.mesh.position.clone().add(new THREE.Vector3(0, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2)),
      vel: new THREE.Vector3(-this.dir * (1 + Math.random() * 2), (Math.random() - 0.5), 0), color: this.color,
      size: 0.3, size1: 0.02, life: 0.35, drag: 0.9 });
    if (Math.random() < 0.5) fx.spawn({ pos: this.mesh.position.clone(), vel: new THREE.Vector3(-this.dir * 3, 0, 0), color: 0xffffff, size: 0.12, size1: 0, life: 0.2 });
    if (Math.abs(this.x) > 12) this.destroy(false);
  }

  destroy(explode = true) {
    if (!this.alive) return;
    this.alive = false;
    this.game.scene.remove(this.mesh);
    if (this.light) { this.light.l.intensity = 0; this.light.owner = null; this.light = null; }
    this.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    if (explode) { this.game.fx.burst(new THREE.Vector3(this.x, this.y, 0.2), this.color, 24, 5); Sound.play('explode'); }
  }
}
