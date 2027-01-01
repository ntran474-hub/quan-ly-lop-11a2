'use strict';
/* Lớp học 3D và bục vinh danh: chỉ tải thư viện khi mở. Máy không hỗ trợ WebGL thì báo và vẫn dùng được sơ đồ thường. */
const taiMa = {};
const taiTepMa = u => taiMa[u] ||= new Promise((ok, hong) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete taiMa[u]; hong(new LoiMay('Chưa tải được phần 3D. Kiểm tra mạng rồi thử lại.')); }; document.head.append(s); });
async function tai3D() { if (typeof THREE === 'undefined') await taiTepMa('three.min.js'); if (typeof MoHinh === 'undefined') await taiTepMa('mo-hinh.js'); }
const itDong = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let canh3D = null;

/** Khung dựng hình dùng chung: ánh sáng, xoay, chạm, vòng lặp tự dừng khi rời màn hình. */
function dungCanh(khung, { nen, nhin, tu, rong, khiChon }) {
  const T = THREE; let r;
  try { r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { throw new LoiMay('Trình duyệt này không hỗ trợ hình 3D. Hãy dùng thẻ Đổi chỗ ngồi.'); }
  const s = new T.Scene(), c = new T.PerspectiveCamera(32, 1, .5, 120);
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.NeutralToneMapping;
  s.background = new T.Color(nen);
  const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; s.environmentIntensity = .55;
  const d = new T.DirectionalLight('#fff4e0', 2.2); d.position.set(9, 17, 13); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.bias = -.0006; d.shadow.normalBias = .03; Object.assign(d.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 60 });
  s.add(d, new T.HemisphereLight('#ffffff', '#d5e6ec', .8));
  khung.prepend(r.domElement); r.domElement.className = 'khung-ve'; r.domElement.setAttribute('role', 'img');
  const q = new T.OrbitControls(c, r.domElement); q.enableDamping = true; q.enablePan = false; q.maxPolarAngle = 1.45; q.minPolarAngle = .35; q.minAzimuthAngle = -1.1; q.maxAzimuthAngle = 1.1;
  const nhin0 = new T.Vector3(...nhin), huong = new T.Vector3(...tu).sub(nhin0);
  const o = { s, c, r, q, dong: [], bayToi: null, song: true };
  o.ve0 = () => { const ti = khung.clientWidth / khung.clientHeight, can = rong / 2 / Math.tan(c.fov * Math.PI / 360) / ti; const xa = Math.max(huong.length(), can); q.minDistance = 4; q.maxDistance = xa * 1.35; return { p: nhin0.clone().add(huong.clone().setLength(xa)), n: nhin0.clone() }; };
  const co = () => { const w = khung.clientWidth, h = khung.clientHeight; if (!w || !h) return; r.setSize(w, h, false); c.aspect = w / h; c.updateProjectionMatrix(); };
  co(); { const v = o.ve0(); c.position.copy(v.p); q.target.copy(v.n); }
  const ro = new ResizeObserver(() => { co(); if (!o.daXoay) { const v = o.ve0(); c.position.copy(v.p); q.target.copy(v.n); } }); ro.observe(khung);
  q.addEventListener('start', () => { o.daXoay = true; o.bayToi = null; });
  o.bay = (p, n) => { o.daXoay = true; if (itDong()) { c.position.copy(p); q.target.copy(n); } else o.bayToi = { p, n }; };
  o.veGoc = () => { const v = o.ve0(); o.bay(v.p, v.n); };
  const tia = new T.Raycaster(), chuot = new T.Vector2(); let xuong = null;
  const tim = e => { const b = r.domElement.getBoundingClientRect(); chuot.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); tia.setFromCamera(chuot, c); let m = tia.intersectObjects(o.chon || [], true)[0]?.object; while (m && !m.userData.hs) m = m.parent; return m; };
  r.domElement.addEventListener('pointerdown', e => { xuong = [e.clientX, e.clientY]; });
  r.domElement.addEventListener('pointerup', e => { if (xuong && Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]) < 7) khiChon?.(tim(e)); xuong = null; });
  r.domElement.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) r.domElement.style.cursor = tim(e) ? 'pointer' : 'grab'; });
  o.huy = () => { if (!o.song) return; o.song = false; ro.disconnect(); q.dispose(); s.traverse(m => { m.geometry?.dispose(); if (m.isSprite) { m.material.map?.dispose(); m.material.dispose(); } }); pm.dispose(); r.dispose(); r.domElement.remove(); if (canh3D === o) canh3D = null; };
  const t0 = performance.now(); let truoc = 0;
  const chayVong = now => {
    if (!o.song) return; if (!r.domElement.isConnected) return o.huy();
    requestAnimationFrame(chayVong);
    if (document.hidden || now - truoc < 30) return; truoc = now;
    const t = (now - t0) / 1000;
    if (o.bayToi) { c.position.lerp(o.bayToi.p, .09); q.target.lerp(o.bayToi.n, .09); if (c.position.distanceTo(o.bayToi.p) < .03) o.bayToi = null; }
    o.dong.forEach(f => f(t)); q.update(); r.render(s, c);
  };
  r.shadowMap.needsUpdate = true; requestAnimationFrame(chayVong);
  canh3D = o; return o;
}
function bangTen(chu, { nen = '#ffffff', mau = '#0b2530', co = 1 } = {}) {
  const T = THREE, v = document.createElement('canvas'), x = v.getContext('2d'), f = '600 44px BVP, "Segoe UI", sans-serif'; x.font = f;
  const w = Math.ceil(x.measureText(chu).width) + 44; v.width = w; v.height = 68; x.font = f; x.fillStyle = nen; x.beginPath(); x.roundRect(2, 2, w - 4, 64, 32); x.fill(); x.fillStyle = mau; x.textBaseline = 'middle'; x.fillText(chu, 22, 36);
  const t = new T.CanvasTexture(v); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.set(w / 68 * .5 * co, .5 * co, 1); s.renderOrder = 5; s.raycast = () => {}; return s;
}
/** Cử động vui: nhún nhẹ, thỉnh thoảng vẫy tay; gọi nhay() để nhảy lên. */
function choSong(o, g, i) {
  const u = g.userData, y = g.position.y, lech = i * 1.7; let batDau = null;
  u.nhay = () => { batDau = -1; };
  const f = t => {
    if (batDau === -1) batDau = t; const e = batDau == null ? 9 : t - batDau;
    if (e < 2.4) { const k = Math.abs(Math.sin(e * Math.PI / .8)) * (1 - e / 2.6); g.position.y = y + k * 1.1; u.phai.rotation.z = 2.7 + Math.sin(e * 14) * .25; u.trai.rotation.z = -2.7 - Math.sin(e * 14) * .25; o.r.shadowMap.needsUpdate = true; return; }
    if (batDau != null) { batDau = null; g.position.y = y; }
    g.scale.y = u.co * (1 + Math.sin(t * 2.2 + lech) * .012); g.rotation.z = Math.sin(t * 1.1 + lech) * .03;
    const vay = Math.sin(t * .5 + lech) > .8; u.phai.rotation.z = u.gocP + (vay ? Math.sin(t * 9) * .22 : 0);
  };
  u.co = g.scale.y; if (!itDong()) o.dong.push(f); else u.nhay = () => {};
}

