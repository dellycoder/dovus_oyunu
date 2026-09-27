// Dövüşçü: 3B model, prosedürel animasyon, hareket verileri ve durum makinesi.
const DT = 1 / 60;
const GRAV = 42, JUMP_V = 13, JUMP_VX = 3.4, WALK_F = 3.0, WALK_B = 2.4;
const ARENA = 4.9;
const BODY_TURN = Math.PI / 2 - 0.38; // karakterler hafif kameraya dönük (3/4 görünüm)

// ---------------------------------------------------------------- Pozlar
const JOINTS = ['lift', 'pz', 'prx', 'pry', 'prz', 'sx', 'sy', 'sz', 'hx', 'hy',
  'lsx', 'lsy', 'lsz', 'lex', 'rsx', 'rsy', 'rsz', 'rex',
  'ltx', 'ltz', 'lkx', 'rtx', 'rtz', 'rkx', 'lfx', 'rfx'];
function P(...objs) { const p = {}; for (const k of JOINTS) p[k] = 0; for (const o of objs) Object.assign(p, o); return p; }
function lerpPose(a, b, t, out = {}) { for (const k of JOINTS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }
const smooth = t => t * t * (3 - 2 * t);

const POSES = {};
POSES.NEUTRAL = P({ lsz: 0.12, rsz: -0.12, lex: -0.15, rex: -0.15, ltz: 0.05, rtz: -0.05 });
POSES.GUARD = P({ sx: 0.12, sy: -0.18, hx: -0.06, hy: 0.12,
  lsx: -1.0, lsz: 0.2, lex: -1.95, rsx: -0.55, rsz: -0.25, rex: -2.25,
  ltx: -0.42, ltz: 0.06, lkx: 0.5, rtx: 0.32, rtz: -0.06, rkx: 0.42 });
POSES.CROUCH = P(POSES.GUARD, { sx: 0.4, hx: -0.3, ltx: -1.35, ltz: 0.15, lkx: 2.2, rtx: -0.9, rtz: -0.15, rkx: 2.1,
  lsx: -0.9, lex: -2.0, rsx: -0.5, rex: -2.2 });
POSES.BLOCK = P(POSES.GUARD, { sx: 0.22, sy: -0.05, hx: 0.25, lsx: -1.35, lsz: 0.05, lex: -2.4, rsx: -1.25, rsz: -0.05, rex: -2.45,
  ltx: -0.5, lkx: 0.7, rtx: 0.3, rkx: 0.55 });
POSES.CROUCH_BLOCK = P(POSES.CROUCH, { sx: 0.5, hx: 0.1, lsx: -1.3, lsz: 0.05, lex: -2.4, rsx: -1.2, rsz: -0.05, rex: -2.45 });
POSES.JUMP_UP = P(POSES.GUARD, { ltx: -0.9, lkx: 1.4, rtx: 0.1, rkx: 0.9, lfx: 0.5, rfx: 0.5 });
POSES.JUMP = P(POSES.GUARD, { sx: 0.25, ltx: -1.4, lkx: 2.1, rtx: -0.6, rkx: 1.9, lfx: 0.4, rfx: 0.4 });
POSES.LANDING = P(POSES.GUARD, { sx: 0.35, ltx: -0.8, lkx: 1.2, rtx: 0.05, rkx: 1.0 });
POSES.JAB = P(POSES.GUARD, { sy: -0.55, sx: 0.2, hx: -0.1, lsx: -1.62, lsz: -0.02, lex: -0.06, pz: 0.14, rsx: -0.6, rex: -2.3 });
POSES.CROSS = P(POSES.GUARD, { sy: 0.6, sx: 0.22, rsx: -1.6, rsz: 0.12, rex: -0.05, lsx: -0.7, lex: -2.3, pz: 0.14,
  rtx: 0.5, rkx: 0.15, ltx: -0.5, lkx: 0.55 });
POSES.UPPER_W = P(POSES.GUARD, { sx: 0.45, sy: 0.25, rsx: 0.15, rex: -1.8, ltx: -0.7, lkx: 1.1, rtx: 0.2, rkx: 0.9 });
POSES.UPPER = P(POSES.GUARD, { sx: 0.02, sy: 0.55, hx: -0.3, rsx: -2.35, rsz: 0.12, rex: -0.3, lsx: -0.6, lex: -2.2,
  ltx: -0.25, lkx: 0.1, rtx: 0.2, rkx: 0.05, pz: 0.1 });
POSES.KICK_W = P(POSES.GUARD, { pry: 0.3, sy: -0.2, rtx: -1.2, rkx: 1.9, sx: -0.05 });
POSES.KICK = P(POSES.GUARD, { pry: 0.55, sy: -0.4, sx: -0.4, hx: 0.25, rtx: -1.62, rkx: 0.04, rfx: 0.9,
  ltx: 0.05, lkx: 0.12, lsx: -0.9, lex: -2.1, rsx: 0.25, rsz: -0.4, rex: -1.3 });
POSES.KICK2_W = P(POSES.GUARD, { pry: 1.7, sy: -0.3, rtx: -0.3, rkx: 1.3, ltx: -0.1, lkx: 0.4, hy: 1.0 });
POSES.KICK2 = P(POSES.GUARD, { pry: Math.PI, sy: -0.35, sx: -0.35, hy: 1.1, hx: 0.1, rtx: 1.6, rkx: 0.05, rfx: -0.4,
  ltx: 0.05, lkx: 0.2, lsx: -0.3, lsz: 0.6, lex: -1.2, rsx: 0.2, rsz: -0.8, rex: -1.0 });
POSES.KICK2_E = P(POSES.GUARD, { pry: Math.PI * 2 });
POSES.CPUNCH = P(POSES.CROUCH, { sy: -0.45, sx: 0.35, lsx: -1.5, lsz: 0, lex: -0.05, pz: 0.1 });
POSES.SWEEP_W = P(POSES.CROUCH, { pry: -0.4, sx: 0.5 });
POSES.SWEEP = P(POSES.CROUCH, { pry: 0.85, sy: -0.4, sx: 0.6, ltx: -1.8, lkx: 2.6, rtx: -1.38, rtz: 0.1, rkx: 0.0, rfx: 0.8,
  lsx: -0.3, lsz: 0.4, lex: -0.3 });
POSES.APUNCH = P(POSES.JUMP, { sy: -0.45, sx: 0.3, lsx: -1.25, lsz: 0, lex: -0.05 });
POSES.AKICK = P(POSES.JUMP, { pry: 0.35, sx: -0.1, rtx: -1.1, rkx: 0.05, rfx: 0.9, ltx: -1.4, lkx: 2.2 });
POSES.DIVE = P(POSES.JUMP, { prx: 0.45, sx: -0.35, rtx: -0.75, rkx: 0, rfx: 0.9, ltx: -1.5, lkx: 2.3, lsx: 0.5, lex: -0.6, rsx: 0.6, rex: -0.6 });
POSES.FIRE_W = P(POSES.GUARD, { sy: 0.7, sx: 0.05, lsx: 0.35, lsz: 0.25, lex: -1.7, rsx: 0.4, rsz: -0.2, rex: -1.7,
  ltx: -0.55, lkx: 0.75, rtx: 0.45, rkx: 0.55 });
POSES.FIRE = P(POSES.GUARD, { sy: -0.2, sx: 0.28, hx: -0.1, lsx: -1.55, lsz: -0.3, lex: -0.1, rsx: -1.5, rsz: 0.35, rex: -0.1, pz: 0.16,
  ltx: -0.65, lkx: 0.8, rtx: 0.6, rkx: 0.1 });
POSES.DRAGON_W = P(POSES.CROUCH, { sx: 0.45, rsx: 0.3, rex: -1.8, sy: 0.3 });
POSES.DRAGON = P(POSES.GUARD, { rsx: -2.55, rsz: 0.12, rex: -0.1, sx: 0.05, sy: 0.45, hx: -0.35, ltx: -1.55, lkx: 1.9,
  rtx: 0.25, rkx: 0.35, lsx: -0.3, lex: -1.5, lfx: 0.4, rfx: 0.7 });
POSES.KNEE = P(POSES.JUMP, { rtx: -2.0, rkx: 2.4, ltx: 0.25, lkx: 0.6, sx: -0.1, lsx: -0.9, lex: -2.0, rsx: 0.45, rex: -1.2 });
POSES.GRAB = P(POSES.GUARD, { sx: 0.25, sy: 0, lsx: -1.45, lex: -0.35, rsx: -1.45, rex: -0.35, lsz: -0.15, rsz: 0.15, pz: 0.15 });
POSES.CHARGE = P(POSES.GUARD, { sx: -0.25, hx: -0.4, sy: 0, lsx: 0.2, lsz: 0.7, lex: -1.3, rsx: 0.2, rsz: -0.7, rex: -1.3,
  ltx: -0.6, lkx: 0.9, rtx: 0.6, rkx: 0.5, ltz: 0.2, rtz: -0.2 });
POSES.HIT_HIGH = P(POSES.GUARD, { hx: -0.6, sx: -0.4, sy: 0.2, lsx: -0.4, lsz: 0.55, lex: -0.8, rsx: -0.2, rsz: -0.5, rex: -0.6,
  pz: -0.12, ltx: -0.2, lkx: 0.45, rtx: 0.35, rkx: 0.25 });
POSES.HIT_BODY = P(POSES.GUARD, { sx: 0.65, hx: 0.35, lsx: -0.3, lex: -1.5, rsx: -0.2, rex: -1.6, ltx: -0.55, lkx: 0.85, rtx: 0.25, rkx: 0.65, pz: -0.12 });
POSES.HIT_CROUCH = P(POSES.CROUCH, { hx: -0.55, sx: -0.05, lsx: -0.4, lsz: 0.5, lex: -0.8 });
POSES.FALL = P(POSES.NEUTRAL, { prx: -0.7, sx: -0.3, hx: -0.4, lsx: -2.4, lsz: 0.5, lex: -0.3, rsx: -2.2, rsz: -0.6, rex: -0.4,
  ltx: -0.9, lkx: 1.0, rtx: -0.3, rkx: 1.3 });
POSES.LYING = P(POSES.NEUTRAL, { prx: -1.53, hx: 0.15, lsx: -0.25, lsz: 1.1, lex: -0.3, rsx: -0.1, rsz: -1.15, rex: -0.5,
  ltx: -0.12, lkx: 0.3, rtx: 0.1, rkx: 0.1, ltz: 0.15, rtz: -0.15 });
POSES.DASH_F = P(POSES.GUARD, { sx: 0.4, pz: 0.1, ltx: -0.95, lkx: 1.0, rtx: 0.65, rkx: 0.6 });
POSES.DASH_B = P(POSES.GUARD, { sx: -0.2, hx: 0.1, ltx: -0.25, lkx: 0.4, rtx: 0.25, rkx: 1.0, lfx: 0.5, rfx: 0.5 });
POSES.VICTORY = P(POSES.NEUTRAL, { hx: -0.25, sx: -0.08, rsx: -3.05, rsz: -0.25, rex: -0.25, lsx: 0.3, lsz: 0.65, lex: -1.7,
  ltx: -0.08, ltz: 0.14, rtz: -0.14, lkx: 0.08, rkx: 0.05 });
POSES.INTRO = P(POSES.NEUTRAL, { hx: 0.35, sx: 0.35, lsx: -0.9, lsz: -0.35, lex: -1.9, rsx: -0.9, rsz: 0.35, rex: -1.9 });
POSES.HURRICANE = P(POSES.JUMP, { sx: 0, rtx: -1.55, rkx: 0, rfx: 0.8, ltx: -0.9, lkx: 2.0, lsx: 0, lsz: 1.35, rsx: 0, rsz: -1.35, lex: -0.2, rex: -0.2 });
POSES.THROW = P(POSES.GUARD, { sx: 0.55, lsx: -2.7, lex: -0.4, rsx: -2.7, rex: -0.4, ltx: -0.8, lkx: 1.0 });
POSES.THROWN = P(POSES.NEUTRAL, { sx: -0.4, hx: -0.4, lsx: -2.4, lsz: 0.6, rsx: -2.4, rsz: -0.6, ltx: -0.6, lkx: 0.9, rtx: -0.2, rkx: 1.2 });

// Anahtar kare üretici: hazırlık -> vuruş -> geri dönüş
function K(S, A, R, wind, strike, end = POSES.GUARD) {
  const k = [[0, end]];
  if (wind) k.push([Math.max(1, Math.round(S * 0.55)), wind]);
  k.push([S, strike], [S + A, strike], [S + A + R, end]);
  return k;
}
function samplePose(keys, f) {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, a] = keys[i], [f1, b] = keys[i + 1];
    if (f < f1) return lerpPose(a, b, smooth((f - f0) / (f1 - f0)));
  }
  return keys[keys.length - 1][1];
}

