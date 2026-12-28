// 云上弹珠 · 美术：所有模型都由代码生成（卡通着色 + 描边）
const INK = 0x1d2547;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([120, 190, 255, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const toonCache = {}, inkCache = {};
function toon(color, extra) {
  if (extra) return new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
  return toonCache[color] ||= new THREE.MeshToonMaterial({ color, gradientMap: ramp });
}
function inkMat(t) {
  if (inkCache[t]) return inkCache[t];
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  if (t) {
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${t.toFixed(4)};`); };
    m.customProgramCacheKey = () => 'ink' + t;
  }
  return inkCache[t] = m;
}
// 带描边的零件
function part(geo, color, o = 0.04, pos, rot) {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : toon(color));
  if (o) {
    let e;
    if (geo.type === 'BoxGeometry') {
      const p = geo.parameters; e = new THREE.Mesh(geo, inkMat(0));
      e.scale.set(1 + 2 * o / p.width, 1 + 2 * o / p.height, 1 + 2 * o / p.depth);
    } else e = new THREE.Mesh(geo, inkMat(o));
    m.add(e);
  }
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- 弹珠：八种玻璃花纹 ---------- */
const MARBLES = [
  { id: 'cat', name: '猫眼', base: '#bfeee4', a: '#0f9d8a', b: '#f6d64a' },
  { id: 'wave', name: '海浪', base: '#cfe6ff', a: '#1f6fd6', b: '#ffffff' },
  { id: 'milk', name: '奶糖', base: '#fff3e2', a: '#ff9fae', b: '#ffffff' },
  { id: 'fire', name: '炉火', base: '#ffd9a0', a: '#e8391d', b: '#ffc21a' },
  { id: 'melon', name: '西瓜', base: '#58c06a', a: '#14713a', b: '#f2505a' },
  { id: 'amber', name: '琥珀', base: '#f7b23c', a: '#a24e08', b: '#ffe6a3' },
  { id: 'night', name: '夜空', base: '#2a2f7a', a: '#8f7bff', b: '#fff2a8' },
  { id: 'rain', name: '彩虹', base: '#ffffff', a: '#ff4f6d', b: '#23b7ff' }
];
function paintMarble(g, w, h, m) {
  g.fillStyle = m.base; g.fillRect(0, 0, w, h);
  const bands = m.id === 'rain' ? ['#ff4f6d', '#ff9d2e', '#ffe14a', '#35c76f', '#23b7ff', '#8f6bff'] : [m.a, m.b, m.a];
  for (let k = 0; k < 2; k++) bands.forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = h * (m.id === 'rain' ? 0.075 : i === 1 ? 0.07 : 0.15);
    g.beginPath();
    for (let x = -10; x <= w + 10; x += 6) {
      const y = h * (0.3 + k * 0.42 + i * (m.id === 'rain' ? 0.07 : 0.1) - 0.1) + Math.sin(x / w * Math.PI * 4 + k * 2) * h * 0.13;
      x < 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  });
}
const marbleMats = {};
function marbleMat(id) {
  if (marbleMats[id]) return marbleMats[id];
  if (id === 'iron') return marbleMats.iron = new THREE.MeshPhongMaterial({ color: 0x5c6684, shininess: 90, specular: 0xffffff });
  if (id === 'foe') return marbleMats.foe = new THREE.MeshPhongMaterial({ color: 0x9b4bd8, emissive: 0x3b1160, shininess: 120, specular: 0xffffff });
  const m = MARBLES.find(x => x.id === id);
  const map = canvasTex(256, 128, (g, w, h) => paintMarble(g, w, h, m));
  return marbleMats[id] = new THREE.MeshPhongMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.28, shininess: 140, specular: 0xffffff });
}

/* ---------- 四台战机：陀螺、鞭炮、秤砣、算盘 ---------- */
function plunger(color) { // 尾部拉杆：蓄力时向后拉
  const g = group(
    part(cyl(0.07, 0.07, 0.9, 12), 0xd9dfef, 0.025, [0, 0, 0.45], [Math.PI / 2, 0, 0]),
    part(new THREE.TorusGeometry(0.24, 0.075, 12, 24), color, 0.03, [0, 0, 1.02]));
  const coil = new THREE.Mesh(new THREE.TubeGeometry(new (class extends THREE.Curve {
    getPoint(t) { const a = t * Math.PI * 14; return V3(Math.cos(a) * 0.15, Math.sin(a) * 0.15, t * 0.8); }
  })(), 110, 0.028, 6), toon(0xf6c945));
  g.add(coil); g.position.set(0, 0, 0.75); g.userData.coil = coil; return g;
}
function hopper(color, n) { // 顶部弹仓：看得见剩几颗
  const g = group(part(lathe([[0.2, 0], [0.3, 0.1], [0.62, 0.42], [0.66, 0.5], [0.58, 0.5], [0.24, 0.12], [0.16, 0.02]]), color, 0.035));
  g.userData.balls = [];
  for (let i = 0; i < Math.min(n, 8); i++) {
    const b = new THREE.Mesh(ball(0.17, 16), marbleMat('cat')), a = i * 2.4, r = i < 7 ? 0.32 : 0;
    b.position.set(Math.cos(a) * r, 0.44 + (i > 4 ? 0.12 : 0), Math.sin(a) * r); g.add(b); g.userData.balls.push(b);
  }
  return g;
}
function buildMachine(id) {
  const g = new THREE.Group(), spin = [];
  let barrel, pl, hop;
  if (id === 'top') { // 陀螺号：两侧是会转的大陀螺
    g.add(part(ball(0.62, 28), 0x19b5b0, 0.045));
    g.add(part(box(1.5, 0.22, 0.34), 0xffd23f, 0.035, [0, -0.02, 0.05]));
    [-1, 1].forEach(s => {
      const t = group(part(lathe([[0.02, -0.52], [0.13, -0.3], [0.62, 0.02], [0.66, 0.14], [0.5, 0.24], [0.14, 0.28], [0.12, 0.48], [0.02, 0.5]]), 0xff6b4a, 0.04),
        part(cyl(0.665, 0.665, 0.07), 0xfff4d6, 0, [0, 0.12, 0]));
      for (let i = 0; i < 6; i++) t.add(part(box(0.1, 0.1, 0.2), 0x19b5b0, 0, [Math.cos(i * 1.047) * 0.6, 0.12, Math.sin(i * 1.047) * 0.6], [0, -i * 1.047, 0]));
      t.position.set(s * 1.05, 0.02, 0.05); g.add(t); spin.push(t);
    });
    barrel = group(part(cyl(0.27, 0.33, 1.2), 0xfff4d6, 0.04, [0, 0, -0.95], [Math.PI / 2, 0, 0]),
      part(new THREE.TorusGeometry(0.31, 0.085, 12, 24), 0xff6b4a, 0.035, [0, 0, -1.52]));
    pl = plunger(0xff6b4a); hop = hopper(0x19b5b0, 8); hop.position.set(0, 0.52, 0.1);
  } else if (id === 'cracker') { // 鞭炮号：炮管外面挂一圈红鞭炮
    g.add(part(box(1.0, 0.86, 1.15), 0xe5322d, 0.045));
    g.add(part(box(1.08, 0.16, 1.22), 0xffc928, 0.03, [0, 0.3, 0]));
    g.add(part(box(1.08, 0.16, 1.22), 0xffc928, 0.03, [0, -0.3, 0]));
    [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) {
      const c = group(part(cyl(0.13, 0.13, 0.5, 14), 0xe5322d, 0.03), part(cyl(0.136, 0.136, 0.09, 14), 0xffc928, 0, [0, 0.16, 0]));
      c.position.set(s * (0.72 + (i % 2) * 0.1), 0.34 - i * 0.24, 0.2 - (i % 2) * 0.24); c.rotation.z = s * 0.95; g.add(c);
    } });
    barrel = new THREE.Group();
    for (let i = 0; i < 6; i++) barrel.add(part(cyl(0.12, 0.12, 1.2, 14), i % 2 ? 0xffc928 : 0xd8261f, 0.03, [Math.cos(i * 1.047) * 0.24, Math.sin(i * 1.047) * 0.24, -1.0], [Math.PI / 2, 0, 0]));
    barrel.add(part(cyl(0.42, 0.42, 0.16), 0x2f3557, 0.03, [0, 0, -1.25], [Math.PI / 2, 0, 0])); spin.push(barrel); barrel.userData.axis = 'z';
    pl = plunger(0xffc928); hop = hopper(0xffc928, 8); hop.position.set(0, 0.42, 0.15);
  } else if (id === 'weight') { // 秤砣号：铁秤砣机身，铜秤杆炮管
    g.add(part(lathe([[0.02, -0.62], [0.72, -0.62], [0.8, -0.48], [0.56, 0.34], [0.42, 0.5], [0.02, 0.52]], 6), 0x4b5678, 0.05));
    g.add(part(new THREE.TorusGeometry(0.8, 0.07, 10, 6), 0xf0a43a, 0.03, [0, -0.46, 0], [Math.PI / 2, 0, Math.PI / 6]));
    [-1, 1].forEach(s => g.add(part(new THREE.TorusGeometry(0.26, 0.08, 10, 24), 0xf0a43a, 0.035, [s * 0.86, 0.08, 0], [0, Math.PI / 2, 0])));
    barrel = group(part(cyl(0.36, 0.42, 1.25), 0xf0a43a, 0.045, [0, 0, -0.98], [Math.PI / 2, 0, 0]),
      part(cyl(0.47, 0.47, 0.26), 0x4b5678, 0.04, [0, 0, -1.55], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 4; i++) barrel.add(part(new THREE.TorusGeometry(0.4, 0.025, 6, 24), 0x7a430b, 0, [0, 0, -0.62 - i * 0.2]));
    pl = plunger(0x4b5678); hop = hopper(0xf0a43a, 5); hop.position.set(0, 0.5, 0.1);
  } else if (id === 'squirt') { // 水枪号（阿橹）
    g.add(part(box(0.9, 0.7, 1.2), 0x35a0d8, 0.045), part(cyl(0.46, 0.46, 1.0, 20), toon(0x9be8ff, { transparent: true, opacity: 0.75 }), 0, [0, 0.1, 0.35], [Math.PI / 2, 0, 0]), part(cyl(0.49, 0.49, 0.14, 20), 0xffd23f, 0.03, [0, 0.1, 0.9], [Math.PI / 2, 0, 0]));
    [-1, 1].forEach(s => { const o = group(part(cyl(0.07, 0.07, 1.5, 10), 0xb27a33, 0.03), part(box(0.34, 0.6, 0.09), 0xe2b567, 0.035, [0, -0.9, 0])); o.position.set(s * 0.8, 0, 0.1); o.rotation.set(0.4, 0, s * 0.7); g.add(o); });
    barrel = group(part(cyl(0.2, 0.34, 1.2), 0xffd23f, 0.04, [0, 0, -0.95], [Math.PI / 2, 0, 0]), part(cyl(0.3, 0.3, 0.2), 0xe5322d, 0.035, [0, 0, -1.5], [Math.PI / 2, 0, 0])); pl = plunger(0xe5322d); hop = hopper(0x3aa66a, 6); hop.position.set(0, 0.45, 0.1);
  } else if (id === 'sled') { // 冰车号（冬葵）
    g.add(part(box(1.3, 0.3, 1.4), 0xb27a33, 0.045, [0, 0.05, 0]), part(ball(0.5, 20), 0xffffff, 0.045, [0, 0.32, 0.05]));
    [-1, 1].forEach(s => g.add(part(box(0.12, 0.34, 2.0), 0xd9e6f5, 0.035, [s * 0.62, -0.3, 0]), part(new THREE.TorusGeometry(0.28, 0.07, 8, 16, Math.PI), 0xd9e6f5, 0.03, [s * 0.62, -0.18, -1.0], [0, Math.PI / 2, 1.57])));
    barrel = group(part(cyl(0.26, 0.34, 1.2), 0xf0567a, 0.04, [0, 0.1, -0.95], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.32, 0.1, 10, 22), 0xffffff, 0.035, [0, 0.1, -1.5])); pl = plunger(0xf0567a); hop = hopper(0x9bdcff, 6); hop.position.set(0, 0.7, 0.1);
  } else if (id === 'windmill') { // 风车号（转转）
    g.add(part(cyl(0.55, 0.65, 0.9, 20), 0xff8a2a, 0.045));
    const w = new THREE.Group(); for (let i = 0; i < 6; i++) { const f = part(new THREE.ConeGeometry(0.34, 0.95, 3), [0xe5322d, 0xffd23f, 0x35c76f, 0x23b7ff, 0xff7fa8, 0x8f6bff][i], 0.03, [Math.cos(i * 1.047) * 0.72, Math.sin(i * 1.047) * 0.72, 0], [0, 0, i * 1.047 - 1.571]); f.scale.z = 0.25; w.add(f); }
    w.position.set(0, 0.1, -0.68); w.userData.axis = 'z'; g.add(w); spin.push(w);
    barrel = group(part(cyl(0.24, 0.28, 1.1), 0xfff4d6, 0.04, [0, 0.1, -1.1], [Math.PI / 2, 0, 0])); pl = plunger(0x23b7ff); hop = hopper(0x2ab7d6, 6); hop.position.set(0, 0.5, 0.15);
  } else if (id === 'kite') { // 纸鸢号（鸢婆婆）
    g.add(part(ball(0.55, 22), 0x8fe0d6, 0.045)); const k = part(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 4), 0xff7fa8, 0.04, [0, 0.35, 0.35], [1.1, Math.PI / 4, 0]); g.add(k);
    [-1, 1].forEach(s => { const d = part(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 3), 0xffd23f, 0.035, [s * 1.0, 0.15, 0.2], [1.3, 0, s * 0.35]); g.add(d); }); for (let i = 0; i < 4; i++) g.add(part(box(0.3, 0.12, 0.05), i % 2 ? 0xe5322d : 0x7a5bb5, 0.02, [Math.sin(i) * 0.12, -0.1 - i * 0.06, 0.9 + i * 0.26]));
    barrel = group(part(cyl(0.22, 0.3, 1.25), 0x7a5bb5, 0.04, [0, 0, -0.95], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.28, 0.07, 10, 20), 0xffd23f, 0.03, [0, 0, -1.55])); pl = plunger(0xffd23f); hop = hopper(0x7a5bb5, 6); hop.position.set(0, 0.62, 0.1);
  } else { // 算盘号（贺九珠）
    const wood = 0x7b3f20;
    g.add(part(box(0.9, 0.8, 1.0), 0x4a2a78, 0.045));
    const fr = group(part(box(2.6, 0.14, 0.18), wood, 0.035, [0, 0.55, 0]), part(box(2.6, 0.14, 0.18), wood, 0.035, [0, -0.55, 0]), part(box(2.6, 0.09, 0.14), wood, 0.03, [0, 0.2, 0]),
      part(box(0.14, 1.24, 0.18), wood, 0.035, [-1.3, 0, 0]), part(box(0.14, 1.24, 0.18), wood, 0.035, [1.3, 0, 0]));
    [-1.02, -0.72, 0.72, 1.02].forEach((x, i) => {
      fr.add(part(cyl(0.025, 0.025, 1.1, 6), 0xf6c945, 0, [x, 0, 0]));
      [0.38, 0.0, -0.18, -0.36].forEach((y, k) => fr.add(part(lathe([[0.03, -0.08], [0.15, 0], [0.03, 0.08]], 14), i % 2 ? 0xb06cf0 : 0xf6c945, 0.02, [x, y - (k && (i + k) % 2 ? 0.05 : 0), 0])));
    });
    fr.position.z = -0.1; g.add(fr);
    barrel = group(part(cyl(0.26, 0.32, 1.2), 0xf6c945, 0.04, [0, 0, -0.95], [Math.PI / 2, 0, 0]), part(cyl(0.38, 0.3, 0.2), 0x4a2a78, 0.035, [0, 0, -1.5], [Math.PI / 2, 0, 0]));
    pl = plunger(0xb06cf0); hop = hopper(0x4a2a78, 8); hop.position.set(0, 0.42, 0.1);
  }
  g.add(barrel, pl, hop);
  g.userData = { barrel, plunger: pl, hopper: hop, spin, muzzle: 1.7 };
  return g;
}
// 装上零件后外形也会变
function dressMachine(m, sel) {
  const u = m.userData; u.extra && m.remove(u.extra); u.extra2 && u.barrel.remove(u.extra2);
  const e = u.extra = new THREE.Group(), b = u.extra2 = new THREE.Group(); m.add(e); u.barrel.add(b);
  u.barrel.scale.set(1, 1, sel.barrel === 'long' ? 1.35 : 1); u.muzzle = sel.barrel === 'long' ? 2.2 : 1.7;
  if (sel.barrel === 'twin') [-1, 1].forEach(s => b.add(part(cyl(0.15, 0.17, 1.0, 16), 0xe8ecf7, 0.03, [s * 0.5, -0.12, -1.05], [Math.PI / 2, 0, 0])));
  if (sel.acc === 'scope') e.add(part(cyl(0.13, 0.16, 0.62, 16), 0x2f3557, 0.03, [-0.42, 0.62, -0.35], [Math.PI / 2, 0, 0]), part(cyl(0.1, 0.1, 0.03, 16), 0x7fe3ff, 0, [-0.42, 0.62, -0.02], [Math.PI / 2, 0, 0]));
  if (sel.acc === 'tripod') [-1, 1].forEach(s => e.add(part(cyl(0.07, 0.1, 1.0, 10), 0xe8ecf7, 0.03, [s * 0.62, -0.78, 0.2], [0.2, 0, s * 0.55])));
  u.plunger.userData.coil.material = toon(sel.spring === 'hard' ? 0xe5322d : sel.spring === 'soft' ? 0x5fd18a : 0xf6c945);
}

/* ---------- 人物：小满（主角）、贺九珠（对手） ---------- */
const LOOKS = {
  man: { shirt: 0xffd23f, scarf: 0xe5322d, hair: 0x3a2418, acc: ['buns', 'goggles'] },
  gong: { shirt: 0x3f7f8c, scarf: 0xf3dfb4, hair: 0xf2f2f2, acc: ['beard', 'headband'], old: true },
  lu: { shirt: 0x3aa66a, scarf: 0xffffff, hair: 0x2b1a12, acc: ['bamboohat'], skin: 0xeab98a },
  kui: { shirt: 0xf0567a, scarf: 0xffffff, hair: 0x6b3a22, acc: ['furhat', 'braids'] },
  zhuan: { shirt: 0xff8a2a, scarf: 0x2ab7d6, hair: 0x1f2a5a, acc: ['tuft', 'pinwheel'] },
  yuan: { shirt: 0x7a5bb5, scarf: 0x8fe0d6, hair: 0xe9e6f5, acc: ['topbun', 'glasses'], old: true },
  he: { shirt: 0x4a2a78, scarf: 0xf6c945, hair: 0x23233f, acc: ['tophat', 'stache'], angry: true }
};
function figure(id) {
  const o = LOOKS[id], g = new THREE.Group(), skin = o.skin || 0xffd9b8, has = a => o.acc.includes(a), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), ink = new THREE.MeshBasicMaterial({ color: INK });
  g.add(part(lathe([[0.02, 0], [0.62, 0], [0.56, 0.5], [0.4, 1.1], [0.2, 1.25], [0.02, 1.27]]), o.shirt, 0.045));
  g.add(part(new THREE.TorusGeometry(0.3, 0.11, 10, 20), o.scarf, 0.035, [0, 1.22, 0], [Math.PI / 2, 0, 0]));
  const head = new THREE.Group(), brows = [], mouths = {}; head.position.y = 1.95; g.add(head);
  head.add(part(ball(0.68, 28), skin, 0.045));
  [-1, 1].forEach(s => {
    const eye = new THREE.Mesh(ball(0.13, 16), ink); eye.scale.set(0.8, o.old ? 0.9 : 1.35, 0.4); eye.position.set(s * 0.25, 0, 0.63); head.add(eye);
    const gl = new THREE.Mesh(ball(0.045, 10), white); gl.position.set(s * 0.25 + 0.03, 0.08, 0.7); head.add(gl);
    const b = part(box(0.24, 0.05, 0.05), o.hair, 0, [s * 0.26, 0.25, 0.63]); b.userData.s = s; brows.push(b); head.add(b);
    g.add(part(cyl(0.12, 0.14, 0.75, 12), o.shirt, 0.035, [s * 0.5, 0.82, 0.32], [-1.1, 0, s * 0.2]), part(ball(0.15, 14), skin, 0.03, [s * 0.44, 0.98, 0.7]));
    head.add(part(ball(0.09, 10), 0xff9f8c, 0, [s * 0.43, -0.16, 0.5]));
  });
  const arc = up => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 14, Math.PI), ink); m.rotation.z = up ? Math.PI : 0; return m; };
  mouths.smile = arc(true); mouths.sad = arc(false); mouths.open = new THREE.Mesh(ball(0.1, 14), new THREE.MeshBasicMaterial({ color: 0xb8322e })); mouths.open.scale.set(1, 1.2, 0.4);
  Object.values(mouths).forEach(m => { m.position.set(0, -0.24, 0.65); m.visible = false; head.add(m); }); mouths.sad.position.y = -0.31;
  if (!has('tophat')) head.add(part(new THREE.SphereGeometry(0.75, 28, 16, 0, 6.3, 0, 1.55), o.hair, 0.045, [0, 0.06, -0.06], [-0.35, 0, 0]));
  if (has('buns')) [-1, 1].forEach(s => head.add(part(ball(0.27, 18), o.hair, 0.04, [s * 0.55, 0.66, -0.1])));
  if (has('goggles')) { head.add(part(new THREE.TorusGeometry(0.7, 0.06, 8, 30), 0x2f3557, 0.02, [0, 0.36, 0], [1.35, 0, 0])); [-1, 1].forEach(s => head.add(part(cyl(0.2, 0.2, 0.12, 18), 0x7fe3ff, 0.045, [s * 0.23, 0.5, 0.56], [1.2, 0, 0]))); }
  if (has('headband')) head.add(part(new THREE.TorusGeometry(0.71, 0.08, 8, 30), 0xe5322d, 0.03, [0, 0.36, 0], [1.4, 0, 0]));
  if (has('beard')) head.add(part(new THREE.ConeGeometry(0.33, 0.62, 16), o.hair, 0.035, [0, -0.62, 0.42], [Math.PI - 0.25, 0, 0]), ...[-1, 1].map(s => part(ball(0.15, 12), o.hair, 0.025, [s * 0.14, -0.2, 0.66])));
  if (has('bamboohat')) head.add(part(new THREE.ConeGeometry(1.25, 0.72, 28), 0xe8c36a, 0.05, [0, 0.72, -0.05], [-0.12, 0, 0]), part(new THREE.TorusGeometry(0.8, 0.03, 6, 28), 0xb07a2a, 0, [0, 0.7, -0.05], [1.45, 0, 0]));
  if (has('furhat')) { head.add(part(new THREE.TorusGeometry(0.64, 0.2, 12, 28), 0xffffff, 0.04, [0, 0.42, -0.04], [1.38, 0, 0]), part(new THREE.SphereGeometry(0.66, 22, 12, 0, 6.3, 0, 1.5), 0x3b9fd8, 0.04, [0, 0.5, -0.06], [-0.18, 0, 0]), part(ball(0.2, 14), 0xffffff, 0.035, [0, 1.2, -0.16])); }
  if (has('braids')) [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) head.add(part(ball(0.17 - i * 0.02, 12), o.hair, 0.03, [s * 0.66, -0.25 - i * 0.26, 0.12])); head.add(part(ball(0.09, 10), 0xffd23f, 0.02, [s * 0.66, -0.98, 0.12])); });
  if (has('tuft')) [-0.3, 0, 0.3].forEach((a, i) => head.add(part(new THREE.ConeGeometry(0.17, 0.6, 10), o.hair, 0.035, [Math.sin(a) * 0.55, 0.92 - Math.abs(a) * 0.3, 0.05], [0, 0, -a * 1.5])));
  if (has('pinwheel')) { const w = new THREE.Group(); [0xe5322d, 0xffd23f, 0x35c76f, 0x23b7ff].forEach((c, i) => { const f = part(new THREE.ConeGeometry(0.15, 0.36, 3), c, 0.02, [Math.cos(i * 1.571) * 0.2, Math.sin(i * 1.571) * 0.2, 0], [0, 0, i * 1.571 - 1.571]); f.scale.z = 0.3; w.add(f); }); w.position.set(0.58, 0.72, 0.3); head.add(w); g.userData.wheel = w; }
  if (has('topbun')) head.add(part(ball(0.33, 18), o.hair, 0.04, [0, 0.88, -0.12]), part(cyl(0.03, 0.03, 0.95, 8), 0xe5322d, 0.02, [0, 0.9, -0.1], [0, 0, 1.2]));
  if (has('glasses')) [-1, 1].forEach(s => head.add(part(new THREE.TorusGeometry(0.21, 0.03, 8, 24), 0x2f3557, 0, [s * 0.25, 0, 0.72])));
  if (has('tophat')) head.add(part(new THREE.SphereGeometry(0.73, 24, 12, 0, 6.3, 0, 1.5), o.hair, 0.04, [0, 0.03, -0.08], [-0.4, 0, 0]), part(cyl(0.86, 0.86, 0.09), 0x4a2a78, 0.04, [0, 0.48, -0.04], [-0.14, 0, 0]), part(cyl(0.52, 0.48, 0.75), 0x4a2a78, 0.04, [0, 0.88, -0.1], [-0.14, 0, 0]), part(cyl(0.505, 0.5, 0.15), 0xf6c945, 0.02, [0, 0.62, -0.06], [-0.14, 0, 0]));
  if (has('stache')) [-1, 1].forEach(s => head.add(part(new THREE.ConeGeometry(0.06, 0.36, 8), o.hair, 0, [s * 0.18, -0.16, 0.68], [0, 0, s * 1.8])));
  g.userData = { ...g.userData, head, brows, mouths, id }; mood(g, o.angry ? 'angry' : 'smile'); return g;
}
function mood(f, m) { // smile 高兴 / angry 生气 / sad 难过 / wow 惊讶
  const u = f.userData, a = { smile: -0.15, angry: 0.42, sad: -0.45, wow: -0.2 }[m] ?? -0.15;
  u.brows.forEach(b => { b.rotation.z = b.userData.s * a; b.position.y = m === 'wow' ? 0.33 : 0.25; }); u.rest = m === 'smile' ? 'smile' : m === 'wow' ? 'open' : 'sad';
  for (const k in u.mouths) u.mouths[k].visible = k === u.rest;
}

/* ---------- 热气球 ---------- */
function envelope(r, cols, n = 12) {
  const g = new THREE.Group(), prof = [[0.16, -1.25], [0.32, -1.02], [0.66, -0.6], [0.92, -0.15], [1, 0.25], [0.9, 0.64], [0.62, 0.94], [0.28, 1.09], [0.01, 1.12]];
  const curve = new THREE.SplineCurve(prof.map(p => new THREE.Vector2(p[0] * r, p[1] * r))).getPoints(22);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.LatheGeometry(curve, 3, i / n * Math.PI * 2, Math.PI * 2 / n), toon(cols[i % cols.length])); g.add(m);
  }
  g.add(new THREE.Mesh(new THREE.LatheGeometry(curve, 36), inkMat(+(r * 0.016).toFixed(3)))); return g;
}
const wicker = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#d9963f'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
    g.fillStyle = (x + y) % 2 ? '#c07a2a' : '#edb45e'; g.beginPath(); g.roundRect(x * 16 + 1, y * 16 + 2, 14, 12, 5); g.fill();
  }
});
wicker.wrapS = wicker.wrapT = THREE.RepeatWrapping; wicker.repeat.set(3, 1);
function balloon(cols, r = 6) {
  const g = new THREE.Group(), env = envelope(r, cols); env.position.y = 4 + r * 1.25; g.add(env);
  const bm = new THREE.MeshToonMaterial({ map: wicker, gradientMap: ramp });
  g.add(part(cyl(1.75, 1.5, 1.5, 28), bm, 0.06, [0, -0.95, 0]), part(new THREE.TorusGeometry(1.76, 0.15, 12, 36), 0x9c5a1d, 0.045, [0, -0.2, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, p = V3(Math.cos(a) * 1.7, -0.2, Math.sin(a) * 1.7), q = V3(Math.cos(a) * r * 0.2, 4, Math.sin(a) * r * 0.2);
    const rope = part(cyl(0.045, 0.045, p.distanceTo(q), 6), 0x7a4a1c, 0); rope.position.copy(p).lerp(q, 0.5); rope.quaternion.setFromUnitVectors(V3(0, 1, 0), q.clone().sub(p).normalize()); g.add(rope);
  }
  for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(part(ball(0.24, 12), 0xf3dfb4, 0.035, [Math.cos(a) * 1.8, -1.0, Math.sin(a) * 1.8])); }
  g.userData.env = env; return g;
}

/* ---------- 靶子 ---------- */
function ringTex(kind) {
  return canvasTex(256, 256, (g, w) => {
    const c = w / 2, ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * c, 0, 7); g.fill(); };
    if (kind === 'wood') { ring(1, '#fff6df'); ring(0.94, '#e5322d'); ring(0.68, '#fff6df'); ring(0.42, '#e5322d'); ring(0.2, '#ffd23f'); }
    if (kind === 'iron') { ring(1, '#39435f'); ring(0.92, '#8f9cbd'); ring(0.66, '#5c6888'); ring(0.42, '#c4cee6'); ring(0.2, '#ff7a1a');
      for (let i = 0; i < 8; i++) { g.fillStyle = '#39435f'; g.beginPath(); g.arc(c + Math.cos(i * 0.785) * c * 0.8, c + Math.sin(i * 0.785) * c * 0.8, 7, 0, 7); g.fill(); } }
    if (kind === 'fake') { ring(1, '#2b1a47'); ring(0.92, '#6a3fb0'); g.fillStyle = '#fff'; [[-1, 1], [1, 1]].forEach(([s]) => { g.beginPath(); g.ellipse(c + s * 40, c - 18, 22, 28, 0, 0, 7); g.fill(); });
      g.fillStyle = '#1d2547'; [-1, 1].forEach(s => { g.beginPath(); g.arc(c + s * 34, c - 12, 9, 0, 7); g.fill(); });
      g.strokeStyle = '#1d2547'; g.lineWidth = 9; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(c + s * 66, c - 62); g.lineTo(c + s * 20, c - 42); g.stroke(); });
      g.fillStyle = '#ff5d7a'; g.beginPath(); g.ellipse(c, c + 48, 34, 26, 0, 0, 7); g.fill(); g.fillRect(c - 16, c + 52, 32, 40); g.beginPath(); g.arc(c, c + 92, 16, 0, 7); g.fill(); }
  });
}
const faceMats = {};
function buildTarget(kind, r) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const bcol = { wood: 0xffb52e, swing: 0x35c0e8, iron: 0x8f9cbd, bell: 0xffe14a, fake: 0x6a3fb0, gift: 0xff7fa8 }[kind];
  const bl = part(lathe([[0.05, -1.0], [0.45, -0.6], [0.86, 0], [0.78, 0.55], [0.4, 0.92], [0.01, 1]], 20), bcol, 0.05, [0, r + 2.1, 0]); g.add(bl);
  g.add(part(cyl(0.03, 0.03, 1.3, 6), INK, 0, [0, r + 0.55, 0]));
  if (kind === 'bell') {
    body.add(part(lathe([[0.02, -0.7 * r], [0.9 * r, -0.86 * r], [r, -0.8 * r], [0.68 * r, -0.4 * r], [0.55 * r, 0.3 * r], [0.3 * r, r * 0.9], [0.02, r]]), 0xffc928, 0.05), part(ball(r * 0.24, 14), 0xe5322d, 0.03, [0, -r * 0.9, 0]));
  } else if (kind === 'gift') { // 弹珠罐
    body.add(part(cyl(r * 0.8, r * 0.8, r * 1.5), toon(0xbdf0ff, { transparent: true, opacity: 0.55 }), 0, [0, 0, 0]), part(cyl(r * 0.88, r * 0.88, r * 0.34), 0xff5d8a, 0.05, [0, r * 0.9, 0]));
    MARBLES.slice(0, 7).forEach((m, i) => { const b = new THREE.Mesh(ball(r * 0.27, 14), marbleMat(m.id)); b.position.set(Math.cos(i * 2.1) * r * 0.42, -r * 0.45 + (i > 3 ? r * 0.45 : 0), Math.sin(i * 2.1) * r * 0.42); body.add(b); });
  } else {
    const k = kind === 'swing' ? 'wood' : kind, f = faceMats[k] ||= new THREE.MeshToonMaterial({ map: ringTex(k), gradientMap: ramp });
    const d = part(cyl(r, r, 0.26, 36), kind === 'iron' ? 0x39435f : kind === 'fake' ? 0x2b1a47 : 0xb7792f, 0.07, null, [Math.PI / 2, 0, 0]);
    const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 40), f); face.position.z = 0.14; body.add(d, face);
  }
  g.userData = { body, bl }; return g;
}
function buildBanner(text) {
  const g = new THREE.Group();
  [-1, 1].forEach(s => { const e = envelope(3.2, [0xe5322d, 0xfff4d6], 10); e.position.set(s * 21, 13, 0); g.add(e, part(cyl(0.08, 0.08, 9, 6), 0x7a4a1c, 0, [s * 21, 5, 0])); });
  const t = canvasTex(1024, 160, (c, w, h) => { c.fillStyle = '#e5322d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12);
    c.fillStyle = '#fff'; c.font = '100px "ZCOOL KuaiLe","PingFang SC","Microsoft YaHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 6); });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(42, 6.4, 24, 1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  const p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 2.4 * (1 - (p.getX(i) / 21) ** 2)); b.position.y = 13; g.add(b);
  return g;
}

/* ---------- 天空、云海、峰林 ---------- */
function skyDome() {
  const c = x => ({ value: new THREE.Color(x).convertLinearToSRGB() });
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { lo: c('#fff0bd'), mi: c('#7adcf3'), hi: c('#1a80db'), un: c('#ccf0f5'), sc: c('#fffad9'), sp: { value: V3(-0.55, 0.42, -1).normalize() }, sr: { value: 0.09 }, st: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 lo,mi,hi,un,sc,sp;uniform float sr,st;float H(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.5);}
      void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(lo,mi,smoothstep(-.04,.2,h));c=mix(c,hi,smoothstep(.15,.75,h));c=mix(un,c,smoothstep(-.18,.0,h));
      if(st>0.&&h>0.){vec2 g=vec2(atan(d.x,d.z)*28.,h*46.);vec2 f=fract(g)-.5;float k=H(floor(g));c+=st*step(.86,k)*(1.-smoothstep(.04,.13,length(f)))*vec3(1.,.95,.75);}
      float s=distance(d,sp);c=mix(sc,c,smoothstep(sr-.005,sr,s));c+=sc*.18*(1.-smoothstep(sr,.6,s));gl_FragColor=vec4(c,1.);}` });
  return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), m);
}
function cloudTex(seed) {
  return canvasTex(512, 256, (g, w, h) => {
    let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, bl = [];
    for (let i = 0; i < 11; i++) { const t = i / 10, r = 26 + Math.sin(t * Math.PI) * 52 * (0.65 + R() * 0.5); bl.push([50 + t * (w - 100), h - 62 - r * 0.55, r]); }
    const lay = (dx, dy, k, c) => { g.fillStyle = c; g.beginPath(); bl.forEach(([x, y, r]) => { g.moveTo(x + dx + r * k, y + dy); g.arc(x + dx, y + dy, r * k, 0, 7); }); g.fill(); g.beginPath(); g.roundRect(34 + dx, h - 92 + dy, w - 68, 44 * k, 22); g.fill(); };
    lay(0, 0, 1, '#b9dcf0'); lay(-6, -10, 0.94, '#ffffff'); 
    g.globalCompositeOperation = 'source-atop'; lay(10, 34, 0.7, '#e3f2fa'); 
  });
}
function karst(seed, cols = [0x3fa98c, 0x57b98a, 0x2e8b57]) {
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, h = 24 + R() * 26, r = 7 + R() * 6;
  const g = lathe([[r * 1.25, -16], [r, 0], [r * 0.92, h * 0.4], [r * 0.8, h * 0.7], [r * 0.55, h * 0.92], [r * 0.2, h], [0.01, h * 1.01]], 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getY(i) * 0.5 + seed) * 0.08; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); const m = part(g, cols[seed % 2], 0.22);
  for (let i = 0; i < 5; i++) { const a = R() * 6.3, y = h * (0.72 + R() * 0.26), q = r * (0.62 - (y / h - 0.72) * 1.7); m.add(part(ball(2.1 + R() * 1.4, 10), cols[2], 0.16, [Math.cos(a) * q, y, Math.sin(a) * q])); }
  return m;
}