/** ds: [{ id, ten, nv, hang, cot, vang, phu }]; gv: tên hiển thị của thầy cô. */
async function veLop3D(khung, { ds, gv, tenLop, hienTen, khiChon }) {
  await tai3D(); await document.fonts?.load('600 44px BVP', 'Lớp ặ').catch(() => {}); if (!khung.isConnected) return null;
  canh3D?.huy();
  const T = THREE, M = MoHinh, soHang = Math.max(6, ...ds.map(h => h.hang)), sau = 2.7, z0 = 5.6, bac = .5;
  const o = dungCanh(khung, { nen: '#bfe9f3', nhin: [0, 1.7, -1.9], tu: [0, 11.5, 22.5], rong: 17.5, khiChon: m => khiChon(m?.userData.hs || null) });
  const x = c => (Math.floor((c - 1) / 2) - 1) * 5.1 + ((c - 1) % 2 - .5) * 2, zH = h => z0 - (h - 1) * sau, yH = h => (h - 1) * bac;
  const nha = new M.Khoi(), W = 17.5, sauLop = soHang * sau + 6, zS = z0 + 3.4 - sauLop / 2, zT = z0 + 3.4 - sauLop, yT = soHang * bac;
  nha.them(M.hopTron(W, .4, sauLop, .15), '#e9b678', { v: [0, -.2, zS] });
  for (let h = 2; h <= soHang; h++) { const d = zH(h) + 1.2 - zT; nha.them(M.hopTron(W - .1, bac, d, .04), h % 2 ? '#efc186' : '#e6ae6c', { v: [0, yH(h) - bac / 2, zT + d / 2] }); }
  nha.them(M.hopTron(W, 6.4, .35, .1), '#fff3d9', { v: [0, yT + 2.9, zT] }); nha.them(M.hopTron(W, .9, .4, .1), '#12a5b8', { v: [0, yT + .2, zT + .04] });
  nha.them(M.hopTron(7.4, 3.1, .25, .12), '#a8642a', { v: [0, yT + 3.1, zT + .22] }); nha.them(M.hopTron(7, 2.7, .2, .06), '#0b6b3c', { v: [0, yT + 3.1, zT + .3] });
  [-1, 1].forEach(s => { nha.them(M.hopTron(3.5, 2.9, .25, .12), '#ffffff', { v: [s * 6.1, yT + 3.1, zT + .22] }); nha.them(M.hopTron(3.1, 2.5, .2, .05), '#8fdcf0', { v: [s * 6.1, yT + 3.1, zT + .28] }); [[-.7, .9], [.5, 1.35]].forEach(([a, k]) => nha.them(M.cau(1), '#4fb38f', { v: [s * 6.1 + a, yT + 1.95 + k * .25, zT + .34], t: [.5, k, .1] })); nha.them(M.hopTron(3.1, .5, .22, .04), '#12a5b8', { v: [s * 6.1, yT + 2.08, zT + .34] }); nha.them(M.hopTron(.12, 2.5, .3, .04), '#ffffff', { v: [s * 6.1, yT + 3.1, zT + .34] }); });
  ['#c43c12', '#ffc21a', '#12a5b8', '#6a3fc0', '#0b9a55', '#e0457b', '#ffc21a', '#c43c12', '#12a5b8', '#6a3fc0', '#0b9a55'].forEach((m, i) => { const a = (i - 5) / 5; nha.them(M.day([[-.42, 0], [.42, 0], [0, -.75]], .05, .01), m, { v: [a * 8, yT + 5.75 + a * a * .3 - .3, zT + .3] }); });
  const ngoi = Object.fromEntries(ds.map(h => [h.hang + '-' + h.cot, h]));
  for (let h = 1; h <= soHang; h++) for (let b = 0; b < 3; b++) {
    const cx = (b - 1) * 5.1, y = yH(h), z = zH(h); nha.them(M.hopTron(4.1, .16, 1, .06), ['#ffd25a', '#8fdcf0', '#ffb199'][b], { v: [cx, y + 1, z + .72] }); nha.them(M.hopTron(3.7, .55, .1, .04), '#ffffff', { v: [cx, y + .66, z + 1.08] });
    [-1.85, 1.85].forEach(a => nha.them(M.hopTron(.14, .95, .8, .05), '#5b6e79', { v: [cx + a, y + .48, z + .72] }));
    [0, 1].forEach(k => { const e = ngoi[h + '-' + (b * 2 + k + 1)], gx = cx + (k - .5) * 2; nha.them(M.hopTron(1, .95, .14, .1), '#2b8fdb', { v: [gx, y + 1, z - .62] }); nha.them(M.hopTron(1, .14, .9, .06), '#2b8fdb', { v: [gx, y + .48, z - .2] }); if (e && !e.vang) { nha.them(M.hopTron(.62, .07, .44, .02), ['#c43c12', '#6a3fc0', '#0b9a55', '#1d5fc2'][(h + k + b) % 4], { v: [gx + .1, y + 1.12, z + .8], x: [0, .15 * (k ? 1 : -1), 0] }); } });
  }
  nha.them(M.hopTron(2.9, .18, 1.15, .07), '#a8642a', { v: [5.6, 1.15, z0 + 2.55] }); [-1.25, 1.25].forEach(a => nha.them(M.hopTron(.2, 1.1, 1, .05), '#8a4a1d', { v: [5.6 + a, .55, z0 + 2.55] })); nha.them(M.hopTron(.9, .14, .6, .03), '#c43c12', { v: [6.1, 1.32, z0 + 2.5], x: [0, .3, 0] }); nha.them(M.cau(.18), '#e0341c', { v: [4.8, 1.42, z0 + 2.5] });
  nha.them(M.tru(.42, .3, .7, 24), '#f4612f', { v: [-7.7, .35, z0 + 2.4] }); for (let i = 0; i < 9; i++) nha.them(M.cau(.34), i % 2 ? '#0b9a55' : '#3db87c', { v: [-7.7 + Math.cos(i * 2.4) * .35, 1 + i * .11, z0 + 2.4 + Math.sin(i * 2.4) * .35], t: [1, .9, 1] });
  o.s.add(nha.luoi());
  const bg = bangTen(`Lớp ${tenLop}`, { nen: '#0b6b3c', mau: '#ffffff', co: 2.9 }); bg.position.set(0, yT + 3.15, zT + .7); bg.material.depthTest = true; o.s.add(bg);
  const thay = M.nguoi(0); thay.position.set(2.55, 0, z0 + 2.7); thay.rotation.y = -.12; o.s.add(thay); choSong(o, thay, 3);
  const nhanGV = bangTen(gv, { nen: '#ffc21a', mau: '#2b2000' }); nhanGV.position.set(2.55, 3.35, z0 + 2.7); o.s.add(nhanGV);
  const nguoi = {}, nhan = []; o.chon = [];
  ds.forEach((h, i) => {
    const p = [x(h.cot), yH(h.hang) + .12, zH(h.hang) - .12];
    if (!h.vang) { const g = M.nguoi(h.nv, { ngoi: true }); g.position.set(...p); g.userData.hs = h.id; o.s.add(g); choSong(o, g, i); nguoi[h.id] = g; o.chon.push(g); }
    const t = bangTen(h.ten + (h.vang ? ' (vắng)' : ''), h.vang ? { nen: '#43545e', mau: '#ffffff' } : { nen: h.phu ? '#fff3d1' : '#ffffff' }); t.position.set(p[0], yH(h.hang) + .78, zH(h.hang) + 1.2); t.visible = hienTen; o.s.add(t); nhan.push(t); if (nguoi[h.id]) nguoi[h.id].userData.nhan = t;
  });
  o.hienTen = v => nhan.forEach(t => { t.visible = v; });
  const quang = new T.Mesh(new T.ConeGeometry(1.25, 7, 32, 1, true), new T.MeshBasicMaterial({ color: '#ffe17a', transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false })); quang.visible = false; quang.raycast = () => {}; o.s.add(quang);
  o.chieu = (id, rieng) => { const g = nguoi[id]; quang.visible = !!g; if (g) quang.position.set(g.position.x, g.position.y + 3.5, g.position.z); nhan.forEach(t => { t.visible = o.dangHien && !rieng; }); if (g?.userData.nhan) g.userData.nhan.visible = true; };
  o.dangHien = hienTen;
  o.toiGan = id => { const g = nguoi[id]; if (!g) return; const n = new T.Vector3(g.position.x, g.userData.gocY + 1.6, g.position.z); o.bay(n.clone().add(new T.Vector3(.6, 2.6, 8.5)), n); };
  Object.values(nguoi).forEach(g => { g.userData.gocY = g.position.y; }); o.nhay = id => nguoi[id]?.userData.nhay(); o.r.domElement.setAttribute('aria-label', `Lớp học 3D, ${ds.length} học sinh`);
  o.s.updateMatrixWorld(); o.r.shadowMap.needsUpdate = true; return o;
}

