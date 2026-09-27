// Yapay zekâ rakip: gecikmeli algı (tepki süresi), savunma, ceza verme, hava savunması ve planlı saldırılar.
const AI_LEVELS = {
  kolay: { react: 26, block: 0.2, anti: 0.12, punish: 0.15, fire: 0.5, aggr: 0.35, combo: 0.25, throwP: 0.3, dp: 0.2, superP: 0.3, think: 34 },
  orta: { react: 15, block: 0.5, anti: 0.4, punish: 0.5, fire: 1, aggr: 0.55, combo: 0.6, throwP: 0.7, dp: 0.55, superP: 0.7, think: 22 },
  zor: { react: 8, block: 0.82, anti: 0.78, punish: 0.85, fire: 1.3, aggr: 0.7, combo: 0.95, throwP: 1, dp: 0.9, superP: 1, think: 14 },
};

class AIController {
  constructor(level = 'orta') {
    this.L = AI_LEVELS[level] || AI_LEVELS.orta;
    this.hist = []; this.decided = new Map(); this.f = 0;
    this.plan = null; this.planT = 0; this.holdBlock = 0; this.holdLow = false; this.comboLeft = [];
  }

  roll(key, p) {
    if (!this.decided.has(key)) {
      this.decided.set(key, Math.random() < p);
      if (this.decided.size > 300) this.decided.delete(this.decided.keys().next().value);
    }
    return this.decided.get(key);
  }

  snap(o, game) {
    return {
      state: o.state, move: o.move, mf: o.mf, uid: o.moveUid, x: o.x, y: o.y, vx: o.vx, vy: o.vy, grounded: o.grounded, jumpId: o.jumpId,
      projs: game.projectiles.filter(p => p.owner === o && p.alive).map(p => ({ id: p.id, x: p.x, dir: p.dir })),
    };
  }

  pick(opts) {
    let sum = 0; for (const o of opts) sum += Math.max(0, o[1]);
    let r = Math.random() * sum;
    for (const o of opts) { r -= Math.max(0, o[1]); if (r <= 0) return o[0]; }
    return opts[0][0];
  }

