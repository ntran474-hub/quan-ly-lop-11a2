'use strict';
/* Phần dùng chung: gọi máy chủ, đồng bộ, hiển thị, tính điểm, biểu đồ, xuất Excel. */

// ───────── Hiển thị an toàn: mọi giá trị chèn vào html`` đều được thoát ký tự ─────────
const thoat = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const raHtml = v => v instanceof Html ? v.s : Array.isArray(v) ? v.map(raHtml).join('') : v === false || v === null || v === undefined ? '' : thoat(v);
const html = (c, ...v) => new Html(c.reduce((a, s, i) => a + s + (i < v.length ? raHtml(v[i]) : ''), ''));
const hinh = (ten, lop = '') => new Html(`<svg class="hinh ${lop}" aria-hidden="true"><use href="#i-${/^[\w-]+$/.test(ten) ? ten : 'star'}"/></svg>`);
const $ = (s, g = document) => g.querySelector(s);
const $$ = (s, g = document) => [...g.querySelectorAll(s)];
/** Chỉ vẽ lại vùng được nêu; không đụng tới ô đang gõ nên không văng con trỏ khi gõ tiếng Việt. */
function vung(s, noiDung) {
  const e = typeof s === 'string' ? $(s) : s;
  if (!e) return;
  const a = document.activeElement, chu = raHtml(noiDung);
  if (e.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  if (e.__cu !== chu) { e.innerHTML = chu; e.__cu = chu; }
}

// ───────── Lưu trên máy ─────────
const kho = {
  lay(k, tam) { try { return JSON.parse((tam ? sessionStorage : localStorage).getItem('qll-' + k)); } catch { return null; } },
  dat(k, v, tam) { try { const s = tam ? sessionStorage : localStorage; v === null ? s.removeItem('qll-' + k) : s.setItem('qll-' + k, JSON.stringify(v)); } catch { /* trình duyệt chặn lưu trữ */ } }
};

// ───────── Trạng thái và gọi máy chủ ─────────
const S = { vt: null, ma: null, the: null, pb: {}, d: {}, xem: null, homNay: null, ngay: null, kieu: 'tuan', loiMang: false };
class LoiMay extends Error { constructor(loi, ma) { super(loi); this.ma = ma; } }

async function guiMay(y) {
  if (!CAU_HINH.MAY_CHU) throw new LoiMay('Chưa khai báo địa chỉ máy chủ trong tệp cau-hinh.js.', 'CAU_HINH');
  const dung = new AbortController(), hen = setTimeout(() => dung.abort(), 45000);
  try {
    // text/plain: trình duyệt không gửi yêu cầu OPTIONS nên Apps Script không bị lỗi CORS.
    const r = await fetch(CAU_HINH.MAY_CHU, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(y), signal: dung.signal, redirect: 'follow' });
    const chu = await r.text();
    try { return JSON.parse(chu); } catch { throw new LoiMay('Máy chủ chưa mở quyền truy cập. Kiểm tra bản triển khai Apps Script đang đặt "Bất kỳ ai".', 'TRIEN_KHAI'); }
  } catch (e) {
    if (e instanceof LoiMay) throw e;
    throw new LoiMay('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 'MANG');
  } finally { clearTimeout(hen); }
}
let hangDoi = Promise.resolve(), dangGoi = 0;
/** Các lượt gọi xếp hàng để dữ liệu cũ không bao giờ đè lên dữ liệu mới. */
function api(hanhDong, duLieu) {
  dangGoi++;
  const viec = hangDoi.then(async () => {
    const the = S.the, kq = await guiMay({ hanhDong, duLieu, the, pb: S.pb });
    if (!kq.ok) {
      if (kq.ma === 'HET_PHIEN' && S.the) { dangXuat(); baoLoi(kq.loi); }
      throw new LoiMay(kq.loi, kq.ma);
    }
    if (kq.duLieu && kq.duLieu.the && S.the) { S.the = kq.duLieu.the; luuPhien(); }
    if (kq.dongBo && the && S.the) nhanDongBo(kq.dongBo);
    return kq.duLieu;
  });
  hangDoi = viec.catch(() => {});
  return viec.finally(() => { dangGoi--; });
}
function nhanDongBo(k) {
  const doiNgay = S.homNay !== k.homNay;
  if (doiNgay) { if (!S.ngay || S.ngay === S.homNay) S.ngay = k.homNay; S.homNay = k.homNay; }
  let doi = doiNgay;
  if (k.bang) for (const b in k.bang) { S.d[b] = k.bang[b]; doi = true; }
  if (k.xem) { S.xem = k.xem; doi = true; }
  S.pb = k.pb;
  if (doi && typeof khiCoDuLieu === 'function') khiCoDuLieu();
}
/** Chạy một thao tác ghi: khóa nút, báo lỗi tiếng Việt. Trả về undefined khi hỏng. */
async function lam(nut, viec, xong) {
  if (nut) { if (nut.disabled) return; nut.disabled = true; nut.classList.add('dang-chay'); }
  try { const r = await viec(); if (xong) bao(xong); return r === undefined || r === null ? true : r; }
  catch (e) { if (e.ma !== 'HET_PHIEN') baoLoi(e.message); if (!(e instanceof LoiMay)) console.error(e); }
  finally { if (nut) { nut.disabled = false; nut.classList.remove('dang-chay'); } }
}

// ───────── Thông báo, hộp thoại ─────────
let henBao;
function bao(chu, nut) {
  const e = $('#bao'); clearTimeout(henBao);
  e.className = 'bao hien'; e.innerHTML = raHtml(html`<span>${chu}</span>${nut && html`<button type="button">${nut.ten}</button>`}`);
  if (nut) $('button', e).onclick = () => { e.className = 'bao'; nut.lam(); };
  henBao = setTimeout(() => { e.className = 'bao'; }, nut ? 7000 : 3500);
}
function baoLoi(chu) { bao(chu); $('#bao').classList.add('loi'); }
function hop(tieuDe, noiDung, lop = '') {
  const h = $('#hop');
  h.className = lop;
  h.innerHTML = raHtml(html`<div class="hop-dau"><h2>${tieuDe}</h2><button type="button" class="nut-hinh" data-a="dongHop" aria-label="Đóng">${hinh('x')}</button></div><div class="hop-than">${noiDung}</div>`);
  if (!h.open) h.showModal();
  h.scrollTop = 0;
  return h;
}
function dongHop() { const h = $('#hop'); if (h.open) h.close(); }
function hoi(tieuDe, chu, tenNut, nguyHiem) {
  return new Promise(ok => {
    const h = hop(tieuDe, html`<p>${chu}</p><div class="hang phai"><button type="button" class="nut" data-k="0">Để sau</button><button type="button" class="nut ${nguyHiem ? 'do' : 'chinh'}" data-k="1">${tenNut}</button></div>`, 'nho');
    let kq = false;
    $$('[data-k]', h).forEach(b => { b.onclick = () => { kq = b.dataset.k === '1'; h.close(); }; });
    h.addEventListener('close', () => ok(kq), { once: true });
  });
}
/** Biểu mẫu chung. o: [tên, nhãn, kiểu, lựa chọn/gợi ý] */
function oNhap([ten, nhan, kieu = 'text', lc], gt = '') {
  const id = 'o-' + ten;
  let o;
  if (kieu === 'chon') o = html`<select id="${id}" name="${ten}">${lc.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x || 'Chưa chọn']; return html`<option value="${v}" ${new Html(String(v) === String(gt) ? 'selected' : '')}>${t}</option>`; })}</select>`;
  else if (kieu === 'dai') o = html`<textarea id="${id}" name="${ten}" rows="3">${gt}</textarea>`;
  else o = html`<input id="${id}" name="${ten}" type="${kieu}" value="${gt}" ${new Html(kieu === 'number' ? 'step="any"' : kieu === 'tel' ? 'inputmode="tel"' : '')} ${new Html(kieu === 'password' ? 'inputmode="numeric" autocomplete="off"' : '')}>`;
  return html`<div class="o ${kieu === 'dai' ? 'rong' : ''}"><label for="${id}">${nhan}</label>${o}${kieu !== 'chon' && lc && html`<small>${lc}</small>`}</div>`;
}
function bieuMau(tieuDe, cacO, gt, khiLuu, { nut = 'Lưu', xoa, dau } = {}) {
  const h = hop(tieuDe, html`${dau}<form class="luoi-o">${cacO.map(o => typeof o === 'string' ? html`<h3 class="rong">${o}</h3>` : oNhap(o, gt[o[0]]))}<div class="hang phai rong">${xoa && html`<button type="button" class="nut vien-do" data-x>${hinh('trash-2')} Xóa</button>`}<button class="nut chinh">${nut}</button></div></form>`);
  $('form', h).onsubmit = async e => {
    e.preventDefault();
    const o = Object.fromEntries(new FormData(e.target)), nutL = $('form .chinh', h);
    if (await lam(nutL, () => khiLuu(o)) !== undefined) dongHop();
  };
  if (xoa) $('[data-x]', h).onclick = async () => { if (await hoi('Xóa dữ liệu này?', 'Dữ liệu đã xóa chỉ lấy lại được từ bản sao lưu.', 'Xóa', true)) { await lam(null, xoa, 'Đã xóa.'); } };
}

// ───────── Ngày tháng, chuỗi ─────────
const cong = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const thuSo = iso => new Date(iso + 'T00:00:00Z').getUTCDay();
const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const ngayVN = iso => iso ? iso.slice(0, 10).split('-').reverse().join('/') : '';
const ngayNgan = iso => iso ? `${+iso.slice(8, 10)}/${+iso.slice(5, 7)}` : '';
const gioVN = s => s ? `${s.slice(11, 16)} ngày ${ngayNgan(s)}` : '';
const tenGoi = s => String(s || '').trim().split(/\s+/).pop();
const tenNgan = s => String(s || '').trim().split(/\s+/).slice(-2).join(' ');
const boDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const xepTen = (a, b) => tenGoi(a.hoTen).localeCompare(tenGoi(b.hoTen), 'vi') || a.hoTen.localeCompare(b.hoTen, 'vi');
const so1 = n => n === '' || n === null || n === undefined || Number.isNaN(n) ? '' : (Math.round(n * 10) / 10).toLocaleString('vi-VN');
const dauDiem = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('vi-VN');
const tien = n => Number(n || 0).toLocaleString('vi-VN') + ' đ';
const maMoi = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20);
const sdtChuan = v => { v = String(v || '').replace(/\D/g, ''); return v.startsWith('84') && v.length === 11 ? '0' + v.slice(2) : v; };
const sdtDung = v => /^0[35789]\d{8}$/.test(sdtChuan(v));
const duongAnh = u => /^(https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(u || '') ? u : '';
const ANH = { rong: 'hinh/bia-rong.webp', dung: 'hinh/bia-dung.webp', thay: 'hinh/thay.webp' };
const DO_VAT = ['tongQuan', 'hoSo', 'neNep', 'hocTap', 'lopHoc', 'khuMat', 'viecChung', 'baoCao', 'caiDat', 'goiTen', 'nhom', 'gio', 'huyHieu', 'tiengOn', 'cup', 'banh', 'canhBao', 'coMat', 'vang', 'duyet', 'phuHuynh'];
/** Biểu tượng 3D lấy từ tấm ảnh ghép hinh/do-vat.webp (6 cột, 4 hàng). */
const dv = (ten, lop = '') => { const i = DO_VAT.indexOf(ten); return new Html(`<span class="dv ${lop}" aria-hidden="true" style="background-position:${i % 6 * 20}% ${(i / 6 | 0) * 100 / 3}%"></span>`); };
/** Nhân vật 3D: 0 là thầy chủ nhiệm, 1 đến 30 là nam, 31 đến 50 là nữ (cùng quy tắc với máy chủ). */
const soNV = h => { const n = Number(h.nhanVat); if (n >= 1 && n <= 50) return n; let t = 7; for (const c of String(h.id)) t = (t * 31 + c.charCodeAt(0)) % 100003; return h.gioiTinh === 'Nữ' ? 31 + t % 20 : 1 + t % 30; };
const nhanVat = (n, lop = '') => new Html(`<span class="dd nv nen${n % 8} ${lop}" aria-hidden="true"><i style="background-position:${n % 10 * 100 / 9}% ${(n / 10 | 0) * 20}%"></i></span>`);
const anhDD = (h, lop = '') => duongAnh(h.anh) ? html`<img class="dd ${lop}" src="${h.anh}" alt="" loading="lazy" referrerpolicy="no-referrer">` : nhanVat(soNV(h), lop);
async function saoChep(chu) {
  try { await navigator.clipboard.writeText(chu); }
  catch { const t = document.createElement('textarea'); t.value = chu; const g = $('#hop').open ? $('#hop') : document.body; g.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) return baoLoi('Trình duyệt chặn sao chép. Hãy bôi đen và chép thủ công.'); }
  bao('Đã sao chép. Dán vào Zalo để gửi.');
}
function taiTep(ten, noiDung, kieu) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([noiDung], { type: kieu })); a.download = ten;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ───────── Tính điểm nề nếp ─────────
const TEN_TT = { C: 'Có mặt', M: 'Đi muộn', P: 'Vắng có phép', K: 'Vắng không phép' };
const BAC = ['Chưa đạt', 'Đạt', 'Khá', 'Tốt'];
/** Trạng thái điểm danh mới nhất của từng em theo ngày: { 'HS01|2027-01-02': 'M' } */
function gopDiemDanh(ds) { const m = {}; for (const r of ds) m[r.hs + '|' + r.ngay] = r.tt; return m; }
/** c: cài đặt; diemCC: điểm [muộn, phép, không phép]; trả về hàm xem điểm theo tuần và khoảng. */
function boTinh({ c, tuan, diemDanh, nhatKy, diemCC, ngayHoc }) {
  const nen = Number(c.diemNen) || 100, ngTot = +c.nguongTot || 90, ngKha = +c.nguongKha || 75, ngDat = +c.nguongDat || 60;
  const dd = gopDiemDanh(diemDanh), nk = nhatKy.filter(n => n.tt !== 'huy'), cc = { M: diemCC[0], P: diemCC[1], K: diemCC[2], C: 0 };
  const tuanCua = ngay => tuan.find(t => t.tu <= ngay && ngay <= t.den) || null;
  const coHoc = new Set(ngayHoc.map(g => tuanCua(g)?.id).filter(Boolean));
  const o = {};
  const lay = (hs, t) => (o[hs + '|' + t] ||= { diem: nen, nang: 0 });
  for (const k in dd) { const [hs, g] = k.split('|'), t = tuanCua(g); if (t) lay(hs, t.id).diem += cc[dd[k]] || 0; }
  for (const n of nk) { const t = tuanCua(n.ngay); if (t) { const x = lay(n.hs, t.id); x.diem += Number(n.diem) || 0; if (n.nang) x.nang++; } }
  const bac = (diem, nang) => Math.max(0, (diem >= ngTot ? 3 : diem >= ngKha ? 2 : diem >= ngDat ? 1 : 0) - (nang ? 1 : 0));
  const trong = (hs, kh) => {
    const ts = tuan.filter(t => coHoc.has(t.id) && t.tu <= kh.den && t.den >= kh.tu), x = ts.map(t => lay(hs, t.id));
    const diem = x.length ? x.reduce((a, b) => a + b.diem, 0) / x.length : null, nang = x.reduce((a, b) => a + b.nang, 0);
    const dem = { M: 0, P: 0, K: 0 };
    for (const g of ngayHoc) if (g >= kh.tu && g <= kh.den) { const t = dd[hs + '|' + g]; if (t && t !== 'C') dem[t]++; }
    return { diem, nang, bac: diem === null ? null : bac(diem, nang), ...dem };
  };
  /** Chuỗi ngày đúng giờ: nghỉ có phép không tính và không làm đứt chuỗi. */
  const chuoi = hs => { let n = 0; for (let i = ngayHoc.length - 1; i >= 0; i--) { const t = dd[hs + '|' + ngayHoc[i]]; if (t === 'M' || t === 'K') break; if (t !== 'P') n++; } return n; };
  const muonLien = hs => { let n = 0; for (let i = ngayHoc.length - 1; i >= 0; i--) { const t = dd[hs + '|' + ngayHoc[i]]; if (t === 'P') continue; if (t !== 'M') break; n++; } return n; };
  return { dd, nk, tuanCua, coHoc, trong, chuoi, muonLien, cc };
}
function khoangCua(ngay, kieu, tuan) {
  const t = tuan.find(x => x.tu <= ngay && ngay <= x.den);
  if (kieu === 'thang') { const d = new Date(Date.UTC(+ngay.slice(0, 4), +ngay.slice(5, 7), 0)).toISOString().slice(0, 10); return { tu: ngay.slice(0, 8) + '01', den: d, nhan: `Tháng ${+ngay.slice(5, 7)}/${ngay.slice(0, 4)}` }; }
  if (kieu === 'hk' || kieu === 'nam') {
    const hk = t?.hk || (tuan.find(x => x.tu > ngay)?.hk ?? 2), ds = kieu === 'nam' ? tuan : tuan.filter(x => x.hk === hk);
    if (ds.length) return { tu: ds[0].tu, den: ds[ds.length - 1].den, nhan: kieu === 'nam' ? 'Cả năm học' : `Học kỳ ${hk}` };
  }
  if (t) return { tu: t.tu, den: t.den, nhan: `Tuần ${t.id} (${ngayNgan(t.tu)} đến ${ngayNgan(t.den)})`, tuan: t };
  const t2 = cong(ngay, -((thuSo(ngay) + 6) % 7));
  return { tu: t2, den: cong(t2, 6), nhan: `Tuần nghỉ (${ngayNgan(t2)} đến ${ngayNgan(cong(t2, 6))})` };
}

