// 云上弹珠 · 玩法。想调手感，先改这一段。
const TUNE = {
  rallyTime: 60, stallTime: 60, pinTime: 60, pushTime: 50, roundTime: 35, scroll: 9, gravity: 6,
  ballMass: 85, ballDamp: 0.95, bounce: 0.5, line: 11, halfW: 5.5, halfL: 13,
  perfect: 0.22 // 拉满后多少秒内松手算“满弦”
};
const MACH = {
  top: { name: '陀螺号', type: '变化球', charge: 0.55, speed: 60, mass: 1, r: 0.3, curve: 26, mag: 8, ult: '旋风阵', color: '#12a7a3', d: '两个大陀螺带着弹珠转，弧线最大。按 A / D 让弹珠拐弯。', s: [60, 50, 100] },
  cracker: { name: '鞭炮号', type: '连射', auto: 0.125, charge: 0.55, speed: 52, mass: 0.19, r: 0.2, curve: 7, mag: 30, ult: '满堂红', color: '#e5322d', d: '按住不放就一直响。单颗很轻，靠数量压人。', s: [100, 25, 30] },
  weight: { name: '秤砣号', type: '重击', charge: 0.85, speed: 49, mass: 2.2, r: 0.44, curve: 9, mag: 5, ult: '千斤坠', color: '#4b5678', d: '拉得慢，打得重。铁靶一发就碎，推铁珠最狠。', s: [30, 100, 35] }
};
const FOE = { mass: 1, r: 0.3, speed: 55 };
const LV = [
  { name: '轻松', every: 2.5, hit: 0.5, push: 1.4, err: 0.95 },
  { name: '普通', every: 1.75, hit: 0.65, push: 1.0, err: 0.7 },
  { name: '高手', every: 1.2, hit: 0.8, push: 0.7, err: 0.45 }
];
const PARTS = {
  barrel: ['炮筒', { std: ['标准', '不快不慢。'], long: ['长炮筒', '弹珠快两成，拉弹簧慢一点。'], twin: ['双联', '一次出两颗，每颗轻一些。'] }],
  spring: ['弹簧', { std: ['标准', '不软不硬。'], soft: ['软弹簧', '拉得快三成，弹珠稍慢。'], hard: ['硬弹簧', '弹珠重三成半，拉得慢两成。'] }],
  acc: ['配件', { none: ['不装', '准星只显示前半段弹道。'], scope: ['瞄准器', '显示整条弹道，风和旋转都算进去。'], tripod: ['稳定架', '吊篮晃动减少七成。'] }]
};
const PRIZES = [['barrel', 'long'], ['spring', 'soft'], ['acc', 'tripod'], ['spring', 'hard'], ['barrel', 'twin']];
const SCORE = { wood: [10, 6, 3], swing: [16, 10, 6], iron: [24, 24, 24], bell: [30, 30, 30], fake: [-12, -12, -12], gift: [8, 8, 8] };

const B0 = -15.5; // 战斗盘中心 z
const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let seed = (Date.now() % 1e6) + 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);

/* ---------- 存档（在这台电脑的浏览器里；换设备用存档码） ---------- */
const KEY = 'yunshang-danzhu-1';
const save = { own: ['barrel:std', 'spring:std', 'acc:none', 'acc:scope'], jar: ['cat'], sel: { m: 'top', barrel: 'std', spring: 'std', acc: 'scope', skin: 'cat', lv: 0, ally: '' }, best: 0, wins: 0, mute: false, stage: 0, won: [], seen: [], fail: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { Object.assign(save, s, { sel: { ...save.sel, ...s.sel } }); } } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

/* ---------- 声音：全部现场合成 ---------- */
const snd = (() => {
  let ac, out, nb, next = 0, step = 0;
  const init = () => {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.connect(ac.destination);
      nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    ac.resume?.().catch?.(() => {}); out.gain.value = save.mute ? 0 : 0.5;
  };
  const tone = (f, t, v, type = 'sine', to, at = 0) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + t);
    g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); o.connect(g); g.connect(out); o.start(n); o.stop(n + t); };
  const noise = (t, v, f, at = 0) => { if (!ac) return; const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(), n = ac.currentTime + at; s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); s.connect(b); b.connect(g); g.connect(out); s.start(n, Math.random() * 0.4, t); };
  const P = [392, 440, 523, 587, 659, 784, 880, 1047], L = [0, 2, 3, 2, 4, -1, 3, 2, 4, 5, 4, 3, 2, -1, 1, -1, 0, 2, 3, 4, 5, -1, 6, 5, 4, 3, 2, 1, 2, -1, -1, -1], B = [131, 131, 175, 196, 131, 220, 175, 196];
  return {
    init, get on() { return !!ac; },
    fire: p => { tone(260 + p * 160, 0.13, 0.32, 'triangle', 90); noise(0.06, 0.4, 1900); }, tick: p => tone(300 + p * 500, 0.03, 0.06, 'square'), full: () => tone(1320, 0.12, 0.14, 'triangle'),
    glass: (v = 1) => { tone(2300 + Math.random() * 700, 0.13, 0.17 * v); tone(3900, 0.06, 0.09 * v); }, wood: () => { tone(520, 0.12, 0.35, 'triangle', 210); noise(0.09, 0.45, 900); }, iron: () => { [410, 1130, 1870].forEach(f => tone(f, 0.5, 0.12)); noise(0.08, 0.3, 3000); },
    bell: () => [1568, 2349, 3136].forEach((f, i) => tone(f, 0.8, 0.13, 'sine', 0, i * 0.05)), bad: () => tone(220, 0.4, 0.22, 'sawtooth', 70), gift: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 0.16, 'triangle', 0, i * 0.07)),
    ult: () => { noise(0.7, 0.6, 500); tone(110, 0.8, 0.35, 'sawtooth', 880); }, thud: v => { tone(120, 0.18, 0.4 * v, 'sine', 50); tone(1500, 0.07, 0.12 * v); }, beep: f => tone(f, 0.18, 0.22, 'square'),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, 0.2, 'triangle', 0, i * 0.12)), lose: () => [440, 392, 330, 262].forEach((f, i) => tone(f, 0.35, 0.18, 'triangle', 0, i * 0.17)),
    music(s, key = 1, soft) { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + 0.05;
      while (next < ac.currentTime + 0.2) { const at = next - ac.currentTime, n = L[step % 32]; if (n >= 0) tone(P[n] * key, soft ? 0.5 : 0.2, soft ? 0.05 : 0.055, soft ? 'triangle' : 'square', 0, at); if (step % 4 === 0) tone(B[(step >> 3) % 8] * key, 0.28, soft ? 0.07 : 0.12, 'triangle', 0, at); if (!soft && step % 4 === 2) noise(0.04, 0.09, 6000, at); if (!soft && step % 8 === 0) tone(110, 0.12, 0.2, 'sine', 45, at); step++; next += s; } }
  };
})();

/* ---------- 场景 ---------- */
const R3 = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
const PR = Math.min(devicePixelRatio || 1, 1.75); R3.setPixelRatio(PR); R3.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcdeef3, 90, 330);
const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 900);
const hemi = new THREE.HemisphereLight(0xffffff, 0x9fc4e8, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1cf, 2.3); sun.position.set(-14, 26, 8); sun.target.position.set(0, 0, -13); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 22, bottom: -22, near: 1, far: 80 }); scene.add(sun, sun.target);
const sky = skyDome(); scene.add(sky);
const clouds = [], hills = [];
const cm = [11, 57, 91].map(s => new THREE.MeshBasicMaterial({ map: cloudTex(s), transparent: true, depthWrite: false }));
for (let i = 0; i < 64; i++) {
  const sea = i < 46, w = sea ? 60 + (i * 37 % 50) : 26 + (i * 13 % 22), c = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), cm[i % 3]);
  c.position.set(((i * 83) % 260) - 130, sea ? -20 - (i % 5) * 2.2 : 26 + (i * 7 % 26), -(i * 53 % 300)); if (!sea && Math.abs(c.position.x) < 34) c.position.x += 50; c.userData.k = sea ? 1 : 0.5; c.userData.sea = sea; clouds.push(c); scene.add(c);
}
for (let i = 0; i < 16; i++) { const h = karst(i * 31 + 5); h.position.set((i % 2 ? 1 : -1) * (46 + (i * 47 % 85)), -22, -i * 20 - 12); hills.push(h); scene.add(h); }

const me = balloon([0xe5322d, 0xffd23f, 0x19b5b0], 6), myKids = [...me.children]; scene.add(me);
const hero = figure('man'); hero.rotation.y = Math.PI; hero.position.set(0, -1.0, 0.35); me.add(hero);
const ped = part(cyl(0.3, 0.5, 0.5), 0x9c5a1d, 0.04, [0, 0.1, -1.5]); me.add(ped);
const stand = c => group(part(cyl(2.1, 2.3, 0.6, 28), c, 0.07, [0, -1.3, 0]), part(cyl(0.34, 0.5, 1.2), 0x9c5a1d, 0.04, [0, -0.4, -1.5]));
const myPlat = stand(0xffd23f); me.add(myPlat);
// 第一人称时的吊篮边框和两根缆绳
const cock = group(part(new THREE.TorusGeometry(1.76, 0.13, 12, 48), 0x9c5a1d, 0.03, [0, 0, 0], [Math.PI / 2, 0, 0]));
cock.children[0].scale.set(2.75, 1.2, 1);
[-1, 1].forEach(k => cock.add(part(cyl(0.07, 0.07, 9, 8), 0x9c5a1d, 0.03, [k * 4.35, 4.3, -0.7], [0, 0, k * 0.1]), part(ball(0.34, 14), 0xf3dfb4, 0.04, [k * 4.6, -0.15, -0.5])));
cock.position.y = -0.1; me.add(cock);
let gun = null, foe = null, foeKids = [], foePlat, rival, foeM, foeId = '', board = null, boards = {}, env = '', envG = null, F = FOES.yuan, S = STAGES[3];
const iceCube = new THREE.Mesh(box(3.6, 3.2, 3.4), new THREE.MeshPhongMaterial({ color: 0xa8e4ff, transparent: true, opacity: 0.5, shininess: 120 })); iceCube.position.set(0, 0.8, -1.4);
function setFoe(id) {
  if (foeId === id) return; foeId = id; F = FOES[id]; if (foe) scene.remove(foe); foe = balloon(F.env, 6); foeKids = [...foe.children]; scene.add(foe);
  rival = figure(id); rival.rotation.y = Math.PI; rival.position.set(0, -1.0, 0.35); foeM = buildMachine(F.m); foeM.position.set(0, 0.75, -1.5); foeM.scale.setScalar(0.85); foePlat = stand(F.env[0]); foe.add(rival, foeM, ped.clone(), foePlat, iceCube); iceCube.visible = false;
  marbleMat('foe').color.set(F.ball); marbleMat('foe').emissive.set(F.ball).multiplyScalar(0.3); foe.position.set(-9, 2, -24);
}
const lin = h => new THREE.Color(h).convertLinearToSRGB();
function setEnv(id) {
  if (env === id) return; env = id; const k = SKY[id], u = sky.material.uniforms; if (envG) envG.visible = false; envG = id === 'sky' ? null : buildEnv(id); if (envG) { envG.visible = true; scene.add(envG); }
  for (const n of ['lo', 'mi', 'hi', 'un', 'sc']) u[n].value.copy(lin(k[n])); u.sr.value = k.sr; u.st.value = k.st; scene.fog.color.set(k.fog); scene.fog.near = k.near; hemi.intensity = k.hemi; sun.intensity = k.sun; sun.color.set(k.sunc); cm.forEach(m => m.color.set(k.cloud));
  clouds.forEach(c => c.visible = !c.userData.sea || k.sea); hills.forEach((h, i) => { h.visible = k.hills; h.position.y = id === 'river' ? -9 : -22; h.position.x = (i % 2 ? 1 : -1) * ((id === 'river' ? 74 : 46) + (i * 47 % 85)); });
}
function setBoard(th) { if (board) board.visible = false; board = th ? boards[th] ||= (() => { const b = buildBoard(TUNE.halfW, TUNE.halfL, TUNE.line, th); b.position.z = B0; scene.add(b); return b; })() : null; }
const lead = part(ball(1.15, 36), marbleMat('iron'), 0.07); lead.castShadow = true; lead.visible = false; scene.add(lead);
lead.add(part(new THREE.TorusGeometry(1.15, 0.07, 8, 40), 0xe5322d, 0));
const beads = [0, 1, 2, 3].map(i => { const m = buildBead(); m.visible = false; scene.add(m); return { m, x: 0, z: i < 2 ? -4.6 : 4.6, v: 0, ph: i * 2.1 }; });
const rods = [-4.6, 4.6].map(z => { const r = part(cyl(0.1, 0.1, 12, 8), 0xf6c945, 0.03, [0, 2.75, 0], [0, 0, Math.PI / 2]); r.position.z = z; r.visible = false; scene.add(r); return r; });
const blocks = [-1, 0, 1].map(i => { const m = part(box(1.5, 1.5, 1.5), toon(0x9fd8f5, { transparent: true, opacity: 0.88 }), 0.07); m.visible = false; scene.add(m); return { m, x: 0, i }; });
const waveM = group(part(cyl(1.5, 1.5, 12.4, 20), toon(0x35b5e0, { transparent: true, opacity: 0.85 }), 0.08, null, [0, 0, Math.PI / 2]), ...[-5.2, -3.7, -2.1, -0.6, 1, 2.6, 4.1, 5.3].map((x, i) => part(ball(0.75 + (i % 3) * 0.16, 14), 0xffffff, 0.06, [x, 1.4 + (i % 2) * 0.2, 0]))); waveM.visible = false; scene.add(waveM);
const kiteM = group(part(new THREE.CylinderGeometry(1.7, 1.7, 0.1, 4), 0xff7fa8, 0.07, null, [1.2, Math.PI / 4, 0]), part(cyl(0.03, 0.03, 5, 5), 0xffffff, 0, [0, -2.7, 0])); kiteM.visible = false; scene.add(kiteM);
const dots = []; for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(ball(0.1, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false })); d.renderOrder = 5; d.visible = false; dots.push(d); scene.add(d); }
// 彩纸与碎片
const NB = 260, bits = new THREE.InstancedMesh(box(0.26, 0.26, 0.06), new THREE.MeshBasicMaterial(), NB), bs = Array.from({ length: NB }, () => ({ p: V3(0, -999, 0), v: V3(), l: 0, a: 0 })); let bi = 0;
bits.frustumCulled = false; scene.add(bits); const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), S1 = V3(), CO = new THREE.Color();
for (let i = 0; i < NB; i++) bits.setColorAt(i, CO.set(0xffffff));
function burst(p, cols, n = 12, sp = 9) {
  for (let i = 0; i < n; i++) { const b = bs[bi], a = Math.random() * 6.28, y = Math.random() * 2 - 0.7; b.p.copy(p); b.v.set(Math.cos(a) * sp * Math.random(), y * sp * 0.7, Math.sin(a) * sp * Math.random() + 3); b.l = 0.7 + Math.random() * 0.5; b.a = a; bits.setColorAt(bi, CO.set(cols[i % cols.length])); bi = (bi + 1) % NB; }
  bits.instanceColor.needsUpdate = true;
}