/* ---------- 推珠战斗盘 ---------- */
const BOARDS = {
  sky: { a: '#f7dfae', b: '#efcf93', foe: '#c7a2f2', me: '#8fe0d6', line: '#e5322d', mid: '#d98b3a', body: 0xb7692a, rail: 0xe5322d, cap: 0xffd23f, air: true },
  raft: { a: '#e2b567', b: '#cf9c4c', foe: '#9ad0a0', me: '#8fe0d6', line: '#e5322d', mid: '#8a5a20', body: 0x8a5a20, rail: 0x7fb54a, cap: 0xb9d96a, logs: true },
  ice: { a: '#dff4ff', b: '#cbeafc', foe: '#ffc9d6', me: '#8fe0d6', line: '#ffffff', mid: '#8cc7ea', body: 0x8cc7ea, rail: 0xffffff, cap: 0xe6f6ff },
  tower: { a: '#6d4a8f', b: '#5f3f80', foe: '#f0c04a', me: '#35b5ae', line: '#ff5d4a', mid: '#f6c945', body: 0x3b2458, rail: 0xf6c945, cap: 0x8a5cc0 }
};
function buildBoard(hw, hl, line, theme = 'sky') {
  const g = new THREE.Group(), B = BOARDS[theme], logs = B.logs;
  const t = canvasTex(512, 1024, (c, w, h) => {
    c.fillStyle = B.a; c.fillRect(0, 0, w, h); c.fillStyle = B.b;
    if (logs) for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? B.a : B.b; c.fillRect(i * w / 12, 0, w / 12, h); c.fillStyle = '#7a4d1a'; c.fillRect(i * w / 12, 0, 5, h); }
    else if (theme === 'ice') { c.strokeStyle = '#fff'; c.lineWidth = 5; for (let i = 0; i < 15; i++) { c.beginPath(); let x = (i * 173) % w, y = (i * 311) % h; c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += Math.sin(i * 3 + k * 2) * 60, y += 34); c.stroke(); } }
    else for (let i = 0; i < 16; i += 2) c.fillRect(0, i * 64, w, 64);
    const ly = (hl - line) / (2 * hl) * h; c.globalAlpha = logs ? 0.75 : 1;
    c.fillStyle = B.foe; c.fillRect(0, 0, w, ly); c.fillStyle = B.me; c.fillRect(0, h - ly, w, ly); c.globalAlpha = 1;
    c.fillStyle = B.line; for (let x = 0; x < w; x += 64) { c.fillRect(x, ly - 9, 36, 18); c.fillRect(x, h - ly - 9, 36, 18); }
    c.strokeStyle = B.mid; c.lineWidth = 10; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.beginPath(); c.ellipse(w / 2, h / 2, 110, 110 * (h / w) * hw / hl, 0, 0, 7); c.stroke();
  });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, hl * 2), new THREE.MeshToonMaterial({ map: t, gradientMap: ramp })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; g.add(top);
  if (logs) { for (let i = 0; i < 9; i++) g.add(part(cyl(0.68, 0.68, hl * 2 + 1 + (i * 7 % 3) * 0.5, 14), 0xb27a33, 0.07, [(i - 4) * 1.36, -0.72, 0], [Math.PI / 2, 0, 0])); [-8, 8].forEach(z => g.add(part(box(hw * 2 + 1.6, 0.25, 0.5), 0xe8d29a, 0.04, [0, -0.16, z]))); }
  else g.add(part(box(hw * 2 + 0.9, 0.9, hl * 2 + 0.6), B.body, 0.08, [0, -0.47, 0]));
  [-1, 1].forEach(s => {
    if (logs) g.add(part(cyl(0.3, 0.3, hl * 2 + 0.8, 12), B.rail, 0.06, [s * (hw + 0.3), 0.45, 0], [Math.PI / 2, 0, 0]), ...[-10, -5, 0, 5, 10].map(z => part(cyl(0.34, 0.34, 0.3, 12), 0x5d8f33, 0, [s * (hw + 0.3), 0.45, z], [Math.PI / 2, 0, 0])));
    else g.add(part(box(0.5, 1.0, hl * 2 + 0.6), B.rail, 0.07, [s * (hw + 0.28), 0.35, 0]), part(box(0.56, 0.16, hl * 2 + 0.6), B.cap, 0, [s * (hw + 0.28), 0.82, 0]));
    if (B.air) [-1, 1].forEach(k => { const e = envelope(2.1, [0xffd23f, 0xe5322d], 10); e.position.set(s * (hw + 3.2), 5.2, k * (hl - 3)); g.add(e, part(cyl(0.05, 0.05, 4.2, 6), 0x7a4a1c, 0, [s * (hw + 1.8), 1.5, k * (hl - 3)], [0, 0, -s * 0.75])); });
  });
  return g;
}