  think(me, opp, game) {
    this.f++;
    const L = this.L;
    this.hist.push(this.snap(opp, game)); if (this.hist.length > 60) this.hist.shift();
    const s = this.hist[Math.max(0, this.hist.length - 1 - L.react)];
    const I = { fwd: false, back: false, up: false, down: false, block: false, punch: false, kick: false, special: null };
    const dx = s.x - me.x, dist = Math.abs(dx);
    const realDist = Math.abs(opp.x - me.x);

    // --- Kendi saldırısı sürerken: kombo devamı
    if (me.state === 'attack') {
      const m = me.move;
      if (this.comboLeft.length && m.chain && me.mf >= m.S) {
        if (me.moveConnected || this.roll('cw' + me.moveUid, 0.5)) {
          const nx = this.comboLeft[0];
          if (me.mf % 3 === 0) {
            if (nx === 'fireball' || nx === 'dragon' || nx === 'hurricane') { if (me.moveConnected) { I.special = nx; this.comboLeft.shift(); } }
            else { I[nx] = true; this.comboLeft.shift(); }
          }
        } else this.comboLeft = [];
      }
      if (me.move && me.move.crouch) I.down = true;
      return I;
    }
    if (me.state === 'air') {
      const descending = me.vy < 3;
      if (!me.airAttacked && realDist < 1.9 && descending && opp.y < me.y + 0.5) {
        if (this.roll('air' + me.jumpId, 0.9)) {
          if (me.y > 1.1 && realDist > 1.2 && this.roll('dive' + me.jumpId, 0.3)) { I.kick = true; I.down = true; }
          else if (Math.random() < 0.6) I.kick = true; else I.punch = true;
        }
      }
      return I;
    }
    if (me.state === 'blockstun') { I.block = true; I.down = me.crouchBlock; return I; }
    if (me.state === 'dashF') { if (this.plan && this.plan.knee && me.t >= 3) I.kick = true; return I; }
    if (!me.isNeutral()) { this.plan = null; return I; }

    // --- Savunma: rakip saldırıyor mu?
    if (s.state === 'attack' && s.move && !s.move.throw) {
      const m = s.move, phase = s.mf < m.S + m.A ? 'threat' : 'rec';
      const reach = (m.range || 1.6) + 0.5;
      if (phase === 'threat' && dist < reach) {
        if (this.roll('blk' + s.uid, m.isSuper ? L.block * 0.8 : L.block)) {
          this.holdBlock = (m.S + m.A + 6) - s.mf + (m.air ? 20 : 4);
          this.holdLow = m.height === 'low';
          if (m.height === 'mid' && !m.air && Math.random() < 0.3) this.holdLow = true;
        } else if (m.air && dist < 2 && this.roll('aa' + s.jumpId, L.anti * L.dp)) {
          I.special = 'dragon'; return I;
        }
      }
      // ceza: toparlanma sırasında yakınsa
      if (phase === 'rec' && realDist < 1.7 && opp.state === 'attack' && this.roll('pun' + s.uid, L.punish)) {
        this.holdBlock = 0; return this.punish(me, I);
      }
    }
    if (opp.state === 'land' && opp.landLag > 8 && realDist < 1.8 && this.roll('punl' + opp.jumpId + '_' + opp.moveUid, L.punish)) {
      this.holdBlock = 0; return this.punish(me, I);
    }
    // enerji topu geliyor
    for (const p of s.projs) {
      const pd = (me.x - p.x) * p.dir;
      if (pd > 0 && pd < 3.4) {
        const choice = this.roll('pj' + p.id, L.block * 0.5) ? 'jump' : this.roll('pb' + p.id, L.block) ? 'block' : 'none';
        if (choice === 'jump' && pd > 1.8 && pd < 2.8) { I.up = true; I.fwd = true; return I; }
        if (choice === 'block') { this.holdBlock = Math.max(this.holdBlock, 8); this.holdLow = false; }
        if (choice === 'none' && !this.decided.has('pf' + p.id) && dist > 4 && this.roll('pf' + p.id, 0.3 * L.fire)) { I.special = 'fireball'; return I; }
      }
    }
    // hava saldırısı savunması
    if (!s.grounded && s.state !== 'fall' && dist < 2.6 && s.y > 0.3 && Math.sign(s.vx) === Math.sign(me.x - s.x)) {
      if (this.roll('aa' + s.jumpId, L.anti)) {
        if (dist < 1.7) { I.special = Math.random() < L.dp ? 'dragon' : null; if (!I.special) I.punch = true; return I; }
        return I; // bekle, doğru anı kolla
      }
    }
    if (this.holdBlock > 0) { this.holdBlock--; I.block = true; I.down = this.holdLow; return I; }

    // --- Plan
    if (!this.plan || this.planT <= 0) this.newPlan(me, opp, realDist);
    this.planT--;
    return this.execPlan(me, opp, realDist, I);
  }

  punish(me, I) {
    const L = this.L;
    const r = Math.random();
    if (r < L.dp * 0.5) I.special = 'dragon';
    else if (r < 0.75) { I.punch = true; this.comboLeft = Math.random() < L.combo ? ['punch', 'punch'] : []; }
    else { I.down = true; I.kick = true; }
    return I;
  }