// ───────── Tính kết quả học tập (ngưỡng theo Điều 9 Thông tư 22/2021/TT-BGDĐT) ─────────
const DOT = [['gk1', 'Giữa kỳ 1'], ['ck1', 'Cuối kỳ 1'], ['gk2', 'Giữa kỳ 2'], ['ck2', 'Cuối kỳ 2']];
const coSo = v => typeof v === 'number';
const tron = n => Math.round(n * 10 + 1e-9) / 10;
/** Ước tính từ điểm kiểm tra định kỳ: giữa kỳ hệ số 2, cuối kỳ hệ số 3; cả năm = (HK1 + 2×HK2)/3. */
function tbKy(gk, ck) { return coSo(gk) && coSo(ck) ? tron((gk * 2 + ck * 3) / 5) : coSo(ck) ? ck : coSo(gk) ? gk : null; }
function tbMon(r) { const a = r && tbKy(r.gk1, r.ck1), b = r && tbKy(r.gk2, r.ck2); return { hk1: a ?? null, hk2: b ?? null, nam: a != null && b != null ? tron((a + 2 * b) / 3) : b ?? a ?? null }; }
function mucTho(d) {
  const n = Math.min(6, d.length), tu = x => d.filter(v => v >= x).length, thap = Math.min(...d);
  return thap >= 6.5 && tu(8) >= n ? 3 : thap >= 5 && tu(6.5) >= n ? 2 : thap >= 3.5 && tu(5) >= n ? 1 : 0;
}
function xepHocTap(d) {
  d = d.filter(v => v != null);
  if (!d.length) return null;
  const m = mucTho(d), tot = Math.max(...d.map((_, i) => mucTho(d.map((v, j) => i === j ? 10 : v))));
  return tot - m >= 2 ? m + 1 : m; // chỉ một môn kéo xuống từ hai mức trở lên thì nâng một mức
}
/** Còn thiếu gì để đạt mức Tốt (điều kiện học tập của Học sinh Giỏi). */
function thieuTot(ds) {
  const co = ds.filter(x => x.v != null), n = Math.min(6, co.length);
  const duoi = co.filter(x => x.v < 6.5).map(x => ({ ...x, can: 6.5 })), dat8 = co.filter(x => x.v >= 8).length;
  const them = co.filter(x => x.v < 8 && x.v >= 6.5).sort((a, b) => b.v - a.v).slice(0, Math.max(0, n - dat8)).map(x => ({ ...x, can: 8 }));
  const ds2 = [...duoi, ...them];
  return { ds: ds2, tong: ds2.reduce((a, x) => a + x.can - x.v, 0), du: dat8 + them.length + 0 >= n };
}