// ---------------------------------------------------------------- Hareket verileri
// S: hazırlık, A: aktif, R: toparlanma (kare). dmg: hasar, hs/bs: vurulma/blok sersemlemesi, kb: geri itme mesafesi
const MOVES = {
  jab: { S: 4, A: 3, R: 8, dmg: 4, hs: 15, bs: 10, kb: 0.3, height: 'high', limb: 'lHand', r: 0.15, stop: 5, power: 0.7,
    keys: K(4, 3, 8, null, POSES.JAB), chain: { punch: 'cross', kick: 'kick' }, range: 1.35, whoosh: 1.2 },
  cross: { S: 5, A: 3, R: 11, dmg: 6, hs: 17, bs: 11, kb: 0.38, height: 'high', limb: 'rHand', r: 0.16, stop: 6, power: 0.9,
    keys: K(5, 3, 11, null, POSES.CROSS), chain: { punch: 'upper', kick: 'kick' }, range: 1.4, whoosh: 1 },
  upper: { S: 7, A: 4, R: 17, dmg: 9, hs: 22, bs: 13, kb: 0.6, height: 'mid', limb: 'rHand', r: 0.28, kd: true, launch: 9, stop: 9, power: 1.3,
    keys: K(7, 4, 17, POSES.UPPER_W, POSES.UPPER), chain: {}, range: 1.3, whoosh: 0.8, name: null },
  kick: { S: 8, A: 4, R: 14, dmg: 9, hs: 19, bs: 12, kb: 0.55, height: 'mid', limb: 'rFoot', r: 0.2, stop: 8, power: 1.1,
    keys: K(8, 4, 14, POSES.KICK_W, POSES.KICK), chain: { kick: 'kick2' }, range: 1.6, whoosh: 0.75 },
  kick2: { S: 11, A: 4, R: 17, dmg: 11, hs: 22, bs: 14, kb: 0.8, height: 'mid', limb: 'rFoot', r: 0.22, kd: true, launch: 6, stop: 10, power: 1.4,
    keys: [[0, POSES.GUARD], [6, POSES.KICK2_W], [11, POSES.KICK2], [15, POSES.KICK2], [32, POSES.KICK2_E]], chain: {}, range: 1.65, whoosh: 0.6 },
  cpunch: { S: 4, A: 3, R: 8, dmg: 4, hs: 14, bs: 9, kb: 0.3, height: 'mid', limb: 'lHand', r: 0.16, stop: 5, power: 0.7, crouch: true,
    keys: K(4, 3, 8, null, POSES.CPUNCH, POSES.CROUCH), chain: { punch: 'cpunch', kick: 'sweep' }, range: 1.3, whoosh: 1.3 },
  sweep: { S: 7, A: 5, R: 19, dmg: 8, hs: 20, bs: 12, kb: 0.4, height: 'low', limb: 'rFoot', r: 0.22, kd: true, launch: 4.5, stop: 8, power: 1.1, crouch: true,
    keys: K(7, 5, 19, POSES.SWEEP_W, POSES.SWEEP, POSES.CROUCH), chain: {}, range: 1.65, whoosh: 0.7 },
  apunch: { S: 4, A: 9, R: 0, dmg: 7, hs: 18, bs: 12, kb: 0.35, height: 'overhead', limb: 'lHand', r: 0.2, stop: 7, power: 0.9, air: true,
    keys: K(4, 9, 8, null, POSES.APUNCH, POSES.JUMP), range: 1.5, whoosh: 1.1 },
  akick: { S: 6, A: 11, R: 0, dmg: 9, hs: 20, bs: 13, kb: 0.45, height: 'overhead', limb: 'rFoot', r: 0.24, stop: 8, power: 1.1, air: true,
    keys: K(6, 11, 8, null, POSES.AKICK, POSES.JUMP), range: 1.7, whoosh: 0.8 },
  dive: { S: 4, A: 60, R: 0, dmg: 10, hs: 20, bs: 14, kb: 0.5, height: 'overhead', limb: 'rFoot', r: 0.26, stop: 9, power: 1.2, air: true, landLag: 12,
    keys: [[0, POSES.JUMP], [4, POSES.DIVE]], name: 'ŞAHİN DALIŞI', special: true, range: 2.4,
    onFrame(f, m) { if (f === 3) { m.vx = m.facing * 8.5; m.vy = -11; m.noGrav = true; } },
    onHit(f, res) { f.bounceOff(); } },
  fireball: { S: 13, A: 1, R: 24, special: true, name: 'ATEŞ TOPU', range: 9,
    keys: K(13, 1, 24, POSES.FIRE_W, POSES.FIRE),
    onFrame(f, m) { if (f === 13) m.game.spawnProjectile(m); } },
  dragon: { S: 3, A: 12, R: 0, dmg: 14, hs: 25, bs: 16, kb: 0.5, height: 'mid', box: { fx: 0.5, y: 1.35, w: 0.9, h: 1.5 }, kd: true, launch: 10, stop: 11, power: 1.6,
    special: true, name: 'EJDERHA YUMRUĞU', invuln: 9, landLag: 16, range: 1.5, air: true,
    keys: [[0, POSES.DRAGON_W], [3, POSES.DRAGON], [30, POSES.DRAGON]],
    onFrame(f, m) { if (f === 3) { m.vy = 12.5; m.vx = m.facing * 2.4; m.grounded = false; m.game.fx.aura(m.pos3(), m.cfg.energy, 10, 0.6); } } },
  hurricane: { S: 7, A: 36, R: 0, dmg: 5, hs: 18, bs: 10, kb: 0.3, height: 'mid', r: 0, box: { fx: 0, y: 1.05, w: 2.0, h: 0.7 }, multi: 9, maxHits: 4,
    stop: 5, power: 1, special: true, name: 'KASIRGA TEKMESİ', landLag: 9, air: true, range: 2.2,
    pose(f) { const p = P(POSES.HURRICANE); p.pry = f > 5 ? (f - 5) * 0.62 : 0; return f < 5 ? lerpPose(POSES.GUARD, POSES.HURRICANE, f / 5) : p; },
    onFrame(f, m) {
      if (f === 3) { m.vy = 7.5; m.grounded = false; }
      if (f >= 7 && f < 43) { m.vx = m.facing * 4.2; if (m.y > 0.5 && m.vy <= 1) { m.vy = 0; m.noGrav = true; } if (f % 9 === 0) Sound.play('whoosh', 0.8); }
      if (f === 43) { m.noGrav = false; m.vx = m.facing * 1.5; }
    } },
  knee: { S: 4, A: 14, R: 0, dmg: 11, hs: 21, bs: 13, kb: 0.55, height: 'mid', limb: 'rKnee', r: 0.26, stop: 9, power: 1.3, air: true, landLag: 7,
    special: true, name: 'UÇAN DİZ', range: 2.6, keys: [[0, POSES.DASH_F], [4, POSES.KNEE]],
    onFrame(f, m) { if (f === 2) { m.vy = 7.5; m.vx = m.facing * 6.5; m.grounded = false; } } },
  grab: { S: 4, A: 3, R: 22, keys: K(4, 3, 22, null, POSES.GRAB), throw: true, range: 1.2 },
  super: { S: 45, A: 26, R: 24, dmg: 6, hs: 30, bs: 18, kb: 0.4, height: 'mid', limb: 'rHand', r: 0.3, stop: 4, power: 1.4, chip: 5,
    special: true, invuln: 54, range: 5, isSuper: true,
    keys: [[0, POSES.GUARD], [20, POSES.CHARGE], [44, POSES.CHARGE], [47, POSES.CROSS], [71, POSES.CROSS], [95, POSES.GUARD]],
    onFrame(f, m) {
      if (f >= 45 && f < 71) { m.vx = m.facing * 12; if (f % 2 === 0) m.game.fx.aura(m.pos3(), m.cfg.energy, 3, 0.8); }
      if (f === 71) m.vx = 0;
    } },
};
for (const id in MOVES) MOVES[id].id = id;
const FIREBALL_HIT = { id: 'fireballHit', dmg: 10, hs: 20, bs: 14, kb: 0.45, height: 'mid', chip: 2, stop: 7, power: 1.2 };
const SUPER_SEQ = [
  { f: 0, pose: POSES.JAB }, { f: 7, pose: POSES.CROSS }, { f: 14, pose: POSES.KICK }, { f: 22, pose: POSES.JAB },
  { f: 29, pose: POSES.CROSS }, { f: 36, pose: POSES.KICK }, { f: 46, pose: POSES.UPPER, final: true },
];