async function veBuc3D(khung, ds) { // ds: tối đa 3 [{ id, ten, nv, diem }]
  await tai3D(); await document.fonts?.load('600 44px BVP', 'Lớp ặ').catch(() => {}); if (!khung.isConnected) return null;
  canh3D?.huy();
  const M = MoHinh, o = dungCanh(khung, { nen: '#d9ccff', nhin: [0, 2.1, 0], tu: [0, 3.8, 13.5], rong: 8.6 }), k = new M.Khoi(), cao = [1.9, 1.3, .9], vt = [0, -2.35, 2.35], mau = ['#ffc21a', '#b9c9d6', '#e08a4a'];
  k.them(M.tru(5.4, 5.7, .4, 64), '#6a3fc0', { v: [0, -.2, 0] }); k.them(M.tru(4.9, 4.9, .1, 64), '#8a63dc', { v: [0, .03, 0] });
  [0, 1, 2].forEach(i => { k.them(M.hopTron(2.2, cao[i], 2, .14), mau[i], { v: [vt[i], cao[i] / 2, 0] }); k.them(M.hopTron(1.3, .55, .1, .1), '#ffffff', { v: [vt[i], cao[i] * .5, 1] }); });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 3.4 + (i % 5) * .5; k.them(M.hopTron(.16, .05, .1, .02), ['#c43c12', '#ffc21a', '#12a5b8', '#0b9a55', '#e0457b'][i % 5], { v: [Math.cos(a) * q, .1, Math.sin(a) * q], x: [0, a, 0] }); }
  const cup = M.doVat('cup'); cup.scale.setScalar(.55); cup.position.set(0, .62, 2.3); cup.rotation.y = .2; o.s.add(k.luoi(), cup);
  if (!itDong()) o.dong.push(t => { cup.rotation.y = t * .8; });
  ds.forEach((h, i) => { const g = M.nguoi(h.nv); g.position.set(vt[i], cao[i], 0); g.userData.hs = h.id; o.s.add(g); choSong(o, g, i); const so = bangTen(String(i + 1), { co: .9 }); so.position.set(vt[i], cao[i] * .5, 1.15); so.material.depthTest = true; const t = bangTen(h.ten, { nen: i ? '#ffffff' : '#ffc21a' }); t.position.set(vt[i], cao[i] + 2.95, 0); o.s.add(so, t); if (!i) setTimeout(() => g.userData.nhay(), 500); });
  o.r.domElement.setAttribute('aria-label', 'Bục vinh danh: ' + ds.map((h, i) => `${i + 1}. ${h.ten}`).join(', ')); o.r.shadowMap.needsUpdate = true; return o;
}
