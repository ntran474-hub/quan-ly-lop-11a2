'use strict';
/* Mô hình 3D tự dựng: nhân vật thầy trò và đồ vật. Mỗi mô hình gộp thành vài khối tô màu theo đỉnh nên chạy nhẹ trên điện thoại. */
const MoHinh = (() => {
  const T = THREE, PI = Math.PI;
  /** Gom nhiều khối thành một, mỗi khối một màu. */
  class Khoi {
    constructor() { this.ds = []; }
    them(g, mau, { v = [0, 0, 0], x = [0, 0, 0], t = 1, m } = {}) {
      g = g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
      const o = new T.Object3D(); o.position.set(...v); o.rotation.set(...x); Array.isArray(t) ? o.scale.set(...t) : o.scale.setScalar(t); o.updateMatrix();
      g.applyMatrix4(o.matrix); if (m) g.applyMatrix4(m);
      const c = new T.Color(mau), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new T.BufferAttribute(a, 3)); this.ds.push(g); return this;
    }
    luoi(vl = vatLieu) { const g = T.mergeGeometries(this.ds); this.ds.forEach(x => x.dispose()); const l = new T.Mesh(g, vl); l.castShadow = l.receiveShadow = true; return l; }
  }
  const vatLieu = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, side: T.DoubleSide });
  const bong = new T.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .05, side: T.DoubleSide });
  const cau = (r = 1, a = 24, b = 18, ...c) => new T.SphereGeometry(r, a, b, ...c);
  const hopTron = (w, h, d, r = .1) => new T.RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const tru = (a, b, h, n = 32) => new T.CylinderGeometry(a, b, h, n);
  const nuaTron = (r, d, tu = PI, goc = PI) => { const s = new T.Shape(); s.absarc(0, 0, r, tu, tu + goc, false); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }); };
  const day = (ds, d, v = .05) => { const s = new T.Shape(); ds.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: v > 0, bevelSize: v, bevelThickness: v, bevelSegments: 3 }).translate(0, 0, -d / 2); };
  const sao = (R, r, d, v) => day(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, k = i % 2 ? r : R; return [Math.cos(a) * k, Math.sin(a) * k]; }), d, v);

  // ───────── Nhân vật: 0 là thầy chủ nhiệm, 1 đến 30 là nam, 31 đến 50 là nữ ─────────
  const DA = ['#f6c7a3', '#f1b88f', '#e9a97e', '#fbd3b4'], TOC = ['#1d1716', '#2c1d17', '#3b251a', '#161a22'], R = .62;
  const tinh = n => { const nu = n > 30, k = nu ? n - 31 : n - 1; return n ? { nu, kieu: k % 10, da: DA[(k * 3 + (k / 10 | 0)) % 4], toc: TOC[(k + (k / 10 | 0) * 2) % 4], mat: [0, 1, 0, 2][(k + (k / 10 | 0)) % 4], mieng: (k + (k / 5 | 0)) % 3, kinh: [3, 12, 24].includes(k), dang: (k + (k / 10 | 0) * 3) % 6 } : { thay: true, kieu: 0, da: DA[0], toc: TOC[0], mat: 0, mieng: 0, kinh: true, dang: 0 }; };
  function trenDau(ngang, doc, sau = 0) { // vị trí trên mặt, hướng ra ngoài
    const o = new T.Object3D(), r = R + sau; o.position.set(Math.sin(ngang) * Math.cos(doc) * r, Math.sin(doc) * r, Math.cos(ngang) * Math.cos(doc) * r); o.lookAt(o.position.clone().multiplyScalar(2)); o.updateMatrix(); return o.matrix;
  }
  function dau(k, p) {
    const D = new T.Matrix4().makeTranslation(0, 1.78, 0), them = (g, c, o = {}) => k.them(g, c, { ...o, m: o.m ? D.clone().multiply(o.m) : D }), toc = p.toc;
    them(cau(R, 40, 30), p.da, { t: [1.02, .97, .96] });
    [-1, 1].forEach(s => them(cau(.13), p.da, { v: [s * .62, -.06, 0], t: [.6, 1, .8] }));
    // mắt, mày, má, mũi, miệng
    [-1, 1].forEach(s => {
      const nhay = p.mat === 2 && s === 1, cuoi = p.mat === 1 || nhay;
      if (cuoi) them(new T.TorusGeometry(.085, .024, 8, 20, PI), '#2a1a16', { m: trenDau(s * .36, .03, .0), t: [1, .9, 1] });
      else { them(cau(.088), '#241815', { m: trenDau(s * .36, .05, -.035), t: [.82, 1.15, .6] }); them(cau(.03), '#ffffff', { m: trenDau(s * .36 - .04, .11, .012) }); them(cau(.015), '#ffffff', { m: trenDau(s * .36 + .05, .0, .012) }); }
      them(new T.TorusGeometry(.1, .018, 6, 14, PI * .6), toc, { m: trenDau(s * .36, .27, -.01), x: [0, 0, PI * .2] });
      them(cau(.085), '#f58f83', { m: trenDau(s * .58, -.2, -.055), t: [1.15, .75, .7] });
    });
    them(cau(.04), p.da === DA[2] ? '#d98f65' : '#eba27c', { m: trenDau(0, -.06, 0) });
    if (p.mieng === 2) them(new T.TorusGeometry(.13, .022, 8, 20, PI), '#7c2320', { m: trenDau(0, -.24, -.012), x: [0, 0, PI] });
    else { const r = p.mieng ? .13 : .165; them(nuaTron(r, .05), '#7c1f22', { m: trenDau(0, -.25, -.05 + .012) }); them(nuaTron(r * .88, .05, PI, PI).scale(1, .32, 1), '#ffffff', { m: trenDau(0, -.25, -.05 + .02) }); them(cau(r * .5, 16, 12), '#ef6a6a', { m: trenDau(0, -.25, -.012), v: [0, -r * .68, 0], t: [1, .5, .35] }); }
    if (p.kinh) { [-1, 1].forEach(s => them(new T.TorusGeometry(.165, .022, 10, 28), p.thay ? '#2b3350' : '#c43c12', { m: trenDau(s * .36, .05, .05) })); them(new T.TorusGeometry(.06, .018, 8, 12, PI), p.thay ? '#2b3350' : '#c43c12', { m: trenDau(0, .07, .07) }); }
    // tóc
    const mu = (goc, nghieng, r = 1.07) => them(cau(R * r, 40, 24, 0, PI * 2, 0, goc), toc, { x: [nghieng, 0, 0], t: [1.03, 1, 1] });
    const bui = (x, y, z, r, t = 1) => them(cau(r, 18, 14), toc, { v: [x, y, z], t });
    const maiXeo = (s = 1) => { them(cau(.3), toc, { v: [s * .16, .46, .4], t: [1.35, .55, .62], x: [.35, 0, s * .32] }); them(cau(.2), toc, { v: [-s * .32, .4, .38], t: [.9, .6, .6], x: [.3, 0, -s * .5] }); };
    if (!p.nu) {
      mu(1.66, p.kieu === 3 ? -.5 : -.6);
      if (p.thay) { maiXeo(1); bui(.1, .6, .2, .3, [1.3, .5, 1]); }
      else if (p.kieu === 0) maiXeo(1);
      else if (p.kieu === 1) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; them(new T.ConeGeometry(.15, .36, 10), toc, { v: [Math.cos(a) * .3, .6, Math.sin(a) * .3 + .02], x: [Math.sin(a) * .7, 0, -Math.cos(a) * .7] }); }
      else if (p.kieu === 2) for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 1 - i / 22 * .78, q = Math.sqrt(1 - y * y); bui(Math.cos(a) * q * R, y * R + .04, Math.sin(a) * q * R - .05, .17); }
      else if (p.kieu === 3) [-.42, -.21, 0, .21, .42].forEach(x => bui(x, .41, .45 - Math.abs(x) * .35, .15, [1, 1.05, .6]));
      else if (p.kieu === 4) { bui(0, .6, .32, .3, [1.35, .72, .8]); bui(.14, .7, .22, .22, [1.3, .7, .9]); }
      else if (p.kieu === 5) [-1, 1].forEach(s => them(cau(.25), toc, { v: [s * .25, .42, .41], t: [1.1, .55, .55], x: [.3, 0, -s * .55] }));
      else if (p.kieu === 6) [-.28, 0, .28].forEach(x => bui(x, .5, .36, .15, [1.1, .7, .6]));
      else if (p.kieu === 7) for (let i = 0; i < 6; i++) bui(0, .5 + Math.sin(i / 5 * PI) * .22, .46 - i * .17, .17, [.95, 1, 1]);
      else if (p.kieu === 8) { maiXeo(-1); bui(0, .62, -.05, .3, [1.4, .6, 1.3]); bui(-.5, .2, .1, .16); bui(.5, .2, .1, .16); }
      else { maiXeo(1); them(new T.TorusGeometry(.66, .05, 10, 30, PI), '#c43c12', { v: [0, .02, 0] }); [-1, 1].forEach(s => { them(tru(.2, .2, .14, 24), '#ffc21a', { v: [s * .68, -.02, 0], x: [0, 0, PI / 2] }); }); }
    } else {
      mu(1.74, -.55, 1.08);
      if (p.kieu % 3 === 0) [-.38, -.19, 0, .19, .38].forEach(x => bui(x, .42, .45 - Math.abs(x) * .35, .15, [1, 1, .55])); else if (p.kieu % 3 === 1) maiXeo(1); else [-1, 1].forEach(s => them(cau(.26), toc, { v: [s * .27, .4, .4], t: [1.1, .6, .55], x: [.3, 0, -s * .6] }));
      const dai = (y, r, h) => { them(new T.CapsuleGeometry(r, h, 8, 20), toc, { v: [0, y, -.26], t: [1.35, 1, .72] }); [-1, 1].forEach(s => them(new T.CapsuleGeometry(.13, h * .8, 6, 14), toc, { v: [s * .55, y + .12, .04] })); };
      const no = (x, y, z, c, t = 1) => { [-1, 1].forEach(s => them(new T.ConeGeometry(.11 * t, .2 * t, 14), c, { v: [x + s * .1 * t, y, z], x: [0, 0, s * PI / 2] })); them(cau(.055 * t), c, { v: [x, y, z] }); };
      if (p.kieu === 0) dai(-.12, .42, .22);
      if (p.kieu === 1) { bui(0, .42, -.62, .2); them(new T.CapsuleGeometry(.17, .55, 8, 16), toc, { v: [0, .0, -.84], x: [.25, 0, 0] }); them(new T.TorusGeometry(.13, .05, 8, 18), '#c43c12', { v: [0, .38, -.68], x: [.6, 0, 0] }); }
      if (p.kieu === 2) [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) bui(s * (.6 + i * .015), -.2 - i * .19, .1, .135 - i * .012); no(s * .64, -.84, .12, '#ffc21a', .8); });
      if (p.kieu === 3 || p.kieu === 8) dai(-.38, .42, .55);
      if (p.kieu === 8) { them(new T.TorusGeometry(.665, .055, 10, 36, PI), '#e0457b', { v: [0, .05, .04], x: [-.18, 0, 0] }); no(.36, .6, .1, '#e0457b', 1); }
      if (p.kieu === 4) { bui(0, .78, -.16, .27); them(new T.TorusGeometry(.19, .05, 8, 20), '#6a3fc0', { v: [0, .62, -.13], x: [PI / 2 - .2, 0, 0] }); }
      if (p.kieu === 5) [-1, 1].forEach(s => { bui(s * .46, .56, -.05, .23); });
      if (p.kieu === 6) { bui(.6, .22, -.2, .17); them(new T.CapsuleGeometry(.15, .5, 8, 16), toc, { v: [.74, -.14, -.12], x: [0, 0, .18] }); no(.62, .28, -.08, '#007685', .9); }
      if (p.kieu === 7) for (let i = 0; i < 20; i++) { const a = PI * .12 - i / 19 * PI * 1.24 + 0, h = i % 2; bui(Math.cos(a) * .62, -.08 - h * .24, Math.sin(a) * .58 - .02, .19); }
      if (p.kieu === 9) [-1, 1].forEach(s => { bui(s * .64, .3, -.08, .14); them(new T.CapsuleGeometry(.15, .32, 8, 16), toc, { v: [s * .8, .06, -.08], x: [0, 0, s * .35] }); them(new T.TorusGeometry(.1, .045, 8, 16), '#c43c12', { v: [s * .66, .28, -.08], x: [0, PI / 2, 0] }); });
      if (p.kieu === 3) them(sao(.1, .05, .03, .012), '#ffc21a', { v: [.4, .36, .47], x: [-.2, .6, 0] });
    }
  }
  const DANG = [[.25, 2.55], [2.5, 2.5], [.3, 1.9], [.75, 2.7], [2.2, .3], [2.75, 2.75]]; // góc giơ tay trái, phải
  function nguoi(n, { ngoi = false } = {}) {
    const p = tinh(n), g = new T.Group(), k = new Khoi(), ao = p.thay ? '#8fc7ee' : '#ffffff', quan = p.thay ? '#3a3f58' : '#20325c';
    dau(k, p);
    k.them(tru(.15, .17, .2, 20), p.da, { v: [0, 1.17, 0] });
    k.them(new T.CapsuleGeometry(.33, .32, 10, 28), ao, { v: [0, .84, 0], t: [1.02, 1, .82] });
    [-1, 1].forEach(s => k.them(hopTron(.2, .08, .06, .03), ao, { v: [s * .1, 1.14, .2], x: [.5, 0, -s * .55] }));
    if (p.thay) { k.them(day([[-.05, 0], [.05, 0], [.085, -.36], [0, -.46], [-.085, -.36]], .02, .012), '#c43c12', { v: [0, 1.08, .27], x: [-.06, 0, 0] }); k.them(cau(.055), '#a82e0a', { v: [0, 1.1, .27] }); }
    else { k.them(cau(.045), '#d92d20', { v: [.16, .96, .255] }); if (p.nu) k.them(day([[-.14, .06], [0, 0], [.14, .06], [.14, -.07], [0, -.01], [-.14, -.07]], .02, .012), '#20325c', { v: [0, 1.09, .27] }); else [0, 1, 2].forEach(i => k.them(cau(.016, 8, 6), '#9fb3c8', { v: [0, 1.02 - i * .13, .28] })); }
    if (!ngoi) {
      if (p.nu) { k.them(tru(.3, .47, .36, 28), quan, { v: [0, .5, 0], t: [1, 1, .88] }); [-1, 1].forEach(s => { k.them(new T.CapsuleGeometry(.095, .24, 6, 14), p.da, { v: [s * .16, .23, 0] }); k.them(tru(.105, .105, .12, 16), '#ffffff', { v: [s * .16, .15, 0] }); }); }
      else { k.them(new T.CapsuleGeometry(.325, .05, 8, 24), quan, { v: [0, .56, 0], t: [1.02, .8, .84] }); [-1, 1].forEach(s => k.them(new T.CapsuleGeometry(.135, .28, 6, 16), quan, { v: [s * .17, .29, 0] })); }
      [-1, 1].forEach(s => { k.them(cau(.15), p.thay ? '#4a2c1c' : p.nu ? '#c43c12' : '#2b6fd6', { v: [s * .17, .08, .05], t: [.9, .55, 1.3] }); k.them(cau(.155), '#f4f6f8', { v: [s * .17, .03, .05], t: [.92, .28, 1.32] }); });
    } else k.them(new T.CapsuleGeometry(.3, .1, 6, 20), quan, { v: [0, .5, .1], t: [1.05, .8, 1.1] });
    g.add(k.luoi());
    const tay = (s, goc) => { const t = new Khoi(); t.them(new T.CapsuleGeometry(.105, .17, 6, 16), ao, { v: [0, -.13, 0] }); t.them(new T.CapsuleGeometry(.082, .2, 6, 14), p.da, { v: [0, -.32, 0] }); t.them(cau(.115), p.da, { v: [0, -.5, 0] }); t.them(cau(.045), p.da, { v: [-s * .09, -.46, .05] }); const l = t.luoi(); l.position.set(s * .36, 1.03, 0); l.rotation.z = s * goc; g.add(l); return l; };
    const [a, b] = DANG[p.dang]; g.userData = { n, p, trai: tay(-1, a), phai: tay(1, b), gocT: a, gocP: b };
    if (p.thay) { const s = new Khoi(); s.them(hopTron(.34, .44, .1, .03), '#c43c12'); s.them(hopTron(.31, .41, .07, .02), '#fff8ea', { v: [.025, 0, 0] }); const l = s.luoi(); l.position.set(-.5, .62, .16); l.rotation.set(.1, .3, .15); g.add(l); g.scale.setScalar(1.12); }
    return g;
  }

  // ───────── Đồ vật dùng làm biểu tượng ─────────
  const DO = {
    tongQuan(k) { k.them(hopTron(2, .22, 1.1, .1), '#ffffff', { v: [0, -.95, 0] }); [['#ffc21a', .7], ['#f4612f', 1.15], ['#12a5b8', 1.65]].forEach(([c, h], i) => k.them(hopTron(.46, h, .5, .12), c, { v: [(i - 1) * .58, -.84 + h / 2, 0] })); k.them(sao(.34, .17, .12, .05), '#ffc21a', { v: [-.55, .55, .1], x: [0, .2, .2] }); },
    hoSo(k) { k.them(hopTron(1.9, 1.5, .2, .14), '#1d5fc2', { v: [0, .0, -.1] }); k.them(hopTron(.9, .3, .2, .1), '#1d5fc2', { v: [-.45, .78, -.1] }); k.them(hopTron(1.6, 1.25, .12, .08), '#ffffff', { v: [0, .1, .05], x: [0, 0, .05] }); k.them(hopTron(1.95, 1.05, .2, .14), '#4b8ff0', { v: [0, -.28, .22], x: [-.12, 0, 0] }); k.them(cau(.2), '#f6c7a3', { v: [0, -.08, .38] }); k.them(cau(.21, 20, 12, 0, PI * 2, 0, 1.5), '#2c1d17', { v: [0, -.05, .37], x: [-.3, 0, 0] }); k.them(new T.CapsuleGeometry(.2, .12, 8, 16), '#ffffff', { v: [0, -.48, .32], x: [0, 0, PI / 2] }); },
    neNep(k) { k.them(hopTron(1.5, 1.95, .2, .16), '#c43c12'); k.them(hopTron(1.24, 1.6, .1, .06), '#ffffff', { v: [0, -.08, .12] }); k.them(hopTron(.7, .28, .28, .1), '#ffc21a', { v: [0, .9, .1] }); [0, 1, 2].forEach(i => { const y = .4 - i * .46; k.them(hopTron(.28, .28, .1, .06), '#0b9a55', { v: [-.36, y, .2] }); k.them(day([[-.09, 0], [-.03, -.07], [.1, .08], [.07, .11], [-.03, 0], [-.06, .03]], .03, .008), '#ffffff', { v: [0 - .36, y, .27] }); k.them(hopTron(.55, .1, .06, .04), '#b9c9d3', { v: [.18, y, .18] }); }); },
    hocTap(k) { [['#6a3fc0', 1.9, 0], ['#ffc21a', 1.7, .1], ['#12a5b8', 1.55, -.12]].forEach(([c, w, r], i) => { k.them(hopTron(w, .36, 1.2, .1), c, { v: [0, -.85 + i * .38, 0], x: [0, r, 0] }); k.them(hopTron(w - .1, .24, 1.16, .03), '#fff8ea', { v: [.0, -.85 + i * .38, .06], x: [0, r, 0] }); }); k.them(tru(.4, .44, .3, 24), '#20325c', { v: [0, .38, 0] }); k.them(hopTron(1.25, .1, 1.25, .04), '#2f4a9a', { v: [0, .58, 0], x: [0, PI / 4, 0] }); k.them(tru(.02, .02, .5, 8), '#ffc21a', { v: [.62, .36, .25] }); k.them(cau(.09), '#ffc21a', { v: [.62, .1, .25] }); },
    lopHoc(k) { k.them(hopTron(2, 1.25, .16, .1), '#a8642a', { v: [0, .35, -.3] }); k.them(hopTron(1.78, 1.03, .1, .05), '#0b7a43', { v: [0, .35, -.2] }); k.them(hopTron(.8, .07, .03, .02), '#ffffff', { v: [-.3, .58, -.13], x: [0, 0, .04] }); k.them(hopTron(.5, .07, .03, .02), '#ffc21a', { v: [-.4, .32, -.13] }); k.them(hopTron(1.25, .14, .62, .06), '#ffc21a', { v: [.15, -.42, .45] }); [[-.38, .22], [.68, .22], [-.38, .68], [.68, .68]].forEach(([x, z]) => k.them(tru(.045, .045, .62, 10), '#43545e', { v: [x, -.75, z] })); k.them(hopTron(.42, .1, .32, .03), '#f4612f', { v: [0, -.3, .45], x: [0, .3, 0] }); },
    khuMat(k) { k.them(new T.TorusGeometry(.48, .14, 16, 32, PI), '#cfd9e0', { v: [0, .32, 0] }); [-1, 1].forEach(s => k.them(tru(.14, .14, .4, 20), '#cfd9e0', { v: [s * .48, .16, 0] })); k.them(hopTron(1.6, 1.25, .75, .28), '#c42a5c', { v: [0, -.45, 0] }); k.them(tru(.2, .2, .1, 24), '#ffc21a', { v: [0, -.34, .38], x: [PI / 2, 0, 0] }); k.them(hopTron(.14, .42, .1, .05), '#ffc21a', { v: [0, -.58, .38] }); },
    viecChung(k) { k.them(hopTron(1.8, 1.7, .4, .2), '#ffffff', { v: [0, -.1, 0] }); k.them(hopTron(1.82, .55, .44, .2), '#f08c1a', { v: [0, .56, 0] }); [-.45, .45].forEach(x => k.them(new T.CapsuleGeometry(.07, .3, 6, 12), '#43545e', { v: [x, .86, .05] })); for (let i = 0; i < 9; i++) k.them(hopTron(.32, .26, .1, .07), i === 4 ? '#c43c12' : i === 7 ? '#0b9a55' : '#cfe3ea', { v: [(i % 3 - 1) * .48, .1 - (i / 3 | 0) * .38, .2] }); },
    baoCao(k) { k.them(hopTron(1.45, 1.9, .14, .12), '#ffffff', { x: [0, 0, .06] }); k.them(hopTron(.85, .14, .06, .05), '#2f4a9a', { v: [-.15, .66, .1], x: [0, 0, .06] }); [[.35, '#12a5b8'], [.6, '#ffc21a'], [.85, '#f4612f']].forEach(([h, c], i) => k.them(hopTron(.24, h, .16, .06), c, { v: [-.36 + i * .34, -.62 + h / 2, .14] })); k.them(tru(.11, .11, 1.1, 16), '#4764bd', { v: [.78, -.1, .35], x: [0, 0, -.5] }); k.them(new T.ConeGeometry(.11, .22, 16), '#f6c7a3', { v: [.47, -.67, .35], x: [0, 0, PI - .5] }); },
    caiDat(k) { k.them(new T.TorusGeometry(.55, .24, 16, 40), '#7c93a1'); for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.them(hopTron(.36, .4, .4, .1), '#7c93a1', { v: [Math.cos(a) * .85, Math.sin(a) * .85, 0], x: [0, 0, a - PI / 2] }); } k.them(tru(.2, .2, .3, 24), '#ffc21a', { x: [PI / 2, 0, 0] }); },
    goiTen(k) { const c = ['#f4612f', '#ffc21a', '#12a5b8', '#6a3fc0', '#0b9a55', '#e0457b', '#2b8fdb', '#f08c1a']; c.forEach((m, i) => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(Math.cos(i * PI / 4) * .98, Math.sin(i * PI / 4) * .98); s.absarc(0, 0, .98, i * PI / 4, (i + 1) * PI / 4, false); s.closePath(); k.them(new T.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false, curveSegments: 12 }), m); }); k.them(new T.TorusGeometry(1, .09, 12, 48), '#ffffff', { v: [0, 0, .1] }); k.them(cau(.2), '#ffffff', { v: [0, 0, .22] }); k.them(new T.ConeGeometry(.2, .42, 20), '#c43c12', { v: [0, 1.02, .24], x: [0, 0, PI] }); },
    nhom(k) { [['#12a5b8', -.62, -.15], ['#f4612f', .62, -.15], ['#ffc21a', 0, .2]].forEach(([c, x, z], i) => { const s = i === 2 ? 1.1 : .9; k.them(cau(.36 * s), DA[i], { v: [x, .42 * s, z] }); k.them(cau(.38 * s, 24, 14, 0, PI * 2, 0, 1.5), TOC[i], { v: [x, .46 * s, z - .02], x: [-.35, 0, 0] }); k.them(new T.CapsuleGeometry(.4 * s, .35 * s, 10, 24), c, { v: [x, -.52, z], t: [1, 1, .8] }); }); },
    gio(k) { k.them(tru(.85, .85, .42, 40), '#c43c12', { x: [PI / 2, 0, 0] }); k.them(tru(.7, .7, .1, 40), '#ffffff', { v: [0, 0, .2], x: [PI / 2, 0, 0] }); k.them(hopTron(.09, .46, .06, .04), '#20325c', { v: [0, .2, .28] }); k.them(hopTron(.09, .36, .06, .04), '#20325c', { v: [.14, -.06, .28], x: [0, 0, -2] }); k.them(cau(.08), '#ffc21a', { v: [0, 0, .3] }); [-1, 1].forEach(s => { k.them(cau(.32, 24, 12, 0, PI * 2, 0, PI / 2), '#ffc21a', { v: [s * .58, .72, 0], x: [0, 0, -s * .68] }); k.them(new T.CapsuleGeometry(.09, .22, 6, 12), '#43545e', { v: [s * .5, -.86, 0], x: [0, 0, s * .5] }); }); },
    huyHieu(k) { [-1, 1].forEach(s => k.them(day([[-.24, .7], [.24, .7], [.24, -.6], [0, -.38], [-.24, -.6]], .08, .02), s > 0 ? '#c43c12' : '#f4612f', { v: [s * .32, -.5, -.12], x: [0, 0, s * .3] })); k.them(tru(.74, .74, .24, 40), '#ffc21a', { v: [0, .28, 0], x: [PI / 2, 0, 0] }); k.them(new T.TorusGeometry(.72, .1, 12, 40), '#f0a500', { v: [0, .28, .06] }); k.them(sao(.42, .2, .1, .05), '#ffffff', { v: [0, .28, .2] }); },
    tiengOn(k) { k.them(new T.CapsuleGeometry(.42, .55, 12, 28), '#12a5b8', { v: [0, .35, 0] }); [0, 1, 2].forEach(i => k.them(new T.TorusGeometry(.425, .03, 8, 32), '#c9f0f5', { v: [0, .7 - i * .2, 0], x: [PI / 2, 0, 0] })); k.them(new T.TorusGeometry(.64, .075, 12, 32, PI), '#43545e', { v: [0, .12, 0], x: [0, 0, PI] }); k.them(tru(.075, .075, .4, 14), '#43545e', { v: [0, -.7, 0] }); k.them(tru(.45, .52, .16, 32), '#ffc21a', { v: [0, -.95, 0] }); },
    cup(k) { k.them(tru(.62, .3, .85, 36), '#ffc21a', { v: [0, .42, 0] }); k.them(new T.TorusGeometry(.62, .07, 12, 36), '#ffd75a', { v: [0, .84, 0], x: [PI / 2, 0, 0] }); k.them(cau(.3), '#ffc21a', { v: [0, 0, 0], t: [1, .7, 1] }); [-1, 1].forEach(s => k.them(new T.TorusGeometry(.3, .075, 12, 24), '#f0a500', { v: [s * .68, .45, 0] })); k.them(tru(.1, .16, .4, 20), '#f0a500', { v: [0, -.32, 0] }); k.them(hopTron(.95, .36, .7, .1), '#8a4a1d', { v: [0, -.7, 0] }); k.them(sao(.27, .13, .06, .03), '#ffffff', { v: [0, .48, .56], x: [-.28, 0, 0] }); },
    banh(k) { k.them(tru(.85, .85, .55, 40), '#f58fb0', { v: [0, -.55, 0] }); k.them(tru(.6, .6, .45, 40), '#fff3d1', { v: [0, -.05, 0] }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.them(cau(.16), '#ffffff', { v: [Math.cos(a) * .76, -.28, Math.sin(a) * .76] }); } for (let i = 0; i < 9; i++) { const a = i * PI / 4.5; k.them(cau(.12), '#c43c12', { v: [Math.cos(a) * .5, .2, Math.sin(a) * .5] }); } [['#12a5b8', -.25], ['#6a3fc0', 0], ['#0b9a55', .25]].forEach(([c, x]) => { k.them(tru(.05, .05, .42, 12), c, { v: [x, .42, 0] }); k.them(cau(.075), '#ffc21a', { v: [x, .7, 0], t: [1, 1.5, 1] }); }); },
    canhBao(k) { k.them(tru(.9, .9, .25, 40), '#43545e', { v: [0, -.8, 0] }); k.them(new T.CapsuleGeometry(.58, .4, 14, 32), '#e0341c', { v: [0, -.15, 0] }); k.them(hopTron(.17, .5, .12, .07), '#ffffff', { v: [0, .12, .56] }); k.them(cau(.11), '#ffffff', { v: [0, -.32, .58] }); [-1, 0, 1].forEach(s => k.them(new T.CapsuleGeometry(.07, .22, 6, 12), '#ffc21a', { v: [s * .85, .85 - Math.abs(s) * .3, 0], x: [0, 0, -s * .9] })); },
    coMat(k) { k.them(tru(.9, .9, .3, 40), '#0b9a55', { x: [PI / 2, 0, 0] }); k.them(new T.TorusGeometry(.88, .1, 12, 44), '#57c98d', { v: [0, 0, .08] }); k.them(day([[-.48, 0], [-.14, -.36], [.52, .32], [.36, .48], [-.14, -.04], [-.32, .16]], .12, .05), '#ffffff', { v: [0, -.03, .24] }); },
    vang(k) { k.them(hopTron(1.5, .2, .9, .1), '#f08c1a', { v: [0, -.25, .1] }); k.them(hopTron(1.5, 1.05, .2, .14), '#ffc21a', { v: [0, .5, -.35], x: [-.1, 0, 0] }); [[-.6, -.25], [.6, -.25], [-.6, .45], [.6, .45]].forEach(([x, z]) => k.them(tru(.07, .07, .7, 12), '#8a4a1d', { v: [x, -.68, z] })); },
    duyet(k) { k.them(hopTron(1.7, 1.2, .3, .2), '#6a3fc0', { v: [0, -.2, 0] }); k.them(day([[-.72, .32], [0, -.28], [.72, .32]], .08, .03), '#9a76e6', { v: [0, .02, .18] }); k.them(cau(.36), '#c43c12', { v: [.72, .52, .2] }); k.them(hopTron(.1, .3, .08, .04), '#ffffff', { v: [.72, .52, .55] }); },
    phuHuynh(k) { [[-.42, '#007685', 1.1, false], [.48, '#e0457b', 1, true]].forEach(([x, c, s, nu], i) => { k.them(cau(.34 * s), DA[i], { v: [x, .5 * s, -.1] }); k.them(cau(.37 * s, 24, 14, 0, PI * 2, 0, nu ? 1.9 : 1.5), TOC[i], { v: [x, .53 * s, -.13], x: [-.35, 0, 0] }); k.them(new T.CapsuleGeometry(.38 * s, .55 * s, 10, 24), c, { v: [x, -.5, -.1], t: [1, 1, .8] }); }); k.them(cau(.27), DA[3], { v: [.02, -.18, .42] }); k.them(cau(.29, 24, 14, 0, PI * 2, 0, 1.5), TOC[2], { v: [.02, -.15, .4], x: [-.35, 0, 0] }); k.them(new T.CapsuleGeometry(.25, .25, 10, 20), '#ffc21a', { v: [.02, -.78, .4] }); }
  };
  function doVat(ten) { const k = new Khoi(); DO[ten](k); return k.luoi(bong); }

  // ───────── Cảnh vịnh Hạ Long ─────────
  function nuiDa(s, c1, c2) { // khối núi đá vôi bo tròn
    const g = new T.IcosahedronGeometry(1, 5), a = g.attributes.position, v = new T.Vector3(), mau = new Float32Array(a.count * 3), A = new T.Color(c1), B = new T.Color(c2), c = new T.Color();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const n = .11 * Math.sin(v.x * 6 + s) * Math.cos(v.z * 7 + s * 2) + .07 * Math.sin(v.y * 9 + v.x * 5 + s * 3); v.multiplyScalar(1 + n); v.y *= 1.9 + .3 * Math.sin(s); a.setXYZ(i, v.x, v.y, v.z); c.copy(A).lerp(B, Math.max(0, Math.min(1, v.y / 2.2 + n * 3 + .2))); mau.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(mau, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); const l = new T.Mesh(g, vatLieu); l.castShadow = l.receiveShadow = true; return l;
  }
  function thuyen() {
    const k = new Khoi(), buom = (w, h, c, x) => { for (let i = 0; i < 5; i++) { const y0 = i / 5, y1 = (i + 1) / 5, r = y => w * (.45 + .55 * Math.sin((.25 + y * .72) * PI)); k.them(day([[0, y0 * h], [r(y0) * Math.sign(x), y0 * h - .04], [r(y1) * Math.sign(x), y1 * h], [0, y1 * h]], .03, .012), i % 2 ? '#e8502a' : c, { v: [x * .05, .55, 0] }); } };
    k.them(cau(1, 32, 16, 0, PI * 2, PI / 2, PI / 2), '#8a4a1d', { v: [0, .32, 0], t: [1.35, .42, .5] }); k.them(tru(1, 1, .09, 40), '#ffc21a', { v: [0, .34, 0], t: [1.38, 1, .53] }); k.them(hopTron(.8, .3, .5, .08), '#a8642a', { v: [-.35, .5, 0] });
    k.them(tru(.04, .05, 2.5, 12), '#5a2f12', { v: [0, 1.5, 0] }); buom(1.05, 1.95, '#d9371a', 1); buom(.85, 1.6, '#d9371a', -1); k.them(day([[0, 0], [.38, -.1], [0, -.22]], .02, .008), '#ffc21a', { v: [0, 2.78, 0] });
    return k.luoi();
  }
  return { T, Khoi, vatLieu, bong, nguoi, doVat, nuiDa, thuyen, hopTron, tru, cau, sao, day, DO: Object.keys(DO), tinh };
})();