/* ---------- 状态 ---------- */
// st：menu 车库 / talk 剧情 / count 倒数 / rally 空中打靶 / stall 庙会打靶 / pins 木瓶 / dock 换场 / push 推珠 / gap 回合间 / done / end
const G = { st: 'menu', t: 0, T: 0, shots: [], tgs: [], pins: [], score: [0, 0], rd: [0, 0], rn: 0, gauge: 0, fg: 0, combo: 0, ct: 0, wind: 0, windTo: 0, windAt: 0, charge: 0, full: 0, hold: false, cool: 0, ammo: 8, reload: 0, freeze: 0, shake: 0, kick: 0, sway: V3(), spin: 0, stat: {}, q: [], paused: false, lv: LV[0], foeAt: 0, foeKick: 0, board: false, tx: 0, tz: 0, bx: 0, bz: 0, rockAt: 0, mill: 0, fx: {} };
const mouse = { x: 0, y: 0.1 }, keys = {}; let W = 1, H = 1;
const MUZ = V3(0, 0.75, -1.5), bp = { x: 0, z: 0, vx: 0, vz: 0 };
const PLAY = ['rally', 'stall', 'pins', 'push'], onBoard = () => G.st === 'push' || G.st === 'pins', playing = () => PLAY.includes(G.st);
let spec = {};
function calcSpec() {
  const s = save.sel, m = MACH[s.m]; spec = { ...m, sway: s.acc === 'tripod' ? 0.3 : 1, twin: s.barrel === 'twin', see: s.acc === 'scope' ? 1 : 0.5 };
  if (s.barrel === 'long') { spec.speed *= 1.2; spec.charge *= 1.12; } if (spec.twin) spec.mass *= 0.62;
  if (s.spring === 'soft') { spec.charge *= 0.7; spec.auto && (spec.auto *= 0.85); spec.speed *= 0.9; } if (s.spring === 'hard') { spec.mass *= 1.35; spec.charge *= 1.2; spec.auto && (spec.auto *= 1.15); }
}
function setGun() {
  if (gun) me.remove(gun); gun = buildMachine(save.sel.m); dressMachine(gun, save.sel); gun.position.copy(MUZ); me.add(gun);
  gun.userData.hopper.userData.balls.forEach(b => b.material = marbleMat(save.sel.skin)); calcSpec();
}

/* ---------- 发射 ---------- */
const MG = ball(1, 20), TG = new THREE.ConeGeometry(0.8, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
const pool = [];
function shot(o) {
  let s = pool.pop();
  if (!s) { s = { mesh: new THREE.Mesh(MG), tail: new THREE.Mesh(TG, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false })) }; s.mesh.castShadow = true; s.mesh.add(new THREE.Mesh(MG, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }))); s.mesh.children[0].scale.setScalar(1.14); scene.add(s.mesh, s.tail); }
  Object.assign(s, { spin: 0, home: null, life: 2.4, dead: false, wake: 0, hits: 0, late: 0, gold: false, base: false, ulti: false }, o);
  s.mesh.visible = s.tail.visible = true; s.mesh.scale.setScalar(s.r); s.mesh.material = marbleMat(s.own ? 'foe' : s.big ? 'iron' : save.sel.skin); s.tail.material.color.set(s.own ? F.ball : s.gold ? 0xffe14a : 0xffffff);
  G.shots.push(s); return s;
}
const muzzle = V3(), dirv = V3(), aimP = V3(), ray = new THREE.Raycaster(), tmp = V3(), tmp2 = V3();
function aim() {
  ray.setFromCamera(mouse, cam); const o = ray.ray.origin, d = ray.ray.direction, B = onBoard();
  if (B) { const t = (0.5 - o.y) / Math.min(d.y, -0.02); aimP.copy(o).addScaledVector(d, Math.min(t, 80)); }
  else { let best = G.st === 'stall' ? 52 : 58; for (const g of G.tgs) { if (g.dead) continue; tmp.copy(g.p).sub(o); const k = tmp.dot(d); if (k > 4 && tmp.addScaledVector(d, -k).length() < g.r * 1.15 && k < best) best = k; } aimP.copy(o).addScaledVector(d, best); }
  gun.getWorldPosition(muzzle); dirv.copy(aimP).sub(muzzle);
  if (B) dirv.y = 0; else { const t = dirv.length() / spec.speed; dirv.y += 0.5 * TUNE.gravity * t * t; }
  dirv.normalize(); gun.rotation.set(Math.asin(clamp(dirv.y, -0.7, 0.8)), Math.atan2(-dirv.x, -dirv.z), 0, 'YXZ');
}
function fire(pw, gold) {
  if (G.reload > 0 || G.ammo <= 0) return;
  G.ammo--; G.stat.fired++; const n = spec.twin ? 2 : 1, side = tmp2.set(-dirv.z, 0, dirv.x).normalize(), B = onBoard();
  for (let i = 0; i < n; i++) {
    const v = dirv.clone().multiplyScalar(spec.speed * (0.4 + 0.6 * pw) * (gold ? 1.12 : 1));
    if (spec.auto) { v.x += rr(-1, 1) * 1.1; v.y += B ? 0 : rr(-1, 1) * 1.1; }
    const p = muzzle.clone().addScaledVector(dirv, gun.userData.muzzle).addScaledVector(side, n > 1 ? (i - 0.5) * 0.9 : 0); if (B) p.y = 0.45;
    shot({ own: 0, p, v, r: spec.r, mass: spec.mass * (gold ? 1.15 : 1), spin: G.spin, gold: gold || G.fx.lead > 0, base: i === 0, home: G.fx.lead > 0 ? aimTarget() : null });
  }
  G.kick = 1; G.shake = Math.max(G.shake, spec.mass * 0.05); snd.fire(pw); if (gold) { G.stat.perfect++; if (!spec.auto) say('满弦！'); }
  if (G.ammo <= 0) G.reload = 1.05;
}
const near = () => G.st === 'pins' ? G.pins.filter(p => p.own && !p.dead).sort((a, b) => Math.abs(a.p.x) - Math.abs(b.p.x)) : G.tgs.filter(t => !t.dead && t.kind !== 'fake' && t.p.z < -9).sort((a, b) => b.p.z - a.p.z);
function aimTarget() { // 离准星最近的目标
  if (G.st === 'push') return 'ball'; let b = null, bd = 1e9; for (const t of near()) { tmp.copy(t.p).sub(muzzle).normalize(); const d = tmp.distanceTo(dirv); if (d < bd) { bd = d; b = t; } } return b;
}
function foeShot(target, wild) {
  foeM.getWorldPosition(tmp); const p = tmp.clone(); let v;
  if (onBoard()) {
    p.y = 0.45; const e = G.lv.err * rr(-1, 1), pin = G.st === 'pins', q = pin ? target.p : null, tz = pin ? q.z : bp.z + B0, t = Math.abs(tz - p.z) / FOE.speed;
    v = V3((pin ? q.x : bp.x + bp.vx * t) + e * (pin ? 1.5 : 1) - p.x, 0, tz - p.z).normalize().multiplyScalar(FOE.speed); p.addScaledVector(v, 1.5 / FOE.speed);
  } else {
    let t = p.distanceTo(target.p) / FOE.speed; tmp2.copy(target.p); tmp2.z += G.scroll * t; tmp2.x += (target.vx || 0) * t; if (target.kind === 'swing') tmp2.x = target.x0 + Math.sin((G.t + t) * 1.7 + target.ph) * 4.5; t = p.distanceTo(tmp2) / FOE.speed;
    if (wild) tmp2.add(V3(rr(-1, 1) * 5, rr(1.8, 4), 0)); v = tmp2.sub(p).divideScalar(t); v.y += 0.5 * TUNE.gravity * t; v = v.clone();
  }
  foeM.rotation.set(0, Math.atan2(-v.x, -v.z) - foe.rotation.y, 0); shot({ own: 1, p, v, r: FOE.r, mass: FOE.mass, ulti: G.st === 'stall' && !wild }); G.foeKick = 1; if (snd.on) snd.glass(0.25);
}