// ---------------------------------------------------------------- Model
function buildModel(st) {
  const mats = [];
  const M = (color, rough = 0.75, metal = 0, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    m.userData.baseEmissive = m.emissive.clone(); mats.push(m); return m;
  };
  const skin = M(st.skin, 0.55), gi = M(st.gi, 0.85), gi2 = M(st.gi2, 0.85), belt = M(st.belt, 0.6),
    glove = M(st.glove, 0.35, 0.05), band = M(st.band, 0.6), hair = M(st.hair, 0.7), dark = M(0x111111, 0.4),
    white = M(0xffffff, 0.3), trim = M(st.trim, 0.45, 0.3), wrap = M(st.wrap, 0.8);
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const sph = (r) => new THREE.SphereGeometry(r, 20, 16);

  const root = new THREE.Group();
  const body = G(root); body.rotation.y = BODY_TURN;
  const off = G(body);
  const pelvis = G(off, 0, 0.95, 0);
  add(pelvis, sph(0.17), gi2, 0, -0.02, 0, 1.15, 0.8, 0.85);
  add(pelvis, new THREE.TorusGeometry(0.165, 0.035, 8, 24), belt, 0, 0.08, 0, 1, 1, 0.82).rotation.x = Math.PI / 2;
  add(pelvis, new THREE.BoxGeometry(0.07, 0.06, 0.05), belt, 0.03, 0.08, 0.14);
  const bt1 = add(pelvis, new THREE.BoxGeometry(0.035, 0.18, 0.02), belt, 0.0, -0.02, 0.15); bt1.rotation.z = 0.15;
  const bt2 = add(pelvis, new THREE.BoxGeometry(0.035, 0.16, 0.02), belt, 0.06, -0.01, 0.145); bt2.rotation.z = -0.2;

  const spine = G(pelvis, 0, 0.08, 0);
  add(spine, cap(0.14, 0.14), st.bareChest ? skin : gi, 0, 0.13, 0, 1, 1, 0.78);
  const chest = G(spine, 0, 0.3, 0);
  add(chest, new THREE.CylinderGeometry(0.245, 0.16, 0.36, 18), gi, 0, 0.07, 0, 1, 1, 0.62);
  add(chest, sph(0.2), gi, 0, 0.18, 0, 1.2, 0.55, 0.65);
  // yaka / V açıklığı
  add(chest, new THREE.ConeGeometry(0.09, 0.26, 3), skin, 0, 0.12, 0.1, 1, 1, 0.3).rotation.x = Math.PI;
  const lap1 = add(chest, new THREE.BoxGeometry(0.04, 0.34, 0.03), trim, 0.05, 0.1, 0.135); lap1.rotation.z = -0.38;
  const lap2 = add(chest, new THREE.BoxGeometry(0.04, 0.34, 0.03), trim, -0.05, 0.1, 0.135); lap2.rotation.z = 0.38;
  add(chest, sph(0.095), st.sleeves ? gi : skin, 0.245, 0.2, 0);
  add(chest, sph(0.095), st.sleeves ? gi : skin, -0.245, 0.2, 0);
  add(chest, new THREE.CylinderGeometry(0.055, 0.065, 0.12, 12), skin, 0, 0.31, 0);

  const head = G(chest, 0, 0.36, 0);
  add(head, sph(0.125), skin, 0, 0.1, 0, 0.92, 1.05, 1.0);
  add(head, sph(0.09), skin, 0, 0.03, 0.03, 0.95, 0.8, 1.05); // çene
  add(head, new THREE.BoxGeometry(0.025, 0.045, 0.04), skin, 0, 0.085, 0.125);
  for (const s of [1, -1]) {
    add(head, sph(0.02), white, s * 0.045, 0.115, 0.108, 1.2, 0.7, 0.5);
    add(head, sph(0.011), dark, s * 0.045, 0.115, 0.118);
    const br = add(head, new THREE.BoxGeometry(0.055, 0.014, 0.014), hair, s * 0.047, 0.147, 0.117); br.rotation.z = s * -0.3;
    add(head, sph(0.03), skin, s * 0.118, 0.1, -0.01, 0.5, 1, 0.8);
  }
  add(head, new THREE.BoxGeometry(0.05, 0.008, 0.01), dark, 0, 0.045, 0.118);
  if (st.hairStyle === 'spiky') {
    add(head, sph(0.13), hair, 0, 0.14, -0.015, 0.97, 0.75, 1.02);
    const spikes = [[0, 0.27, -0.02, -0.4, 0], [0.07, 0.25, -0.05, -0.6, -0.4], [-0.07, 0.25, -0.05, -0.6, 0.4],
      [0, 0.23, -0.1, -1.0, 0], [0.09, 0.2, -0.09, -1.1, -0.6], [-0.09, 0.2, -0.09, -1.1, 0.6], [0.05, 0.26, 0.04, 0.1, -0.3], [-0.05, 0.26, 0.04, 0.1, 0.3]];
    for (const [x, y, z, rx, rz] of spikes) { const c = add(head, new THREE.ConeGeometry(0.045, 0.16, 6), hair, x, y, z); c.rotation.set(rx, 0, rz); }
  } else {
    add(head, sph(0.132), hair, 0, 0.13, -0.02, 0.98, 0.85, 1.04);
    const pony = G(head, 0, 0.19, -0.12);
    add(pony, sph(0.04), band, 0, 0, 0);
    const tail = add(pony, new THREE.ConeGeometry(0.05, 0.36, 8), hair, 0, -0.15, -0.05); tail.rotation.x = Math.PI + 0.3;
    for (const s of [1, -1]) add(head, new THREE.BoxGeometry(0.03, 0.12, 0.05), hair, s * 0.11, 0.08, 0.05);
  }
  // alın bandı ve uçuşan uçları
  add(head, new THREE.TorusGeometry(0.128, 0.02, 8, 24), band, 0, 0.16, 0, 1, 1, 1.05).rotation.x = Math.PI / 2 - 0.1;
  const ribbons = [];
  for (const s of [1, -1]) {
    const rg = G(head, s * 0.02, 0.16, -0.13);
    add(rg, new THREE.BoxGeometry(0.035, 0.012, 0.3), band, 0, 0, -0.15);
    rg.userData.side = s; ribbons.push(rg);
  }

  const mk = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  const arm = (side) => {
    const sh = G(chest, side * 0.25, 0.18, 0);
    add(sh, cap(0.068, 0.17), st.sleeves ? gi : skin, 0, -0.14, 0);
    const el = G(sh, 0, -0.29, 0);
    add(el, cap(0.056, 0.15), skin, 0, -0.11, 0);
    add(el, new THREE.CylinderGeometry(0.062, 0.06, 0.07, 12), wrap, 0, -0.2, 0);
    add(el, sph(0.083), glove, 0, -0.295, 0.005, 0.9, 1, 1.12);
    add(el, new THREE.BoxGeometry(0.06, 0.03, 0.08), trim, 0, -0.25, 0);
    return { sh, el, hand: mk(el, 0, -0.3, 0) };
  };
  const leg = (side) => {
    const th = G(pelvis, side * 0.1, -0.03, 0);
    add(th, cap(0.1, 0.24), gi2, 0, -0.21, 0);
    const kn = G(th, 0, -0.45, 0);
    add(kn, cap(0.085, 0.22), gi2, 0, -0.17, 0, 1, 1, 1);
    add(kn, new THREE.CylinderGeometry(0.06, 0.07, 0.08, 12), wrap, 0, -0.37, 0);
    const an = G(kn, 0, -0.44, 0);
    add(an, cap(0.05, 0.14), st.boots ? trim : skin, 0, -0.04, 0.05).rotation.x = Math.PI / 2;
    return { th, kn, an, foot: mk(an, 0, -0.09, 0.07), knee: mk(kn, 0, 0, 0.05) };
  };
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);

  // Yere hizalama için referans noktaları [nesne, yarıçap]
  const markers = {
    lHand: L.hand, rHand: R.hand, lFoot: LL.foot, rFoot: RL.foot, lKnee: LL.knee, rKnee: RL.knee,
    head: mk(head, 0, 0.1, 0), pelvis: mk(pelvis, 0, 0, 0), chest: mk(chest, 0, 0.1, 0),
  };
  const groundPts = [[LL.foot, 0.0], [RL.foot, 0.0], [LL.knee, 0.08], [RL.knee, 0.08], [L.hand, 0.08], [R.hand, 0.08],
    [markers.head, 0.14], [markers.pelvis, 0.16], [markers.chest, 0.17]];

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return { root, body, off, pelvis, spine, chest, head, ribbons, lSh: L.sh, lEl: L.el, rSh: R.sh, rEl: R.el,
    lTh: LL.th, lKn: LL.kn, lAn: LL.an, rTh: RL.th, rKn: RL.kn, rAn: RL.an, markers, groundPts, mats };
}