// ───────── Biểu đồ đường ─────────
function bieuDoDuong(ds, { min = 0, max = 10, nguong, tenNguong, cao = 190, rong = innerWidth < 600 ? 340 : 560, donVi = '' } = {}) {
  const co = ds.filter(p => p.v != null);
  if (!co.length) return html`<p class="trong">Chưa có dữ liệu để vẽ biểu đồ.</p>`;
  const L = 34, R = 14, T = 20, B = 28, W = rong - L - R, H = cao - T - B;
  const x = i => L + (ds.length > 1 ? i * W / (ds.length - 1) : W / 2), y = v => T + H - (Math.max(min, Math.min(max, v)) - min) / (max - min) * H;
  let d = '', noi = false;
  ds.forEach((p, i) => { if (p.v == null) { noi = false; return; } d += `${noi ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`; noi = true; });
  const moc = [min, (min + max) / 2, max], buoc = Math.ceil(ds.length / (rong < 400 ? 6 : 12)), cuoi = ds.lastIndexOf(co[co.length - 1]);
  return html`<svg class="bieu-do" viewBox="0 0 ${rong} ${cao}" role="img" aria-label="${ds.filter(p => p.v != null).map(p => `${p.n}: ${so1(p.v)}`).join('; ')}">
    ${moc.map(m => html`<line class="luoi" x1="${L}" x2="${rong - R}" y1="${y(m)}" y2="${y(m)}"/><text class="truc" x="${L - 8}" y="${y(m) + 4}" text-anchor="end">${so1(m)}</text>`)}
    ${nguong != null && html`<line class="nguong" x1="${L}" x2="${rong - R}" y1="${y(nguong)}" y2="${y(nguong)}"/><text class="truc" x="${rong - R}" y="${y(nguong) - 5}" text-anchor="end">${tenNguong || nguong}</text>`}
    ${co.length > 1 && html`<path class="vung-net" d="M${x(ds.indexOf(co[0]))} ${T + H}L${ds.map((p, i) => p.v == null ? '' : `${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).filter(Boolean).join('L')}L${x(cuoi)} ${T + H}z"/>`}
    <path class="net" d="${d}"/>
    ${ds.map((p, i) => html`${(i % buoc === 0 || i === ds.length - 1 && i % buoc > buoc / 2) && html`<text class="truc" x="${x(i)}" y="${cao - 8}" text-anchor="${i === 0 ? 'start' : i === ds.length - 1 ? 'end' : 'middle'}">${p.n}</text>`}${p.v != null && html`<circle class="cham" cx="${x(i)}" cy="${y(p.v)}" r="4"/>${(i === cuoi || ds.length < 6) && html`<text class="so" x="${x(i)}" y="${y(p.v) - 9}" text-anchor="${i === ds.length - 1 && ds.length > 1 ? 'end' : 'middle'}">${so1(p.v)}</text>`}<rect class="bat" x="${x(i) - Math.max(10, W / ds.length / 2)}" y="${T}" width="${Math.max(20, W / ds.length)}" height="${H}" tabindex="0" data-tip="${p.ten || p.n}: ${so1(p.v)}${donVi}"/>`}`)}
  </svg>`;
}
function thanhPhanBo(ds) { // [[tên, số, lớp màu]]
  const t = ds.reduce((a, x) => a + x[1], 0);
  return t ? html`<div class="phan-bo">${ds.filter(x => x[1]).map(x => html`<i class="${x[2]}" style="flex:${x[1]}" tabindex="0" data-tip="${x[0]}: ${x[1]} em"></i>`)}</div><ul class="chu-giai">${ds.map(x => html`<li><i class="${x[2]}"></i>${x[0]} <b>${x[1]}</b> <span>(${Math.round(x[1] / t * 100)}%)</span></li>`)}</ul>` : html`<p class="trong">Chưa đủ dữ liệu để xếp loại.</p>`;
}