/* ---------- 必杀技、对手绝招、伙伴助阵 ---------- */
const hex = n => '#' + n.toString(16).padStart(6, '0');
function face(id) {
  const o = LOOKS[id], h = hex(o.hair), sk = hex(o.skin || 0xffd9b8), iris = { man: '#b5541c', lu: '#2f7a4a', kui: '#2f7fd0', zhuan: '#e07a1a', yuan: '#6a55a8', he: '#9b4bd8' }[id] || '#5a4a3a', I = '#1d2547';
  const eye = (x, f) => o.old ? `<path d="M${x - 88} 206Q${x} 150 ${x + 88} 206" fill="none" stroke="${I}" stroke-width="13" stroke-linecap="round"/><ellipse cx="${x}" cy="206" rx="30" ry="30" fill="${iris}" stroke="${I}" stroke-width="8"/><circle cx="${x - 10}" cy="194" r="9" fill="#fff"/><path d="M${x + f * 104} 236l${f * 26} 14M${x + f * 108} 214l${f * 30} 4" stroke="${I}" stroke-width="6"/>`
    : `<path d="M${x - 94} 178Q${x} 104 ${x + 94} 178Q${x + 72} 250 ${x} 254Q${x - 72} 250 ${x - 94} 178Z" fill="#fff" stroke="${I}" stroke-width="9"/><ellipse cx="${x}" cy="195" rx="44" ry="51" fill="${iris}"/><ellipse cx="${x}" cy="199" rx="21" ry="29" fill="${I}"/><circle cx="${x - 18}" cy="173" r="14" fill="#fff"/><path d="M${x - 98} 180Q${x} 100 ${x + 98} 180" fill="none" stroke="${I}" stroke-width="14"/>`;
  const brow = `<path d="M62 144L262 170M558 144L358 170" stroke="${h}" stroke-width="18" stroke-linecap="round"/>`;
  const top = { man: `<path d="M0 0H620V62L560 40 520 118 455 34 400 128 330 30 262 122 205 32 140 112 96 36 40 120 0 70Z" fill="${h}"/>`, lu: `<path d="M0 74Q310 130 620 74V0H0Z" fill="${h}"/><path d="M-20 0H640L620 66Q310 112 0 66Z" fill="#e8c36a"/>`, kui: `<path d="M0 60H620V130Q470 60 310 124Q150 60 0 130Z" fill="${h}"/><path d="M0 0H620V52Q590 92 552 60 512 96 470 62 430 98 388 64 348 100 306 64 266 100 224 62 184 96 142 60 104 94 62 58 30 88 0 60Z" fill="#fff"/>`, zhuan: `<path d="M0 0H620V90L570 30 500 100 470 24 390 136 330 20 280 104 230 22 150 134 120 26 50 104 0 40Z" fill="${h}"/>`, yuan: `<path d="M0 0H620V96Q470 20 310 74Q150 20 0 96Z" fill="${h}"/>`, he: `<path d="M0 0H620V74H0Z" fill="#4a2a78"/><path d="M0 60H620V92H0Z" fill="#f6c945"/>` }[id];
  const ex = { yuan: `<circle cx="168" cy="206" r="104" fill="#bdf0ff33" stroke="${I}" stroke-width="12"/><circle cx="452" cy="206" r="104" fill="#bdf0ff33" stroke="${I}" stroke-width="12"/><path d="M272 200Q310 176 348 200" fill="none" stroke="${I}" stroke-width="12"/>`, he: `<circle cx="452" cy="206" r="98" fill="#bdf0ff44" stroke="#f6c945" stroke-width="14"/><path d="M546 224Q580 262 570 320" fill="none" stroke="#f6c945" stroke-width="8"/>`, lu: `<path d="M250 258h120" stroke="#fff" stroke-width="26"/><path d="M250 258h120" stroke="${I}" stroke-width="5"/>` }[id] || '';
  return `<svg viewBox="0 0 620 300"><rect width="620" height="300" fill="${sk}"/><g stroke="${I}" stroke-width="9">${top}</g>${eye(168, -1)}${eye(452, 1)}${o.old ? '' : brow}<path d="M302 224l14 22-16 6" fill="none" stroke="#c7794f" stroke-width="7"/><path d="M60 272l26-16M92 280l26-16M504 264l26 16M536 256l26 16" stroke="#ff7d6b" stroke-width="8"/>${ex}</svg>`;
}
function cutin(who, name, color, then, right) {
  G.freeze = calm ? 0.5 : 0.95; G.then = then; $('cut').hidden = false; $('cut').className = right ? 'foe' : ''; $('cut').style.setProperty('--c', color); $('face').innerHTML = face(who); $('cn').textContent = name; big(''); snd.ult();
}
function ult() {
  if (G.gauge < 100 || G.freeze > 0 || !playing()) return;
  G.gauge = 0; G.hold = false; G.charge = 0; G.stat.ults++; const id = save.sel.m, B = onBoard();
  cutin('man', spec.ult, spec.color, () => {
    G.shake = 0.5; aim();
    if (id === 'top') { const l = near(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; G.q.push([i * 0.05, () => { aim(); const v = dirv.clone().multiplyScalar(30); v.x += Math.cos(a) * 16; v.y += B ? 0 : Math.abs(Math.sin(a)) * 16; const p = muzzle.clone().addScaledVector(dirv, 1.8); if (B) p.y = 0.45; shot({ own: 0, p, v, r: 0.4, mass: 1.35, home: G.st === 'push' ? 'ball' : l[i % Math.max(1, l.length)] || null, gold: true, ulti: true, life: 3 }); snd.fire(1); }]); } }
    if (id === 'cracker') for (let i = 0; i < 34; i++) G.q.push([i * 0.045, () => { aim(); const v = dirv.clone().multiplyScalar(62), w = G.st === 'push' ? 1.6 : 8; v.x += rr(-1, 1) * w; if (!B) v.y += rr(-0.6, 1) * w * 0.7; const p = muzzle.clone().addScaledVector(dirv, 1.8); if (B) p.y = 0.45; shot({ own: 0, p, v, r: 0.26, mass: 0.3, gold: true, ulti: true }); snd.fire(0.6); G.kick = 1; burst(p, ['#e5322d', '#ffc928'], 2, 6); }]);
    if (id === 'weight') { const p = muzzle.clone().addScaledVector(dirv, 2.4); if (B) p.y = 1.1; shot({ own: 0, p, v: dirv.clone().multiplyScalar(42), r: B ? 1.0 : 1.7, mass: 6, big: true, wake: 7.5, gold: true, ulti: true, life: 3 }); G.kick = 1.6; snd.thud(1.6); }
  });
}
function foeUlt() {
  G.fg = 0; cutin(foeId, F.ult, F.c, () => {
    if (foeId === 'lu') { G.fx.wave = 1.1; G.fx.waveDir = 1; say('大浪从对面打过来了！', 2.5); }
    if (foeId === 'kui') { G.fx.ice = 2.6; G.hold = false; G.charge = 0; say('战机冻住了，连点左键敲冰！', 2.6); snd.iron(); }
    if (foeId === 'zhuan') { G.fx.fast = 5; say('风车转疯了！', 3); }
    if (foeId === 'yuan') { G.fx.pull = 2.8; say('风筝拽着铁珠往你这边飞！', 2.8); }
    if (foeId === 'he') for (let i = 0; i < 9; i++) G.q.push([i * 0.11, () => { foeShot(); }]);
  }, true);
}
function ally() {
  const id = save.sel.ally; if (!id || id === foeId || G.allyUsed || G.freeze > 0 || !playing()) return;
  G.allyUsed = true; cutin(id, ALLY[id][0], FOES[id].c, () => {
    if (id === 'lu') { G.fx.wave = 1.1; G.fx.waveDir = -1; if (G.st === 'pins') near().slice(0, 4).forEach((p, i) => G.q.push([0.3 + i * 0.1, () => knock(p, 0, -9)])); if (!onBoard()) near().slice(0, 3).forEach((g, i) => G.q.push([0.25 + i * 0.18, () => { if (!g.dead) { g.hp = 0; hitTarget(g, { own: 0, p: g.p.clone(), v: V3(0, 0, -50), mass: 3, spin: 0, hits: 0 }, 0); } }])); }
    if (id === 'kui') { G.fx.cold = 5; snd.iron(); say('对手冻住了，抓紧！', 3); }
    if (id === 'zhuan') { G.fx.rush = 8; G.reload = 0; G.ammo = spec.mag; say('起风了，快一倍！', 3); }
    if (id === 'yuan') { G.fx.lead = 8; say('弹珠会自己拐弯了！', 3); }
  });
}