// ---------------------------------------------------------------- Dövüşçü
const NEUTRAL_STATES = ['idle', 'walk', 'crouch', 'block', 'crouchBlock'];
const INVULN_STATES = ['fall', 'down', 'getup', 'ko', 'thrown', 'win'];
const EMPTY_INTENT = { fwd: false, back: false, up: false, down: false, block: false, punch: false, kick: false, special: null };

class Fighter {
  constructor(game, cfg) {
    this.game = game; this.cfg = cfg; this.name = cfg.name;
    this.m = buildModel(cfg.style);
    game.scene.add(this.m.root);
    // yumuşak zemin gölgesi
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ map: game.fx.glowTex, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; game.scene.add(sh); this.blob = sh;
    this._v = new THREE.Vector3();
    this.meter = 0;
    this.reset(0, 1);
  }

  reset(x, facing) {
    this.x = x; this.y = 0; this.vx = 0; this.vy = 0; this.facing = facing;
    this.hp = 100; this.dispHp = 100;
    this.state = 'idle'; this.t = 0;
    this.move = null; this.mf = 0; this.moveUid = 0; this.moveHits = 0; this.lastHitF = -99; this.moveConnected = false;
    this.grounded = true; this.noGrav = false; this.invuln = 0; this.airAttacked = false; this.jumpId = 0; this.jumpDir = 0;
    this.stun = 0; this.hitType = 'high'; this.crouchBlock = false; this.bounced = false; this.isKO = false; this.landLag = 3;
    this.combo = 0; this.buf = { punch: 0, kick: 0 }; this.bufSpecial = null; this.bufSpecialT = 0;
    this.intent = EMPTY_INTENT; this.flash = 0; this.walkPhase = 0; this.groundOff = 0; this.time = Math.random() * 10;
    this.disp = P(POSES.GUARD);
    this.hurt = { x0: 0, x1: 0, y0: 0, y1: 1.8 };
    this.superSeq = 0;
  }