  newPlan(me, opp, dist) {
    const L = this.L, a = L.aggr;
    const nearWall = Math.abs(me.x) > ARENA - 0.8 && Math.sign(me.x) !== Math.sign(opp.x - me.x);
    const myProj = me.game.projectiles.some(p => p.owner === me && p.alive);
    const oppDown = ['fall', 'down', 'getup'].includes(opp.state);
    let opts;
    if (oppDown) opts = [['approachTo', 3], ['wait', 1]];
    else if (dist > 3.5) opts = [['approach', 5 * a], ['fireball', myProj ? 0 : 2.2 * L.fire], ['dashIn', 1.2 * a], ['jumpIn', 0.9 * a], ['wait', 1.4 * (1 - a)]];
    else if (dist > 1.8) opts = [['approach', 3], ['jumpIn', 1.3 * a], ['dashKnee', 0.9 * a], ['hurricane', 0.5 * a], ['kick', 0.6],
      ['retreat', nearWall ? 0 : 0.8 * (1 - a)], ['wait', 0.9], ['fireball', myProj ? 0 : 0.9 * L.fire], ['guard', 0.6 * (1 - a)]];
    else opts = [['combo', 3.2 * a], ['kick', 1.3], ['sweep', 1.0], ['cpunch', 0.8], ['throw', (opp.state === 'block' || opp.state === 'crouchBlock' ? 3 : 0.7) * L.throwP],
      ['hurricane', 0.4], ['retreat', nearWall ? 0 : 1.0 * (1 - a)], ['guard', 1.2 * (1 - a)], ['super', me.meter >= 100 ? 3 * L.superP : 0], ['dragon', 0.25 * L.dp], ['jumpBack', nearWall ? 0 : 0.3]];
    const type = this.pick(opts);
    this.plan = { type, step: 0 };
    this.planT = {
      approach: 18 + Math.random() * 30, approachTo: 40, retreat: 12 + Math.random() * 20, wait: 8 + Math.random() * L.think,
      guard: 15 + Math.random() * 25, jumpIn: 40, dashIn: 22, dashKnee: 30,
    }[type] || 12;
    if (type === 'combo') {
      const seqs = [['punch', 'punch', 'punch'], ['punch', 'punch', 'kick', 'kick'], ['kick', 'kick'], ['punch', 'kick', 'kick'], ['punch', 'punch', 'fireball'], ['punch', 'hurricane']];
      const seq = seqs[(Math.random() * seqs.length) | 0].slice();
      const keep = Math.random() < L.combo ? seq.length : 1 + ((Math.random() * 2) | 0);
      this.plan.first = seq.shift(); this.comboLeft = seq.slice(0, keep - 1);
    }
    if (type === 'dashKnee') this.plan.knee = true;
  }

  execPlan(me, opp, dist, I) {
    const p = this.plan;
    switch (p.type) {
      case 'approach': I.fwd = true; if (dist < 1.4) this.planT = 0; break;
      case 'approachTo': if (dist > 1.6) I.fwd = true; else { this.planT = 0; if (Math.random() < 0.3) I.block = true; } break;
      case 'retreat': I.back = true; break;
      case 'guard': I.block = true; I.down = Math.random() < 0.02 ? !I.down : false; break;
      case 'wait': if (Math.random() < 0.04) I.fwd = true; break;
      case 'fireball': I.special = 'fireball'; this.planT = 0; break;
      case 'jumpIn': if (p.step++ === 0) { I.up = true; I.fwd = true; } this.planT = 0; break;
      case 'jumpBack': I.up = true; I.back = true; this.planT = 0; break;
      case 'dashIn': if (p.step++ === 0) I.special = 'dashF'; else if (dist < 1.4) { I.punch = true; this.comboLeft = ['punch', 'kick']; this.planT = 0; } break;
      case 'dashKnee': if (p.step++ === 0) { if (dist > 2.2 && dist < 3.4) I.special = 'dashF'; else I.fwd = true; } else if (dist <= 2.2) this.planT = 0; break;
      case 'hurricane': I.special = 'hurricane'; this.planT = 0; break;
      case 'kick': I.kick = true; this.planT = 0; break;
      case 'sweep': I.down = true; I.kick = true; this.planT = 0; break;
      case 'cpunch': I.down = true; I.punch = true; this.comboLeft = Math.random() < this.L.combo ? ['kick'] : []; this.planT = 0; break;
      case 'throw': if (dist < 1.2) { I.special = 'throw'; this.planT = 0; } else I.fwd = true; break;
      case 'super': I.special = 'super'; this.planT = 0; break;
      case 'dragon': I.special = 'dragon'; this.planT = 0; break;
      case 'combo': if (dist < 1.5) { I[p.first] = true; this.planT = 0; } else I.fwd = true; break;
    }
    return I;
  }
}