/* ---------- 靶子与木瓶 ---------- */
function addTarget(kind, x, y, z = -98, vx = 0) {
  const r = { wood: 1.9, swing: 1.8, iron: 2.1, bell: 1.25, fake: 1.8, gift: 1.35 }[kind] * (vx ? 0.86 : 1), m = buildTarget(kind, r);
  if (vx) { m.children.forEach((c, i) => { if (i) c.visible = false; }); m.add(part(cyl(0.12, 0.3, 0.8, 8), 0x7a4a1c, 0.04, [0, -r - 0.3, 0])); }
  m.position.set(x, y, z); scene.add(m); G.tgs.push({ kind, r, m, p: m.position, x0: x, y0: y, vx, ph: rnd() * 6, hp: kind === 'iron' ? 1.8 : 0.1, dead: 0, fv: V3() });
}
function wave() {
  const s = G.leg, x = rr(-13, 11), y = rr(0, 8), k = rnd(), sp = Math.min(1, W / H / 1.3), X = v => v * Math.max(0.62, sp);
  if (s === 0) { if (k < 0.5) [-1, 0, 1].forEach(i => addTarget('wood', X(x + i * 5), y + Math.abs(i) * -1.4, -98 - Math.abs(i) * 5)); else { addTarget('wood', X(x), y); addTarget('wood', X(-x), rr(0, 8), -104); } }
  if (s === 1) { if (k < 0.65) { addTarget('swing', X(x * 0.7), y); addTarget('wood', X(-x), rr(0, 8), -105); } else { addTarget('fake', X(x), y); addTarget('swing', X(x * 0.5), y + 4, -108); addTarget('wood', X(-x), y, -102); } }
  if (s === 2) { if (k < 0.5) { addTarget('iron', X(x), y); addTarget('swing', X(-x * 0.7), rr(1, 8), -106); addTarget('wood', X(x * 0.4), rr(0, 7), -112); } else { addTarget('fake', X(x + 3), y); addTarget('wood', X(x - 2), y + 1, -103); addTarget('iron', X(-x), rr(0, 6), -108); } }
  if (++G.wn % 4 === 2) addTarget('bell', X(rr(-9, 9)), rr(4, 10), -96); if (G.wn === 4 || G.wn === 12) addTarget('gift', X(rr(-8, 8)), rr(2, 8), -94);
}
function shelf(dt, fill) { // 庙会货架：四排，左右对开
  for (let r = 0; r < 4; r++) { G.rows[r] -= dt; if (G.rows[r] > 0) continue; const d = r % 2 ? -1 : 1, v = d * (3.2 + r * 0.9), k = rnd(); G.rows[r] = rr(5.2, 8) / Math.abs(v); G.wn++;
    addTarget(G.wn % 23 === 11 ? 'gift' : k < 0.17 ? 'fake' : k < 0.29 ? 'iron' : k < (r === 3 ? 0.6 : 0.36) ? 'bell' : 'wood', fill ? fill * -d : -d * 21, 1.65 + r * 4.6, -46.6, v); }
}
function setPins() {
  G.pins.forEach(p => scene.remove(p.m)); G.pins = [];
  for (const own of [0, 1]) for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const m = buildPin(own ? F.ball : 0x12a7a3), z = (own ? -1 : 1) * (6.1 + r * 1.2), x = s * (2.0 + c * 1.15 + (r % 2) * 0.25); m.position.set(x, 0, z + B0); m.children[0].castShadow = true; scene.add(m); G.pins.push({ own, m, p: V3(x, 0.9, z + B0), v: V3(), dead: 0, hp: 0.5, wob: 0 }); }
}
const standing = o => G.pins.filter(p => p.own === o && !p.dead).length;
function knock(p, vx, vz) { if (p.dead) return; p.dead = 0.001; p.v.set(vx, 0, vz); snd.wood(); burst(p.p, ['#fff4d6', '#fff'], 4, 5); }
const scr = V3();
function pop(p, txt, col) {
  scr.copy(p).project(cam); if (scr.z > 1) return; const e = document.createElement('div'); e.className = 'pop'; e.textContent = txt; e.style.color = col || '#fff'; const x = clamp((scr.x + 1) / 2 * W, 40, W - 70), y = clamp((1 - scr.y) / 2 * H, 130, H - 90);
  $('pops').append(e); e.animate([{ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(1.7)` }, { transform: `translate(${x}px,${y - 14}px) translate(-50%,-50%) scale(1)`, offset: 0.2 }, { transform: `translate(${x}px,${y - 62}px) translate(-50%,-50%) scale(.9)`, opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => e.remove();
}
let sayT = 0; function say(t, s = 1.8) { $('say').textContent = t; sayT = s; }
function hitTarget(g, s, off) {
  g.hp -= Math.max(0.4, s.mass) * (s.v.length() / 55); s.hits++; if (!s.own && !s.ulti) G.gauge = Math.min(100, G.gauge + 3);
  if (g.hp > 0) { snd.iron(); burst(s.p, ['#fff', '#c4cee6'], 5, 6); g.m.userData.body.rotation.x = -0.5; if (!s.own && !spec.auto) pop(g.p, '再来一下'); return; }
  g.dead = 0.001; g.fv.set(s.v.x * 0.12, 5, s.v.z * 0.16); const ring = off < g.r * 0.32 ? 0 : off < g.r * 0.7 ? 1 : 2; let pts = SCORE[g.kind][s.big ? 0 : ring];
  ({ bell: snd.bell, iron: snd.iron, fake: snd.bad, gift: snd.gift })[g.kind]?.() ?? snd.wood();
  burst(g.p, g.kind === 'fake' ? ['#6a3fb0', '#ff5d7a'] : ['#e5322d', '#ffd23f', '#19b5b0', '#fff'], s.own ? 6 : 16);
  if (s.own) { G.score[1] = Math.max(0, G.score[1] + pts); if (G.st === 'stall') G.fg = Math.min(100, G.fg + 13); return; }
  if (s.base) { s.base = false; G.stat.hit++; }
  if (g.kind === 'fake') { G.combo = 0; G.score[0] = Math.max(0, G.score[0] + pts); pop(g.p, pts, '#d7b3ff'); say('哎呀，鬼脸靶倒扣分！'); G.shake = 0.35; return; }
  G.combo++; G.ct = 2.8; G.stat.combo = Math.max(G.stat.combo, G.combo); const mul = 1 + Math.min(4, Math.floor(G.combo / 3)) * 0.25; pts = Math.round(pts * mul); G.score[0] += pts; if (!s.ulti) G.gauge = Math.min(100, G.gauge + (g.kind === 'bell' ? 25 : 7));
  pop(g.p, '+' + pts + (ring === 0 && g.kind !== 'gift' ? ' 正中！' : ''), ring === 0 ? '#ffd23f' : '#fff');
  if (g.kind === 'gift') { const left = MARBLES.filter(m => !save.jar.includes(m.id)); if (left.length) { const m = left[Math.floor(rnd() * left.length)]; save.jar.push(m.id); store(); G.stat.got.push(m.name); say('弹珠罐打开了：得到「' + m.name + '」！', 3); } else { G.gauge = 100; say('弹珠已集齐，必杀直接攒满！', 3); } }
  else if (G.combo >= 3 && G.combo % 3 === 0) say(G.combo + ' 连中！得分 ×' + mul); else if (Math.abs(s.spin) > 0.3 && ring < 2) say('好一个变化球！'); else if (g.kind === 'bell') say('金铃响了！'); else if (g.p.z < -62 && !g.vx) say('这么远也能中！');
}
/* ---------- 每步模拟（1/120 秒） ---------- */
function step(dt) {
  G.t += dt; G.T += dt; const fx = G.fx; for (const k in fx) if (k !== 'waveDir' && fx[k] > 0) fx[k] -= dt;
  for (const q of G.q) q[0] -= dt; const due = G.q.filter(q => q[0] <= 0); G.q = G.q.filter(q => q[0] > 0); due.forEach(q => q[1]());
  const play = playing(), cold = fx.cold > 0;
  if (play) {
    if (S.id === 'balloon') { G.windAt -= dt; if (G.windAt <= 0) { G.windTo = G.windTo && rnd() < 0.55 ? 0 : (rnd() < 0.5 ? -1 : 1) * rr(4, G.st === 'push' ? 6 : 9); G.windAt = rr(5, 8); if (G.windTo) say(G.windTo > 0 ? '向右刮大风了！' : '向左刮大风了！'); } }
    G.wind += (G.windTo - G.wind) * dt * 1.6; if ((G.ct -= dt) < 0) G.combo = 0;
    G.spin = lerp(G.spin, (keys.d ? 1 : 0) - (keys.a ? 1 : 0), dt * 10);
    G.cool -= dt; const slow = (keys.shift ? 0.75 : 1) * (fx.rush > 0 ? 2 : 1);
    if (fx.ice > 0) { G.hold = false; G.charge = 0; }
    else if (G.reload > 0) { G.reload -= dt * (fx.rush > 0 ? 2 : 1); if (G.reload <= 0) { G.ammo = spec.mag; snd.glass(0.8); } }
    else if (G.hold) {
      if (spec.auto) { G.charge = Math.min(1, G.charge + dt * 6); if (G.cool <= 0) { fire(0.85, false); G.cool = spec.auto / slow; } }
      else { const c0 = G.charge; G.charge = Math.min(1, G.charge + dt / spec.charge * slow); if (Math.floor(c0 * 7) !== Math.floor(G.charge * 7)) snd.tick(G.charge); if (c0 < 1 && G.charge >= 1) snd.full(); if (G.charge >= 1) G.full += dt; }
    }
    if (G.fg >= 100 && !cold) foeUlt();
    if (!cold) G.foeAt -= dt;
  }
  if (G.st === 'rally') {
    const left = TUNE.rallyTime - G.t, leg = Math.min(2, Math.floor(G.t / 20)); if (leg !== G.leg) { G.leg = leg; banner(leg); }
    G.waveAt -= dt; if (G.waveAt <= 0 && left > 5) { wave(); G.waveAt = [2.5, 2.3, 2.2][leg]; }
    if (G.foeAt <= 0) { const c = G.tgs.filter(t => !t.dead && t.kind !== 'gift' && t.kind !== 'fake' && t.p.z < -34 && t.p.z > -80); if (c.length) foeShot(c[Math.floor(rnd() * c.length)], rnd() > G.lv.hit); G.foeAt = G.lv.every * S.slow * rr(0.75, 1.3); }
    if (left <= 0) toPush();
  }
  if (G.st === 'stall') {
    shelf(dt); G.mill += dt * (fx.fast > 0 ? 2.6 : 0.75);
    if (G.foeAt <= 0) { const c = G.tgs.filter(t => !t.dead && t.kind !== 'gift' && t.kind !== 'fake' && Math.abs(t.p.x) < 17); if (c.length) foeShot(c[Math.floor(rnd() * c.length)], rnd() > G.lv.hit); G.foeAt = G.lv.every * S.slow * rr(0.75, 1.3); }
    if (G.t >= TUNE.stallTime) { if (G.score[0] === G.score[1]) { G.t -= 10; say('平分！加时十秒', 3); } else finish(G.score[0] > G.score[1], true); }
  }
  for (const g of G.tgs) {
    if (g.vx) g.p.x += g.vx * dt; else g.m.position.z += G.scroll * dt; const b = g.m.userData.body;
    if (g.dead) { g.dead += dt; b.position.addScaledVector(g.fv, dt); g.fv.y -= 24 * dt; b.rotation.x -= dt * 9; b.rotation.z += dt * 5; g.m.userData.bl.position.y += dt * 13; }
    else { b.rotation.x *= 0.96; if (g.kind === 'swing') { g.p.x = g.x0 + Math.sin(G.t * 1.7 + g.ph) * 4.5; g.m.rotation.z = -Math.cos(G.t * 1.7 + g.ph) * 0.2; } else if (!g.vx) g.p.y = g.y0 + Math.sin(G.t * 1.3 + g.ph) * 0.35; if (g.kind === 'gift' || g.kind === 'bell') b.rotation.y += dt * 1.5; }
  }
  G.tgs = G.tgs.filter(g => { if (g.p.z > -3.5 || g.dead > 1.6 || Math.abs(g.p.x) > 21.8 && g.vx) { scene.remove(g.m); return false; } return true; });
  const B = G.board, push = G.st === 'push';
  for (const s of G.shots) {
    if (s.late > 0) { s.late -= dt; if (s.late <= 0) s.dead = true; }
    if (B && s.p.y < 0.5 + s.r) s.v.y = 0; else s.v.y -= TUNE.gravity * dt;
    if (!s.big) s.v.x += G.wind * dt * (s.own ? 0 : 1); if (s.spin && s.v.z < 0) s.v.x += s.spin * spec.curve * dt;
    if (s.home) { const h = s.home === 'ball' ? tmp.set(bp.x, 0.5, bp.z + B0) : s.home.dead ? null : tmp.copy(s.home.p); if (h) { if (B) h.y = s.p.y; h.sub(s.p).normalize().multiplyScalar(64); s.v.lerp(h, 1 - Math.exp(-dt * 7)); } else s.home = B && G.st !== 'pins' ? null : near()[0] || null; }
    const z0 = s.p.z; s.p.addScaledVector(s.v, dt); if ((s.life -= dt) < 0) s.dead = true;
    if (G.st === 'stall' && !s.ulti && !s.late && (z0 + 26) * (s.p.z + 26) <= 0) { // 风车叶片
      const dx = s.p.x, dy = s.p.y - 4.5, rad = Math.hypot(dx, dy), q = Math.PI / 2, a = ((Math.atan2(dy, dx) - G.mill) % q + q) % q, off = Math.min(a, q - a) * rad;
      if (rad < 1.2 || rad < 9 && off < 0.95 + s.r * 0.5) { s.v.multiplyScalar(-0.25); s.late = 0.35; snd.wood(); burst(s.p, ['#fff', '#ffd23f'], 5, 6); if (!s.own && !spec.auto) say('被风车挡住了'); }
    }
    if (!B) for (const g of G.tgs) {
      if (g.dead || s.dead || s.late) continue; const dz = s.p.z - g.p.z, rel = (s.v.z - (g.vx ? 0 : G.scroll)) * dt, off = Math.hypot(s.p.x - g.p.x, s.p.y - g.p.y);
      if (s.wake && Math.abs(dz) < 1.5 && off < s.wake) { hitTarget(g, s, 0); continue; }
      if ((Math.abs(dz) < s.r + 0.3 || (dz <= 0 && dz - rel >= 0)) && off < g.r + s.r * 0.8) { hitTarget(g, s, off); if (!s.big) { s.v.multiplyScalar(-0.2); s.late = 0.01; } }
    } else if (!s.late) {
      const X = TUNE.halfW - s.r; if (Math.abs(s.p.x) > X && Math.abs(s.p.z - B0) < TUNE.halfL && s.p.y < 1.6) { s.p.x = Math.sign(s.p.x) * X; s.v.x *= -0.8; snd.glass(0.3); }
      if (push) {
        for (const b of S.beads ? beads : []) { const dx = s.p.x - b.x, dz = s.p.z - b.z - B0, d = Math.hypot(dx, dz), R = 0.8 + s.r; if (d < R && !s.big) { const n = dx / d, m = dz / d, vn = s.v.x * n + s.v.z * m; if (vn < 0) { s.v.x -= 1.7 * vn * n; s.v.z -= 1.7 * vn * m; b.v -= n * s.mass * 2.2; snd.glass(0.8); s.home = null; s.spin = 0; s.life = Math.min(s.life, 0.7); } } }
        hitBall(s);
      } else if (G.st === 'pins') {
        for (const b of blocks) { const dx = s.p.x - b.x, dz = s.p.z - B0, d = Math.hypot(dx, dz), R = 0.95 + s.r; if (d < R && !s.big) { const n = dx / d, m = dz / d, vn = s.v.x * n + s.v.z * m; if (vn < 0) { s.v.x -= 1.8 * vn * n; s.v.z -= 1.8 * vn * m; snd.glass(1); burst(s.p, ['#dff4ff', '#9fd8f5'], 4, 5); s.home = null; } } }
        for (const p of G.pins) { if (p.dead || p.own === s.own) continue; const d = Math.hypot(s.p.x - p.p.x, s.p.z - p.p.z); if (d > s.r + (s.big ? 0.9 : 0.45)) continue; p.hp -= s.mass * s.v.length() / 55; p.wob = 1; if (p.hp > 0) { s.v.multiplyScalar(-0.3); s.late = 0.12; snd.glass(0.4); if (!s.own) { if (s.base) { s.base = false; G.stat.hit++; } G.gauge = Math.min(100, G.gauge + 1); } continue; } const k = clamp(0.06 + s.mass * 0.07, 0.08, 0.24); knock(p, s.v.x * k + (p.p.x - s.p.x) * 5, s.v.z * k); if (!s.big) { s.v.multiplyScalar(s.mass > 1.5 ? 0.45 : 0.25); s.late = s.mass > 1.5 ? 0.16 : 0.05; } s.home = null;
          if (s.own) G.fg = Math.min(100, G.fg + 9); else { if (s.base) { s.base = false; G.stat.hit++; } G.gauge = Math.min(100, G.gauge + 5); s.hits++; } }
      }
    }
  }
  if (B) for (const a of G.shots) if (!a.own && !a.late && !a.dead) for (const b of G.shots) if (b.own && !b.late && !b.dead && a.p.distanceToSquared(b.p) < (a.r + b.r) ** 2 * 1.6) { burst(a.p, ['#fff', '#8fe0d6', hex(F.ball)], 6, 8); snd.glass(1); b.late = 0.2; b.v.multiplyScalar(-0.4); if (a.mass < 1.8) { a.late = 0.2; a.v.multiplyScalar(-0.4); } say('半空截住！'); break; }
  G.shots = G.shots.filter(s => { if (s.dead) { s.mesh.visible = s.tail.visible = false; pool.push(s); return false; } return true; });
  if (G.st === 'pins') stepPins(dt); if (push) stepPush(dt);
}
function hitBall(s) {
  const dx = bp.x - s.p.x, dz = bp.z + B0 - s.p.z, d = Math.hypot(dx, dz); if (d > 1.15 + s.r * 0.8 || s.big && s.hits) return;
  const nx = dx / d, nz = dz / d, vn = (s.v.x - bp.vx) * nx + (s.v.z - bp.vz) * nz; if (vn <= 0) return;
  const j = (1 + TUNE.bounce) * vn * s.mass * TUNE.ballMass / (s.mass + TUNE.ballMass); bp.vx += j * nx / TUNE.ballMass; bp.vz += j * nz / TUNE.ballMass; s.v.x -= j * nx / s.mass; s.v.z -= j * nz / s.mass; s.hits++; s.late = 0.35; s.home = null;
  snd.thud(Math.min(1.2, s.mass * 0.7)); burst(s.p, s.own ? [hex(F.ball), '#fff'] : ['#ffd23f', '#fff'], s.big ? 26 : 4, s.big ? 14 : 6);
  if (s.own) G.fg = Math.min(100, G.fg + 5); else { if (s.base) { s.base = false; G.stat.hit++; } G.gauge = Math.min(100, G.gauge + (spec.auto ? 1.2 : spec.mass > 1.5 ? 9 : 6)); if (s.mass > 1.9 || s.gold) G.shake = Math.max(G.shake, 0.18); if (s.big) { G.shake = 0.8; say('泰山压顶！'); } }
}
function stepPush(dt) {
  const fx = G.fx, raft = S.id === 'raft';
  bp.vx += G.wind * 0.22 * dt;
  if (raft) { // 浪和礁石
    const T = G.T; G.tx = Math.sin(T * 0.8) * 0.55 + Math.sin(T * 1.9) * 0.2; G.tz = Math.sin(T * 0.47 + 1) * 0.5; const k = Math.exp(-1.5 * dt); G.bx *= k; G.bz *= k;
    const a = G.rockAt; G.rockAt -= dt; if (a > 1.4 && G.rockAt <= 1.4) { G.rx = rnd() < 0.5 ? -1 : 1; G.rz = rnd() < 0.5 ? -1 : 1; say('前面有礁石！抓稳！', 1.6); snd.beep(330); } if (G.rockAt <= 0) { G.bx = G.rx * 4; G.bz = G.rz * 3.4; G.rockAt = rr(8, 12); G.shake = 0.9; snd.thud(2); say(G.rz < 0 ? '撞上了！铁珠往对面滚！' : '撞上了！铁珠往你这边滚！', 2); }
    bp.vx += (G.tx * 1.5 + G.bx) * dt; bp.vz += (G.tz * 1.0 + G.bz) * dt;
  }
  if (fx.wave > 0) bp.vz += fx.waveDir * 4.6 * dt; if (fx.pull > 0) bp.vz += 1.5 * dt;
  const f = Math.exp(-TUNE.ballDamp * dt); bp.vx *= f; bp.vz *= f; bp.x += bp.vx * dt; bp.z += bp.vz * dt;
  const X = TUNE.halfW - 1.15; if (Math.abs(bp.x) > X) { bp.x = Math.sign(bp.x) * X; bp.vx *= -0.6; if (Math.abs(bp.vx) > 0.5) snd.thud(0.5); }
  if (S.beads) for (const b of beads) { // 算盘珠：来回滑，会被撞开
    const goal = Math.sin(G.T * (0.5 + G.rn * 0.18) + b.ph) * 4.3; b.v += (goal - b.x) * 5 * dt; b.v *= Math.exp(-2.2 * dt); b.x = clamp(b.x + b.v * dt, -4.7, 4.7);
    const dx = bp.x - b.x, dz = bp.z - b.z, d = Math.hypot(dx, dz) || 0.01; if (d < 1.95) { const n = dx / d, m = dz / d, vn = (bp.vx - b.v) * n + bp.vz * m; bp.x += n * (1.95 - d) * 0.5; bp.z += m * (1.95 - d) * 0.5; b.x -= n * (1.95 - d) * 0.5 + (Math.abs(n) < 0.15 ? 0.01 : 0); if (vn < 0) { bp.vx -= 1.1 * vn * n; bp.vz -= 0.7 * vn * m; b.v += 1.2 * vn * n; if (vn < -1) snd.wood(); } }
  }
  if (G.foeAt <= 0) { foeShot(); if (foeId === 'lu' && rnd() < 0.35) G.q.push([0.16, () => G.st === 'push' && foeShot()]); G.foeAt = G.lv.push * S.slow * rr(0.8, 1.25); }
  const lim = S.need > 1 ? TUNE.roundTime : TUNE.pushTime; if (Math.abs(bp.z) > TUNE.line) round(bp.z < 0); else if (G.t >= lim) round(bp.z < 0, true);
}
function stepPins(dt) {
  for (const b of blocks) b.x = b.i * 3.4 + Math.sin(G.T * 0.7 + b.i * 2) * 1.3;
  for (const p of G.pins) if (p.dead) { p.dead += dt; const sp = p.v.length(); p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.exp(-2.0 * dt)); const X = TUNE.halfW - 0.4; if (Math.abs(p.p.x) > X) { p.p.x = Math.sign(p.p.x) * X; p.v.x *= -0.7; } if (p.dead < 0.6 && sp > 4.5) for (const q of G.pins) if (!q.dead && q.own === p.own && Math.hypot(q.p.x - p.p.x, q.p.z - p.p.z) < 0.92) { knock(q, p.v.x * 0.6 + (q.p.x - p.p.x) * 2, p.v.z * 0.6); p.v.multiplyScalar(0.45); if (p.own) { G.chain = (G.chainT > 0 ? G.chain : 1) + 1; G.chainT = 0.8; G.stat.combo = Math.max(G.stat.combo, G.chain); if (G.chain >= 3) say('一串倒了 ' + G.chain + ' 个！'); } } }
  G.chainT -= dt;
  if (G.foeAt <= 0) { const c = G.pins.filter(p => !p.own && !p.dead); if (c.length) foeShot(c[Math.floor(rnd() * c.length)]); G.foeAt = G.lv.push * 1.7 * S.slow * rr(0.8, 1.25); }
  const a = standing(0), b = standing(1); if (!b) finish(true); else if (!a) finish(false); else if (G.t >= TUNE.pinTime) { if (a === b) { G.t -= 10; say('剩得一样多！加时十秒', 3); } else finish(a > b, true); }
}

/* ---------- 流程 ---------- */
let bn = null; const LEGS = ['第一站　直线靶', '第二站　摇摆靶', '第三站　铁靶阵'];
function banner(i) { if (bn) scene.remove(bn); bn = buildBanner(LEGS[i]); bn.position.set(0, -3, -80); scene.add(bn); if (i) say(LEGS[i].replace('　', '：'), 3); }
function big(t) { const e = $('big'); e.textContent = t; e.classList.remove('z'); void e.offsetWidth; t && e.classList.add('z'); }
function show(id) { ['menu', 'hud', 'pause', 'end', 'load', 'cut', 'talk', 'fin'].forEach(k => $(k).hidden = k !== id && !(k === 'hud' && (id === 'pause' || id === 'end'))); }
function wipe() { G.shots.forEach(s => { s.mesh.visible = s.tail.visible = false; pool.push(s); }); G.shots = []; G.q = []; dots.forEach(d => d.visible = false); waveM.visible = kiteM.visible = false; G.fx = {}; G.bx = G.bz = 0; }
function clear() { wipe(); G.tgs.forEach(g => scene.remove(g.m)); G.tgs = []; G.pins.forEach(p => scene.remove(p.m)); G.pins = []; if (bn) { scene.remove(bn); bn = null; } }
let hints = [];
function setStage(i) { S = STAGES[i]; save.stage = i; setFoe(S.foe); setEnv(S.env); setBoard(S.board); }
function begin() {
  snd.init(); clear(); clearCast(); setStage(save.stage); calcSpec(); hero.visible = false; foe.rotation.y = 0; foeM.rotation.set(0, 0, 0); const first = S.plan[0], B = first === 'push' || first === 'pins';
  Object.assign(G, { st: 'count', t: 0, score: [0, 0], rd: [0, 0], rn: 0, gauge: 0, fg: 0, combo: 0, ct: 0, wind: 0, windTo: 0, windAt: 7, charge: 0, full: 0, hold: false, ammo: spec.mag, reload: 0, leg: 0, wn: 0, waveAt: 0, foeAt: 2.5, freeze: 0, lv: LV[save.sel.lv], paused: false, last: 9, allyUsed: false, board: B, scroll: first === 'rally' ? TUNE.scroll : 0, rows: [0, 0, 0, 0], rockAt: 8, chainT: 0, stat: { fired: 0, hit: 0, combo: 0, perfect: 0, ults: 0, got: [] } }); cn = -1;
  Object.assign(bp, { x: 0, z: 0, vx: 0, vz: 0 }); if (first === 'pins') setPins(); if (first === 'stall') for (const x of [15, 8, 1]) { G.rows = [0, 0, 0, 0]; shelf(0, x); } if (first === 'rally') { banner(0); wave(); }
  hints = [[0, spec.auto ? '按住左键连射' : '按住左键拉弹簧，红圈满了就松开'], [6, S.id === 'balloon' ? '吊篮太晃？按住 Shift 扎稳马步' : S.hint], [13, '按住 A 或 D，弹珠会拐弯'], [20, '攒满左下角，按空格放必杀'], [27, '']];
  show('hud'); snapCam = true; $('clk').textContent = S.need > 1 ? TUNE.roundTime : 60; $('n1').textContent = WHO[foeId][0]; $('s1').style.borderBottomColor = F.c; hud = {}; say(S.name + '，准备！', 3);
}
function toPush() {
  clear(); G.gauge = Math.min(G.gauge, 40); G.fg = 0; G.st = 'dock'; G.board = true; G.scroll = 0; G.t = 0; G.hold = false; G.charge = 0; G.combo = 0; G.windTo = 0; big('推珠决胜！'); snd.win(); const [a, b] = G.score, l = clamp((a - b) / Math.max(a, b, 1) * 5, -3, 3);
  Object.assign(bp, { x: 0, z: -l, vx: 0, vz: 0 }); G.foeFrom = foe.position.clone(); say(l > 0.3 ? '你分数领先，铁珠从对面半场开始' : l < -0.3 ? '对手分数领先，铁珠从你这边开始' : '不分上下，铁珠放正中', 5);
}
function round(win, time) {
  G.rd[win ? 0 : 1]++; if (S.need < 2 || Math.max(...G.rd) >= S.need) return finish(win, time);
  wipe(); G.st = 'gap'; G.t = 0; G.rn++; G.hold = false; G.charge = 0; (win ? snd.win : snd.lose)(); big(win ? '这回合你赢！' : '丢了一回合'); say(`${G.rd[0]} 比 ${G.rd[1]}`, 4);
}
function finish(win, time) {
  G.q = []; G.fx = {}; G.st = 'done'; G.t = 0; G.hold = false; G.charge = 0; G.win = win; big(win ? '赢了！' : '惜败'); (win ? snd.win : snd.lose)(); G.shake = 0.5;
  if (win) for (let i = 0; i < 6; i++) G.q.push([i * 0.22, () => burst(V3(rr(-6, 6), rr(3, 7), rr(-22, -6)), ['#e5322d', '#ffd23f', '#19b5b0', '#ff7fa8', '#fff'], 26, 11)]);
  say(win ? (time ? '时间到，你占上风！' : '漂亮！') : (time ? '时间到，差一点点' : '再来一次就能赢'), 6);
  const s = G.stat; let prize = PRIZES.find(([a, b]) => !save.own.includes(a + ':' + b)), txt = '零件已经全部集齐'; if (prize) { save.own.push(prize.join(':')); txt = '得到新零件：' + PARTS[prize[0]][1][prize[1]][0]; }
  if (s.got.length) txt += '，还有弹珠「' + s.got.join('、') + '」'; const nb = S.id === 'balloon' && G.score[0] > save.best; if (S.id === 'balloon') save.best = Math.max(save.best, G.score[0]);
  G.first = win && !save.won.includes(S.id); if (win) { save.wins++; save.fail[S.id] = 0; if (G.first) save.won.push(S.id); } else save.fail[S.id] = (save.fail[S.id] || 0) + 1; store();
  $('et').textContent = win ? '你赢了！' : '差一点！'; $('ed').textContent = (win ? WINL : LOSE)[foeId];
  const lead1 = S.id === 'ice' ? [standing(0) + ' : ' + standing(1), '剩下的木瓶'] : S.plan[0] === 'push' ? [G.rd.join(' : '), '回合'] : [G.score[0], nb ? '打靶分，新纪录' : '打靶分'];
  $('rs').innerHTML = [lead1, S.plan[0] === 'push' ? [s.perfect, '满弦'] : [s.combo, S.id === 'ice' ? '最长一串' : '最长连中'], [Math.round(100 * Math.min(1, s.hit / Math.max(1, s.fired))) + '%', '命中率']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join(''); $('prize').textContent = txt;
  $('again').textContent = G.first ? '继续剧情' : '再来一局'; $('back').textContent = '回车库'; $('skip').hidden = win || save.won.includes(S.id) || save.fail[S.id] < 2;
}
function toMenu(tab) { clear(); clearCast(); G.st = 'menu'; G.board = false; G.scroll = 0; G.paused = false; G.freeze = 0; $('cut').hidden = true; big(''); foe.rotation.y = 0; setTab(tab || 'race'); show('menu'); }
function pause(v) { if (!['rally', 'stall', 'pins', 'push', 'gap', 'dock', 'count'].includes(G.st)) return; G.paused = v; G.hold = false; G.charge = 0; show(v ? 'pause' : 'hud'); if (!v && G.freeze > 0) $('cut').hidden = false; }

/* ---------- 剧情 ---------- */
const cast = {}; let castOn = [], castY = 0, castZ = 0, TK = null;
function clearCast() { castOn.forEach(c => c.visible = false); castOn = []; }
function setCast(ids, back = []) {
  clearCast(); castY = board ? 0 : -1; castZ = board ? B0 : -9; const n = ids.length;
  const put = (id, x, z) => { const f = cast[id] ||= (() => { const q = figure(id); scene.add(q); return q; })(); f.visible = true; f.position.set(x, castY, castZ + z); f.rotation.y = clamp(-x * 0.2, -0.7, 0.7); castOn.push(f); };
  ids.forEach((id, i) => put(id, (i - (n - 1) / 2) * 2.35, 0)); back.forEach((id, i) => put(id, (i - (back.length - 1) / 2) * 2.35 + (back.length % 2 === n % 2 ? 1.2 : 0), -2.3));
}
function talk(lines, ids, back, then) { clear(); setCast(ids, back); G.st = 'talk'; G.board = false; G.scroll = 0; G.paused = false; TK = { lines, i: -1, then, n: 0 }; snapCam = true; show('talk'); nextLine(); }
function nextLine() {
  if (!TK) return; const l = TK.lines[TK.i]; if (l && TK.n < l[1].length) { TK.n = l[1].length; $('tx').textContent = l[1]; return; }
  if (++TK.i >= TK.lines.length) { const f = TK.then; TK = null; f(); return; }
  const [who, text, m] = TK.lines[TK.i]; TK.n = 0; $('tn').textContent = WHO[who][0]; $('tn').hidden = who === 'say'; $('tn').style.background = WHO[who][1]; $('tx').textContent = ''; castOn.forEach(f => mood(f, f.userData.id === who ? m : f.userData.rest === 'smile' ? 'smile' : LOOKS[f.userData.id].angry ? 'angry' : 'smile')); if (TK.i && snd.on) snd.glass(0.4); void text;
}
const castOf = ls => { const a = [...new Set(ls.map(l => l[0]).filter(w => w !== 'say'))]; if (!a.includes('man')) a.unshift('man'); return a.sort((x, y) => (y === 'man') - (x === 'man')); };
const pals = () => STAGES.filter(s => save.won.includes(s.id) && s.foe !== 'he').map(s => s.foe);
function playPre() { setStage(save.stage); const l = STORY[S.id].pre, c = castOf(l); talk(l, c, pals().filter(p => !c.includes(p) && p !== S.foe).slice(0, 3), () => { if (!save.seen.includes(S.id)) save.seen.push(S.id); store(); begin(); }); }
function go() { snd.init(); setStage(save.stage); if (!save.seen.includes('open') && save.stage === 0) { setEnv('street'); setBoard(null); talk(STORY.open.lines, STORY.open.cast, [], () => { save.seen.push('open'); store(); playPre(); }); } else if (!save.seen.includes(S.id)) playPre(); else begin(); }
function playPost(end) { setStage(save.stage); const l = STORY[S.id].post, c = castOf(l); if (S.id === 'tower') c.sort((a, b) => ['man', 'gong', 'he'].indexOf(a) - ['man', 'gong', 'he'].indexOf(b)); talk(l, c, pals().filter(p => !c.includes(p)), end); }
function afterWin() { playPost(() => { if (S.id === 'tower') { show('fin'); setEnv('street'); setBoard(null); setCast(['lu', 'kui', 'gong', 'man', 'he', 'zhuan', 'yuan'].filter(x => x)); castOn.forEach(f => mood(f, 'smile')); G.st = 'talk'; snapCam = true; } else { if (!save.sel.ally) save.sel.ally = S.foe; save.stage = Math.min(STAGES.length - 1, save.stage + 1); store(); toMenu('race'); } }); }

/* ---------- 车库与赛程 ---------- */
let tab = 'race'; const pics = {};
function portrait(id) { // 用同一个模型拍一张头像
  if (pics[id]) return pics[id]; const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 50), f = figure(id); s.background = new THREE.Color(FOES[id].env[1] || 0xffffff).lerp(new THREE.Color(0xffffff), 0.45); s.add(f, new THREE.HemisphereLight(0xffffff, 0x9fc4e8, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-3, 5, 6); s.add(d); f.rotation.y = 0.3; c.position.set(0, 2.2, 5.6); c.lookAt(0, 2.05, 0);
  R3.setPixelRatio(1); R3.setSize(144, 144, false); R3.render(s, c); const k = document.createElement('canvas'); k.width = k.height = 144; k.getContext('2d').drawImage(R3.domElement, 0, 0); R3.setPixelRatio(PR); R3.setSize(W, H, false); return pics[id] = k.toDataURL('image/jpeg', 0.9);
}
const open = i => i === 0 || save.won.includes(STAGES[i - 1].id) || save.won.includes(STAGES[i].id);
function setTab(t) { tab = t; const race = t === 'race'; if (race) { setStage(open(save.stage) ? save.stage : 0); setCast(['man', S.foe]); castOn.forEach(f => mood(f, LOOKS[f.userData.id].angry ? 'angry' : 'smile')); } else { clearCast(); setEnv('sky'); setBoard(null); } hero.visible = !race; snapCam = true; renderMenu(); }
function renderMenu() {
  const s = save.sel, m = MACH[s.m]; $('t-race').setAttribute('aria-pressed', tab === 'race'); $('t-gar').setAttribute('aria-pressed', tab === 'gar'); $('race').hidden = tab !== 'race'; $('garage').hidden = tab !== 'gar';
  $('list').innerHTML = STAGES.map((q, i) => { const o = open(i), w = save.won.includes(q.id); return `<button id="s-${i}" data-s="${i}" aria-pressed="${i === save.stage}" ${o ? '' : 'disabled'}><img alt="" src="${portrait(q.foe)}"><span><b>${q.name}</b><small>${o ? '对手 ' + WHO[q.foe][0] + '，' + FOES[q.foe].mname : '赢下上一场就能来'}</small></span>${w ? '<em>已赢</em>' : ''}</button>`; }).join('');
  $('rule').textContent = STAGES[save.stage].rule; $('replay').hidden = !save.won.includes(STAGES[save.stage].id); $('start').textContent = '出发！';
  $('ms').innerHTML = Object.entries(MACH).map(([k, v]) => `<button id="m-${k}" data-m="${k}" aria-pressed="${k === s.m}"><b>${v.name}</b><small>${v.type}</small></button>`).join('');
  $('info').innerHTML = `${m.d}<dl>${['射速', '力道', '弧度'].map((n, i) => `<dt>${n}</dt><dd><i style="width:${m.s[i]}%"></i></dd>`).join('')}</dl>`;
  $('parts').innerHTML = Object.entries(PARTS).map(([k, [n, o]]) => `<div class="row"><span>${n}</span><div>${Object.entries(o).map(([i, [t]]) => { const own = save.own.includes(k + ':' + i); return `<button id="p-${k}-${i}" data-k="${k}" data-i="${i}" aria-pressed="${s[k] === i}" ${own ? '' : 'disabled'}>${own ? t : '未获得'}</button>`; }).join('')}</div></div>`).join('');
  const pl = pals(); $('pals').innerHTML = pl.length ? pl.map(p => `<button id="a-${p}" data-a="${p}" aria-pressed="${s.ally === p}"><img alt="" src="${portrait(p)}">${WHO[p][0]}</button>`).join('') : ''; $('palt').textContent = !pl.length ? '赢了对手，他就会来帮你。' : s.ally ? ALLY[s.ally][0] + '：' + ALLY[s.ally][1] : '选一位伙伴，比赛中按 E 请他出手，每场一次。';
  $('jarn').textContent = `${save.jar.length} / ${MARBLES.length} 颗，打中弹珠罐就能收集`;
  $('jar').innerHTML = MARBLES.map(b => { const o = save.jar.includes(b.id); return `<button id="j-${b.id}" data-j="${b.id}" aria-pressed="${s.skin === b.id}" aria-label="${o ? b.name : '还没收集到'}" title="${o ? b.name : '还没收集到'}" ${o ? '' : 'disabled'}><canvas width="64" height="64"></canvas></button>`; }).join('');
  MARBLES.forEach((b, i) => { const g = $('jar').children[i].firstChild.getContext('2d'); if (save.jar.includes(b.id)) paintMarble(g, 64, 64, b); else { g.fillStyle = '#d8dcea'; g.fillRect(0, 0, 64, 64); } g.fillStyle = '#fffc'; g.beginPath(); g.ellipse(22, 19, 11, 7, -0.6, 0, 7); g.fill(); });
  $('lv').innerHTML = LV.map((l, i) => `<button id="l-${i}" data-l="${i}" aria-pressed="${i === s.lv}">${l.name}</button>`).join('');
}
// 存档码：把进度变成一串字。读进来的内容逐项核对，只认游戏里有的东西
const crc = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36).padStart(7, '0'); };
const saveCode = () => { const t = btoa(JSON.stringify({ own: save.own, jar: save.jar, sel: save.sel, best: save.best, wins: save.wins, stage: save.stage, won: save.won, seen: save.seen })).replace(/=+$/, ''); return 'YSDZ1-' + crc(t) + '-' + t; };
function readCode(raw) {
  try {
    const m = String(raw).replace(/\s+/g, '').match(/^YSDZ1-([0-9a-z]{7})-([A-Za-z0-9+/]+)$/); if (!m || crc(m[2]) !== m[1]) return null; const o = JSON.parse(atob(m[2])), ids = STAGES.map(q => q.id), uniq = (a, ok) => [...new Set(Array.isArray(a) ? a : [])].filter(ok), num = (v, hi) => Number.isInteger(v) ? clamp(v, 0, hi) : 0;
    const own = uniq(['barrel:std', 'spring:std', 'acc:none', 'acc:scope', ...(Array.isArray(o.own) ? o.own : [])], x => { const [k, i] = String(x).split(':'); return Object.hasOwn(PARTS, k) && Object.hasOwn(PARTS[k][1], i); });
    const jar = uniq(['cat', ...(Array.isArray(o.jar) ? o.jar : [])], x => MARBLES.some(q => q.id === x)), won = uniq(o.won, x => ids.includes(x)), seen = uniq(o.seen, x => x === 'open' || ids.includes(x)), q = o.sel || {}, pick = k => own.includes(k + ':' + q[k]) ? q[k] : k === 'acc' ? 'none' : 'std';
    const sel = { m: Object.hasOwn(MACH, q.m) ? q.m : 'top', barrel: pick('barrel'), spring: pick('spring'), acc: pick('acc'), skin: jar.includes(q.skin) ? q.skin : 'cat', lv: num(q.lv, 2), ally: STAGES.some(t => t.foe === q.ally && t.foe !== 'he' && won.includes(t.id)) ? q.ally : '' };
    return { own, jar, sel, best: num(o.best, 1e7), wins: num(o.wins, 1e6), stage: num(o.stage, 4), won, seen, fail: {} };
  } catch (e) { return null; }
}
let pend = null; const tell = t => { $('codet').textContent = t; $('gar').scrollTop = 1e6; };
const brief = o => `赢了 ${o.won.length} 场，零件 ${o.own.length - 4} 个，弹珠 ${o.jar.length} 颗`;
$('copy').onclick = async () => { const c = saveCode(); $('code').value = c; try { await navigator.clipboard.writeText(c); tell('已复制。到另一台电脑打开游戏，粘贴到上面的框里，再点“载入”。'); } catch (e) { $('code').focus(); $('code').select(); tell('存档码在上面，已选中，按 Ctrl+C（Mac 按 ⌘C）复制。'); } };
$('code').oninput = () => { pend = null; $('paste').textContent = '载入'; };
$('paste').onclick = () => {
  if (pend) { Object.assign(save, pend); pend = null; store(); $('paste').textContent = '载入'; $('code').value = ''; setGun(); renderMenu(); tell('载入好了：' + brief(save) + '。'); return; }
  const o = readCode($('code').value); if (!o) { tell($('code').value.trim() ? '这串存档码不完整，请重新复制整串。' : '先把存档码粘贴到上面的框里。'); return; }
  pend = o; $('paste').textContent = '确定覆盖'; tell('存档码里：' + brief(o) + '。现在的进度（' + brief(save) + '）会被换掉，再点一次确定。');
};
$('gar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || ['start', 'replay', 'copy', 'paste'].includes(b.id)) return; const d = b.dataset, s = save.sel, id = b.id; snd.init(); snd.glass(0.8);
  if (d.t) return setTab(d.t); if (d.s) { save.stage = +d.s; store(); setTab('race'); $(id)?.focus({ preventScroll: true }); return; }
  if (d.m) s.m = d.m; if (d.k) { s[d.k] = d.i; $('tip').textContent = PARTS[d.k][1][d.i][0] + '：' + PARTS[d.k][1][d.i][1]; } if (d.j) s.skin = d.j; if (d.l) s.lv = +d.l; if (d.a) s.ally = s.ally === d.a ? '' : d.a; store(); setGun(); renderMenu(); $(id)?.focus({ preventScroll: true });
});
$('start').onclick = go; $('again').onclick = () => G.first ? afterWin() : begin(); $('back').onclick = () => toMenu('gar'); $('quit').onclick = () => toMenu('race'); $('res').onclick = () => pause(false); $('pz').onclick = () => pause(true); $('ult').onclick = ult; $('ally').onclick = ally;
$('skip').onclick = () => { save.won.push(S.id); store(); afterWin(); }; $('replay').onclick = () => { snd.init(); const i = save.stage, f = () => { save.stage = i; toMenu('race'); }; setStage(i); const l = STORY[S.id].pre; talk(l, castOf(l), [], () => playPost(f)); };
$('talk').onclick = nextLine; $('ts').onclick = e => { e.stopPropagation(); if (TK) { TK.i = TK.lines.length; TK.n = 1e9; const f = TK.then; TK = null; f(); } }; $('home').onclick = () => toMenu('race');
const mute = v => { save.mute = v; store(); snd.init(); $('snd').textContent = v ? '声音关' : '声音开'; }; $('snd').onclick = () => { mute(!save.mute); $('snd').blur(); }; $('snd').textContent = save.mute ? '声音关' : '声音开';

/* ---------- 输入 ---------- */
const mv = e => { mouse.x = e.clientX / W * 2 - 1; mouse.y = 1 - e.clientY / H * 2; $('ret').style.transform = `translate(${e.clientX}px,${e.clientY}px)`; };
addEventListener('pointermove', mv);
$('c').addEventListener('pointerdown', e => { mv(e); if (e.button) return; snd.init(); try { $('c').setPointerCapture(e.pointerId); } catch (x) {} if (playing()) press(); });
function press() { if (G.hold || G.paused || G.freeze > 0) return; if (G.fx.ice > 0) { G.fx.ice -= 0.42; G.shake = 0.25; snd.glass(1.2); burst(V3(rr(-1, 1), 1.6, -2.4), ['#dff4ff', '#9fd8f5'], 7, 6); return; } G.hold = true; G.charge = 0; G.full = 0; }
function release() { if (!G.hold) return; G.hold = false; if (!spec.auto && !G.paused && G.charge > 0.06) { aim(); fire(G.charge, G.charge >= 1 && G.full < TUNE.perfect); } G.charge = 0; G.full = 0; }
addEventListener('pointerup', release); addEventListener('pointercancel', () => { G.hold = false; G.charge = 0; });
$('c').addEventListener('contextmenu', e => e.preventDefault());
const kn = e => ({ arrowleft: 'a', arrowright: 'd', keya: 'a', keyd: 'd', shiftleft: 'shift', shiftright: 'shift' })[e.code?.toLowerCase()] || '';
addEventListener('keydown', e => { const k = kn(e); if (k) keys[k] = true; if (G.st === 'menu' || G.st === 'end') return;
  if (G.st === 'talk') { if (TK && (e.code === 'Space' || e.code === 'Enter') && !e.repeat && e.target !== $('ts')) { e.preventDefault(); nextLine(); } return; }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !G.paused) ult(); } if (e.code === 'KeyE' && !e.repeat && !G.paused) ally(); if (e.code === 'KeyR' && G.reload <= 0 && G.ammo < spec.mag) { G.ammo = 0; G.reload = 0.95; G.hold = false; } if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) pause(!G.paused); if (e.code === 'KeyM' && !e.repeat) mute(!save.mute); });
addEventListener('keyup', e => { const k = kn(e); if (k) keys[k] = false; if (e.code === 'Space' && !['menu', 'end', 'talk'].includes(G.st) && !G.paused) e.preventDefault(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; pause(true); }); document.addEventListener('visibilitychange', () => document.hidden && pause(true));

/* ---------- 画面 ---------- */
function size() { W = innerWidth || 1; H = innerHeight || 1; R3.setSize(W, H, false); cam.aspect = W / H; const v = 52, hh = Math.tan(v * Math.PI / 360) * cam.aspect; cam.fov = hh < 0.62 ? Math.min(78, Math.atan(0.62 / cam.aspect) * 360 / Math.PI) : v; viewKey = ''; cam.clearViewOffset(); cam.updateProjectionMatrix(); }
addEventListener('resize', () => size());
const cp = V3(0, 3, 9), cl = V3(), cpT = V3(), clT = V3(), up = V3(0, 0, 1); let hud = {}, snapCam = true, viewKey = '';
const set = (id, v) => { if (hud[id] !== v) { hud[id] = v; $(id).textContent = v; } };
function frame(dt) {
  const t = G.T, talkv = G.st === 'talk' || G.st === 'menu' && tab === 'race', live = G.st !== 'menu' && G.st !== 'talk', wide = W > 820, B = G.board, air = env === 'sky', after = G.st === 'done' || G.st === 'end', fx = G.fx;
  const sc = (G.scroll || 3) * dt;
  for (const c of clouds) if (c.visible) { c.position.z += sc * c.userData.k; if (c.position.z > 25) c.position.z -= 325; }
  const fl = env === 'river' ? 11 * dt : 0; if (SKY[env].hills) for (const h of hills) { h.position.z += fl * 0.6 || sc; if (h.position.z > 30) h.position.z -= 330; }
  if (envG) { const u = envG.userData; if (fl) { u.water.offset.y += fl / (440 / 24); u.flow.forEach(b => { b.position.z += fl; if (b.position.z > 40) b.position.z -= b.userData.len; }); const on = G.st === 'push' || G.st === 'gap'; envG.rotation.z = lerp(envG.rotation.z, on ? -(G.tx * 0.055 + G.bx * 0.03) : Math.sin(t * 0.8) * 0.02, dt * 6); envG.rotation.x = lerp(envG.rotation.x, on ? G.tz * 0.03 + G.bz * 0.012 : 0, dt * 6); } u.spin.forEach(q => q.rotation.z += q.userData.w * dt); u.tick?.(dt, t); if (u.mill) { if (G.st !== 'stall') G.mill += dt * 0.6; u.mill.rotation.z = G.mill; } }
  if (bn) { bn.position.z += TUNE.scroll * dt; if (bn.position.z > 10) { scene.remove(bn); bn = null; } }
  // 晃动
  const am = (keys.shift ? 0.25 : 1) * spec.sway * (calm ? 0.4 : 1) * (S.id === 'raft' ? 0.55 : air ? 1 : 0.12);
  G.sway.set(Math.sin(t * 0.9) * 0.5 + Math.sin(t * 2.1) * 0.12 + G.wind * 0.06, Math.sin(t * 1.25) * 0.32, 0).multiplyScalar(live ? am * (B && air ? 0.25 : 1) : 0.5);
  me.position.lerp(tmp.copy(G.sway), Math.min(1, dt * 5)); me.rotation.set(0, live ? 0 : Math.PI, -me.position.x * 0.03); hero.position.set(live ? 0 : 0.55, live ? -1 : -0.55, live ? 0.35 : 0.75);
  me.visible = !talkv; foe.visible = !talkv; myKids.forEach(c => c.visible = !live && air); myPlat.visible = live && !air; cock.visible = live && air && !B && G.st !== 'dock'; ped.visible = !myPlat.visible; foeKids.forEach(c => c.visible = air); foePlat.visible = !air;
  if (B) { const k = G.st === 'dock' ? THREE.MathUtils.smoothstep(G.t, 0, 2.6) : 1; tmp.set(0, air ? Math.sin(t * 1.1) * 0.1 : 0, B0 * 2 - 0.2); if (k < 1) foe.position.lerpVectors(G.foeFrom, tmp, k); else foe.position.copy(tmp); foe.rotation.y = Math.PI * k; }
  else if (G.scroll || !live) { const d = clamp((G.score[1] - G.score[0]) * 0.06, -8, 9); tmp.set(live ? 17.5 : wide ? -9 : -11, Math.sin(t * 0.8 + 2) * 0.6 + (live ? -1 : 2), live ? -27 - d : -24); foe.position.lerp(tmp, Math.min(1, dt * 1.4)); }
  else { foe.position.set(14, 0, -20); foe.rotation.y = 0; }
  if (board) { board.visible = talkv || B; board.position.y = G.st === 'dock' ? lerp(-24, 0, THREE.MathUtils.smoothstep(G.t, 0.4, 2.4)) : 0; }
  lead.visible = B && S.plan.includes('push'); lead.position.set(bp.x, (board ? board.position.y : 0) + 1.15, bp.z + B0); if (G.st === 'push') { lead.rotateOnWorldAxis(tmp.set(1, 0, 0), bp.vz * dt / 1.15); lead.rotateOnWorldAxis(tmp.set(0, 0, 1), -bp.vx * dt / 1.15); }
  const bd = !!(S.beads && (B || talkv) && env === 'tower'); beads.forEach(b => { b.m.visible = bd && B; b.m.position.set(b.x, 1.25, b.z + B0); }); rods.forEach((r, i) => { r.visible = bd && B; r.position.z = (i ? 4.6 : -4.6) + B0; });
  blocks.forEach(b => { b.m.visible = B && S.id === 'ice'; b.m.position.set(b.x, 0.75, B0); });
  for (const p of G.pins) { p.m.position.set(p.p.x, p.dead ? 0.32 * Math.min(1, p.dead * 5) : 0, p.p.z); if (p.dead) { const l = p.v.length() || 1, a = Math.min(1.5708, p.dead * 7); if (!p.ax) p.ax = V3(p.v.z / l, 0, -p.v.x / l); p.m.quaternion.setFromAxisAngle(p.ax, a); p.m.scale.setScalar(1.15 * clamp(2.6 - p.dead * 1.3, 0, 1)); } else if (p.wob > 0) { p.wob -= dt * 2; p.m.rotation.x = Math.sin(p.wob * 18) * 0.2 * Math.max(0, p.wob); } }
  waveM.visible = fx.wave > 0; if (waveM.visible) { const k = 1 - fx.wave / 1.1; waveM.position.set(0, 0.1 + Math.sin(k * Math.PI) * 0.7, (G.board ? B0 : -22) + (k - 0.5) * 27 * fx.waveDir); }
  kiteM.visible = fx.pull > 0; if (kiteM.visible) kiteM.position.set(bp.x + Math.sin(t * 5) * 0.5, 6.3, bp.z + B0 + 1.5); iceCube.visible = fx.cold > 0; $('frost').hidden = !(fx.ice > 0);
  // 镜头
  if (talkv) { const n = G.st === 'menu', f = wide ? 1 : 1.3; let sx = 0, z = 9.4; if (!n && TK) { const w = TK.lines[TK.i]?.[0], c = castOn.find(q => q.userData.id === w); if (c) { sx = c.position.x; z = 7.2; } } if (!n && !TK) z = 13; cpT.set(sx * 0.45 + (n && wide ? 2.6 : 0) + Math.sin(t * 0.3) * 0.25, castY + (n ? 2.3 : 2.2), castZ + z * f); clT.set(sx * 0.6 + (n && wide ? 2.2 : 0), castY + (n ? 1.7 : 1.05), castZ); }
  else if (!live) { const a = -0.5 + Math.sin(t * 0.22) * 0.12, f = wide ? 1 : 1.35; cpT.set((Math.sin(a) * 8.5 + (wide ? 2 : 0)) * f, 2.1, Math.cos(a) * 9.5 * f); clT.set(wide ? 2.2 : 0, wide ? 1.35 : -0.9, 0); }
  else if (B) { cpT.set(me.position.x * 0.4, 6.7, 6.3); clT.set(0, 0.2, -10.5); if (after) { cpT.set(G.win ? 2.6 : -2.6, 5.6, G.win ? -9 : 6); clT.set(0, 0.8, G.win ? B0 * 2 : -6); } }
  else { cpT.set(me.position.x, me.position.y + 3.05, me.position.z + 4.1); clT.set(me.position.x * 0.8 + mouse.x * 1.5, me.position.y + (G.scroll ? 2.9 : 4.6) + mouse.y * 0.7, -26); }
  const k = snapCam ? 1 : 1 - Math.exp(-dt * (G.st === 'rally' || G.st === 'stall' ? 9 : 3.2)); snapCam = false; cp.lerp(cpT, k); cl.lerp(clT, k); cam.position.copy(cp); if (!calm && G.shake > 0) { cam.position.x += rr(-1, 1) * G.shake * 0.3; cam.position.y += rr(-1, 1) * G.shake * 0.3; } G.shake = Math.max(0, G.shake - dt * 1.6); cam.lookAt(cl); cam.updateMatrixWorld(); sky.position.copy(cam.position);
  const vo = G.st === 'menu' && !wide ? W + 'x' + H : ''; if (vo !== viewKey) { viewKey = vo; vo ? cam.setViewOffset(W, H, 0, H * (tab === 'race' ? 0.26 : 0.21), W, H) : cam.clearViewOffset(); }
  // 人物
  castOn.forEach((f, i) => { const u = f.userData, sp = TK && TK.lines[TK.i]?.[0] === u.id && TK.n < TK.lines[TK.i][1].length; f.position.y = castY + Math.abs(Math.sin(t * (sp ? 9 : 1.6) + i)) * (sp ? 0.09 : 0.03); u.head.rotation.set(Math.sin(t * 1.7 + i) * 0.04, Math.sin(t * 0.7 + i) * 0.1, 0); u.mouths.open.visible = sp ? Math.sin(t * 22) > 0 : u.rest === 'open'; if (u.rest !== 'open') u.mouths[u.rest].visible = !u.mouths.open.visible; if (u.wheel) u.wheel.rotation.z += dt * 5; });
  if (TK) { const l = TK.lines[TK.i]; if (l && TK.n < l[1].length) { TK.n = calm ? l[1].length : TK.n + dt * 34; $('tx').textContent = l[1].slice(0, Math.floor(TK.n)); } }
  // 战机动作
  const u = gun.userData; if (playing()) { me.updateMatrixWorld(); aim(); } else if (!live) gun.rotation.set(0.06, Math.sin(t * 0.7) * 0.12, 0); else gun.rotation.set(0, 0, 0);
  G.kick = Math.max(0, G.kick - dt * 7); G.foeKick = Math.max(0, G.foeKick - dt * 6);
  u.plunger.position.z = 0.55 + G.charge * (spec.auto ? 0.15 : 0.75) - G.kick * 0.2; u.plunger.userData.coil.scale.z = 1 - G.charge * 0.25; u.barrel.position.z = G.kick * 0.28; gun.position.z = MUZ.z + G.kick * 0.12; gun.position.y = MUZ.y + (B && live ? 0.3 : 0);
  u.spin.forEach((s, i) => { s.rotation[s.userData.axis || 'y'] += dt * (1.2 + G.charge * 26 + G.kick * 20) * (i % 2 ? -1 : 1); }); foeM.userData.spin.forEach(s => s.rotation.z += dt * (2 + G.foeKick * 20));
  const bl = u.hopper.userData.balls; bl.forEach((b, i) => b.visible = !live || (G.reload <= 0 && i < Math.ceil(G.ammo / spec.mag * bl.length)));
  foeM.userData.barrel.position.z = G.foeKick * 0.3; rival.userData.head.rotation.y = Math.sin(t * 1.3) * 0.2; hero.userData.head.rotation.set(Math.sin(t * 1.7) * 0.05, Math.sin(t * 0.8) * 0.15, 0); if (rival.userData.wheel) rival.userData.wheel.rotation.z += dt * 5;
  for (const s of G.shots) { s.mesh.position.copy(s.p); s.mesh.rotation.x -= dt * 14; s.mesh.rotation.y += dt * s.spin * 18; const v = s.v.length(); s.tail.position.copy(s.p); s.tail.quaternion.setFromUnitVectors(up, tmp.copy(s.v).normalize().negate()); s.tail.scale.set(s.r, s.r, clamp(v * 0.055, 0.1, 4) * (s.big ? 1.6 : 1)); s.tail.visible = !s.late; }
  // 弹道预览
  if (playing() && G.reload <= 0 && !(fx.ice > 0)) { const b = onBoard(), sp = spec.speed * (spec.auto ? 0.91 : 0.4 + 0.6 * (G.hold ? G.charge : 1)); tmp.copy(muzzle).addScaledVector(dirv, u.muzzle); if (b) tmp.y = 0.45; tmp2.copy(dirv).multiplyScalar(sp); const n = Math.round(dots.length * spec.see); let go = true;
    dots.forEach((d, i) => { if (i < n && go) { for (let j = 0; j < 4; j++) { if (!b) tmp2.y -= TUNE.gravity * 0.011; tmp2.x += (G.wind + G.spin * spec.curve) * 0.011; tmp.addScaledVector(tmp2, 0.011); if (b && Math.abs(tmp.x) > TUNE.halfW - spec.r) { tmp2.x *= -0.8; tmp.x = Math.sign(tmp.x) * (TUNE.halfW - spec.r); } } if (G.st === 'push' && Math.hypot(tmp.x - bp.x, tmp.z - B0 - bp.z) < 1.4) go = false; if (S.beads && beads.some(q => Math.hypot(tmp.x - q.x, tmp.z - B0 - q.z) < 1)) go = false; if (G.st === 'pins' && blocks.some(q => Math.hypot(tmp.x - q.x, tmp.z - B0) < 1.2)) go = false; if (G.st === 'stall' && tmp.z < -47) go = false; d.position.copy(tmp); d.scale.setScalar(0.8 + tmp.distanceTo(cam.position) * 0.028); d.material.opacity = 0.95 - i / n * 0.6; } d.visible = i < n && go; }); }
  else dots.forEach(d => d.visible = false);
  for (let i = 0; i < NB; i++) { const b = bs[i]; if (b.l > 0) { b.l -= dt; b.v.y -= 13 * dt; b.p.addScaledVector(b.v, dt); b.a += dt * 9; } M4.compose(b.p, Q.setFromEuler(EU.set(b.a, b.a * 0.7, b.a * 1.3)), S1.setScalar(b.l > 0 ? Math.min(1, b.l * 2.5) : 0)); bits.setMatrixAt(i, M4); } bits.instanceMatrix.needsUpdate = true;
  if (live) drawHud(dt);
}
const LIM = () => ({ rally: TUNE.rallyTime, stall: TUNE.stallTime, pins: TUNE.pinTime, push: S.need > 1 ? TUNE.roundTime : TUNE.pushTime })[G.st];
const GOAL = { stall: '靶子在动，风车会挡', pins: '打倒对面所有木瓶', push: '把铁珠推过对面的红线' };
function drawHud(dt) {
  const pin = S.id === 'ice', pu = S.plan[0] === 'push'; set('p0', pin ? standing(0) : pu ? G.rd[0] : G.score[0]); set('p1', pin ? standing(1) : pu ? G.rd[1] : G.score[1]); set('n0', '小满' + (pin ? ' 剩' : pu ? ' 回合' : '')); set('n1', WHO[foeId][0] + (pin ? ' 剩' : pu ? ' 回合' : ''));
  if ((sayT -= dt) < 0 && sayT > -1) { $('say').textContent = GOAL[G.st] || LEGS[G.leg || 0]; sayT = -2; }
  if (playing()) { const left = Math.ceil(LIM() - G.t); set('clk', Math.max(0, left)); $('clk').className = 'd' + (left <= 10 ? ' hot' : ''); if (left <= 5 && left !== G.last && left > 0) { snd.beep(660); G.last = left; } }
  $('tug').hidden = !(G.board && !pin); $('tugi').style.left = clamp(50 - bp.z / TUNE.line * 50, 0, 100) + '%';
  const raft = S.id === 'raft', wv = raft ? (G.tx + G.bx * 0.3) * 6 : G.wind, w = Math.abs(wv) < 1.2 ? 0 : wv; $('wind').hidden = !(raft || S.id === 'balloon'); set('wt', raft ? (!w ? '木筏平稳' : w > 0 ? '往右斜' : '往左斜') : !w ? '无风' : (w > 0 ? '向右 ' : '向左 ') + (Math.abs(w) > 6 ? '大风' : '微风')); $('wa').style.opacity = w ? 1 : 0.2; $('wa').setAttribute('transform', w < 0 ? 'translate(34 0) scale(-1 1)' : '');
  $('ult').style.setProperty('--g', G.gauge / 100); set('un', spec.ult); set('ut', G.gauge >= 100 ? '按空格发动' : '命中攒气 ' + Math.floor(G.gauge) + '%'); $('ult').classList.toggle('on', G.gauge >= 100);
  const a = save.sel.ally, ok = a && a !== foeId && save.won.length; $('ally').hidden = !ok; if (ok) { set('al', ALLY[a][0]); set('as', G.allyUsed ? WHO[a][0] + '已出手' : '按 E 请' + WHO[a][0]); $('ally').disabled = !!G.allyUsed; }
  set('an', G.reload > 0 ? '…' : G.ammo); set('at', G.reload > 0 ? '装弹中' : '弹仓'); $('chg').style.strokeDashoffset = 164 * (1 - G.charge); $('chg').style.stroke = G.charge >= 1 && G.full < TUNE.perfect ? '#ffd23f' : '#e5322d';
  let h = ''; if (playing() && !G.rn && G.st === S.plan[0]) for (const [at, tx] of hints) if (G.t >= at) h = tx; if (S.id === 'balloon' && G.st === 'push' && G.t < 7) h = S.hint; if (hud.hint !== h) set('hint', h); $('hint').style.display = h ? '' : 'none';
}
let last = 0, acc = 0, cn = -1;
const shout = (t, st) => { big(t); setTimeout(() => G.st === st && $('big').textContent === t && big(''), 700); };
function tick(dt) {
  if (!G.paused) {
    if (G.freeze > 0) { G.freeze -= dt; if (G.freeze <= 0) { $('cut').hidden = true; const f = G.then; G.then = null; f && f(); } }
    else {
      if (G.st === 'count') { G.t += dt; G.T += dt; const n = Math.floor(G.t / 0.75); if (n !== cn) { cn = n; if (n < 3) { big(3 - n); snd.beep(440); } else { snd.beep(880); G.st = S.plan[0]; G.t = 0; G.foeAt = 1.6; cn = -1; shout('开始！', G.st); } } }
      else if (G.st === 'dock' || G.st === 'gap') { G.t += dt; G.T += dt; if (G.t > (G.st === 'dock' ? 3.1 : 2.2)) { if (G.st === 'gap') Object.assign(bp, { x: 0, z: 0, vx: 0, vz: 0 }); G.st = 'push'; G.t = 0; G.last = 9; G.foeAt = 0.9; G.windAt = 9; G.rockAt = 7; G.ammo = spec.mag; G.reload = 0; shout(G.rn ? `第${'一二三'[G.rn]}回合` : '发射！', 'push'); } }
      else if (['menu', 'end', 'talk'].includes(G.st)) G.T += dt;
      else { acc = Math.min(acc + dt, 0.1); while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; if (G.freeze > 0 || !(playing() || G.st === 'done')) break; } }
      if (G.st === 'done' && G.t > 2.6) { G.st = 'end'; big(''); show('end'); }
      frame(dt);
    }
    if (G.st !== 'menu' && G.st !== 'end') snd.music(G.st === 'talk' ? 0.25 : G.st === 'push' || G.st === 'pins' ? 0.135 : 0.16, { ice: 1.189, fair: 1.122, tower: 0.891, river: 1, street: 1, sky: 1 }[env], G.st === 'talk');
  }
}
function loop(n) { const dt = Math.min(0.05, (n - last) / 1000 || 0); last = n; tick(dt); R3.render(scene, cam); requestAnimationFrame(loop); }
size(); mv({ clientX: W / 2, clientY: H * 0.42 }); setFoe('yuan'); setGun(); setTab('race'); show('menu');
globalThis.YS = { G, bp, save, tick, mouse, keys, saveCode, readCode, press, release, ult, ally, go, begin, setTab, setStage, playPre, afterWin, nextLine, cam, near, blocks, beads, spec: () => spec, S: () => S, info: R3.info, render: () => R3.render(scene, cam) };
if (!globalThis.NOLOOP) requestAnimationFrame(loop);