  get opp() { return this.game.fighters.find(f => f !== this); }
  pos3(y = 0) { return new THREE.Vector3(this.x, this.y + y, 0); }
  isNeutral() { return NEUTRAL_STATES.includes(this.state); }
  isAttacking() { return this.state === 'attack'; }
  canBeHit() { return this.invuln <= 0 && !INVULN_STATES.includes(this.state); }

  setState(s) {
    this.state = s; this.t = 0;
    // dönme açılarını [-π, π] aralığına sar, animasyonlar geri sarılmasın
    for (const k of ['prx', 'pry']) this.disp[k] = Math.atan2(Math.sin(this.disp[k]), Math.cos(this.disp[k]));
  }

  startMove(id) {
    const m = MOVES[id];
    this.move = m; this.mf = 0; this.moveUid++; this.moveHits = 0; this.lastHitF = -99; this.moveConnected = false;
    this.setState('attack'); this.noGrav = false;
    if (m.invuln) this.invuln = m.invuln;
    if (m.landLag) this.landLag = m.landLag;
    if (!m.air && this.grounded) this.vx = 0;
    if (m.special && m.name) this.game.onSpecial(this, m);
    if (m.isSuper) { this.meter = 0; this.game.onSuperStart(this); }
    if (m.id === 'fireball' || m.id === 'dragon' || m.id === 'hurricane') this.meter = Math.min(100, this.meter + 3);
  }

  // Özel hareketi dene (şartlar uygunsa başlatır)
  trySpecial(sp) {
    if (!sp) return false;
    switch (sp) {
      case 'fireball': if (this.game.projectiles.some(p => p.owner === this && p.alive)) return false; this.startMove('fireball'); return true;
      case 'dragon': this.startMove('dragon'); return true;
      case 'hurricane': this.startMove('hurricane'); return true;
      case 'super': if (this.meter < 100) return false; this.startMove('super'); return true;
      case 'throw': this.startMove('grab'); return true;
      case 'dashF': case 'dashB':
        if (!this.isNeutral()) return false;
        this.setState(sp === 'dashF' ? 'dashF' : 'dashB');
        if (sp === 'dashB') this.invuln = 7;
        Sound.play('whoosh', 0.6); this.game.fx.dust(this.pos3(), 5, 0.8);
        return true;
    }
    return false;
  }

