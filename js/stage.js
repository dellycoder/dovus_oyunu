// Sahne: gece tapınağı avlusu — ay, dağlar, torii kapısı, taş fenerler, kiraz ağaçları ve süzülen yapraklar.
function buildStage(scene, renderer) {
  const S = {};
  // Gökyüzü (kamera sabit olduğundan arka plan dokusu doğrudan ekrana oturur)
  const sky = document.createElement('canvas'); sky.width = 1024; sky.height = 1024;
  const g = sky.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 1024);
  grd.addColorStop(0, '#05061a'); grd.addColorStop(0.45, '#1a1446'); grd.addColorStop(0.72, '#4a2560'); grd.addColorStop(0.9, '#8a3d5c'); grd.addColorStop(1, '#2a1633');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 1024, y = Math.random() * 600, r = Math.random() * 1.4;
    g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // Ay
  const mx = 760, my = 230;
  const mg = g.createRadialGradient(mx, my, 40, mx, my, 260);
  mg.addColorStop(0, 'rgba(255,230,200,0.55)'); mg.addColorStop(0.3, 'rgba(255,180,160,0.18)'); mg.addColorStop(1, 'rgba(255,150,150,0)');
  g.fillStyle = mg; g.fillRect(0, 0, 1024, 1024);
  const mg2 = g.createRadialGradient(mx - 15, my - 15, 5, mx, my, 70);
  mg2.addColorStop(0, '#fff8ea'); mg2.addColorStop(1, '#f2d7b8');
  g.fillStyle = mg2; g.beginPath(); g.arc(mx, my, 70, 0, 7); g.fill();
  g.fillStyle = 'rgba(200,160,140,0.25)';
  [[-20, -10, 14], [18, 20, 10], [25, -25, 8], [-10, 30, 7]].forEach(([a, b, r]) => { g.beginPath(); g.arc(mx + a, my + b, r, 0, 7); g.fill(); });
  // bulut şeritleri
  for (let i = 0; i < 7; i++) {
    const y = 300 + i * 45 + Math.random() * 20;
    const cg = g.createLinearGradient(0, y - 10, 0, y + 10);
    cg.addColorStop(0, 'rgba(120,70,130,0)'); cg.addColorStop(0.5, `rgba(160,90,150,${0.12 + Math.random() * 0.1})`); cg.addColorStop(1, 'rgba(120,70,130,0)');
    g.fillStyle = cg; g.fillRect(Math.random() * 300 - 200, y - 10, 700 + Math.random() * 600, 20);
  }
  const skyTex = new THREE.CanvasTexture(sky);
  skyTex.encoding = THREE.sRGBEncoding;
  scene.background = skyTex;
  scene.fog = new THREE.Fog(0x2a1a44, 14, 46);

  // Işıklar
  scene.add(new THREE.HemisphereLight(0x9aa6ff, 0x2a1422, 0.75));
  const moon = new THREE.DirectionalLight(0xcfd8ff, 1.25);
  moon.position.set(-5, 11, 9); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 7, bottom: -3, near: 1, far: 30 });
  moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.02;
  scene.add(moon);
  const key = new THREE.DirectionalLight(0xffc9a0, 0.55); key.position.set(4, 4, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff66cc, 0.7); rim.position.set(2, 5, -10); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0x66aaff, 0.7); rim2.position.set(-4, 3, -8); scene.add(rim2);

  // Zemin dokusu: taş döşeme + orta amblem
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024;
  const f = fc.getContext('2d');
  f.fillStyle = '#4a4458'; f.fillRect(0, 0, 1024, 1024);
  const tile = 128;
  for (let y = 0; y < 1024; y += tile) for (let x = 0; x < 1024; x += tile) {
    const off = (y / tile) % 2 ? tile / 2 : 0;
    const l = 30 + Math.random() * 14;
    f.fillStyle = `hsl(${250 + Math.random() * 20}, 10%, ${l}%)`;
    f.fillRect(x + off + 3, y + 3, tile - 6, tile - 6);
    for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; f.fillRect(x + off + Math.random() * tile, y + Math.random() * tile, 3 + Math.random() * 6, 2 + Math.random() * 4); }
  }
  const floorTex = new THREE.CanvasTexture(fc);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(3, 3); floorTex.encoding = THREE.sRGBEncoding;
  floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62, metalness: 0.08 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 14), floorMat);
  floor.position.set(0, -0.25, -3); floor.receiveShadow = true; scene.add(floor);

  // Orta amblem (dövüş çemberi)
  const ec = document.createElement('canvas'); ec.width = ec.height = 512;
  const e = ec.getContext('2d');
  e.translate(256, 256);
  e.strokeStyle = 'rgba(255,200,120,0.55)'; e.lineWidth = 10; e.beginPath(); e.arc(0, 0, 230, 0, 7); e.stroke();
  e.lineWidth = 4; e.beginPath(); e.arc(0, 0, 205, 0, 7); e.stroke();
  for (let i = 0; i < 8; i++) { e.rotate(Math.PI / 4); e.beginPath(); e.moveTo(0, -205); e.lineTo(0, -150); e.stroke(); }
  e.fillStyle = 'rgba(255,190,110,0.45)'; e.font = 'bold 230px serif'; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText('武', 0, 10);
  const emblem = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshStandardMaterial({ map: Object.assign(new THREE.CanvasTexture(ec), { encoding: THREE.sRGBEncoding }), transparent: true, roughness: 0.5, depthWrite: false }));
  emblem.rotation.x = -Math.PI / 2; emblem.position.set(0, 0.005, -0.3); emblem.scale.set(1.35, 0.72, 1); emblem.receiveShadow = true; scene.add(emblem);
  S.emblem = emblem;

  // Sahne kenarı (ön taş basamak)
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x2b2536, roughness: 0.8 });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(24, 0.35, 0.8), edgeMat); edge.position.set(0, -0.35, 4.3); edge.receiveShadow = true; scene.add(edge);

  const std = (c, r = 0.7, m = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
  const mesh = (geo, mat, x, y, z, parent = scene) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };

  // Torii kapısı
  const red = std(0xc0282d, 0.55), black = std(0x1a1418, 0.5);
  const torii = new THREE.Group(); torii.position.set(0, 0, -8.5); scene.add(torii);
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.28, 0.33, 6.2, 16), red, s * 3.2, 3.1, 0, torii);
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 16), black, s * 3.2, 0.25, 0, torii);
  }
  mesh(new THREE.BoxGeometry(8.2, 0.4, 0.55), red, 0, 5.0, 0, torii);
  const kasagi = mesh(new THREE.BoxGeometry(9.6, 0.45, 0.8), black, 0, 6.1, 0, torii);
  mesh(new THREE.BoxGeometry(9.2, 0.35, 0.7), red, 0, 5.75, 0, torii);
  mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), red, 0, 5.45, 0, torii);
  const plaque = mesh(new THREE.BoxGeometry(0.8, 0.7, 0.1), black, 0, 5.45, 0.25, torii);
  // uçları kalkık üst kiriş
  for (const s of [-1, 1]) { const tip = mesh(new THREE.BoxGeometry(0.9, 0.35, 0.8), black, s * 5.0, 6.25, 0, torii); tip.rotation.z = s * 0.25; }

  // Taş fenerler (tōrō) ve ışıkları
  S.lanterns = [];
  const stone = std(0x6b6578, 0.9);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb060 });
  for (const [x, z] of [[-6.6, -1.8], [6.6, -1.8], [-4.3, -6.5], [4.3, -6.5]]) {
    const L = new THREE.Group(); L.position.set(x, 0, z); scene.add(L);
    mesh(new THREE.BoxGeometry(0.9, 0.2, 0.9), stone, 0, 0.1, 0, L);
    mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.1, 8), stone, 0, 0.75, 0, L);
    mesh(new THREE.BoxGeometry(0.75, 0.15, 0.75), stone, 0, 1.35, 0, L);
    mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), stone, 0, 1.65, 0, L);
    mesh(new THREE.BoxGeometry(0.42, 0.3, 0.52), glowMat, 0, 1.65, 0, L);
    const roof = mesh(new THREE.ConeGeometry(0.62, 0.45, 4), stone, 0, 2.08, 0, L); roof.rotation.y = Math.PI / 4;
    mesh(new THREE.SphereGeometry(0.1, 8, 8), stone, 0, 2.35, 0, L);
    let pl = null;
    if (z > -3) { pl = new THREE.PointLight(0xff9a40, 2.2, 7, 2); pl.position.set(0, 1.7, 0.4); L.add(pl); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture('rgba(255,190,110,1)', 'rgba(255,140,60,0.3)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(1.8); halo.position.set(0, 1.65, 0.1); L.add(halo);
    S.lanterns.push({ pl, halo, ph: Math.random() * 10 });
  }

  // Kiraz ağaçları
  const bark = std(0x3a2626, 0.9);
  const blossomMats = [std(0xff9ec8, 0.8, 0, { emissive: 0x401028 }), std(0xffb8d8, 0.8, 0, { emissive: 0x3a1024 }), std(0xf27aa8, 0.8, 0, { emissive: 0x401028 })];
  const tree = (x, z, s) => {
    const T = new THREE.Group(); T.position.set(x, 0, z); T.scale.setScalar(s); scene.add(T);
    const trunk = mesh(new THREE.CylinderGeometry(0.18, 0.32, 3.2, 8), bark, 0, 1.6, 0, T); trunk.rotation.z = 0.12;
    const br1 = mesh(new THREE.CylinderGeometry(0.08, 0.15, 1.8, 6), bark, 0.55, 3.2, 0, T); br1.rotation.z = -0.9;
    const br2 = mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.6, 6), bark, -0.5, 3.1, 0.1, T); br2.rotation.z = 0.8;
    for (let i = 0; i < 26; i++) {
      const b = mesh(new THREE.IcosahedronGeometry(0.45 + Math.random() * 0.45, 1), blossomMats[i % 3],
        (Math.random() - 0.5) * 3.4, 3.4 + Math.random() * 1.6, (Math.random() - 0.5) * 1.8, T);
      b.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    }
    return T;
  };
  tree(-8.6, -5, 1.1); tree(8.9, -5.5, 1.2); tree(-12, -11, 1.4); tree(12.5, -12, 1.3);

  // Uzak dağlar (düşük poligon siluetler)
  const mtnMat = [std(0x2a2048, 1, 0, { flatShading: true }), std(0x1c1636, 1, 0, { flatShading: true })];
  for (let i = 0; i < 9; i++) {
    const h = 5 + Math.random() * 7;
    const m = mesh(new THREE.ConeGeometry(4 + Math.random() * 4, h, 5 + (i % 3)), mtnMat[i % 2], -24 + i * 6 + Math.random() * 2, h / 2 - 0.5, -26 - Math.random() * 8);
    m.rotation.y = Math.random() * 3; m.castShadow = false;
  }
  // Tapınak binası (arka plan)
  const temple = new THREE.Group(); temple.position.set(0, 0, -15); scene.add(temple);
  const wood = std(0x5a2a22, 0.8), roofMat = std(0x22202e, 0.6, 0.2), paper = new THREE.MeshBasicMaterial({ color: 0xffcf8a });
  mesh(new THREE.BoxGeometry(12, 0.6, 5), stone, 0, 0.3, 0, temple);
  mesh(new THREE.BoxGeometry(10, 3, 4), wood, 0, 2.1, 0, temple);
  for (let i = -2; i <= 2; i++) mesh(new THREE.BoxGeometry(1.3, 1.7, 0.05), paper, i * 1.9, 2.0, 2.02, temple);
  const r1 = mesh(new THREE.ConeGeometry(8.4, 2.4, 4), roofMat, 0, 4.7, 0, temple); r1.rotation.y = Math.PI / 4; r1.scale.set(1, 1, 0.55);
  mesh(new THREE.BoxGeometry(7, 1.4, 3), wood, 0, 6.2, 0, temple);
  const r2 = mesh(new THREE.ConeGeometry(5.6, 2.0, 4), roofMat, 0, 7.7, 0, temple); r2.rotation.y = Math.PI / 4; r2.scale.set(1, 1, 0.55);
  const tpl = new THREE.PointLight(0xffa860, 3, 12, 2); tpl.position.set(0, 2, 3.5); temple.add(tpl);

  // Süzülen kiraz yaprakları
  const N = 180, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 22; pos[i * 3 + 1] = Math.random() * 9; pos[i * 3 + 2] = -8 + Math.random() * 11;
    vel.push({ vx: 0.3 + Math.random() * 0.6, vy: -(0.4 + Math.random() * 0.5), ph: Math.random() * 6 });
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const petalTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
    x.fillStyle = '#ffc0dc'; x.beginPath(); x.ellipse(16, 16, 12, 7, 0.6, 0, 7); x.fill(); return new THREE.CanvasTexture(c);
  })();
  const petals = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.13, map: petalTex, transparent: true, depthWrite: false, color: 0xffd0e4 }));
  scene.add(petals);

  S.update = (dt, time) => {
    for (const L of S.lanterns) {
      const fl = 0.85 + Math.sin(time * 9 + L.ph) * 0.06 + Math.sin(time * 23 + L.ph * 2) * 0.05 + (Math.random() - 0.5) * 0.05;
      if (L.pl) L.pl.intensity = 2.2 * fl; L.halo.material.opacity = 0.75 * fl;
    }
    const a = pg.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const v = vel[i];
      a[i * 3] += (v.vx + Math.sin(time * 1.3 + v.ph) * 0.4) * dt;
      a[i * 3 + 1] += v.vy * dt;
      a[i * 3 + 2] += Math.cos(time + v.ph) * 0.15 * dt;
      if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = 8 + Math.random() * 2; a[i * 3] = -11 + Math.random() * 10; }
      if (a[i * 3] > 11) a[i * 3] = -11;
    }
    pg.attributes.position.needsUpdate = true;
  };
  return S;
}