// ───────── Xuất Excel (.xlsx) không cần thư viện ngoài ─────────
function taoXlsx(trang) { // [{ ten, dong: [[...]] }]
  const ma = new TextEncoder(), x = s => thoat(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const cot = i => { let s = ''; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = (i - 1) / 26 | 0; } return s; };
  const dau = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', nsM = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', nsR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', nsP = 'http://schemas.openxmlformats.org/package/2006';
  const tep = {
    '[Content_Types].xml': `${dau}<Types xmlns="${nsP}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${trang.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${dau}<Relationships xmlns="${nsP}/relationships"><Relationship Id="rId1" Type="${nsR}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${dau}<workbook xmlns="${nsM}" xmlns:r="${nsR}"><sheets>${trang.map((t, i) => `<sheet name="${x(t.ten.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${dau}<Relationships xmlns="${nsP}/relationships">${trang.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${nsR}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${trang.length + 1}" Type="${nsR}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${dau}<styleSheet xmlns="${nsM}"><fonts count="2"><font><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><name val="Times New Roman"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDF1EE"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0" fontId="0" applyFont="1"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
  };
  trang.forEach((t, i) => {
    const rong = (t.dong[0] || []).map((_, j) => Math.min(45, Math.max(8, ...t.dong.slice(0, 200).map(r => String(r[j] ?? '').length + 2))));
    tep[`xl/worksheets/sheet${i + 1}.xml`] = `${dau}<worksheet xmlns="${nsM}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${rong.length ? `<cols>${rong.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${t.dong.map((r, a) => `<row r="${a + 1}">${r.map((v, j) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${cot(j)}${a + 1}"><v>${v}</v></c>` : `<c r="${cot(j)}${a + 1}" t="inlineStr"${a ? '' : ' s="1"'}><is><t xml:space="preserve">${x(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  });
  const bangCrc = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const v of b) c = bangCrc[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; };
  const phan = [], muc = []; let vt = 0;
  for (const ten in tep) {
    const n = ma.encode(ten), b = ma.encode(tep[ten]), h = new DataView(new ArrayBuffer(30)), m = new DataView(new ArrayBuffer(46)), c = crc(b);
    const chung = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 33, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, n.length, true); };
    h.setUint32(0, 0x04034b50, true); chung(h, 4); m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); chung(m, 6); m.setUint32(42, vt, true);
    phan.push(new Uint8Array(h.buffer), n, b); muc.push(new Uint8Array(m.buffer), n); vt += 30 + n.length + b.length;
  }
  const dai = muc.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)), sl = Object.keys(tep).length;
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, sl, true); e.setUint16(10, sl, true); e.setUint32(12, dai, true); e.setUint32(16, vt, true);
  const tat = [...phan, ...muc, new Uint8Array(e.buffer)], kq = new Uint8Array(tat.reduce((a, b) => a + b.length, 0)); let p = 0;
  for (const b of tat) { kq.set(b, p); p += b.length; }
  return kq;
}

/** Đọc tệp .xlsx ngay trên máy, không gửi tệp đi đâu. Trả về [{ ten, dong: [[ô]] }]. */
async function docXlsx(tep) {
  const b = new Uint8Array(await tep.arrayBuffer()), v = new DataView(b.buffer), hong = () => new LoiMay('Không đọc được tệp này. Hãy chọn tệp Excel đuôi .xlsx.');
  let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw hong();
  const muc = {}; let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) { const n = v.getUint16(p + 28, true); muc[new TextDecoder().decode(b.subarray(p + 46, p + 46 + n))] = { kieu: v.getUint16(p + 10, true), dai: v.getUint32(p + 20, true), vt: v.getUint32(p + 42, true) }; p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  const xml = async ten => { const m = muc[ten]; if (!m) return null; const d = m.vt + 30 + v.getUint16(m.vt + 26, true) + v.getUint16(m.vt + 28, true), n = b.subarray(d, d + m.dai); const chu = m.kieu ? await new Response(new Blob([n]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(n); return new DOMParser().parseFromString(chu, 'application/xml'); };
  const the = (g, t) => [...g.getElementsByTagNameNS('*', t)], chuO = g => the(g, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const so = await xml('xl/workbook.xml'), lk = await xml('xl/_rels/workbook.xml.rels'); if (!so || !lk) throw hong();
  const ss = await xml('xl/sharedStrings.xml'), chung = ss ? the(ss, 'si').map(chuO) : [], kd = await xml('xl/styles.xml'), dich = Object.fromEntries(the(lk, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const dinh = kd ? Object.fromEntries(the(kd, 'numFmt').map(n => [n.getAttribute('numFmtId'), n.getAttribute('formatCode')])) : {}, oxf = kd ? the(the(kd, 'cellXfs')[0] || kd, 'xf').map(x => +x.getAttribute('numFmtId')) : [];
  const laNgay = s => { const n = oxf[s]; return n >= 14 && n <= 17 || n === 22 || /[dy]/i.test((dinh[n] || '').replace(/"[^"]*"|\[[^\]]*\]/g, '')); };
  const kq = [];
  for (const s of the(so, 'sheet')) {
    const t = dich[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] || '', x = await xml(t[0] === '/' ? t.slice(1) : 'xl/' + t); if (!x) continue;
    kq.push({ ten: s.getAttribute('name'), dong: the(x, 'row').map(r => { const d = []; the(r, 'c').forEach(c => { const chuCot = (c.getAttribute('r') || '').replace(/\d/g, ''), j = chuCot ? [...chuCot].reduce((a, k) => a * 26 + k.charCodeAt(0) - 64, 0) - 1 : d.length, k = c.getAttribute('t'), g = the(c, 'v')[0]?.textContent ?? ''; d[j] = k === 's' ? chung[+g] : k === 'inlineStr' ? chuO(c) : g !== '' && (!k || k === 'n') && laNgay(+c.getAttribute('s')) ? new Date(Date.UTC(1899, 11, 30) + Math.round(+g) * 864e5).toISOString().slice(0, 10) : g; }); return Array.from(d, o => String(o ?? '').trim()); }) });
  }
  return kq;
}

// ───────── Thành phần dùng lại: phiếu cá nhân (GVCN xem, phụ huynh xem, in A4) ─────────
function phieu({ hs, diem, mon, bt, kh, huyHieu, nhanXet, nkTen, trucNhat }, in4) {
  const x = bt.trong(hs.id, kh), m = Object.fromEntries(diem.map(r => [r.mon, r])), tb = mon.map(k => ({ n: k, ...tbMon(m[k]) }));
  const tbDot = DOT.map(([k, ten]) => { const v = mon.map(n => m[n]?.[k]).filter(coSo); return { n: ten, v: v.length ? v.reduce((a, b) => a + b) / v.length : null }; });
  const hl = xepHocTap(tb.map(t => t.nam)), nk = bt.nk.filter(n => n.hs === hs.id && n.ngay >= kh.tu && n.ngay <= kh.den).sort((a, b) => b.ngay < a.ngay ? -1 : 1);
  const vang = Object.entries(bt.dd).filter(([k, v]) => v !== 'C' && k.startsWith(hs.id + '|')).map(([k, v]) => ({ ngay: k.split('|')[1], v })).filter(r => r.ngay >= kh.tu && r.ngay <= kh.den).sort((a, b) => a.ngay < b.ngay ? 1 : -1);
  const dong = [...vang.map(r => ({ ngay: r.ngay, chu: TEN_TT[r.v], d: bt.cc[r.v] || 0 })), ...nk.map(r => ({ ngay: r.ngay, chu: nkTen(r), d: r.diem }))].sort((a, b) => a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0), toiDa = in4 ? 12 : 80;
  const nx = [...nhanXet].sort((a, b) => a.ngay < b.ngay ? 1 : -1);
  return html`
  <section class="khoi"><h3>Chuyên cần và nề nếp</h3>
    <dl class="so-lieu"><div><dt>Điểm nề nếp</dt><dd>${x.diem === null ? 'Chưa có' : so1(x.diem)}</dd></div><div><dt>Xếp loại dự kiến</dt><dd>${x.bac === null ? 'Chưa có' : BAC[x.bac]}</dd></div><div><dt>Đi muộn</dt><dd>${x.M}</dd></div><div><dt>Vắng có phép</dt><dd>${x.P}</dd></div><div><dt>Vắng không phép</dt><dd>${x.K}</dd></div><div><dt>Chuỗi đúng giờ</dt><dd>${bt.chuoi(hs.id)} ngày</dd></div></dl>
    ${dong.length ? html`<ul class="dong-thoi-gian">${dong.slice(0, toiDa).map(r => html`<li><time>${ngayNgan(r.ngay)}</time><span>${r.chu}</span><b class="${r.d < 0 ? 'am' : r.d > 0 ? 'duong' : ''}">${dauDiem(r.d)}</b></li>`)}</ul>${dong.length > toiDa && html`<p class="phu">Còn ${dong.length - toiDa} mục khác.${in4 && ' Xem đủ trên ứng dụng.'}</p>`}` : html`<p class="trong">Không có ghi nhận nào trong khoảng thời gian này.</p>`}
  </section>
  <section class="khoi"><h3>Kết quả học tập</h3>
    <div class="cuon"><table class="bang gon"><thead><tr><th>Môn</th>${DOT.map(d => html`<th class="giua">${d[1].replace('Giữa kỳ', 'GK').replace('Cuối kỳ', 'CK')}</th>`)}<th class="giua">TB ước tính</th></tr></thead><tbody>${tb.map(t => html`<tr><th>${t.n}</th>${DOT.map(([k]) => html`<td class="giua ${coSo(m[t.n]?.[k]) && m[t.n][k] < 5 ? 'duoi5' : ''}">${so1(m[t.n]?.[k])}</td>`)}<td class="giua"><b>${so1(t.nam)}</b></td></tr>`)}</tbody></table></div>
    <p class="phu">${hl === null ? '' : html`Mức học tập ước tính: <b>${BAC[hl]}</b>. `}Trung bình ước tính chỉ dùng điểm giữa kỳ (hệ số 2) và cuối kỳ (hệ số 3), chưa có điểm thường xuyên nên không thay cho học bạ.</p>
    <h4>Trung bình các môn qua từng đợt</h4>${bieuDoDuong(tbDot, { nguong: 5, tenNguong: 'Mức 5,0' })}
  </section>
  ${huyHieu.length > 0 && html`<section class="khoi"><h3>Huy hiệu</h3><ul class="huy-hieu">${huyHieu.map(h => html`<li class="hh-${boDau(h.loai).replace(/\s/g, '')}">${hinh(HH[h.loai] || 'award')}<div><b>${h.loai}</b><span>${h.lyDo || ''} ${ngayNgan(h.ngay)}</span></div></li>`)}</ul></section>`}
  ${trucNhat && html`<section class="khoi"><h3>Lịch trực nhật</h3><p>${trucNhat.length ? trucNhat.map(g => `${THU[thuSo(g)]} ${ngayVN(g)}`).join('; ') : 'Chưa có lượt trực trong thời gian tới.'}</p></section>`}
  <section class="khoi"><h3>Nhận xét của giáo viên chủ nhiệm</h3>${nx.length ? nx.slice(0, in4 ? 3 : 20).map(n => html`<p class="nhan-xet"><time>${ngayVN(n.ngay)}</time> ${n.noiDung}</p>`) : html`<p class="trong">Chưa có nhận xét.</p>`}</section>`;
}
const HH = { 'Tôn trọng': 'handshake', 'Trách nhiệm': 'shield-check', 'Sáng tạo': 'lightbulb', 'Yêu thương': 'heart' };