  update(intent) {
    this.intent = intent || EMPTY_INTENT;
    const I = this.intent;
    this.t++; this.time += DT;
    if (this.invuln > 0) this.invuln--;
    if (this.flash > 0) this.flash--;
    for (const k of ['punch', 'kick']) { if (I[k]) this.buf[k] = 8; else if (this.buf[k] > 0) this.buf[k]--; }
    if (I.special) { this.bufSpecial = I.special; this.bufSpecialT = 6; } else if (this.bufSpecialT > 0 && --this.bufSpecialT === 0) this.bufSpecial = null;

    const consume = () => { this.buf.punch = 0; this.buf.kick = 0; this.bufSpecial = null; this.bufSpecialT = 0; };

    switch (this.state) {
      case 'idle': case 'walk': case 'crouch': case 'block': case 'crouchBlock': {
        if (this.bufSpecial && this.trySpecial(this.bufSpecial)) { consume(); break; }
        if (this.buf.kick || this.buf.punch) {
          const kick = this.buf.kick > 0;
          this.startMove(I.down ? (kick ? 'sweep' : 'cpunch') : (kick ? 'kick' : 'jab')); consume(); break;
        }
        if (I.up) { this.jump(I.fwd ? 1 : I.back ? -1 : 0); break; }
        if (I.down) { this.vx = 0; const s = I.block ? 'crouchBlock' : 'crouch'; if (this.state !== s) this.setState(s); break; }
        if (I.block) { this.vx = 0; if (this.state !== 'block') this.setState('block'); break; }
        if (I.fwd || I.back) {
          this.vx = I.fwd ? this.facing * WALK_F : -this.facing * WALK_B;
          if (this.state !== 'walk') this.setState('walk');
        } else { this.vx = 0; if (this.state !== 'idle') this.setState('idle'); }
        break;
      }
      case 'dashF': case 'dashB': {
        const f = this.state === 'dashF', dur = f ? 15 : 17;
        const k = 1 - this.t / dur;
        this.vx = (f ? 1 : -1) * this.facing * (f ? 10 : 8.5) * Math.max(0, k);
        if (f && this.t >= 2 && this.buf.kick) { consume(); this.startMove('knee'); break; }
        if (f && this.t >= 3 && this.buf.punch) { consume(); this.startMove('jab'); break; }
        if (this.t >= dur) { this.vx = 0; this.setState('idle'); }
        break;
      }
      case 'air': {
        if (!this.airAttacked && (this.buf.punch || this.buf.kick)) {
          const id = this.buf.kick ? (I.down && this.y > 0.8 ? 'dive' : 'akick') : 'apunch';
          consume(); this.airAttacked = true; this.startMove(id); break;
        }
        break;
      }
      case 'land':
        this.vx *= 0.6;
        if (this.t >= this.landLag) this.setState('idle');
        break;
      case 'attack': this.updateAttack(consume); break;
      case 'hit':
        this.vx *= 0.85;
        if (this.t >= this.stun) { this.combo = 0; this.setState(this.intent.down ? 'crouch' : 'idle'); }
        break;
      case 'blockstun':
        this.vx *= 0.85;
        if (this.t >= this.stun) this.setState(this.crouchBlock ? 'crouchBlock' : 'block');
        break;
      case 'fall': break;
      case 'down':
        if (this.isKO) break;
        if (this.t >= 34) { this.setState('getup'); }
        break;
      case 'getup':
        if (this.t >= 22) { this.invuln = 6; this.combo = 0; this.setState('idle'); }
        break;
      case 'throwing': this.updateThrowing(); break;
      case 'thrown': break;
      case 'superCombo': this.updateSuperCombo(); break;
    }
    this.physics();
  }

  jump(dir) {
    this.jumpDir = dir; this.jumpId++;
    this.vy = JUMP_V; this.vx = dir * this.facing * JUMP_VX; this.grounded = false; this.airAttacked = false;
    this.setState('air'); Sound.play('jump'); this.game.fx.dust(this.pos3(), 4, 0.6);
  }

  updateAttack(consume) {
    const m = this.move, f = ++this.mf;
    if (m.onFrame) m.onFrame(f, this);
    const I = this.intent;
    // Zincirleme kombolar: vuruş değdiyse ya da aktif kareler bittiyse bir sonraki hamle
    if (m.chain && f >= m.S) {
      const can = this.moveConnected || f >= m.S + m.A - 1;
      if (can && f < m.S + m.A + m.R - 1) {
        let next = null;
        if (this.buf.punch && m.chain.punch) next = m.chain.punch;
        else if (this.buf.kick && m.chain.kick) next = m.chain.kick;
        if (next) { consume(); this.startMove(next); return; }
      }
    }
    // Özel hareket iptali: normal vuruş değdiğinde ya da ilk karelerde süper
    if (this.bufSpecial && !m.special) {
      if ((this.moveConnected && f >= m.S) || (this.bufSpecial === 'super' && f <= 4)) {
        if (['fireball', 'dragon', 'hurricane', 'super'].includes(this.bufSpecial) && this.trySpecial(this.bufSpecial)) { consume(); return; }
      }
    }
    // Tutma (fırlatma)
    if (m.throw && f >= m.S && f < m.S + m.A && !this.moveConnected) {
      const o = this.opp;
      const busy = ['hit', 'blockstun'].includes(o.state) || (o.state === 'attack' && o.move && (o.move.special || o.move.air));
      if (Math.abs(o.x - this.x) < 1.25 && o.grounded && o.canBeHit() && !busy) {
        this.moveConnected = true; this.startThrow(o); return;
      }
    }
    const total = m.S + m.A + m.R;
    if (m.air) {
      if (this.grounded && f > (m.S + 1) && !(m.id === 'hurricane' && f < 8)) { this.land(); return; }
      if (m.id !== 'dive' && m.id !== 'hurricane' && !m.special && f >= total && this.grounded) this.setState('idle');
    } else if (f >= total) {
      if (m.id === 'kick2') this.disp.pry -= Math.PI * 2;
      this.setState(m.crouch && I.down ? 'crouch' : 'idle');
      this.move = null;
    }
  }

  land() {
    this.y = 0; this.vy = 0; this.grounded = true; this.noGrav = false;
    const lag = (this.state === 'attack' && this.move && this.move.landLag) ? this.move.landLag : 3;
    this.move = null; this.landLag = lag; this.setState('land');
    this.game.fx.dust(this.pos3(), 6, 0.7); Sound.play('land');
  }

  bounceOff() { // şahin dalışı isabet edince geri sekme
    this.move = null; this.noGrav = false; this.vy = 7; this.vx = -this.facing * 3; this.setState('air'); this.airAttacked = true;
  }

