// 云上弹珠 · 对手、场地、剧情。改台词和规则都在这个文件里。
const WHO = { man: ['小满', '#12a7a3'], gong: ['阿公', '#3f7f8c'], lu: ['阿橹', '#2f9a5e'], kui: ['冬葵', '#e2456b'], zhuan: ['转转', '#f07a1a'], yuan: ['鸢婆婆', '#7a5bb5'], he: ['贺九珠', '#5a2f94'], say: ['', '#1d2547'] };
const FOES = {
  lu: { m: 'squirt', mname: '水枪号', ult: '大浪头', c: '#2f9a5e', ball: 0x35a0d8, env: [0x3aa66a, 0xffffff] },
  kui: { m: 'sled', mname: '冰车号', ult: '冻住你', c: '#3b9fd8', ball: 0xf0567a, env: [0xf0567a, 0xffffff] },
  zhuan: { m: 'windmill', mname: '风车号', ult: '转个不停', c: '#f07a1a', ball: 0xff8a2a, env: [0xff8a2a, 0x2ab7d6] },
  yuan: { m: 'kite', mname: '纸鸢号', ult: '放长线', c: '#7a5bb5', ball: 0xff7fa8, env: [0x7a5bb5, 0x8fe0d6, 0xfff4d6] },
  he: { m: 'abacus', mname: '算盘号', ult: '满盘珠', c: '#5a2f94', ball: 0x9b4bd8, env: [0x6a3fb0, 0xf6c945, 0x9b4bd8] }
};
// plan：这一场依次比什么。need：推珠要赢几回合。
const STAGES = [
  { id: 'raft', name: '急流木筏', foe: 'lu', env: 'river', plan: ['push'], need: 2, board: 'raft', rule: '木筏会跟着浪晃，铁珠自己会滚。把铁珠推过对面的红线，先赢两回合。', hint: '撞礁石前会有提醒，趁铁珠往对面滚时猛打', slow: 1.25 },
  { id: 'ice', name: '冰湖木瓶', foe: 'kui', env: 'ice', plan: ['pins'], board: 'ice', rule: '两边各站 24 个木瓶。先把对面的全打倒，或者 60 秒后剩得比她多。', hint: '打冰墙能反弹，一个瓶子能撞倒一串', slow: 1 },
  { id: 'fair', name: '庙会风车', foe: 'zhuan', env: 'fair', plan: ['stall'], rule: '靶子在货架上来回走，大风车挡在中间。60 秒内抢分，分高的赢。', hint: '看准风车叶片的空当再松手', slow: 1.25 },
  { id: 'balloon', name: '热气球拉力赛', foe: 'yuan', env: 'sky', plan: ['rally', 'push'], need: 1, board: 'sky', rule: '先在空中打靶 60 秒，再上战斗盘推铁珠。打靶领先，铁珠开局就离对手更近。', hint: '打铁珠的正中间，才能推得直', slow: 1 },
  { id: 'tower', name: '算盘塔顶', foe: 'he', env: 'tower', plan: ['push'], need: 2, board: 'tower', beads: true, rule: '塔顶决赛。四颗大算盘珠在场上来回滑，挡弹珠，也会撞歪铁珠。先赢两回合。', hint: '等算盘珠滑开，从空当里打', slow: 0.95 }
];
const ALLY = {
  lu: ['顺水推舟', '一道浪打过去：推走铁珠，或冲倒四个木瓶，或帮你打中三个靶。'],
  kui: ['冻住对手', '对手五秒不能发射。'],
  zhuan: ['借一阵风', '八秒内装填和拉弹簧都快一倍。'],
  yuan: ['牵一根线', '八秒内你的弹珠会自己拐向目标。']
};
/* 台词：[谁, 说什么, 表情] */
const STORY = {
  open: { env: 'street', cast: ['gong', 'man', 'he'], lines: [
    ['say', '青竹镇有条弹珠街，修玩具、卖弹珠，热闹了六十年。'],
    ['he', '从今天起，这条街归我的算盘行。旧玩具不赚钱，统统拆掉。', 'angry'],
    ['man', '不行！这条街是阿公和街坊一块砖一块砖修起来的！', 'angry'],
    ['he', '那就按老规矩办。云上杯谁拿冠军，这条街谁说了算。可你连一台战机都没有吧？', 'smile'],
    ['gong', '谁说没有？喏，我年轻时用的。弹簧有点硬，擦一擦还能打。', 'smile'],
    ['man', '阿公，我去！', 'smile'],
    ['gong', '记住，弹簧要拉满了再松手。别急，急了就飘。', 'smile'],
    ['he', '算盘塔顶见。如果你走得到的话。', 'angry']] },
  raft: { pre: [
    ['say', '去云上杯，先要过青竹江。江上只有一张木筏。'],
    ['lu', '过江可以，先赢我。在我的筏子上，站不稳的人连铁珠都看不清。', 'smile'],
    ['man', '不就是晃一点嘛……哇啊！', 'wow'],
    ['lu', '这叫一点？前面还有礁石呢。抓稳了！', 'smile']],
    post: [
    ['lu', '我在这江上打了三年，头一回输在自己的筏子上。', 'wow'],
    ['man', '你每次开火前都看浪，我就跟着你看。', 'smile'],
    ['lu', '哈哈，被你偷学了！弹珠街要是没了，我去哪儿修水枪？算我一个。', 'smile']] },
  ice: { pre: [
    ['kui', '站住。冰面这么薄，你们走路能不能轻一点？', 'angry'],
    ['lu', '她叫冬葵，全镇滑冰最好，脾气也最冷。', 'smile'],
    ['kui', '想过湖就打木瓶。我从来没输过，因为没人愿意陪我打第二次。', 'sad'],
    ['man', '那我陪你打。输了我就再来，来到你烦为止。', 'smile']],
    post: [
    ['kui', '……最后那一串，是故意撞墙弹过去的？', 'wow'],
    ['man', '第一次是手滑，后面是故意的。', 'smile'],
    ['kui', '噗。那说好了，下次还来。我跟你们一起走，路上也能打。', 'smile']] },
  fair: { pre: [
    ['say', '山脚下正赶上庙会，满街都是灯笼。'],
    ['zhuan', '来来来！打中有奖，打不中也有风吹！我的大风车转得可快啦！', 'smile'],
    ['kui', '风车挡在靶子前面，这谁打得中？', 'angry'],
    ['zhuan', '我呀！我都打中三百二十一次了。敢不敢比一场？', 'smile']],
    post: [
    ['zhuan', '你怎么专挑叶片刚过去的时候打？我数了一个月才找到的窍门！', 'wow'],
    ['man', '我没数，跟着它喘气的。', 'smile'],
    ['zhuan', '我的风车就是在弹珠街学会做的。拆街？我第一个不答应！', 'angry']] },
  balloon: { pre: [
    ['say', '算盘塔在云上面，只有热气球拉力赛的赢家才能靠近。'],
    ['yuan', '你手里那台战机，是老满头的吧？四十年前，他用它赢过我半颗珠子。', 'smile'],
    ['man', '婆婆认识我阿公？', 'wow'],
    ['yuan', '何止认识。那年他还有个小徒弟，姓贺，整天跟在后头数弹珠。', 'sad'],
    ['man', '姓贺？难道是……', 'wow'],
    ['yuan', '上来吧，孩子。风大，先赢了我再说。', 'smile']],
    post: [
    ['yuan', '好，好。这一手跟你阿公一模一样，连得意的样子都像。', 'smile'],
    ['man', '婆婆，那个小徒弟后来怎么了？', 'sad'],
    ['yuan', '他最宝贝的一颗琥珀弹珠掉进江里，没找回来。打那以后，他只信算盘了。', 'sad'],
    ['yuan', '去吧，塔顶的门开着。婆婆给你牵着线。', 'smile']] },
  tower: { pre: [
    ['he', '一百零八步台阶，四场比赛。你比我算的早到了一刻钟。', 'smile'],
    ['man', '贺九珠，你小时候也在弹珠街长大，为什么要拆它？', 'angry'],
    ['he', '弹珠会滚走，算盘珠不会。会丢的东西，留着做什么？', 'sad'],
    ['man', '那就看看，今天谁的珠子先滚走！', 'angry']],
    post: [
    ['he', '……我算过每一步，就是没算到你会笑着打完。', 'wow'],
    ['gong', '九珠啊，这个还你。', 'smile'],
    ['say', '阿公摊开手，掌心里是一颗琥珀色的弹珠。'],
    ['he', '这是我的……您找到了？', 'wow'],
    ['gong', '那年我在江里摸了三天。等我找到，你已经走了。我就把它放在店里，等你回来拿。', 'smile'],
    ['he', '师父……我把它算丢了四十年。', 'sad'],
    ['man', '那弹珠街呢？', 'smile'],
    ['he', '不拆了。不过账目一塌糊涂，总得有人来打算盘。', 'smile'],
    ['say', '第二年春天，弹珠街重新开张。门口多了一块牌子：修玩具，卖弹珠，也教打算盘。']] }
};
const LOSE = { lu: '阿橹：“浪可不会等你，再来！”', kui: '冬葵：“……你说过会再来的。”', zhuan: '转转：“嘿嘿，第三百二十二次！”', yuan: '鸢婆婆：“不急，歇口气，线还在我手里。”', he: '贺九珠：“都在我算计之中。”' };
const WINL = { lu: '阿橹：“再来一局！这次我不看浪了！”', kui: '冬葵：“下次我也要撞墙打。”', zhuan: '转转：“风车都给你打晕了！”', yuan: '鸢婆婆：“你阿公该来看看。”', he: '贺九珠扶了扶帽子：“算漏了一颗。”' };