  physics() {
    if (this.state === 'thrown' || this.state === 'superCombo') return;
    if (!this.grounded) {
      if (!this.noGrav) this.vy -= GRAV * DT;
      this.x += this.vx * DT; this.y += this.vy * DT;
      if (this.y <= 0 && this.vy <= 0) {
        this.y = 0;
        if (this.state === 'air') { this.land(); }
        else if (this.state === 'attack') { this.land(); }
        else if (this.state === 'fall') {
          if (!this.bounced) {
            this.bounced = true; this.vy = 3.8; this.vx *= 0.5;
            Sound.play('thud'); this.game.fx.dust(this.pos3(), 14, 1.4); this.game.shake(0.12);
          } else {
            this.vy = 0; this.vx = 0; this.grounded = true;
            this.setState(this.isKO ? 'ko' : 'down');
            this.game.fx.dust(this.pos3(), 8, 0.8); Sound.play('land');
          }
        } else { this.vy = 0; this.grounded = true; }
      }
    } else {
      this.x += this.vx * DT;
      if (this.state === 'attack' && this.move && !this.move.air && this.move.id !== 'super') this.vx *= 0.8;
    }
    this.x = Math.max(-ARENA, Math.min(ARENA, this.x));
  }

  // ------------------------------------------------ Hasar alma
  canBlock(height) {
    const I = this.intent;
    const blockable = (NEUTRAL_STATES.includes(this.state) || this.state === 'blockstun') && this.grounded;
    if (!blockable || !I.block) return false;
    const crouching = I.down;
    if (height === 'low' && !crouching) return false;
    if (height === 'overhead' && crouching) return false;
    return true;
  }

  takeHit(att, m, point, opt = {}) {
    if (!opt.force && !this.canBeHit()) return 'none';
    const dir = Math.sign(this.x - att.x) || att.facing;
    if (!opt.unblockable && this.canBlock(m.height)) {
      this.crouchBlock = this.intent.down;
      this.setState('blockstun'); this.stun = m.bs; this.vx = dir * m.kb * 9 * 0.9;
      if (m.chip) this.hp = Math.max(0, this.hp - m.chip);
      att.meter = Math.min(100, att.meter + m.dmg * 0.5); this.meter = Math.min(100, this.meter + m.dmg * 0.4);
      this.game.onBlock(att, this, point, m);
      if (this.hp <= 0) this.knockDown(att, dir, 7, true);
      return 'block';
    }
    const scale = opt.noScale ? 1 : Math.max(0.4, 1 - 0.1 * this.combo);
    const dmg = Math.max(1, Math.round(m.dmg * scale * 0.8));
    this.hp = Math.max(0, this.hp - dmg);
    this.combo++;
    att.meter = Math.min(100, att.meter + dmg * 1.0); this.meter = Math.min(100, this.meter + dmg * 0.55);
    this.flash = 6;
    this.move = null; this.noGrav = false;
    if (this.hp <= 0) this.knockDown(att, dir, m.launch || 8, true);
    else if (opt.hold) { this.setState('hit'); this.stun = 999; this.hitType = 'high'; this.vx = 0; }
    else if (m.kd || !this.grounded) this.knockDown(att, dir, m.launch || 7, false);
    else {
      this.setState('hit'); this.stun = m.hs; this.vx = dir * m.kb * 9;
      const crouching = this.intent.down && this.grounded;
      this.hitType = crouching ? 'crouch' : (m.height === 'high' ? 'high' : 'body');
    }
    this.game.onHit(att, this, point, m, dmg);
    return 'hit';
  }

  knockDown(att, dir, launch, ko) {
    this.isKO = ko || this.isKO;
    this.setState('fall'); this.grounded = false; this.bounced = false; this.noGrav = false;
    this.vy = launch; this.vx = dir * (ko ? 4.5 : 3.2);
    this.move = null;
  }

  // ------------------------------------------------ Fırlatma
  startThrow(o) {
    this.setState('throwing'); this.throwT = 0; this.vx = 0;
    o.setState('thrown'); o.move = null; o.vx = 0; o.vy = 0; o.grounded = false; o.combo = 0;
    this.throwDir = this.facing;
    Sound.play('whoosh', 0.5);
    this.game.onSpecial(this, { name: 'FIRLATMA' });
  }
  updateThrowing() {
    const o = this.opp, t = this.t;
    if (o.state === 'thrown') {
      const a = Math.min(1, t / 22) * Math.PI;
      o.x = this.x + this.throwDir * Math.cos(a) * 0.85;
      o.y = Math.sin(a) * 1.4;
      o.x = Math.max(-ARENA, Math.min(ARENA, o.x));
      if (t === 22) {
        o.setState('idle'); o.grounded = true; o.y = Math.max(o.y, 0.5);
        const r = o.takeHit(this, { dmg: 12, kd: true, launch: 5, height: 'mid', kb: 0.5, stop: 8, power: 1.3 }, o.pos3(1.0), { unblockable: true, force: true, noScale: true });
        if (r === 'hit') { o.vx = -this.throwDir * 5.5; o.grounded = false; }
        this.game.shake(0.2);
      }
    }
    if (t >= 36) this.setState('idle');
  }

  // ------------------------------------------------ Süper kombo
  startSuperCombo() {
    this.setState('superCombo'); this.vx = 0; this.superSeq = 0;
    this.game.onSpecial(this, { name: 'ÖFKE FIRTINASI' });
  }
  updateSuperCombo() {
    const o = this.opp, t = this.t;
    if (o.state === 'hit') { o.x += ((this.x + this.facing * 0.95) - o.x) * 0.3; o.x = Math.max(-ARENA, Math.min(ARENA, o.x)); o.stun = 999; }
    for (const s of SUPER_SEQ) {
      if (t === s.f + 3) {
        const limbPt = o.pos3(1.2 + (Math.random() - 0.5) * 0.4);
        if (s.final) {
          o.stun = 0;
          o.takeHit(this, { dmg: 14, kd: true, launch: 11, height: 'mid', kb: 0.8, stop: 14, power: 2 }, limbPt, { unblockable: true, force: true, noScale: true });
        } else o.takeHit(this, { dmg: 4, height: 'mid', kb: 0, stop: 3, power: 1 }, limbPt, { unblockable: true, force: true, noScale: true, hold: true });
        Sound.play('whoosh', 1);
      }
    }
    if (t % 3 === 0) this.game.fx.aura(this.pos3(), this.cfg.energy, 2, 0.6);
    if (t >= 66) this.setState('idle');
  }