/* ---------- 场地 ---------- */
const SKY = { // 天空、雾、光
  sky: { lo: '#fff0bd', mi: '#7adcf3', hi: '#1a80db', un: '#ccf0f5', sc: '#fffad9', sr: 0.09, st: 0, fog: 0xcdeef3, near: 90, hemi: 1.5, sun: 2.3, sunc: 0xfff1cf, cloud: '#ffffff', sea: true, hills: true },
  river: { lo: '#e9f7c8', mi: '#8fe3e0', hi: '#2f9ad0', un: '#7fd0c4', sc: '#fffbe0', sr: 0.08, st: 0, fog: 0xc6ecdc, near: 60, hemi: 1.5, sun: 2.4, sunc: 0xfff6d8, cloud: '#ffffff', sea: false, hills: true },
  ice: { lo: '#ffd9d2', mi: '#c9dcff', hi: '#6f9fe6', un: '#e8f2ff', sc: '#fff3ea', sr: 0.1, st: 0, fog: 0xe6eefc, near: 60, hemi: 1.75, sun: 1.9, sunc: 0xffe6dc, cloud: '#fff2f4', sea: false, hills: false },
  fair: { lo: '#7a4a94', mi: '#3a3f8f', hi: '#161c4e', un: '#4a3a70', sc: '#fff4c4', sr: 0.1, st: 1, fog: 0x4a3f7c, near: 60, hemi: 1.5, sun: 1.5, sunc: 0xffc98a, cloud: '#8a7fc0', sea: false, hills: false },
  street: { lo: '#ffe9bd', mi: '#9fe2f0', hi: '#3a9ae0', un: '#f3dfb4', sc: '#fffad9', sr: 0.08, st: 0, fog: 0xf3e6c8, near: 60, hemi: 1.5, sun: 2.2, sunc: 0xfff1cf, cloud: '#ffffff', sea: false, hills: false },
  tower: { lo: '#ff9a6a', mi: '#b85a9c', hi: '#3a2470', un: '#8a4a88', sc: '#fff0b0', sr: 0.13, st: 0.7, fog: 0xb0669c, near: 80, hemi: 1.45, sun: 2.0, sunc: 0xffc79a, cloud: '#ffc4b8', sea: true, hills: false }
};
const envs = {};
function buildEnv(id) {
  if (envs[id]) return envs[id];
  const g = new THREE.Group(), u = g.userData = { flow: [], spin: [], tick: null }; let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const many = (geo, col, list, ink) => { const go = (m, k) => { const im = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach((l, i) => { const sc = l[3] || 1; M.compose(V3(l[0], l[1], l[2]), q.setFromEuler(e.set(l[4] || 0, l[5] || 0, l[6] || 0)), V3(sc, sc * (l[7] || 1), sc)); im.setMatrixAt(i, M); }); im.frustumCulled = false; return im; }; const p = group(go(typeof col === 'number' ? toon(col) : col)); ink && p.add(go(inkMat(ink))); return p; };
  if (id === 'river') {
    const t = canvasTex(256, 256, (c, w) => { c.fillStyle = '#2fb3b8'; c.fillRect(0, 0, w, w); for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? '#5fd3cf' : '#eafcf6'; c.beginPath(); c.roundRect(R() * 230 - 10, R() * 230, 5 + R() * 4, 26 + R() * 60, 5); c.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 24);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(300, 440), new THREE.MeshBasicMaterial({ map: t })); w.rotation.x = -Math.PI / 2; w.position.set(0, -1.7, -140); g.add(w); u.water = t;
    [-1, 1].forEach(k => g.add(part(box(70, 5, 440), 0x6fbf5a, 0, [k * 68, -1.6, -140]), part(box(3, 4, 440), 0xd9b36a, 0, [k * 32.5, -2.2, -140])));
    for (let c = 0; c < 6; c++) { const st = [], lf = []; for (let i = 0; i < 26; i++) { const k = i % 2 ? 1 : -1, x = k * (35 + R() * 26), z = -R() * 60, h = 0.8 + R() * 0.5; st.push([x, 1 + 8 * h, z, 1, 0, 0, k * 0.05, h]); for (let j = 0; j < 4; j++) lf.push([x + (R() - 0.5) * 3, 9 + h * 6 + R() * 5 - 2, z + (R() - 0.5) * 3, 0.8 + R() * 0.7, R() * 3, R() * 3, R() * 3]); } const b = group(many(cyl(0.26, 0.32, 17, 7), c % 2 ? 0x7fc04a : 0x5fae44, st, 0.07), many(new THREE.ConeGeometry(1.0, 2.8, 5), 0x3f9a4a, lf, 0.09)); b.position.z = -c * 60; b.userData.len = 360; g.add(b); u.flow.push(b); }
    for (let i = 0; i < 12; i++) { const q = 1 + R() * 1.6, r = group(part(new THREE.DodecahedronGeometry(q, 0), 0x7d8aa0, 0.09), part(new THREE.TorusGeometry(q * 1.15, 0.16, 6, 20), new THREE.MeshBasicMaterial({ color: 0xf2fffb }), 0, [0, -0.35, 0], [Math.PI / 2, 0, 0])); r.position.set((i % 2 ? 1 : -1) * (10.5 + R() * 18), -1.3, -i * 28); r.userData.len = 336; g.add(r); u.flow.push(r); }
  }
  if (id === 'ice') {
    const t = canvasTex(512, 512, (c, w) => { c.fillStyle = '#cfe6f8'; c.fillRect(0, 0, w, w); c.strokeStyle = '#ffffff'; for (let i = 0; i < 22; i++) { c.lineWidth = 2 + R() * 4; let x = R() * w, y = R() * w; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x += (R() - 0.5) * 130, y += (R() - 0.5) * 130); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: t })); w.rotation.x = -Math.PI / 2; w.position.set(0, -1.05, -100); g.add(w);
    for (let i = 0; i < 9; i++) { const k = karst(i * 17 + 3, [0xf4f8ff, 0xe3ecfb, 0xffffff]); k.position.set((i - 4) * 34, -6, -170 - (i % 3) * 26); g.add(k); }
    const tr = [], sn = []; for (let i = 0; i < 44; i++) { const k = i % 2 ? 1 : -1, x = k * (24 + R() * 48), z = 10 - R() * 130, q = 0.9 + R() * 0.8; [0, 1, 2].forEach(j => { tr.push([x, 1.4 + j * 2.0 * q, z, q * (1 - j * 0.22)]); sn.push([x, 2.35 + j * 2.0 * q, z, q * (0.55 - j * 0.12)]); }); }
    g.add(many(new THREE.ConeGeometry(2.4, 3.6, 9), 0x3a8f86, tr, 0.09), many(new THREE.ConeGeometry(2.5, 1.9, 9), 0xffffff, sn));
    const hut = group(part(new THREE.SphereGeometry(4, 24, 12, 0, 6.3, 0, 1.57), 0xeaf4ff, 0.1), part(cyl(1.5, 1.5, 2.6, 18), 0xd3e6fa, 0.08, [0, 0.9, 3.8], [Math.PI / 2, 0, 0]), part(new THREE.CircleGeometry(1.1, 20), 0x3a4a78, 0, [0, 0.9, 5.12])); hut.position.set(-17, -1, -38); hut.rotation.y = 0.5; g.add(hut);
    const N = 420, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (R() - 0.5) * 90; pos[i * 3 + 1] = R() * 34 - 2; pos[i * 3 + 2] = 8 - R() * 80; } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.32 })); pts.frustumCulled = false; g.add(pts);
    u.tick = (dt, T) => { for (let i = 0; i < N; i++) { pos[i * 3 + 1] -= dt * (2 + i % 3); pos[i * 3] += Math.sin(T + i) * dt * 0.8; if (pos[i * 3 + 1] < -1) pos[i * 3 + 1] = 32; } pg.attributes.position.needsUpdate = true; };
  }
  if (id === 'fair' || id === 'street') {
    const day = id === 'street', t = canvasTex(256, 256, (c, w) => { c.fillStyle = day ? '#e3cfa6' : '#6b5a90'; c.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { c.fillStyle = day ? ['#d8bf90', '#e9d8b4', '#dfc89c'][(x + y * 2 + 3) % 3] : ['#75639c', '#61517f', '#7d6ba6'][(x + y * 2 + 3) % 3]; c.beginPath(); c.roundRect(x * 64 + (y % 2) * 32 + 3, y * 64 + 3, 58, 58, 9); c.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshBasicMaterial({ map: t })); w.rotation.x = -Math.PI / 2; w.position.set(0, -1.02, -60); g.add(w);
    const A = [[0xe5322d, 0xfff4d6], [0x19b5b0, 0xfff4d6], [0xffd23f, 0xe5322d], [0x8f6bff, 0xfff4d6]];
    const stall = (x, z, i, ry) => { const q = new THREE.Group(), [a, b] = A[i % 4]; q.add(part(box(7, 2.2, 3), 0xb7692a, 0.07, [0, 0.1, 0]), part(box(7.4, 0.3, 3.4), 0xe2b567, 0.05, [0, 1.35, 0])); [-3.2, 3.2].forEach(k => q.add(part(cyl(0.12, 0.12, 6, 8), 0x7a4a1c, 0.04, [k, 2, 1.4]))); for (let k = 0; k < 7; k++) q.add(part(box(1.12, 0.14, 4.4), k % 2 ? a : b, 0.03, [(k - 3) * 1.12, 5.2, 0.5], [0.32, 0, 0])); q.add(part(box(7.2, 5, 0.3), day ? 0xf3dfb4 : 0x4a3a78, 0.05, [0, 2, -1.7])); for (let k = 0; k < 5; k++) q.add(new THREE.Mesh(ball(0.42, 14), marbleMat(MARBLES[(i + k) % 8].id)).translateX((k - 2) * 1.25).translateY(1.9).translateZ(0.5)); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); };
    if (day) { [-1, 1].forEach(k => { for (let i = 0; i < 4; i++) stall(k * (12.5 + i * 0.5), -8 - i * 9.5, i + (k > 0 ? 2 : 0), -k * 1.25); });
      const shop = group(part(box(18, 10, 5), 0xf6e3bd, 0.12, [0, 4, 0]), part(box(5, 6.4, 0.4), 0x7b3f20, 0.07, [0, 2.2, 2.6]), ...[-6, 6].map(x => part(box(4, 3.6, 0.4), 0x9be0ee, 0.09, [x, 3, 2.6]))); for (let i = 0; i < 9; i++) shop.add(part(box(2.4, 0.5, 8), i % 2 ? 0x3a6f86 : 0x2f5d72, 0.05, [(i - 4) * 2.4, 9.8, 0.6], [0.3, 0, 0]));
      const sg = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#7b3f20'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd23f'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#ffd23f'; c.font = '78px "ZCOOL KuaiLe","PingFang SC","Microsoft YaHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('满记弹珠', w / 2, h / 2 + 5); }); const sm = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), new THREE.MeshBasicMaterial({ map: sg })); sm.position.set(0, 7.2, 2.75); shop.add(sm); shop.position.set(0, 0, -36); g.add(shop); }
    else { [-1, 1].forEach(k => { for (let i = 0; i < 4; i++) stall(k * (24 + i * 1.5), -16 - i * 9, i + (k > 0 ? 1 : 0), -k * 1.1); });
      // 打靶货架 + 大风车
      g.add(part(box(46, 23, 1), 0x7a2438, 0.12, [0, 7, -52])); for (let i = 0; i < 4; i++) g.add(part(box(44, 0.5, 3), 0xb7692a, 0.07, [0, -0.4 + i * 4.6, -48.5])); [-1, 1].forEach(k => g.add(part(box(2, 25, 4), 0xe5322d, 0.1, [k * 23, 8, -49])));
      for (let i = 0; i < 13; i++) g.add(part(box(3.7, 2.6, 0.5), i % 2 ? 0xffd23f : 0xe5322d, 0.07, [(i - 6) * 3.7, 19.6, -46.8], [0.25, 0, 0]));
      const m = new THREE.Group(); [0xe5322d, 0xffd23f, 0x35c76f, 0x23b7ff].forEach((c, i) => { const b = new THREE.Group(); b.add(part(box(1.9, 7.6, 0.25), c, 0.08, [0, 5.0, 0]), part(box(0.35, 9, 0.35), 0x7a4a1c, 0.05, [0, 4.4, 0.2])); b.rotation.z = i * Math.PI / 2; m.add(b); }); m.add(part(cyl(1.1, 1.1, 0.8, 22), 0xfff4d6, 0.09, [0, 0, 0.3], [Math.PI / 2, 0, 0])); m.position.set(0, 4.5, -26); g.add(m); u.mill = m; g.add(part(cyl(0.5, 0.8, 6, 12), 0x7a4a1c, 0.07, [0, 1.2, -26.8])); }
    const lan = [], rope = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) { const x = (i - 6) * 3.6, z = -10 - r * 9; lan.push([x, 14.5 - 3 * (1 - (x / 23) ** 2) + r * (day ? 1.2 : 4.2), z]); } g.add(many(ball(0.72, 14), new THREE.MeshBasicMaterial({ color: day ? 0xf0503c : 0xffa23a }), lan, 0.09), many(cyl(0.3, 0.3, 0.26, 10), 0xffd23f, lan.map(l => [l[0], l[1] + 0.72, l[2]])));
  }
  if (id === 'tower') {
    g.add(part(cyl(20, 23, 40, 10), 0x4a2f6e, 0.2, [0, -22.4, -16]), part(new THREE.TorusGeometry(20, 0.8, 8, 10), 0xf6c945, 0.12, [0, -2.4, -16], [Math.PI / 2, 0, 0]));
    const ab = new THREE.Group(); [-1, 1].forEach(k => ab.add(part(box(1.8, 26, 2), 0x7b3f20, 0.14, [k * 23, 8, 0]))); [21, 13, -5].forEach(y => ab.add(part(box(47, 1.6, 2), 0x7b3f20, 0.14, [0, y, 0]))); u.ab = [];
    for (let i = 0; i < 9; i++) { ab.add(part(cyl(0.2, 0.2, 26, 6), 0xf6c945, 0, [(i - 4) * 4.8, 8, 0])); [18, 8, 5.6, 0, -2.4].forEach((y, k) => { const b = part(lathe([[0.2, -1.1], [2.0, 0], [0.2, 1.1]], 16), k ? 0xb06cf0 : 0xf6c945, 0.1, [(i - 4) * 4.8, y, 0]); b.userData = { y, i, k }; ab.add(b); u.ab.push(b); }); } ab.position.set(0, 0, -62); g.add(ab);
    [[-30, 6, -48, 8, 0xf0a43a], [31, 2, -44, 10, 0xc7763a], [-34, -4, -30, 6, 0x8a5cc0]].forEach(([x, y, z, r, c], i) => { const q = group(part(new THREE.TorusGeometry(r, r * 0.17, 8, 30), c, 0.14), part(cyl(r * 0.24, r * 0.24, 1.4, 16), c, 0.1, null, [Math.PI / 2, 0, 0])); for (let k = 0; k < 12; k++) q.add(part(box(r * 0.26, r * 0.3, 1.6), c, 0.1, [Math.cos(k * 0.5236) * r * 1.2, Math.sin(k * 0.5236) * r * 1.2, 0], [0, 0, k * 0.5236])); for (let k = 0; k < 3; k++) q.add(part(box(r * 2, r * 0.13, 0.8), c, 0.07, null, [0, 0, k * 1.047])); q.position.set(x, y, z); q.userData.w = i % 2 ? -0.25 : 0.3; g.add(q); u.spin.push(q); });
    u.tick = (dt, T) => u.ab.forEach(b => { const { y, i, k } = b.userData; b.position.y = y + (k ? Math.max(0, Math.sin(T * 0.7 + i * 1.3)) * (k < 3 ? 0 : 1.6) : -Math.max(0, Math.sin(T * 0.6 + i * 2)) * 2); });
  }
  return envs[id] = g;
}
function buildPin(col) { const g = new THREE.Group(); g.add(part(lathe([[0.02, 0], [0.3, 0], [0.42, 0.32], [0.4, 0.7], [0.2, 1.15], [0.24, 1.4], [0.18, 1.6], [0.02, 1.68]], 16), 0xfff4d6, 0.05), part(cyl(0.225, 0.225, 0.16, 16), col, 0, [0, 1.12, 0]), part(cyl(0.425, 0.425, 0.18, 16), col, 0, [0, 0.5, 0])); g.scale.setScalar(1.15); return g; }
function buildBead() { return group(part(lathe([[0.12, -1.25], [0.62, -0.7], [0.95, 0], [0.62, 0.7], [0.12, 1.25]], 18), 0xb06cf0, 0.07), part(new THREE.TorusGeometry(0.93, 0.07, 6, 24), 0xf6c945, 0, null, [Math.PI / 2, 0, 0])); }