  // ------------------------------------------------ Animasyon
  targetPose() {
    const s = this.state, t = this.t, b = Math.sin(this.time * 3.2);
    switch (s) {
      case 'idle': { const p = P(POSES.GUARD); p.sx += b * 0.035; p.lsx += b * 0.05; p.rsx -= b * 0.04; p.lkx += (b + 1) * 0.06; p.rkx += (b + 1) * 0.06; return p; }
      case 'walk': {
        const dir = Math.sign(this.vx * this.facing) || 1;
        this.walkPhase += dir * Math.abs(this.vx) * DT * 5.2;
        const w = this.walkPhase, p = P(POSES.GUARD);
        p.ltx += Math.sin(w) * 0.32; p.rtx -= Math.sin(w) * 0.32;
        p.lkx += Math.max(0, Math.cos(w)) * 0.45; p.rkx += Math.max(0, -Math.cos(w)) * 0.45;
        p.sx += 0.05; p.lsx += Math.sin(w) * 0.08; p.rsx -= Math.sin(w) * 0.08;
        return p;
      }
      case 'crouch': { const p = P(POSES.CROUCH); p.sx += b * 0.03; return p; }
      case 'block': return POSES.BLOCK;
      case 'crouchBlock': return POSES.CROUCH_BLOCK;
      case 'blockstun': { const p = P(this.crouchBlock ? POSES.CROUCH_BLOCK : POSES.BLOCK); p.sx -= 0.15; p.pz = -0.08; return p; }
      case 'air': {
        const p = P(this.vy > 3 ? POSES.JUMP_UP : POSES.JUMP);
        if (this.jumpDir !== 0) {
          const k = Math.min(1, Math.max(0, (t - 5) / 26));
          p.prx = smooth(k) * Math.PI * 2 * this.jumpDir;
          p.ltx -= 0.2; p.rtx -= 0.8; p.rkx += 0.3;
        }
        return p;
      }
      case 'land': return POSES.LANDING;
      case 'dashF': return POSES.DASH_F;
      case 'dashB': return POSES.DASH_B;
      case 'attack': return this.move.pose ? this.move.pose(this.mf) : samplePose(this.move.keys, this.mf);
      case 'hit': return this.hitType === 'crouch' ? POSES.HIT_CROUCH : this.hitType === 'body' ? POSES.HIT_BODY : POSES.HIT_HIGH;
      case 'fall': { const p = P(POSES.FALL); p.prx = -0.6 - Math.min(0.9, t * 0.035); return p; }
      case 'down': return POSES.LYING;
      case 'ko': { const p = P(POSES.LYING); p.hy = 0.5; return p; }
      case 'getup': return samplePose([[0, POSES.LYING], [12, POSES.CROUCH], [22, POSES.GUARD]], t);
      case 'throwing': { const p = P(POSES.THROW); p.pry = Math.min(1, t / 22) * Math.PI; return t > 26 ? POSES.GUARD : p; }
      case 'thrown': { const p = P(POSES.THROWN); p.prx = -Math.min(1, t / 22) * Math.PI * 1.1; return p; }
      case 'superCombo': {
        let cur = SUPER_SEQ[0];
        for (const s of SUPER_SEQ) if (t >= s.f) cur = s;
        return (t - cur.f < 2) ? POSES.GUARD : cur.pose;
      }
      case 'win': { const p = P(POSES.VICTORY); p.rsx += Math.sin(this.time * 6) * 0.08; p.hx += b * 0.03; return p; }
      case 'intro': return t < 70 ? POSES.INTRO : POSES.GUARD;
    }
    return POSES.GUARD;
  }

  animate(frozen = false) {
    const m = this.m, tp = this.targetPose();
    const k = (this.state === 'attack' || this.state === 'superCombo') ? 0.62 : (this.state === 'hit' || this.state === 'blockstun') ? 0.6 : (this.state === 'air' ? 0.35 : 0.28);
    if (!frozen) for (const j of JOINTS) this.disp[j] += (tp[j] - this.disp[j]) * k;
    const p = this.disp;

    m.root.position.set(this.x, this.y, 0);
    m.root.scale.x = this.facing;
    m.pelvis.position.z = p.pz;
    m.pelvis.rotation.set(p.prx, p.pry, p.prz);
    m.spine.rotation.set(p.sx, p.sy, p.sz);
    m.head.rotation.set(p.hx, p.hy, 0);
    m.lSh.rotation.set(p.lsx, p.lsy, p.lsz); m.lEl.rotation.x = p.lex;
    m.rSh.rotation.set(p.rsx, p.rsy, p.rsz); m.rEl.rotation.x = p.rex;
    m.lTh.rotation.set(p.ltx, 0, p.ltz); m.lKn.rotation.x = p.lkx;
    m.rTh.rotation.set(p.rtx, 0, p.rtz); m.rKn.rotation.x = p.rkx;
    const flat = (a) => Math.max(-1.2, Math.min(1.2, -a));
    m.lAn.rotation.x = flat(p.prx + p.ltx + p.lkx) + p.lfx;
    m.rAn.rotation.x = flat(p.prx + p.rtx + p.rkx) + p.rfx;
    for (const r of m.ribbons) {
      r.rotation.x = 0.5 + Math.sin(this.time * 9 + r.userData.side) * 0.18 - Math.abs(this.vx) * 0.06 + (this.vy) * 0.03;
      r.rotation.y = r.userData.side * 0.25 + Math.sin(this.time * 7) * 0.12;
    }

    // Yere hizalama: yerdeyken en alçak nokta zemine değer; havadayken kalça sabit
    m.off.position.y = 0;
    m.root.updateMatrixWorld(true);
    let target;
    const airborne = !this.grounded && !['down', 'ko', 'getup'].includes(this.state);
    if (airborne) target = this.state === 'fall' ? -0.5 : this.state === 'thrown' ? -0.3 : 0;
    else {
      let minY = Infinity;
      for (const [o, r] of m.groundPts) { o.getWorldPosition(this._v); minY = Math.min(minY, this._v.y - r); }
      target = this.y - minY;
    }
    if (!frozen) this.groundOff += (target - this.groundOff) * (airborne ? 0.25 : 0.5);
    m.off.position.y = this.groundOff + p.lift;
    m.root.updateMatrixWorld(true);

    // Vurulma kutusu
    m.markers.head.getWorldPosition(this._v);
    const top = this._v.y + 0.16;
    let bot = Infinity;
    for (const key of ['lFoot', 'rFoot', 'pelvis']) { m.markers[key].getWorldPosition(this._v); bot = Math.min(bot, this._v.y - 0.1); }
    this.hurt.x0 = this.x - 0.4; this.hurt.x1 = this.x + 0.4; this.hurt.y0 = Math.max(this.y, bot); this.hurt.y1 = Math.max(top, this.hurt.y0 + 0.6);

    // vuruş parlaması
    const fl = this.flash > 0 ? this.flash / 6 : 0;
    const superGlow = this.meter >= 100 ? (0.12 + Math.sin(this.time * 8) * 0.06) : 0;
    for (const mt of m.mats) {
      if (fl > 0) mt.emissive.setRGB(fl * 0.9, fl * 0.35, fl * 0.2);
      else if (superGlow) mt.emissive.set(this.cfg.energy).multiplyScalar(superGlow);
      else mt.emissive.copy(mt.userData.baseEmissive);
    }
    // gölge
    this.blob.position.x = this.x;
    const hs = Math.max(0.35, 1 - this.y * 0.25);
    this.blob.scale.set(hs * (['down', 'ko'].includes(this.state) ? 2.0 : 1), hs, 1);
    this.blob.material.opacity = 0.5 * hs;
  }

  limbPos(name) { return this.m.markers[name].getWorldPosition(new THREE.Vector3()); }
}
