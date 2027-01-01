'use strict';
/* Không gian Giáo viên chủ nhiệm: 8 phân hệ và phần cài đặt. */

// ───────── Dữ liệu suy ra, tính lại mỗi lần đồng bộ ─────────
let T = {};
function tinhLai() {
  const d = S.d, c = Object.fromEntries(d.caiDat.map(r => [r.id, r.giaTri])), tc = Object.fromEntries(d.tieuChi.map(t => [t.id, t]));
  const hs = d.hocSinh.filter(h => h.trangThai !== 'Đã chuyển đi').sort(xepTen), ngay = new Set();
  d.diemDanh.forEach(r => ngay.add(r.ngay)); d.baoCao.forEach(r => ngay.add(r.ngay)); d.nhatKy.forEach(r => { if (r.tt !== 'huy') ngay.add(r.ngay); });
  const tuan = [...d.tuan].sort((a, b) => a.id - b.id), ngayHoc = [...ngay].sort();
  T = { c, tc, hs, tuan, ngayHoc, ten: Object.fromEntries(d.hocSinh.map(h => [h.id, h])), mon: (c.monHoc || '').split(',').map(s => s.trim()).filter(Boolean), cb: Object.fromEntries(d.canBo.map(r => [r.id, r])) };
  T.chucVu = Object.fromEntries(d.canBo.filter(r => r.hs).map(r => [r.hs, r.chucVu]));
  T.bt = boTinh({ c, tuan, diemDanh: d.diemDanh, nhatKy: d.nhatKy, ngayHoc, diemCC: ['CC-MUON', 'CC-PHEP', 'CC-KPHEP'].map(k => tc[k]?.diem || 0) });
  T.diem = {}; d.diem.forEach(r => { (T.diem[r.hs] ||= {})[r.mon] = r; });
  // Một đợt được coi là đã thi khi ít nhất nửa lớp có điểm môn đó.
  T.daThi = {}; T.mon.forEach(m => DOT.forEach(([k]) => { T.daThi[m + k] = hs.length > 0 && hs.filter(h => coSo(T.diem[h.id]?.[m]?.[k])).length >= hs.length / 2; }));
  hs.forEach(h => {
    h._tb = T.mon.map(m => ({ n: m, v: tbMon(T.diem[h.id]?.[m]).nam })); h._hl = xepHocTap(h._tb.map(x => x.v));
    h._thieu = []; T.mon.forEach(m => DOT.forEach(([k, n]) => { if (T.daThi[m + k] && !coSo(T.diem[h.id]?.[m]?.[k])) h._thieu.push(`${m} (${n.toLowerCase()})`); }));
    h._duoi5 = T.mon.filter(m => DOT.some(([k]) => coSo(T.diem[h.id]?.[m]?.[k]) && T.diem[h.id][m][k] < 5));
    h._loi = loiHoSo(h); h._no = d.hocPhi.filter(p => p.hs === h.id && conNo(p));
  });
  T.kh = khoangCua(S.ngay, S.kieu, tuan);
  T.nn = Object.fromEntries(hs.map(h => [h.id, T.bt.trong(h.id, T.kh)]));
}
/** Còn nợ: nộp chưa đủ, hoặc có nhãn chậm nộp mà chưa nhập số tiền. */
const conNo = p => (p.daNop || 0) < (p.soTien || 0) || !p.soTien && !!p.nhan;
function loiHoSo(h) {
  const l = [];
  if (!h.ngaySinh) l.push('Thiếu ngày sinh');
  if (!h.canCuoc) l.push('Thiếu số căn cước'); else if (!/^\d{12}$/.test(h.canCuoc)) l.push('Số căn cước không đủ 12 số');
  const s = [['cha', h.sdtCha], ['mẹ', h.sdtMe], ['giám hộ', h.sdtGH]];
  if (!s.some(x => x[1])) l.push('Chưa có số điện thoại phụ huynh');
  s.forEach(([n, v]) => { if (v && !sdtDung(v)) l.push(`Số điện thoại ${n} sai (${v})`); });
  if (!['1', '2', '3'].includes(h.to)) l.push('Chưa xếp tổ');
  return l;
}
const mucHL = h => BAC.indexOf(h.duKienHL) >= 0 ? BAC.indexOf(h.duKienHL) : h._hl;
const luu = (bang, ds) => api('luu', { bang, ds: Array.isArray(ds) ? ds : [ds] });
const xoaDong = (bang, id) => api('xoa', { bang, id });
const luaHS = (trong = true) => [...(trong ? [['', 'Chọn học sinh']] : []), ...T.hs.map(h => [h.id, h.hoTen])];
const canHS = o => { if (!o.hs) throw new LoiMay('Chưa chọn học sinh.'); };

// ───────── Khung và điều hướng ─────────
const MAN = {
  tongQuan: ['Tổng quan', 'layout-dashboard'], hoSo: ['Hồ sơ học sinh', 'contact-round', 'Hồ sơ'], neNep: ['Nề nếp, thi đua', 'clipboard-check', 'Nề nếp'], hocTap: ['Học tập', 'chart-line'],
  lopHoc: ['Không gian lớp học', 'armchair'], khuMat: ['Khu vực mật', 'lock'], viecChung: ['Việc chung, thời khóa biểu', 'calendar-days'], baoCao: ['Báo cáo, xuất dữ liệu', 'file-text'], caiDat: ['Cài đặt', 'settings']
};
const VE = {}; // mỗi màn: { the: [[mã, tên]], khung(), ve() }
let man = 'tongQuan', the = {}, loc = { hs: '', hsLoc: 'tat', log: 'moi', dot: 'ck1' }, nhapDiem = false;
function veGVCN() {
  tinhLai();
  const nut = (k, ngan) => html`<button data-a="man" data-v="${k}">${dv(k)}<span>${ngan && MAN[k][2] || MAN[k][0]}</span></button>`;
  $('#khung').innerHTML = raHtml(html`<aside class="ben"><div class="ben-dau">${nhanVat(0)}<div><b>Lớp ${T.c.tenLop}</b><span>${T.c.namHoc}</span></div></div><nav aria-label="Phân hệ">${Object.keys(MAN).map(k => nut(k))}</nav></aside>
    <div class="chinh-than"><header class="gv-dau"><div><h1 id="gvTen"></h1><p id="dongHo"></p></div><div class="hang"><span class="tinh-trang" id="gvDB"></span><button class="nut-hinh" data-a="coChu" aria-label="Đổi cỡ chữ">${hinh('a-large-small')}</button><button class="nut-hinh" data-a="lamMoi" aria-label="Tải lại dữ liệu">${hinh('refresh-cw')}</button><button class="nut-hinh" data-a="dangXuat" aria-label="Đăng xuất">${hinh('log-out')}</button></div></header><main id="man"></main></div>
    <nav class="day" aria-label="Phân hệ chính">${['tongQuan', 'hoSo', 'neNep', 'hocTap'].map(k => nut(k, true))}<button data-a="themMan">${hinh('menu')}<span>Thêm</span></button></nav>`);
  khiCoDuLieu = () => { tinhLai(); VE[man].ve(); };
  chay(); moMan(man);
}
HANH.man = e => { dongHop(); moMan(e.dataset.v); };
HANH.themMan = () => hop('Các phân hệ khác', html`<div class="cot">${Object.keys(MAN).slice(4).map(k => html`<button class="nut" data-a="man" data-v="${k}">${dv(k)} ${MAN[k][0]}</button>`)}</div>`, 'duoi');
HANH.lamMoi = e => { S.pb = {}; lam(e, () => api('dongBo'), 'Đã tải dữ liệu mới nhất.'); };
HANH.the = e => { the[man] = e.dataset.v; moMan(man); };
function moMan(k) {
  man = k; const v = VE[k];
  if (v.the && !v.the.some(t => t[0] === the[k])) the[k] = v.the[0][0];
  document.body.dataset.man = k;
  $('#gvTen').innerHTML = raHtml(html`<span class="o-man">${dv(k)}</span>${MAN[k][0]}`);
  const phu = ['tongQuan', 'hoSo', 'neNep', 'hocTap'].includes(k) ? k : null;
  $$('[data-a=man],[data-a=themMan]').forEach(b => b.setAttribute('aria-current', b.dataset.v === k || b.dataset.a === 'themMan' && !phu ? 'page' : 'false'));
  const m = $('#man');
  m.innerHTML = raHtml(html`${v.the && html`<div class="tab ${v.the[0][2] ? 'tab-3d' : ''}" role="tablist">${v.the.map(t => html`<button role="tab" data-a="the" data-v="${t[0]}" aria-selected="${the[k] === t[0]}">${t[2] && dv(t[2])}<span>${t[1]}</span></button>`)}</div>`}<div id="tam">${v.khung ? v.khung() : html`<div id="v"></div>`}</div>`);
  v.ve(); chay(); scrollTo(0, 0);
}
window.doiKhoangGV = () => { tinhLai(); VE[man].ve(); };
let henChay;
function chay() {
  const e = $('#dongHo'); if (!e || S.vt !== 'GV') return;
  const d = new Date(Date.now() + 7 * 36e5).toISOString(), t = T.tuan.find(w => w.tu <= S.homNay && S.homNay <= w.den);
  e.textContent = `${d.slice(11, 19)}, ${THU[thuSo(S.homNay)]} ${ngayVN(S.homNay)}${t ? `, tuần ${t.id}` : ', tuần nghỉ'}`;
  const g = $('#gioLon'), gi = +d.slice(11, 13); if (g) { g.textContent = d.slice(11, 16); $('#chaoTen').textContent = `Chào buổi ${gi < 4 ? 'tối' : gi < 11 ? 'sáng' : gi < 13 ? 'trưa' : gi < 18 ? 'chiều' : 'tối'}${T.c.gvcn && T.c.gvcn !== 'Giáo viên chủ nhiệm' ? `, thầy ${tenGoi(T.c.gvcn)}` : ', thầy cô'}!`; }
  const b = $('#gvDB'); if (b) b.textContent = S.loiMang ? 'Mất kết nối, đang thử lại' : 'Tự cập nhật';
  clearTimeout(henChay); henChay = setTimeout(chay, 1000);
}
const tenHS = (id, a = 'moHS') => html`<button class="lien" data-a="${a}" data-id="${id}">${T.ten[id]?.hoTen || 'Học sinh đã xóa'}</button>`;
const trongO = chu => html`<p class="trong">${chu}</p>`;

// ───────── 1. Tổng quan ─────────
function canhBao() {
  const ds = [], kh = T.kh;
  T.hs.forEach(h => {
    const x = T.nn[h.id], lien = T.bt.muonLien(h.id);
    T.bt.nk.filter(n => n.hs === h.id && n.nang && n.ngay >= kh.tu && n.ngay <= kh.den).forEach(n => ds.push([0, 'triangle-alert', h.id, `Lỗi nặng ngày ${ngayNgan(n.ngay)}: ${T.tc[n.tc]?.ten || 'khác'}`]));
    if (lien >= 2) ds.push([1, 'clock', h.id, `Đi muộn ${lien} ngày học liên tiếp`]);
    else if (x.M >= 3 && S.kieu !== 'nam') ds.push([1, 'clock', h.id, `Đi muộn ${x.M} lần trong ${kh.nhan.toLowerCase()}`]);
    if (x.K >= 1 && S.kieu === 'tuan') ds.push([1, 'user-x', h.id, `Vắng không phép ${x.K} ngày trong tuần`]);
    if (h._thieu.length) ds.push([2, 'file-question-mark', h.id, `Thiếu điểm ${h._thieu.join(', ')}`]);
  });
  return ds.sort((a, b) => a[0] - b[0]);
}
function sinhNhatTuan() {
  const t = cong(S.homNay, -((thuSo(S.homNay) + 6) % 7)), kq = [];
  for (let i = 0; i < 7; i++) { const g = cong(t, i); T.hs.forEach(h => { if (h.ngaySinh && h.ngaySinh.slice(5) === g.slice(5)) kq.push({ h, g, tuoi: +g.slice(0, 4) - +h.ngaySinh.slice(0, 4) }); }); }
  return kq;
}
const tbLop = f => { const v = T.hs.map(f).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b) / v.length : null; };
VE.tongQuan = { khung: () => html`<section class="chao ${duongAnh(T.c.anhBia) ? 'co-anh' : ''}"><div class="bia">${biaLop(true)}</div><div class="chao-chu"><h2 id="chaoTen"></h2><p id="gioLon"></p></div></section><div id="tqKhoang"></div><div id="v"></div>`, ve() {
  vung('#tqKhoang', html`${chonKhoang(T.kh)}<div class="hang"><label class="o-ngay">Chọn ngày <input type="date" data-c="chonNgay" value="${S.ngay}" aria-label="Chọn ngày"></label></div>
    <div class="lich35" role="group" aria-label="Lịch năm học 35 tuần">${T.tuan.map(t => html`<button data-a="chonTuan" data-v="${t.tu}" class="${t.chot ? 'chot' : ''} ${t.tu <= S.homNay && S.homNay <= t.den ? 'nay' : ''} hk${t.hk}" aria-pressed="${t.tu <= S.ngay && S.ngay <= t.den}" aria-label="Tuần ${t.id}, ${ngayNgan(t.tu)} đến ${ngayNgan(t.den)}${t.chot ? ', đã chốt sổ' : ''}" data-tip="Tuần ${t.id}: ${ngayNgan(t.tu)} đến ${ngayNgan(t.den)}${t.chot ? ', đã chốt sổ' : ''}">${t.tu <= S.homNay && S.homNay <= t.den && hinh('sailboat')}${t.id}</button>`)}</div>`);
  const dd = T.hs.map(h => T.bt.dd[h.id + '|' + S.ngay] || 'C'), dem = k => dd.filter(x => x === k).length, cb = canhBao(), sn = sinhNhatTuan();
  const phan = (ds, f) => [3, 2, 1, 0].map(i => [BAC[i], ds.filter(h => f(h) === i).length, 'muc' + i]);
  const xuHuong = T.tuan.filter(t => T.bt.coHoc.has(t.id) && (S.kieu !== 'hk' || t.hk === T.tuan.find(w => w.tu <= T.kh.tu && T.kh.tu <= w.den)?.hk)).map(t => ({ n: 'T' + t.id, ten: `Tuần ${t.id}`, v: tbLop(h => T.bt.trong(h.id, t).diem) }));
  const nen = +T.c.diemNen || 100, thap = Math.min(nen - 10, ...xuHuong.map(p => p.v ?? nen)), cao = Math.max(nen, ...xuHuong.map(p => p.v ?? nen));
  const chuaDuyet = S.d.nhatKy.filter(n => n.tt === 'moi').length, bc = S.d.baoCao.filter(b => b.ngay === S.ngay);
  vung('#v', !T.hs.length ? html`<section class="khoi"><h3>Lớp chưa có học sinh</h3><p>Chọn tệp Excel danh sách lớp, ứng dụng tự nhận các cột và cho thầy cô xem lại trước khi lưu.</p>${nutNhap('chinh')}<button class="nut" data-a="man" data-v="hoSo">Thêm từng em</button></section>` : html`
  <dl class="so-lieu lon"><div>${dv('coMat')}<dt>Có mặt ${S.ngay === S.homNay ? 'hôm nay' : ngayNgan(S.ngay)}</dt><dd>${T.hs.length - dem('P') - dem('K')}/${T.hs.length}</dd></div><div>${dv('gio')}<dt>Đi muộn</dt><dd>${dem('M')}</dd></div><div>${dv('vang')}<dt>Vắng phép / không phép</dt><dd>${dem('P')} / ${dem('K')}</dd></div><div>${dv('cup')}<dt>Nề nếp cả lớp</dt><dd>${so1(tbLop(h => T.nn[h.id].diem)) || html`<span class="vua">Chưa có</span>`}</dd></div><div>${dv('duyet')}<dt>Lượt chấm chờ duyệt</dt><dd>${chuaDuyet ? html`<button class="lien" data-a="xemDuyet">${chuaDuyet}</button>` : 0}</dd></div></dl>
  <div class="hai-cot"><div><section class="khoi canh-bao"><h3>${dv('canhBao')} Cảnh báo đỏ</h3>${cb.length ? html`<ul class="ds-cham">${cb.slice(0, 8).map(c => html`<li>${hinh(c[1], c[0] === 0 ? 'am' : 'cho')}<div>${tenHS(c[2])}<small>${c[3]}</small></div></li>`)}</ul>${cb.length > 8 && html`<details><summary>Xem thêm ${cb.length - 8} cảnh báo</summary><ul class="ds-cham">${cb.slice(8).map(c => html`<li>${hinh(c[1], 'cho')}<div>${tenHS(c[2])}<small>${c[3]}</small></div></li>`)}</ul></details>`}` : trongO('Không có cảnh báo nào trong khoảng thời gian đang xem.')}</section>
  <section class="khoi"><h3>Báo cáo ngày ${ngayNgan(S.ngay)}</h3><ul class="ds-nop">${S.d.canBo.filter(r => r.hs).map(r => { const b = bc.find(x => x.vt === r.id); return html`<li data-tip="${b ? 'Nộp lúc ' + b.luc.slice(11, 16) + (b.nhanXet ? '. ' + b.nhanXet : '') : 'Chưa nộp'}" tabindex="0">${hinh(b ? 'circle-check-big' : 'clock', b ? 'duong' : 'cho')} ${r.chucVu}</li>`; })}</ul>${!S.d.canBo.some(r => r.hs) && trongO('Chưa phân công ban cán sự. Vào Cài đặt để phân công.')}</section></div>
  <div><section class="khoi"><h3>${dv('banh')} Sinh nhật tuần này</h3>${sn.length ? html`<ul class="ds-cham">${sn.map(x => html`<li>${anhDD(x.h)}<div>${tenHS(x.h.id)}<small>${x.g === S.homNay ? 'Hôm nay' : THU[thuSo(x.g)] + ' ' + ngayNgan(x.g)}, tròn ${x.tuoi} tuổi</small></div><button class="nut-hinh" data-a="chucSN" data-id="${x.h.id}" aria-label="Sao chép lời chúc">${hinh('copy')}</button></li>`)}</ul>` : trongO('Tuần này không có bạn nào sinh nhật.')}</section></div></div>
  <section class="khoi"><h3>Xu hướng thi đua của lớp theo tuần</h3>${bieuDoDuong(xuHuong, { min: Math.floor(thap / 5) * 5, max: Math.ceil(cao / 5) * 5, donVi: ' điểm', rong: innerWidth < 600 ? 340 : 980 })}</section>
  <div class="hai-cot"><section class="khoi"><h3>Học tập dự kiến</h3>${thanhPhanBo(phan(T.hs, mucHL))}<p class="phu">Theo dự kiến của GVCN; em chưa có dự kiến thì lấy mức ước tính từ điểm thi.</p></section>
  <section class="khoi"><h3>Rèn luyện dự kiến</h3>${thanhPhanBo(phan(T.hs, h => T.nn[h.id].bac))}<p class="phu">Ước tính từ điểm nề nếp ${T.kh.nhan.toLowerCase()}.</p></section></div>`);
} };
HANH.chonNgay = e => { if (e.value) { S.ngay = e.value; e.blur(); window.doiKhoangGV(); } };
HANH.chonTuan = e => { const t = T.tuan.find(w => w.tu === e.dataset.v); S.ngay = t.tu <= S.homNay && S.homNay <= t.den ? S.homNay : t.tu; S.kieu = 'tuan'; window.doiKhoangGV(); };
HANH.xemDuyet = () => { the.neNep = 'log'; loc.log = 'moi'; moMan('neNep'); };
HANH.chucSN = e => saoChep(`Tập thể lớp ${T.c.tenLop} chúc mừng sinh nhật ${T.ten[e.dataset.id].hoTen}! Chúc em luôn mạnh khỏe, vui vẻ và học tập thật tốt.`);

// ───────── 2. Hồ sơ 360 độ ─────────
const LOC_HS = [['tat', 'Tất cả', () => true], ['1', 'Tổ 1', h => h.to === '1'], ['2', 'Tổ 2', h => h.to === '2'], ['3', 'Tổ 3', h => h.to === '3'], ['db', 'Diện đặc biệt', h => h.dienDacBiet], ['sk', 'Lưu ý sức khỏe', h => h.sucKhoe], ['hp', 'Chưa đủ học phí', h => h._no.length], ['cb', 'Có cảnh báo', h => h._cb], ['loi', 'Hồ sơ cần sửa', h => h._loi.length], ['ph', 'Ban đại diện', h => h.banDaiDien], ['di', 'Đã chuyển đi', () => false]];
VE.hoSo = { khung: () => html`<div class="thanh-cong-cu"><div class="tim">${hinh('search')}<input type="search" id="timHS" data-i="timHS" value="${loc.hs}" placeholder="Tìm theo tên, số điện thoại, căn cước" aria-label="Tìm học sinh" autocomplete="off"></div><button class="nut chinh" data-a="themHS">${hinh('user-plus')} Thêm học sinh</button>${nutNhap()}<button class="nut" data-a="xepTo">${dv('nhom')} Xếp tổ</button></div><div id="locHS"></div><div id="v"></div>`, ve() {
  const cb = new Set(canhBao().map(c => c[2])); T.hs.forEach(h => { h._cb = cb.has(h.id); });
  const di = S.d.hocSinh.filter(h => h.trangThai === 'Đã chuyển đi').sort(xepTen);
  vung('#locHS', html`<div class="loc">${LOC_HS.map(l => { const n = l[0] === 'di' ? di.length : T.hs.filter(l[2]).length; return (n > 0 || l[0] === 'tat') && html`<button data-a="locHS" data-v="${l[0]}" aria-pressed="${loc.hsLoc === l[0]}">${l[1]} <span>${n}</span></button>`; })}</div>`);
  const q = boDau(loc.hs.trim()), f = LOC_HS.find(l => l[0] === loc.hsLoc)[2];
  const ds = (loc.hsLoc === 'di' ? di : T.hs.filter(f)).filter(h => !q || boDau([h.hoTen, h.id, h.canCuoc, h.sdtCha, h.sdtMe, h.sdtGH, h.tenCha, h.tenMe].join(' ')).includes(q));
  vung('#v', ds.length ? html`<ul class="ds-hs">${ds.map(h => html`<li><button data-a="moHS" data-id="${h.id}">${anhDD(h)}<span><b>${h.hoTen}</b><small>Tổ ${h.to || 'chưa xếp'}${T.chucVu[h.id] && `, ${T.chucVu[h.id]}`}${h.ngaySinh && `, ${ngayVN(h.ngaySinh)}`}</small></span><span class="nhan-hs">${h._loi?.length > 0 && html`<i class="nhan cam" data-tip="${h._loi.join('. ')}">Hồ sơ cần sửa</i>`}${h._cb && html`<i class="nhan do">Cảnh báo</i>`}${h.dienDacBiet && html`<i class="nhan">${h.dienDacBiet}</i>`}</span>${hinh('chevron-right')}</button></li>`)}</ul>` : trongO(T.hs.length ? 'Không có học sinh nào khớp. Thử từ khóa hoặc bộ lọc khác.' : 'Lớp chưa có học sinh. Bấm “Nhập từ Excel” hoặc “Thêm học sinh”.'));
} };
HANH.timHS = e => { loc.hs = e.value; VE.hoSo.ve(); };
HANH.locHS = e => { loc.hsLoc = e.dataset.v; VE.hoSo.ve(); };
const O_HS = ['Lý lịch', ['hoTen', 'Họ và tên'], ['ngaySinh', 'Ngày sinh', 'date'], ['gioiTinh', 'Giới tính', 'chon', ['', 'Nam', 'Nữ']], ['to', 'Tổ', 'chon', [['', 'Chưa xếp'], ['1', 'Tổ 1'], ['2', 'Tổ 2'], ['3', 'Tổ 3']]], ['danToc', 'Dân tộc'], ['canCuoc', 'Số căn cước'], ['sdtHS', 'SĐT học sinh', 'tel'], ['diaChi', 'Địa chỉ'], ['anh', 'Đường dẫn ảnh (https://…)'], ['trangThai', 'Trạng thái', 'chon', [['', 'Đang học'], 'Đã chuyển đi']],
  'Gia đình', ['tenCha', 'Họ tên cha'], ['sdtCha', 'SĐT cha', 'tel'], ['ngheCha', 'Nghề nghiệp cha'], ['tenMe', 'Họ tên mẹ'], ['sdtMe', 'SĐT mẹ', 'tel'], ['ngheMe', 'Nghề nghiệp mẹ'], ['tenGH', 'Người giám hộ'], ['sdtGH', 'SĐT giám hộ', 'tel'], ['lienHe', 'Liên hệ chính', 'chon', [['', 'Chưa chọn'], 'Cha', 'Mẹ', 'Giám hộ']], ['thuTuCon', 'Con thứ mấy'], ['banDaiDien', 'Ban đại diện CMHS', 'chon', [['', 'Không'], 'Trưởng ban', 'Phó ban', 'Ủy viên']],
  'Lưu ý', ['dienDacBiet', 'Diện đặc biệt'], ['sucKhoe', 'Tiền sử sức khỏe', 'dai'], ['ghiChu', 'Ghi chú của GVCN', 'dai'],
  'Dự kiến cuối năm', ['duKienHL', 'Học tập', 'chon', ['', 'Tốt', 'Khá', 'Đạt', 'Chưa đạt']], ['duKienRL', 'Rèn luyện', 'chon', ['', 'Tốt', 'Khá', 'Đạt', 'Chưa đạt']]];
function suaHS(h) {
  const moi = !h;
  bieuMau(moi ? 'Thêm học sinh' : 'Sửa hồ sơ', O_HS, h || {}, async o => {
    if (!o.hoTen.trim()) throw new LoiMay('Chưa nhập họ và tên.');
    if (o.anh && !duongAnh(o.anh)) throw new LoiMay('Đường dẫn ảnh phải bắt đầu bằng https://');
    const so = Math.max(0, ...S.d.hocSinh.map(x => +(/^HS(\d+)$/.exec(x.id)?.[1] || 0))) + 1;
    await luu('hocSinh', { ...o, id: moi ? 'HS' + String(so).padStart(2, '0') : h.id }); bao('Đã lưu hồ sơ.');
  }, { xoa: moi ? null : () => xoaDong('hocSinh', h.id) });
}
HANH.themHS = () => suaHS(); HANH.suaHS = e => suaHS(T.ten[e.dataset.id]);
HANH.moHS = e => {
  const h = T.ten[e.dataset.id]; if (!h) return;
  const nn = T.nn[h.id], dong = (n, v) => v && html`<div><dt>${n}</dt><dd>${v}</dd></div>`;
  const nguoi = (vai, ten, sdt, nghe) => (ten || sdt) && html`<div class="phu-huynh"><div><b>${ten || 'Chưa có tên'}</b><small>${vai}${nghe && `, ${nghe}`}</small>${sdt && !sdtDung(sdt) && html`<small class="am">Số ${sdt} không đúng định dạng</small>`}</div>${sdtDung(sdt) && html`<div class="hang"><a class="nut-hinh vien" href="tel:${sdtChuan(sdt)}" aria-label="Gọi ${ten}">${hinh('phone')}</a><a class="nut-hinh vien" href="https://zalo.me/${sdtChuan(sdt)}" target="_blank" rel="noopener noreferrer" aria-label="Nhắn Zalo ${ten}">${hinh('message-circle')}</a></div>`}</div>`;
  const td = S.d.theoDoi.filter(t => t.hs === h.id);
  hop(h.hoTen, html`<div class="ho-so-dau">${anhDD(h, 'lon')}<div><p>Tổ ${h.to || 'chưa xếp'}${T.chucVu[h.id] && `, ${T.chucVu[h.id]}`}</p>${h._loi?.length > 0 && html`<p class="am">${h._loi.join('. ')}.</p>`}</div></div>
    <div class="hang"><button class="nut" data-a="suaHS" data-id="${h.id}">${hinh('pencil')} Sửa hồ sơ</button><button class="nut" data-a="guiNX" data-id="${h.id}">${hinh('message-square-text')} Nhận xét gửi phụ huynh</button><button class="nut" data-a="inPhieu" data-id="${h.id}">${hinh('printer')} In phiếu A4</button><button class="nut" data-a="doiNV" data-id="${h.id}">Đổi nhân vật</button></div>
    <section class="khoi"><h3>Gia đình${h.banDaiDien && html` <i class="nhan">${h.banDaiDien} CMHS</i>`}</h3>${h.lienHe && html`<p class="phu">Liên hệ chính: ${h.lienHe.toLowerCase()}.</p>`}${nguoi('Cha', h.tenCha, h.sdtCha, h.ngheCha)}${nguoi('Mẹ', h.tenMe, h.sdtMe, h.ngheMe)}${nguoi('Giám hộ', h.tenGH, h.sdtGH, '')}${!h.tenCha && !h.tenMe && !h.tenGH && trongO('Chưa có thông tin gia đình.')}</section>
    <section class="khoi"><h3>Lý lịch và lưu ý</h3><dl class="ly-lich">${dong('Ngày sinh', ngayVN(h.ngaySinh))}${dong('Giới tính', h.gioiTinh)}${dong('Số căn cước', h.canCuoc && html`<button class="lien" data-a="hienCC" data-id="${h.id}">${'•••• •••• ' + h.canCuoc.slice(-4)} (chạm để hiện)</button>`)}${dong('Địa chỉ', h.diaChi)}${dong('Sức khỏe', h.sucKhoe)}${dong('Diện đặc biệt', h.dienDacBiet)}${dong('Ghi chú', h.ghiChu)}${dong('Khối thi', h.khoiThi)}${dong('Mục tiêu', [h.nhomNganh, h.truongDH].filter(Boolean).join(', '))}${dong('Học phí', h._no?.length ? h._no.map(p => `${p.khoan}: còn ${tien(p.soTien - p.daNop)}${p.nhan ? ` (${p.nhan})` : ''}`).join('; ') : 'Không còn khoản thiếu')}${dong('Theo dõi', td.map(t => `${t.loai}: ${t.noiDung} (bước ${t.buoc}/3)`).join('; '))}</dl></section>
    <p class="phu">${T.kh.nhan}</p>${nn ? phieuCua(h) : ''}`, 'rong-lon');
};
const phieuCua = (h, in4, kh = T.kh) => phieu({ hs: h, diem: S.d.diem.filter(r => r.hs === h.id), mon: T.mon, bt: T.bt, kh, huyHieu: S.d.huyHieu.filter(x => x.hs === h.id), nhanXet: S.d.nhanXet.filter(x => x.hs === h.id), nkTen: n => T.tc[n.tc]?.ten || 'Điều chỉnh', trucNhat: null }, in4);
HANH.hienCC = e => { e.textContent = T.ten[e.dataset.id].canCuoc; };
HANH.guiNX = e => { const id = e.dataset.id; bieuMau(`Nhận xét gửi phụ huynh em ${T.ten[id].hoTen}`, [['ngay', 'Ngày', 'date'], ['noiDung', 'Nội dung (phụ huynh sẽ đọc được)', 'dai']], { ngay: S.homNay }, async o => { if (!o.noiDung.trim()) throw new LoiMay('Chưa nhập nội dung.'); await luu('nhanXet', { ...o, id: maMoi(), hs: id }); bao('Đã gửi nhận xét vào phiếu của phụ huynh.'); }); };

HANH.doiNV = e => { const h = T.ten[e.dataset.id], hg = soNV(h), nu = h.gioiTinh === 'Nữ', ds = Array.from({ length: 50 }, (_, i) => i + 1).filter(n => n > 30 === nu); hop(`Nhân vật của ${tenNgan(h.hoTen)}`, html`<div class="luoi-nv">${ds.map(n => html`<button data-a="chonNV" data-id="${h.id}" data-v="${n}" aria-pressed="${n === hg}" aria-label="Nhân vật ${n}">${nhanVat(n, 'lon')}</button>`)}</div>`); };
HANH.chonNV = e => lam(e, async () => { await luu('hocSinh', { id: e.dataset.id, nhanVat: e.dataset.v }); dongHop(); }, 'Đã đổi nhân vật.');

// Nhập danh sách từ Excel
const nutNhap = (l = '') => html`<label class="nut ${l}">${hinh('file-spreadsheet')} Nhập từ Excel<input type="file" accept=".xlsx" data-c="nhapExcel" class="an"></label>`;
const COT_NHAP = [['id', /^(ma hs|ma hoc sinh|ma)$/], ['hoTen', /^(ho va ten|ho ten|ho ten hoc sinh|ten hoc sinh)$/], ['ngaySinh', /^ngay sinh/], ['gioiTinh', /^(gioi tinh|nam\/nu)$/], ['to', /^to$/], ['danToc', /^dan toc/], ['canCuoc', /cccd|can cuoc|cmnd|dinh danh/], ['diaChi', /dia chi|noi o|thuong tru/], ['sdtHS', /^(sdt|dien thoai) (hs|hoc sinh)/], ['tenCha', /^(ho ten|ho va ten|ten) (cha|bo)$/], ['sdtCha', /^(sdt|dien thoai|so dien thoai) (cha|bo)$/], ['ngheCha', /^nghe.* (cha|bo)$/], ['tenMe', /^(ho ten|ho va ten|ten) me$/], ['sdtMe', /^(sdt|dien thoai|so dien thoai) me$/], ['ngheMe', /^nghe.* me$/], ['lienHe', /lien he chinh/], ['thuTuCon', /thu tu con|con thu/], ['sucKhoe', /suc khoe/], ['_chucVu', /chuc vu/], ['banDaiDien', /ban dai dien/], ['_hocPhi', /hoc phi/], ['dienDacBiet', /dien theo doi|dien dac biet/], ['ghiChu', /^ghi chu/]];
/** Đổi bảng Excel thành dữ liệu của ứng dụng. Ô trống không xóa dữ liệu đã có. */
function docDanhSach(trang) {
  for (const t of trang) {
    const i = t.dong.findIndex(r => r.some(o => COT_NHAP[1][1].test(boDau(o))) && r.filter(Boolean).length > 2); if (i < 0) continue;
    const cot = {}; t.dong[i].forEach((o, j) => { const k = COT_NHAP.find(c => !(c[0] in cot) && c[1].test(boDau(o).replace(/\s+/g, ' ').trim())); if (k) cot[k[0]] = j; });
    const gv = /GVCN\s*:\s*([^|;\d]+)/i.exec(t.dong.slice(0, i).flat().join(' | '))?.[1].trim() || '', ds = t.dong.slice(i + 1).map(r => Object.fromEntries(Object.entries(cot).map(([k, j]) => [k, r[j] || '']))).filter(r => r.hoTen && /\p{L}/u.test(r.hoTen) && (r.ngaySinh || r.gioiTinh || r.id || /^\d+$/.test(t.dong[i + 1][0] || '')));
    if (ds.length) return { ds, gv, coTo: 'to' in cot };
  }
  throw new LoiMay('Không thấy cột “Họ và tên” trong tệp. Hãy kiểm tra hàng tiêu đề.');
}
function chuanBiNhap({ ds, gv, coTo }, chiaTo) {
  const ngay = v => { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(v); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : /^\d{4}-\d\d-\d\d/.test(v) ? v.slice(0, 10) : ''; }, binh = v => /^(binh thuong|khong|khong co)?$/.test(boDau(v)) ? '' : v;
  let so = Math.max(0, ...S.d.hocSinh.map(x => +(/^HS(\d+)$/.exec(x.id)?.[1] || 0))); const daDung = new Set(), canBo = [], theoDoi = [], hocPhi = []; let tt = 0;
  const hs = ds.map(r => {
    const ns = ngay(r.ngaySinh || ''), ma = (r.id || '').replace(/[^\p{L}\w .-]/gu, ''), cu = ma && T.ten[ma] || S.d.hocSinh.find(h => !daDung.has(h.id) && boDau(h.hoTen) === boDau(r.hoTen) && (!h.ngaySinh || !ns || h.ngaySinh === ns));
    const o = { id: cu?.id || ma || 'HS' + String(++so).padStart(2, '0'), hoTen: r.hoTen.replace(/\s+/g, ' ') }; daDung.add(o.id);
    const dat = (k, v) => { if (v) o[k] = v; };
    dat('ngaySinh', ns); dat('gioiTinh', /^nu/.test(boDau(r.gioiTinh)) ? 'Nữ' : /^nam/.test(boDau(r.gioiTinh)) ? 'Nam' : ''); dat('to', (r.to || '').replace(/\D/g, '')); ['danToc', 'canCuoc', 'diaChi', 'sdtHS', 'tenCha', 'sdtCha', 'ngheCha', 'tenMe', 'sdtMe', 'ngheMe', 'thuTuCon', 'ghiChu'].forEach(k => dat(k, r[k])); dat('sucKhoe', binh(r.sucKhoe || '')); dat('dienDacBiet', binh(r.dienDacBiet || ''));
    const lh = boDau(r.lienHe); dat('lienHe', /\(cha\)|\(bo\)|^(cha|bo)$/.test(lh) ? 'Cha' : /\(me\)|^me$/.test(lh) ? 'Mẹ' : lh ? 'Giám hộ' : ''); const bd = boDau(r.banDaiDien); dat('banDaiDien', /^truong/.test(bd) ? 'Trưởng ban' : /^pho/.test(bd) ? 'Phó ban' : /uy vien/.test(bd) ? 'Ủy viên' : '');
    const cv = boDau(r._chucVu), vt = /^lop truong/.test(cv) ? 'LT' : /hoc tap/.test(cv) ? 'LPHT' : /lao dong/.test(cv) ? 'LPLD' : /^bi thu/.test(cv) ? 'BT' : /^co do/.test(cv) ? 'CD' : /^to truong/.test(cv) ? 'TT' + (/[1-3]/.exec(cv)?.[0] || ++tt) : '';
    if (vt && /^(LT|LPHT|LPLD|BT|CD|TT[1-3])$/.test(vt) && !canBo.some(c => c.id === vt)) { canBo.push({ id: vt, hs: o.id }); o._tt = /^TT/.test(vt) ? vt[2] : ''; }
    o._cuTo = cu?.to || ''; o._moi = !cu; o._nv = cu?.nhanVat;
    const loai = boDau(r.dienDacBiet); if (/dac biet/.test(loai)) theoDoi.push({ id: 'nhap-' + o.id, ngay: S.homNay, hs: o.id, loai: /tam ly/.test(loai) ? 'Tâm lý' : /hoc tap/.test(loai) ? 'Học tập' : 'Khác', noiDung: r.ghiChu || r.dienDacBiet, buoc: 1, b1: r.dienDacBiet, b2: '', b3: '', xong: '' });
    if (/cham|no|chua/.test(boDau(r._hocPhi)) && boDau(r._hocPhi) !== 'khong no') hocPhi.push({ id: 'nhap-' + o.id, hs: o.id, khoan: 'Học phí', soTien: '', daNop: '', han: '', nhan: /kho khan/.test(boDau(r._hocPhi)) ? 'Khó khăn kinh tế' : 'Đóng chậm', ghiChu: 'Nhập từ Excel: ' + r._hocPhi });
    return o;
  });
  // Tệp không có cột Tổ: giữ tổ đã xếp; em chưa có tổ thì chia đều, tổ trưởng vào đúng tổ của mình.
  if (chiaTo) { const dem = { 1: 0, 2: 0, 3: 0 }; hs.forEach(o => { if (!o.to) o.to = o._tt || (o._cuTo in dem ? o._cuTo : ''); if (o.to in dem) dem[o.to]++; }); hs.forEach(o => { if (!o.to) { const k = Object.keys(dem).sort((a, b) => dem[a] - dem[b])[0]; o.to = k; dem[k]++; } }); }
  const dungNV = new Set(hs.map(o => +o._nv).filter(Boolean)), lay = (a, b) => { for (let n = a; n <= b; n++) if (!dungNV.has(n)) { dungNV.add(n); return String(n); } return ''; };
  hs.forEach(o => { if (!o._nv) { const n = o.gioiTinh === 'Nữ' ? lay(31, 50) : lay(1, 30); if (n) o.nhanVat = n; } });
  const moi = hs.filter(o => o._moi).length, loi = hs.map(o => ({ o, l: loiHoSo({ ...T.ten[o.id], ...o }) })).filter(x => x.l.length), sach = hs.map(o => Object.fromEntries(Object.entries(o).filter(x => x[0][0] !== '_')));
  const to = Object.fromEntries(hs.map(o => [o.id, o.to ?? o._cuTo])), cbOK = canBo.filter(c => !/^TT/.test(c.id) || to[c.hs] === c.id[2]);
  return { gui: { hocSinh: sach, canBo: cbOK, theoDoi, hocPhi, gvcn: gv }, moi, sua: hs.length - moi, loi, coTo };
}
HANH.nhapExcel = async e => {
  const f = e.files[0]; e.value = ''; if (!f) return; let k; try { k = docDanhSach(await docXlsx(f)); } catch (l) { if (!(l instanceof LoiMay)) console.error(l); return baoLoi(l instanceof LoiMay ? l.message : 'Không đọc được tệp này. Hãy chọn tệp Excel đuôi .xlsx.'); }
  const chia = !k.coTo, x = chuanBiNhap(k, chia);
  const h = hop('Xem lại trước khi nhập', html`<dl class="so-lieu"><div><dt>Học sinh mới</dt><dd>${x.moi}</dd></div><div><dt>Cập nhật</dt><dd>${x.sua}</dd></div><div><dt>Cán bộ lớp</dt><dd>${x.gui.canBo.length}</dd></div><div><dt>Cần sửa</dt><dd>${x.loi.length}</dd></div></dl>${chia && html`<p class="khoa-so">Tệp không có cột Tổ. Em nào chưa có tổ sẽ được chia đều vào 3 tổ, mỗi tổ trưởng ở đúng tổ của mình. Sau đó thầy cô bấm “Xếp tổ” để chỉnh.</p>`}${x.loi.length > 0 && html`<h3>Hồ sơ cần sửa sau khi nhập</h3><ul class="ds-cham">${x.loi.slice(0, 8).map(l => html`<li><div><b>${l.o.hoTen}</b><small>${l.l.join('. ')}</small></div></li>`)}</ul>`}<div class="xem-nhap">${x.gui.hocSinh.map(o => html`<span>${nhanVat(soNV({ ...T.ten[o.id], ...o }))}${tenNgan(o.hoTen)}</span>`)}</div><div class="hang phai"><button type="button" class="nut" data-a="dongHop">Để sau</button><button type="button" class="nut chinh" data-k>Nhập ${x.gui.hocSinh.length} học sinh</button></div>`);
  $('[data-k]', h).onclick = async b => { if (await lam(b.currentTarget, () => api('nhapDS', x.gui), `Đã nhập ${x.gui.hocSinh.length} học sinh.`)) { dongHop(); phaoGiay(); moMan(man); } };
};
HANH.xepTo = () => { const ve = () => html`<p class="phu">Chạm số tổ của từng em, xong bấm Lưu.</p><div class="ds-to">${T.hs.map(h => html`<div>${anhDD(h)}<span>${h.hoTen}${T.chucVu[h.id] && html`<small>${T.chucVu[h.id]}</small>`}</span><span class="nhom-to">${['1', '2', '3'].map(t => html`<button type="button" class="t${t}" data-to="${t}" data-hs="${h.id}" aria-pressed="${h.to === t}" aria-label="${h.hoTen}: tổ ${t}">${t}</button>`)}</span></div>`)}</div><div class="hang phai dinh"><button type="button" class="nut chinh" data-k>Lưu xếp tổ</button></div>`, doi = {}, hp = hop('Xếp tổ', ve());
  hp.onclick = e => { const b = e.target.closest('[data-to]'); if (!b) return; const { hs, to } = b.dataset, cv = S.d.canBo.find(c => c.hs === hs && /^TT/.test(c.id)); if (cv && cv.id[2] !== to) return baoLoi(`${T.ten[hs].hoTen} đang là ${cv.chucVu.toLowerCase()}. Đổi tổ trưởng trong Cài đặt trước.`); doi[hs] = to; $$('[data-to]', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)); };
  hp.addEventListener('close', () => { hp.onclick = null; }, { once: true });
  $('[data-k]', hp).onclick = async b => { const ds = Object.entries(doi).filter(([id, to]) => T.ten[id].to !== to).map(([id, to]) => ({ id, to })); if (!ds.length || await lam(b.currentTarget, () => luu('hocSinh', ds), `Đã xếp lại tổ cho ${ds.length} em.`)) dongHop(); };
};

// ───────── 3. Điểm danh, nề nếp, thi đua ─────────
VE.neNep = { the: [['ngay', 'Trong ngày'], ['log', 'Duyệt lượt chấm'], ['xep', 'Xếp loại, chốt sổ'], ['tc', 'Tiêu chí']],
  khung: () => html`<div id="k"></div><div id="v"></div>`,
  ve() { ({ ngay: nnNgay, log: nnLog, xep: nnXep, tc: nnTC })[the.neNep](); } };
function nnNgay() {
  const g = S.ngay, nk = T.bt.nk.filter(n => n.ngay === g), bc = S.d.baoCao.filter(b => b.ngay === g);
  vung('#k', html`<div class="doi-ngay"><button class="nut-hinh" data-a="ngayGV" data-v="-1" aria-label="Ngày trước">${hinh('chevron-left')}</button><b>${THU[thuSo(g)]} ${ngayVN(g)}</b><button class="nut-hinh" data-a="ngayGV" data-v="1" aria-label="Ngày sau">${hinh('chevron-right')}</button>${g !== S.homNay && html`<button class="nut nhe" data-a="veHomNay">Về hôm nay</button>`}</div>`);
  vung('#v', html`<p class="phu">Chạm vào học sinh để điểm danh, cộng hoặc trừ điểm.</p>${['1', '2', '3', ''].map(t => { const ds = T.hs.filter(h => t ? h.to === t : !['1', '2', '3'].includes(h.to)); return ds.length > 0 && html`<h3>${t ? `Tổ ${t}` : 'Chưa xếp tổ'}</h3><div class="luoi-hs">${ds.map(h => { const tt = T.bt.dd[h.id + '|' + g] || 'C', s = nk.filter(n => n.hs === h.id).reduce((a, n) => a + n.diem, 0) + (T.bt.cc[tt] || 0), co = tt !== 'C' || nk.some(n => n.hs === h.id); return html`<button data-a="chamGV" data-id="${h.id}" class="tt-${tt}">${anhDD(h)}<span>${tenNgan(h.hoTen)}</span>${tt !== 'C' && html`<small>${TEN_TT[tt]}</small>`}${co && html`<b class="${s < 0 ? 'am' : 'duong'}">${dauDiem(s)}</b>`}</button>`; })}</div>`; })}
    <section class="khoi"><h3>Báo cáo của ban cán sự</h3>${bc.length ? html`<ul class="ds-cham">${bc.map(b => html`<li>${hinh('circle-check-big', 'duong')}<div><span>${T.cb[b.vt]?.chucVu || b.vt} (${b.boi}), ${b.luc.slice(11, 16)}</span><small>${b.nhanXet || 'Không có nhận xét'}</small></div><button class="nut nhe" data-a="moBC" data-id="${b.id}">Mở lại</button></li>`)}</ul>` : trongO('Chưa có báo cáo nào trong ngày này.')}</section>`);
}
HANH.ngayGV = e => { S.ngay = cong(S.ngay, +e.dataset.v); window.doiKhoangGV(); };
HANH.veHomNay = () => { S.ngay = S.homNay; window.doiKhoangGV(); };
HANH.moBC = e => lam(e, () => api('moBaoCao', { id: e.dataset.id }), 'Đã mở lại, cán bộ có thể sửa và chốt lại.');
const ghiGV = ds => api('ghiNgay', { ds: ds.map(o => ({ id: maMoi(), ngay: S.ngay, ...o })) }).then(kq => { const l = kq.find(r => !r.ok); if (l) throw new LoiMay(l.loi); return kq; });
HANH.chamGV = e => {
  const h = T.ten[e.dataset.id], tt = T.bt.dd[h.id + '|' + S.ngay] || 'C', nk = T.bt.nk.filter(n => n.hs === h.id && n.ngay === S.ngay);
  hop(`${h.hoTen}, ${ngayNgan(S.ngay)}`, html`<div class="phan-doan">${Object.keys(TEN_TT).map(k => html`<button data-a="ddGV" data-id="${h.id}" data-v="${k}" aria-pressed="${k === tt}">${TEN_TT[k]}</button>`)}</div>
    ${nk.length > 0 && html`<h3>Đã ghi</h3><ul class="ds-cham">${nk.map(dongNK)}</ul>`}${luoiTieuChi(S.d.tieuChi.filter(t => t.vaiTro && !t.an), h.id, 'chamTCGV')}`, 'rong-lon');
};
HANH.ddGV = e => lam(e, async () => { await ghiGV([{ loai: 'dd', hs: e.dataset.id, tt: e.dataset.v }]); dongHop(); }, 'Đã cập nhật điểm danh.');
HANH.chamTCGV = e => lam(e, async () => { const k = await ghiGV([{ loai: 'cham', hs: e.dataset.hs, tc: e.dataset.tc }]); dongHop(); const t = T.tc[e.dataset.tc]; bao(`${tenNgan(T.ten[e.dataset.hs].hoTen)}: ${dauDiem(t.diem)}, ${t.ten}`, { ten: 'Hoàn tác', lam: () => lam(null, () => ghiGV([{ loai: 'huy', ma: k[0].id }]), 'Đã hoàn tác.') }); });
const TT_NK = { moi: ['Chờ duyệt', 'cam'], duyet: ['Đã duyệt', 'xanh'], huy: ['Đã hủy', ''] };
const dongNK = n => html`<li class="${n.tt === 'huy' ? 'da-huy' : ''}"><b class="${n.diem < 0 ? 'am' : 'duong'}">${dauDiem(n.diem)}</b><div><span>${T.ten[n.hs]?.hoTen || 'Đã xóa'}: ${T.tc[n.tc]?.ten || 'Tiêu chí đã xóa'}${n.nang && html` <i class="nhan do">Lỗi nặng</i>`}</span><small>${n.boi} chấm lúc ${gioVN(n.luc)}${n.luc.slice(0, 10) !== n.ngay && `, cho ngày ${ngayNgan(n.ngay)}`}${n.ghiChu && `. ${n.ghiChu}`}${n.suaLuc && `. ${n.suaBoi} ${n.tt === 'huy' ? 'hủy' : 'xử lý'} lúc ${gioVN(n.suaLuc)}`}</small></div><span class="hang"><i class="nhan ${TT_NK[n.tt]?.[1]}">${TT_NK[n.tt]?.[0]}</i>${n.tt === 'moi' && html`<button class="nut-hinh" data-a="duyet" data-id="${n.id}" aria-label="Duyệt">${hinh('check')}</button>`}${n.tt === 'huy' ? html`<button class="nut-hinh" data-a="phucNK" data-id="${n.id}" aria-label="Khôi phục">${hinh('undo-2')}</button>` : html`<button class="nut-hinh" data-a="suaNK" data-id="${n.id}" aria-label="Sửa điểm">${hinh('pencil')}</button><button class="nut-hinh" data-a="huyNK" data-id="${n.id}" aria-label="Hủy lượt chấm">${hinh('x')}</button>`}</span></li>`;
function nnLog() {
  const cho = S.d.nhatKy.filter(n => n.tt === 'moi'), ds = (loc.log === 'moi' ? cho : S.d.nhatKy.filter(n => n.ngay >= T.kh.tu && n.ngay <= T.kh.den && (loc.log === 'tat' || n.tt === 'huy'))).sort((a, b) => a.luc < b.luc ? 1 : -1);
  vung('#k', html`<div class="loc">${[['moi', `Chờ duyệt ${cho.length}`], ['tat', 'Tất cả'], ['huy', 'Đã hủy']].map(l => html`<button data-a="locLog" data-v="${l[0]}" aria-pressed="${loc.log === l[0]}">${l[1]}</button>`)}</div>${loc.log !== 'moi' && chonKhoang(T.kh)}${loc.log === 'moi' && cho.length > 0 && html`<button class="nut chinh" data-a="duyetHet">${hinh('check-check')} Duyệt tất cả ${cho.length} lượt</button>`}`);
  vung('#v', ds.length ? html`<ul class="ds-cham khoi">${ds.slice(0, 150).map(dongNK)}</ul>${ds.length > 150 && trongO(`Đang hiện 150 trên ${ds.length} lượt. Chọn khoảng thời gian ngắn hơn để xem đủ.`)}` : trongO(loc.log === 'moi' ? 'Mọi lượt chấm đã được duyệt.' : 'Không có lượt chấm nào.'));
}
HANH.locLog = e => { loc.log = e.dataset.v; nnLog(); };
HANH.duyet = e => lam(e, () => api('duyet', { ds: [e.dataset.id] }));
HANH.duyetHet = e => lam(e, () => api('duyet', { ds: S.d.nhatKy.filter(n => n.tt === 'moi').map(n => n.id) }), 'Đã duyệt tất cả.');
HANH.huyNK = e => lam(e, async () => { const id = e.dataset.id, n = S.d.nhatKy.find(x => x.id === id); await ghiGV([{ loai: 'huy', ma: id }]); dongHop(); bao('Đã hủy lượt chấm.', { ten: 'Khôi phục', lam: () => lam(null, () => api('suaDiem', { id, diem: n.diem }), 'Đã khôi phục.') }); });
HANH.phucNK = e => lam(e, () => api('suaDiem', { id: e.dataset.id, diem: S.d.nhatKy.find(n => n.id === e.dataset.id).diem }), 'Đã khôi phục.');
HANH.suaNK = e => { const n = S.d.nhatKy.find(x => x.id === e.dataset.id); bieuMau(`${T.ten[n.hs]?.hoTen}: ${T.tc[n.tc]?.ten}`, [['diem', 'Điểm (số âm là trừ)', 'number']], n, async o => { await api('suaDiem', { id: n.id, diem: o.diem }); bao('Đã sửa điểm và duyệt.'); }); };
function nnXep() {
  const t = T.kh.tuan, ds = T.hs.map(h => ({ h, x: T.nn[h.id] })).sort((a, b) => (b.x.diem ?? -1) - (a.x.diem ?? -1) || xepTen(a.h, b.h)); let hang = 0, truoc = null;
  vung('#k', html`${chonKhoang(T.kh)}${S.kieu === 'tuan' && (t ? html`<div class="khoa-so ${t.chot ? '' : 'mo'}">${hinh(t.chot ? 'lock' : 'lock-open')}<p>${t.chot ? `Tuần ${t.id} đã chốt sổ lúc ${gioVN(t.chotLuc)}. Ban cán sự không sửa được; thầy cô vẫn điều chỉnh được.` : `Tuần ${t.id} chưa chốt sổ. Chốt xong, ban cán sự không thể sửa dữ liệu của tuần này.`}</p><button class="nut ${t.chot ? '' : 'chinh'}" data-a="chotTuan" data-v="${t.id}">${t.chot ? 'Mở lại tuần' : 'Chốt sổ tuần'}</button></div>` : trongO('Tuần này là tuần nghỉ.'))}`);
  const tb = ['1', '2', '3'].map(k => { const v = ds.filter(r => r.h.to === k && r.x.diem != null); return [k, v.length ? v.reduce((a, r) => a + r.x.diem, 0) / v.length : null]; });
  vung('#v', html`<dl class="so-lieu">${tb.map(x => html`<div><dt>Tổ ${x[0]}</dt><dd>${so1(x[1]) || 'Chưa có'}</dd></div>`)}</dl><div class="cuon"><table class="bang"><thead><tr><th class="giua">Hạng</th><th>Học sinh</th><th class="giua">Tổ</th><th class="so">Điểm</th><th>Xếp loại</th><th class="giua">Muộn</th><th class="giua">Phép</th><th class="giua">K.phép</th><th class="giua">Lỗi nặng</th></tr></thead><tbody>${ds.map((r, i) => { if (r.x.diem !== truoc) { hang = i + 1; truoc = r.x.diem; } return html`<tr><td class="giua">${r.x.diem == null ? '' : hang}</td><td>${tenHS(r.h.id)}</td><td class="giua">${r.h.to}</td><td class="so"><b>${so1(r.x.diem)}</b></td><td>${r.x.bac == null ? '' : html`<i class="nhan b${r.x.bac}">${BAC[r.x.bac]}</i>`}</td><td class="giua">${r.x.M || ''}</td><td class="giua">${r.x.P || ''}</td><td class="giua">${r.x.K || ''}</td><td class="giua am">${r.x.nang || ''}</td></tr>`; })}</tbody></table></div><p class="phu">Mỗi tuần bắt đầu từ ${T.c.diemNen} điểm. Tốt từ ${T.c.nguongTot}, Khá từ ${T.c.nguongKha}, Đạt từ ${T.c.nguongDat}; có lỗi nặng thì hạ một bậc. Sửa mức này ở Cài đặt.</p>`);
}
HANH.chotTuan = async e => { const t = T.tuan.find(w => w.id === +e.dataset.v), cho = S.d.nhatKy.filter(n => n.tt === 'moi' && n.ngay >= t.tu && n.ngay <= t.den).length; if (!t.chot && !await hoi(`Chốt sổ tuần ${t.id}?`, `${cho ? `Còn ${cho} lượt chấm chưa duyệt; các lượt này vẫn được tính điểm. ` : ''}Ban cán sự sẽ không sửa được tuần này nữa. Thầy cô có thể mở lại khi cần.`, 'Chốt sổ')) return; lam(e, () => api('chotTuan', { id: t.id, chot: !t.chot }), t.chot ? 'Đã mở lại tuần.' : 'Đã chốt sổ tuần.'); };
function nnTC() {
  const nhom = [...new Set(S.d.tieuChi.map(t => t.nhom))];
  vung('#k', html`<button class="nut chinh" data-a="suaTC">${hinh('plus')} Thêm tiêu chí</button><p class="phu">Đối chiếu điểm với nội quy của trường trước khi dùng. Sửa điểm ở đây chỉ áp dụng cho lượt chấm mới.</p>`);
  vung('#v', nhom.map(n => html`<section class="khoi"><h3>${n}</h3><ul class="ds-cham">${S.d.tieuChi.filter(t => t.nhom === n).map(t => html`<li class="${t.an ? 'da-huy' : ''}">${hinh(t.hinh || 'star')}<div><span>${t.ten}${t.nang && html` <i class="nhan do">Lỗi nặng</i>`}</span><small>${t.vaiTro ? 'Người chấm: ' + t.vaiTro.split(',').map(v => TEN_VT[v.trim()] || v).join(', ') : 'Tự tính từ điểm danh'}${t.an && '. Đang ẩn'}</small></div><b class="${t.diem < 0 ? 'am' : 'duong'}">${dauDiem(t.diem)}</b><button class="nut-hinh" data-a="suaTC" data-id="${t.id}" aria-label="Sửa ${t.ten}">${hinh('pencil')}</button></li>`)}</ul></section>`));
}
const TEN_VT = { TT: 'Tổ trưởng', LT: 'Lớp trưởng', BT: 'Bí thư', LPHT: 'Lớp phó Học tập', LPLD: 'Lớp phó Lao động', CD: 'Cờ đỏ' };
HANH.suaTC = e => {
  const t = T.tc[e.dataset.id], cd = t && /^CC-(MUON|PHEP|KPHEP)$/.test(t.id), icon = ['star', 'clock', 'shirt', 'id-card', 'bike', 'volume-2', 'smartphone', 'triangle-alert', 'heart-handshake', 'brush-cleaning', 'trash-2', 'hammer', 'sprout', 'flag', 'trophy', 'book-x', 'hand'];
  bieuMau(t ? 'Sửa tiêu chí' : 'Thêm tiêu chí', [['ten', 'Nội dung'], ['diem', 'Điểm (số âm là trừ)', 'number'], ...(cd ? [] : [['nhom', 'Nhóm', 'chon', [...new Set(S.d.tieuChi.map(x => x.nhom))]], ['vaiTro', 'Người chấm', 'chon', [['TT,LT', 'Tổ trưởng, Lớp trưởng'], ['LPHT', 'Lớp phó Học tập'], ['LPLD', 'Lớp phó Lao động'], ['BT', 'Bí thư']]], ['nang', 'Lỗi nặng', 'chon', [['', 'Không'], 'Có']], ['hinh', 'Biểu tượng', 'chon', icon.includes(t?.hinh) || !t ? icon : [t.hinh, ...icon]], ['an', 'Hiển thị', 'chon', [['', 'Đang dùng'], ['Có', 'Ẩn đi']]]])], t || { nhom: 'Ứng xử' },
    async o => { if (!o.ten.trim() || o.diem === '') throw new LoiMay('Nhập đủ nội dung và điểm.'); await luu('tieuChi', { ...o, diem: +o.diem, id: t?.id || 'TC-' + maMoi().slice(0, 8) }); bao('Đã lưu tiêu chí.'); }, { xoa: t && !cd && !S.d.nhatKy.some(n => n.tc === t.id) ? () => xoaDong('tieuChi', t.id) : null });
};

// ───────── 4. Học tập ─────────
VE.hocTap = { the: [['bang', 'Bảng điểm'], ['phanTich', 'Phân tích'], ['doiBan', 'Đôi bạn cùng tiến']], khung: () => html`<div id="k"></div><div id="v"></div>`, ve() { ({ bang: htBang, phanTich: htPT, doiBan: htDB })[the.hocTap](); } };
const lopNhiet = v => !coSo(v) ? '' : v < 5 ? 'n0' : v < 6.5 ? 'n1' : v < 8 ? 'n2' : v < 9 ? 'n3' : 'n4';
function htBang() {
  const nam = loc.dot === 'nam', laO = nhapDiem && !nam;
  vung('#k', html`<div class="loc">${[...DOT, ['nam', 'TB cả năm']].map(d => html`<button data-a="dot" data-v="${d[0]}" aria-pressed="${loc.dot === d[0]}">${d[1]}</button>`)}</div><div class="hang">${!nhapDiem && nutDiem()}${!nam && html`<button class="nut ${nhapDiem ? 'chinh' : ''}" data-a="batNhap">${hinh(nhapDiem ? 'check' : 'pencil')} ${nhapDiem ? 'Xong nhập điểm' : 'Gõ điểm'}</button>`}<span class="chu-giai-nhiet"><i class="n0"></i>dưới 5,0 <i class="n1"></i>5,0 <i class="n2"></i>6,5 <i class="n3"></i>8,0 <i class="n4"></i>9,0 <i class="nt"></i>cần thi bù</span></div>${laO && html`<p class="phu">Gõ điểm rồi nhấn Enter để xuống dòng, hoặc chép cả vùng điểm từ Excel và dán vào ô đầu tiên. Điểm tự lưu.</p>`}`);
  if (!T.hs.length) return vung('#v', trongO('Lớp chưa có học sinh.'));
  vung('#v', html`<div class="cuon cao"><table class="bang nhiet"><thead><tr><th class="dinh">Học sinh</th>${T.mon.map(m => html`<th class="giua">${m}</th>`)}<th class="giua">TB</th>${nam && html`<th>Mức</th>`}</tr></thead><tbody>${T.hs.map((h, i) => {
    const v = T.mon.map(m => nam ? tbMon(T.diem[h.id]?.[m]).nam : T.diem[h.id]?.[m]?.[loc.dot] ?? ''), co = v.filter(coSo), tb = co.length ? co.reduce((a, b) => a + b) / co.length : null;
    return html`<tr><th class="dinh">${laO ? h.hoTen : tenHS(h.id)}</th>${v.map((x, j) => laO ? html`<td class="o-diem"><input inputmode="decimal" data-c="nhapDiem" data-hs="${h.id}" data-h="${i}" data-j="${j}" value="${x === '' ? '' : String(x).replace('.', ',')}" aria-label="${h.hoTen}, ${T.mon[j]}"></td>` : html`<td class="giua ${coSo(x) ? lopNhiet(x) : !nam && T.daThi[T.mon[j] + loc.dot] ? 'nt' : ''}">${coSo(x) ? so1(x) : ''}</td>`)}<td class="giua"><b>${so1(tb)}</b></td>${nam && html`<td>${h._hl == null ? '' : html`<i class="nhan b${h._hl}">${BAC[h._hl]}</i>`}</td>`}</tr>`; })}</tbody></table></div>${nam && html`<p class="phu">Ước tính từ điểm giữa kỳ (hệ số 2) và cuối kỳ (hệ số 3), cả năm = (học kỳ 1 + 2 × học kỳ 2) / 3. Chưa có điểm thường xuyên và các môn đánh giá bằng nhận xét. Mức học tập theo ngưỡng của Thông tư 22/2021/TT-BGDĐT.</p>`}`);
}
HANH.dot = e => { loc.dot = e.dataset.v; htBang(); };
HANH.batNhap = async () => { if (nhapDiem) { document.activeElement?.blur(); await ghiDiem(); } nhapDiem = !nhapDiem; htBang(); };
let choDiem = {}, henDiem;
const docDiem = s => { s = String(s).trim().replace(',', '.'); if (s === '') return ''; const n = Number(s); return Number.isFinite(n) && n >= 0 && n <= 10 ? n : NaN; };
function datDiem(hs, j, s, o) {
  const v = docDiem(s); if (o) o.classList.toggle('sai', Number.isNaN(v));
  if (Number.isNaN(v)) return false;
  const m = T.mon[j], id = T.diem[hs]?.[m]?.id || `${hs}-${m}`.replace(/[^\p{L}\w .,-]/gu, '').slice(0, 80);
  choDiem[id] = { ...choDiem[id], id, hs, mon: m, [loc.dot]: v }; clearTimeout(henDiem); henDiem = setTimeout(ghiDiem, 1200); return true;
}
async function ghiDiem() { clearTimeout(henDiem); const ds = Object.values(choDiem); if (!ds.length) return; choDiem = {}; const ok = await lam(null, () => luu('diem', ds), `Đã lưu ${ds.length} ô điểm.`); if (!ok) { ds.forEach(r => { choDiem[r.id] = { ...r, ...choDiem[r.id] }; }); } }
HANH.nhapDiem = e => { if (!datDiem(e.dataset.hs, +e.dataset.j, e.value, e)) baoLoi('Điểm phải là số từ 0 đến 10.'); };
document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.dataset?.c === 'nhapDiem') { e.preventDefault(); ($(`[data-c=nhapDiem][data-h="${+t.dataset.h + 1}"][data-j="${t.dataset.j}"]`) || t).focus(); } });
document.addEventListener('paste', e => {
  const t = e.target; if (t.dataset?.c !== 'nhapDiem') return;
  const d = e.clipboardData.getData('text').replace(/\r/g, '').replace(/\n$/, '').split('\n').map(r => r.split('\t'));
  if (d.length === 1 && d[0].length === 1) return;
  e.preventDefault(); let n = 0, sai = 0;
  d.forEach((r, a) => r.forEach((s, b) => { const o = $(`[data-c=nhapDiem][data-h="${+t.dataset.h + a}"][data-j="${+t.dataset.j + b}"]`); if (o) { o.value = s.trim(); datDiem(o.dataset.hs, +o.dataset.j, s, o) ? n++ : sai++; } }));
  bao(`Đã dán ${n} ô${sai ? `, ${sai} ô không phải điểm hợp lệ (viền đỏ)` : ''}.`);
});
// Nhập bảng điểm từ Excel: nhận bảng nhiều môn, mỗi môn một trang hoặc một tệp, tiêu đề một hay nhiều hàng
const TEN_MON = [['Toán', /^toan$/], ['Ngữ văn', /^(ngu )?van$/], ['Tiếng Anh', /^((tieng )?anh( van)?|ngoai ngu( 1)?|nn ?1|ta|english)$/], ['Lịch sử', /^(lich )?su$/], ['Vật lí', /^(vat )?l[iy]$/], ['Hóa học', /^hoa$/], ['Sinh học', /^sinh$/], ['Tin học', /^tin$/], ['GDQP-AN', /^(gd ?)?qp ?(an)?$|^giao duc quoc phong|^quoc phong/], ['Địa lí', /^dia( l[iy])?$/], ['GDKT&PL', /^(gd ?)?kt ?pl$|^gdcd$|^giao duc kinh te|^giao duc cong dan|^kinh te/], ['Công nghệ', /^cong nghe|^cn$/], ['GDTC', /^gdtc$|^the duc$|^giao duc the chat/], ['GDĐP', /^gddp$|dia phuong/]];
const chuGon = s => boDau(s).replace(/[^a-z0-9]+/g, ' ').trim();
function monTu(s) {
  const c = chuGon(s); if (!c || /hoc sinh|ngay sinh|ho ten|ho va ten|noi sinh|xep loai|hanh kiem/.test(c)) return '';
  const g = c.replace(/\b(mon|diem|bai|thi|kiem tra|kt(?! ?pl)|dd ?g ?(gk|ck)|gk|ck|giua|cuoi|hoc|ky|ki|hk|so|ii|i|k)( ?[12])?\b/g, ' ').replace(/\s+/g, ' ').trim();
  const chuan = TEN_MON.find(m => m[1].test(g) || m[1].test(c)); const rieng = T.mon.find(m => chuGon(m) === c || chuGon(m) === g); if (rieng) return rieng;
  return chuan ? T.mon.find(m => chuan[1].test(chuGon(m).replace(/ hoc$/, ''))) || chuan[0] : '';
}
const loaiTu = s => { const c = chuGon(s); return /\b(giua|gk ?[12i]*|ddggk|gki+)\b/.test(c) ? 'gk' : /\b(cuoi|ck ?[12i]*|ddgck|cki+|thi hoc k[yi])\b/.test(c) ? 'ck' : ''; };
const kyTu = s => { const c = chuGon(s); return /\b(hk|ky|ki|hoc ky|hoc ki|gk|ck) ?(2|ii)\b/.test(c) ? '2' : /\b(hk|ky|ki|hoc ky|hoc ki|gk|ck) ?(1|i)\b/.test(c) ? '1' : ''; };
const boQua = s => /\b(tb|tbm|dtb|trung binh|tong|hang|xep|tx|ddgtx|thuong xuyen|mieng|15|15p|stt|nhan xet|ghi chu|he so)\b/.test(chuGon(s).replace(/ddgtx ?\d*/, 'ddgtx'));
/** Trả về { o: [{hs, mon, loai, ky, v}], la: tên không khớp, hong: ô không phải số, ... }. loai hoặc ky trống nghĩa là tệp không ghi rõ. */
function docBangDiem(trang) {
  const kq = { o: [], la: new Set(), hong: [], khongMon: [] }, theoTen = {}, gon = s => String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  T.hs.forEach(h => { (theoTen[chuGon(h.hoTen)] ||= []).push(h); });
  for (const t of trang) {
    const d = t.dong.map(r => Array.from(r || [], x => x ?? '')), laTen = x => /^(ho va ten|ho ten|ho ten hoc sinh|ho va ten hoc sinh|ten hoc sinh|hoc sinh|ho dem|ho va ten dem|ho lot|ho)$/.test(chuGon(x));
    const i = d.findIndex(r => r.some(laTen) && r.filter(x => x !== '').length > 1); if (i < 0) continue;
    const cTen = d[i].findIndex(laTen), tach = /^(ho dem|ho va ten dem|ho lot|ho)$/.test(chuGon(d[i][cTen])), cTen2 = tach ? d[i].findIndex((x, j) => j > cTen && chuGon(x) === 'ten') : -1;
    const ten = r => [r[cTen], tach ? r[cTen2 < 0 ? cTen + 1 : cTen2] : ''].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const cMa = d[i].findIndex(x => /^(ma hs|ma hoc sinh|ma)$/.test(chuGon(x))), cNgay = d[i].findIndex(x => /^ngay sinh/.test(chuGon(x))), cMon = d[i].findIndex(x => /^(mon|mon hoc|ten mon)$/.test(chuGon(x)));
    let dau = i + 1; while (dau < d.length && dau < i + 4 && !ten(d[dau])) dau++; // các hàng tiêu đề phụ
    // Ô gộp chỉ có chữ ở ô đầu: kéo chữ sang phải, trừ hàng tiêu đề cuối cùng
    const keo = (r, n) => { let g = ''; return Array.from({ length: n }, (_, j) => { if (r[j]) g = r[j]; return g; }); }, rong = Math.max(...d.slice(i, dau + 1).map(r => r.length));
    const truoc = i > 0 && d[i - 1].filter(x => x !== '' && (monTu(x) || loaiTu(x) || /^(hk|hoc k[yi])/.test(chuGon(x)))).length > 1 ? [d[i - 1]] : [], hang = [...truoc, ...d.slice(i, dau)];
    const tieuDe = hang.map((r, k) => k < hang.length - 1 ? keo(r, rong) : r), dauTrang = [...d.slice(0, i - truoc.length).flat().filter(x => x !== ''), t.ten, t.tep || ''];
    const monTrang = dauTrang.map(x => { const m = /m[oô]n\s*(?:h[oọ]c)?\s*:?\s*([^|;,()\n-]+)/iu.exec(String(x).normalize('NFC')); return m && monTu(m[1]) || monTu(String(x).replace(/\.xlsx$/i, '')); }).find(Boolean) || '', loaiTrang = dauTrang.map(loaiTu).find(Boolean) || '', kyTrang = dauTrang.map(kyTu).find(Boolean) || '';
    const cot = [];
    for (let j = 0; j < rong; j++) {
      if ([cTen, cTen2, cMa, cNgay, cMon].includes(j) || tach && cTen2 < 0 && j === cTen + 1) continue;
      const ph = tieuDe.map(r => String(r[j] || '')).filter(Boolean); if (!ph.length || ph.some(boQua)) continue;
      const mon = ph.map(monTu).find(Boolean) || '', loai = [...ph].reverse().map(loaiTu).find(Boolean) || '', ky = [...ph].reverse().map(kyTu).find(Boolean) || '', laDiem = ph.some(x => /^(diem|diem thi|diem so|ket qua)$/.test(chuGon(x)));
      if (mon && (mon !== monTrang || loai || laDiem || !monTrang) || !mon && (monTrang || cMon >= 0) && (loai || laDiem)) cot.push({ j, mon: mon || monTrang, loai: loai || loaiTrang, ky: ky || kyTrang });
    }
    if (!cot.length) { kq.khongMon.push(t.ten); continue; }
    for (const r of d.slice(dau)) {
      const n = ten(r); if (!/\p{L}/u.test(n) || !cot.some(c => r[c.j] !== undefined && r[c.j] !== '')) continue;
      let u = theoTen[chuGon(n)] || []; if (u.length > 1) { const dung = u.filter(h => gon(h.hoTen) === gon(n)); if (dung.length) u = dung; }
      if (u.length > 1 && cNgay >= 0) { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(r[cNgay]), ns = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : String(r[cNgay]).slice(0, 10); u = u.filter(h => h.ngaySinh === ns); }
      const h = u.length === 1 ? u[0] : cMa >= 0 && T.ten[r[cMa]]; if (!h) { kq.la.add(n); continue; }
      for (const c of cot) {
        const s = String(r[c.j] ?? '').trim(); if (!s) continue; const v = docDiem(s), mon = c.mon || (cMon >= 0 ? monTu(r[cMon]) : ''); if (!mon) continue;
        if (Number.isNaN(v)) kq.hong.push(`${h.hoTen}, ${mon}: ${s.slice(0, 20)}`); else kq.o.push({ hs: h.id, mon, loai: c.loai, ky: c.ky, v: Math.round(v * 100) / 100 });
      }
    }
  }
  return kq;
}
const nutDiem = () => html`<label class="nut chinh">${hinh('file-spreadsheet')} Nhập bảng điểm<input type="file" accept=".xlsx" multiple data-c="nhapBangDiem" class="an"></label>`;
HANH.nhapBangDiem = async e => {
  const tep = [...e.files]; e.value = ''; if (!tep.length) return; await ghiDiem(); let k;
  try { const trang = []; for (const f of tep) { if (!/\.xlsx$/i.test(f.name)) throw new LoiMay(`“${f.name}” không phải tệp .xlsx. Mở tệp bằng Excel, chọn Lưu thành (Save As), kiểu Excel Workbook (.xlsx), rồi chọn lại.`); (await docXlsx(f)).forEach(t => trang.push({ ...t, tep: f.name })); } k = docBangDiem(trang); }
  catch (l) { if (!(l instanceof LoiMay)) console.error(l); return baoLoi(l instanceof LoiMay ? l.message : 'Không đọc được tệp này. Hãy chọn tệp Excel đuôi .xlsx.'); }
  if (!k.o.length) return baoLoi(k.la.size ? 'Không có họ tên nào trong tệp khớp với danh sách lớp.' : 'Không tìm thấy cột điểm. Tệp cần có cột “Họ và tên” và cột mang tên môn học.');
  const thieuDot = k.o.some(o => !o.loai || !o.ky), monMoi = [...new Set(k.o.map(o => o.mon))].filter(m => !T.mon.includes(m)); let dotChon = DOT.some(x => x[0] === loc.dot) ? loc.dot : 'gk1';
  const tinh = () => { const bo = h && $('[name=themMon]', h) && !$('[name=themMon]', h).checked, m = {}; let doi = 0, trung = 0;
    k.o.forEach(o => { if (bo && monMoi.includes(o.mon)) return; const dot = (o.loai || dotChon.slice(0, 2)) + (o.ky || dotChon[2]), cu = T.diem[o.hs]?.[o.mon], id = cu?.id || `${o.hs}-${o.mon}`.replace(/[^\p{L}\w .,-]/gu, '').slice(0, 80), r = m[id] ||= { id, hs: o.hs, mon: o.mon }; if (r[dot] !== undefined && r[dot] !== o.v) trung++; r[dot] = o.v; });
    let so = 0; const dotCo = new Set(); Object.values(m).forEach(r => DOT.forEach(([x]) => { if (r[x] === undefined) return; so++; dotCo.add(x); const c = T.diem[r.hs]?.[r.mon]?.[x]; if (coSo(c) && c !== r[x]) doi++; })); return { ds: Object.values(m), so, doi, trung, dot: DOT.filter(x => dotCo.has(x[0])), mon: [...T.mon, ...monMoi].filter(x => Object.values(m).some(r => r.mon === x)), em: new Set(Object.values(m).map(r => r.hs)).size, bo }; };
  let h = null; const thieuEm = () => { const co = new Set(k.o.map(o => o.hs)); return T.hs.filter(x => !co.has(x.id)); };
  const ve = () => { const x = tinh(); $('#xemDiem', h).innerHTML = String(html`<dl class="so-lieu"><div><dt>Học sinh</dt><dd>${x.em}/${T.hs.length}</dd></div><div><dt>Môn</dt><dd>${x.mon.length}</dd></div><div><dt>Ô điểm</dt><dd>${x.so}</dd></div><div><dt>Thay điểm cũ</dt><dd>${x.doi}</dd></div></dl><p><b>${x.dot.map(y => y[1]).join(', ')}</b>: ${x.mon.join(', ')}.</p>${x.trung > 0 && html`<p class="khoa-so">${x.trung} ô có hai điểm khác nhau trong tệp, ứng dụng lấy điểm đọc sau cùng.</p>`}<div class="cuon cao"><table class="bang nhiet"><thead><tr><th class="dinh">Học sinh</th>${x.mon.flatMap(m => x.dot.map(y => html`<th class="giua">${m}${x.dot.length > 1 && html`<small> ${y[0].toUpperCase()}</small>`}</th>`))}</tr></thead><tbody>${T.hs.filter(s => x.ds.some(r => r.hs === s.id)).map(s => html`<tr><th class="dinh">${s.hoTen}</th>${x.mon.flatMap(m => x.dot.map(y => { const v = x.ds.find(r => r.hs === s.id && r.mon === m)?.[y[0]]; return html`<td class="giua ${lopNhiet(v)}">${coSo(v) ? so1(v) : ''}</td>`; }))}</tr>`)}</tbody></table></div>`); $('[data-k]', h).textContent = `Lưu ${x.so} ô điểm`; $('[data-k]', h).disabled = !x.so; };
  const em = thieuEm(); h = hop('Xem lại bảng điểm', html`${thieuDot && html`<label>Tệp không ghi rõ đợt điểm. Đây là điểm<select name="dot">${DOT.map(d => html`<option value="${d[0]}" ${d[0] === dotChon ? 'selected' : ''}>${d[1]}</option>`)}</select></label>`}${monMoi.length > 0 && html`<label class="o-chon"><input type="checkbox" name="themMon" checked> Thêm môn chưa có trong lớp: ${monMoi.join(', ')}</label>`}<div id="xemDiem"></div>
    ${k.la.size > 0 && html`<p class="khoa-so"><b>Không khớp danh sách lớp (${k.la.size}):</b> ${[...k.la].slice(0, 10).join(', ')}. Điểm của các tên này không được nhập.</p>`}${em.length > 0 && html`<p class="phu"><b>Chưa có điểm trong tệp (${em.length}):</b> ${em.slice(0, 12).map(x => x.hoTen).join(', ')}${em.length > 12 && '…'}</p>`}${k.hong.length > 0 && html`<p class="khoa-so"><b>Ô không phải điểm từ 0 đến 10 (${k.hong.length}), được bỏ qua:</b> ${k.hong.slice(0, 6).join('; ')}</p>`}
    <div class="hang phai dinh"><button type="button" class="nut" data-a="dongHop">Để sau</button><button type="button" class="nut chinh" data-k>Lưu</button></div>`, 'rong-lon'); ve();
  $('[name=dot]', h)?.addEventListener('change', s => { dotChon = s.target.value; ve(); }); $('[name=themMon]', h)?.addEventListener('change', ve);
  $('[data-k]', h).onclick = async b => { const x = tinh(), them = x.bo ? [] : monMoi; if (await lam(b.currentTarget, async () => { await luu('diem', x.ds); if (them.length) await luu('caiDat', [{ id: 'monHoc', giaTri: [...T.mon, ...them].join(', ') }]); }, `Đã lưu ${x.so} ô điểm của ${x.em} em.`)) { dongHop(); nhapDiem = false; loc.dot = x.dot[x.dot.length - 1][0]; the.hocTap = 'bang'; moMan('hocTap'); } };
};
const diemVenh = () => T.hs.filter(h => h._hl != null && BAC.includes(h.duKienHL) && BAC.indexOf(h.duKienHL) !== h._hl).map(h => ({ h, dk: BAC.indexOf(h.duKienHL), tt: h._hl }));
const trienVong = () => T.hs.filter(h => h._hl != null).map(h => ({ h, t: thieuTot(h._tb) })).filter(x => x.h._hl === 3 || x.t.du && x.t.tong <= 2).sort((a, b) => a.t.tong - b.t.tong);
function htPT() {
  const v = diemVenh(), tv = trienVong(), thieu = T.hs.filter(h => h._thieu.length), yeu = T.hs.filter(h => h._duoi5.length);
  vung('#k', ''); vung('#v', html`<div class="hai-cot"><section class="khoi"><h3>Điểm vênh với dự kiến (${v.length})</h3>${v.length ? html`<ul class="ds-cham">${v.map(x => html`<li>${hinh(x.tt < x.dk ? 'trending-down' : 'trending-up', x.tt < x.dk ? 'am' : 'duong')}<div>${tenHS(x.h.id)}<small>Dự kiến ${BAC[x.dk]}, điểm thi đang ở mức ${BAC[x.tt]}</small></div></li>`)}</ul>` : trongO('Điểm thi khớp với dự kiến xếp loại.')}</section>
  <section class="khoi"><h3>Triển vọng Học sinh Giỏi (${tv.length})</h3>${tv.length ? html`<ul class="ds-cham">${tv.map(x => html`<li>${hinh(x.h._hl === 3 ? 'medal' : 'target', x.h._hl === 3 ? 'duong' : 'cho')}<div>${tenHS(x.h.id)}<small>${x.h._hl === 3 ? 'Đang đạt mức học tập Tốt' : 'Cần: ' + x.t.ds.map(m => `${m.n} ${so1(m.v)} lên ${so1(m.can)}`).join(', ')}</small></div></li>`)}</ul>` : trongO('Chưa có em nào ở gần mức Tốt.')}<p class="phu">Học sinh Giỏi cần cả học tập và rèn luyện cả năm đạt Tốt.</p></section>
  <section class="khoi"><h3>Cần thi bù, bổ sung điểm (${thieu.length})</h3>${thieu.length ? html`<ul class="ds-cham">${thieu.map(h => html`<li>${hinh('file-question-mark', 'cho')}<div>${tenHS(h.id)}<small>${h._thieu.join(', ')}</small></div></li>`)}</ul><button class="nut" data-a="chepThieu">${hinh('copy')} Sao chép danh sách</button>` : trongO('Không thiếu điểm nào.')}</section>
  <section class="khoi"><h3>Có điểm dưới 5,0 (${yeu.length})</h3>${yeu.length ? html`<ul class="ds-cham">${yeu.map(h => html`<li>${hinh('circle-alert', 'am')}<div>${tenHS(h.id)}<small>${h._duoi5.join(', ')}</small></div></li>`)}</ul>` : trongO('Không có em nào.')}</section></div>`);
}
HANH.chepThieu = () => saoChep('Danh sách cần thi bù:\n' + T.hs.filter(h => h._thieu.length).map(h => `- ${h.hoTen}: ${h._thieu.join(', ')}`).join('\n'));
function ghepDoi(m) {
  const v = T.hs.map(h => ({ h, v: h._tb.find(x => x.n === m)?.v })).filter(x => x.v != null), gioi = v.filter(x => x.v >= 8).sort((a, b) => b.v - a.v), yeu = v.filter(x => x.v < 6.5).sort((a, b) => a.v - b.v), dung = {};
  return yeu.map(y => { const g = [...gioi].sort((a, b) => (dung[a.h.id] || 0) - (dung[b.h.id] || 0) || (b.h.to === y.h.to) - (a.h.to === y.h.to) || b.v - a.v)[0]; if (g) dung[g.h.id] = (dung[g.h.id] || 0) + 1; return { y, g }; });
}
function htDB() {
  vung('#k', html`<p class="phu">Ghép em dưới 6,5 với bạn từ 8,0 trở lên ở cùng môn, ưu tiên cùng tổ và chia đều người kèm.</p>`);
  vung('#v', html`<div class="hai-cot">${T.mon.map(m => { const d = ghepDoi(m); return d.length > 0 && html`<section class="khoi"><h3>${m}</h3><ul class="doi">${d.map(x => html`<li><span>${tenHS(x.y.h.id)} <small>${so1(x.y.v)}</small></span>${hinh('arrow-right')}<span>${x.g ? html`${tenHS(x.g.h.id)} <small>${so1(x.g.v)}${x.g.h.to === x.y.h.to ? ', cùng tổ' : ''}</small>` : 'Chưa có bạn phù hợp'}</span></li>`)}</ul><button class="nut nhe" data-a="chepDoi" data-v="${m}">${hinh('copy')} Sao chép</button></section>`; })}</div>${!S.d.diem.length && trongO('Chưa có điểm để ghép đôi.')}`);
}
HANH.chepDoi = e => saoChep(`Đôi bạn cùng tiến môn ${e.dataset.v}:\n` + ghepDoi(e.dataset.v).filter(x => x.g).map(x => `- ${x.g.h.hoTen} và ${x.y.h.hoTen}`).join('\n'));

// ───────── 5. Không gian lớp học ─────────
VE.lopHoc = { the: [['3d', 'Lớp học 3D', 'lopHoc'], ['goi', 'Gọi tên', 'goiTen'], ['nhom', 'Chia nhóm', 'nhom'], ['gio', 'Bấm giờ', 'gio'], ['on', 'Đo tiếng ồn', 'tiengOn'], ['buc', 'Bục vinh danh', 'cup'], ['hh', 'Huy hiệu', 'huyHieu'], ['so', 'Đổi chỗ ngồi', 'vang']],
  khung: () => ({ '3d': khung3D, buc: () => html`<div id="k"></div><div class="canh3d thap" id="canh"><p class="dang-3d">Đang dựng bục vinh danh…</p></div>`, on: khungOn, so: () => html`<div id="k"></div><div id="v"></div>`,
    goi: () => html`<div class="goi-ten"><div id="anhGoi">${dv('goiTen', 'rat-lon')}</div><output id="tenGoi" aria-live="polite">${T.hs.length ? 'Sẵn sàng' : 'Chưa có học sinh'}</output><button class="nut chinh to" data-a="goiTen">${hinh('shuffle')} Gọi ngẫu nhiên</button><p class="phu" id="v"></p></div>`,
    nhom: () => html`<div class="hang"><label class="o-ngay">Số nhóm <input type="number" id="soNhom" min="2" max="15" value="6"></label><button class="nut chinh" data-a="chiaNhom">${hinh('shuffle')} Chia nhóm</button><button class="nut" data-a="chepNhom">${hinh('copy')} Sao chép</button></div><div id="v"></div>`,
    gio: () => html`<div class="dong-ho">${dv('gio', 'rat-lon')}<output id="soGio">05:00</output><div class="loc">${[1, 2, 5, 10, 15, 45].map(p => html`<button data-a="datGio" data-v="${p}">${p} phút</button>`)}</div><div class="hang giua"><button class="nut chinh to" data-a="chayGio" id="nutGio">Bắt đầu</button><button class="nut" data-a="datGio" data-v="0">Đặt lại</button></div><div id="v" hidden></div></div>`, hh: () => html`<div id="v"></div>` })[the.lopHoc](),
  ve() { ({ '3d': lh3D, buc: lhBuc, on: () => {}, so: lhSo, goi: lhGoi, nhom: lhNhom, gio: veGio, hh: lhHH })[the.lopHoc](); } };

// Lớp học 3D
const l3 = { ten: null, chon: null, khoa: '', ve: null, quay: false };
function khung3D() { l3.khoa = ''; l3.ve = null; l3.chon = null; l3.quay = false; l3.ten ??= innerWidth > 700; return html`<div class="canh3d" id="canh"><p class="dang-3d">Đang dựng lớp học…</p><div class="goi-3d" id="goi3D" aria-live="assertive"></div><div class="thanh-3d"><button class="nut chinh" data-a="goi3D">${dv('goiTen')} Gọi tên</button><button class="nut" data-a="ten3D" aria-pressed="${l3.ten}">Hiện tên</button><button class="nut" data-a="goc3D">Nhìn cả lớp</button><button class="nut-hinh vien" data-a="day3D" aria-label="Xem toàn màn hình">${hinh('maximize')}</button></div><div class="the-3d" id="the3D" hidden></div></div><p class="phu">Kéo để xoay, chụm hoặc lăn chuột để phóng to. Chạm vào một bạn để cộng, trừ điểm hoặc mở hồ sơ. Bạn vắng hôm nay thì ghế trống.</p>`; }
/** Chỗ ngồi trong cảnh 3D; em chưa có chỗ được đặt tạm vào ghế trống, không ghi lại vào hồ sơ. */
function choNgoi() {
  const co = new Set(T.hs.map(h => h.ghe).filter(Boolean)), trong = []; for (let i = 1; trong.length < T.hs.length; i++) for (let j = 1; j <= 6; j++) if (!co.has(`${i}-${j}`)) trong.push(`${i}-${j}`);
  return T.hs.map(h => { const [a, b] = (/^\d+-[1-6]$/.test(h.ghe) ? h.ghe : trong.shift()).split('-').map(Number), d = T.bt.dd[h.id + '|' + S.homNay]; return { id: h.id, ten: tenNgan(h.hoTen), nv: soNV(h), hang: a, cot: b, vang: d === 'P' || d === 'K', phu: d === 'M' }; });
}
async function lh3D() {
  const ds = choNgoi(), khoa = JSON.stringify([ds, T.c.gvcn, T.c.tenLop]); the3D();
  if (khoa === l3.khoa || l3.quay) return; l3.khoa = khoa; const k = $('#canh');
  try { const c = await veLop3D(k, { ds, gv: T.c.gvcn || 'Thầy cô', tenLop: T.c.tenLop, hienTen: l3.ten, khiChon: id => { if (l3.quay) return; l3.chon = id; $('#goi3D').innerHTML = ''; l3.ve?.chieu(id); if (id) l3.ve?.nhay(id); the3D(); } }); if (c) { l3.ve = c; $('.dang-3d', k)?.remove(); } }
  catch (e) { const p = $('.dang-3d', k); if (p) p.textContent = e.message; if (!(e instanceof LoiMay)) console.error(e); }
}
function the3D() {
  const e = $('#the3D'), h = T.ten[l3.chon]; if (!e) return; e.hidden = !h; if (!h) return;
  const s = T.bt.nk.filter(n => n.hs === h.id && n.ngay === S.homNay).reduce((a, n) => a + n.diem, 0);
  vung(e, html`${anhDD(h, 'lon')}<div class="gian"><b>${h.hoTen}</b><small>Tổ ${h.to || 'chưa xếp'}${T.chucVu[h.id] && `, ${T.chucVu[h.id]}`}. Hôm nay ${s ? dauDiem(s) + ' điểm' : 'chưa có điểm'}</small><div class="hang"><button class="nut chinh" data-a="cham3D" data-id="${h.id}">Cộng, trừ điểm</button><button class="nut" data-a="moHS" data-id="${h.id}">Hồ sơ</button></div></div><button class="nut-hinh" data-a="bo3D" aria-label="Bỏ chọn">${hinh('x')}</button>`);
}
HANH.bo3D = () => { l3.chon = null; l3.ve?.chieu(null); the3D(); };
HANH.cham3D = e => { S.ngay = S.homNay; HANH.chamGV(e); };
HANH.ten3D = e => { l3.ten = !l3.ten; e.setAttribute('aria-pressed', l3.ten); if (l3.ve) { l3.ve.dangHien = l3.ten; l3.ve.hienTen(l3.ten); } };
HANH.goc3D = () => { HANH.bo3D(); $('#goi3D').innerHTML = ''; l3.ve?.veGoc(); };
HANH.day3D = () => { const k = $('#canh'); if (document.fullscreenElement) return document.exitFullscreen(); if (k.requestFullscreen) k.requestFullscreen().catch(() => k.classList.toggle('day-man')); else k.classList.toggle('day-man'); };
/** Chọn một bạn có mặt chưa được gọi; dùng chung cho thẻ Gọi tên và lớp 3D. */
function rutTen() { const c = coMat(); if (!c.length) return null; let con = c.filter(h => !daGoi.includes(h.id)); if (!con.length) { daGoi = []; con = c; } const h = con[Math.floor(Math.random() * con.length)]; daGoi.push(h.id); return h; }
HANH.goi3D = async e => {
  const c = coMat(), v = l3.ve; if (!v || !c.length || l3.quay) return; const h = rutTen(), g = $('#goi3D'); l3.quay = true; e.disabled = true; l3.chon = null; the3D(); g.innerHTML = '';
  try {
    if (v.bayToi === null && v.daXoay) v.veGoc();
    for (let i = itDong() ? 99 : 0; i < 15; i++) { v.chieu(c[Math.floor(Math.random() * c.length)].id); await new Promise(r => setTimeout(r, 70 + i * i * 1.3)); if (!v.song) return; }
    v.chieu(h.id, true); v.nhay(h.id); v.toiGan(h.id); g.innerHTML = raHtml(html`<div>${anhDD(h, 'lon')}<b>${h.hoTen}</b></div>`); phaoGiay();
  } finally { l3.quay = false; e.disabled = false; }
};

// Bục vinh danh: chỉ xét các em có điểm cộng trong khoảng đang xem
function lhBuc() {
  const diem = h => T.bt.nk.filter(n => n.hs === h.id && n.ngay >= T.kh.tu && n.ngay <= T.kh.den).reduce((a, n) => a + n.diem, 0) + T.ngayHoc.filter(g => g >= T.kh.tu && g <= T.kh.den).reduce((a, g) => a + (T.bt.cc[T.bt.dd[h.id + '|' + g]] || 0), 0);
  const ds = T.hs.map(h => ({ h, d: diem(h) })).filter(x => x.d > 0).sort((a, b) => b.d - a.d || T.bt.chuoi(b.h.id) - T.bt.chuoi(a.h.id) || xepTen(a.h, b.h)).slice(0, 3);
  vung('#k', html`${chonKhoang(T.kh)}${ds.length > 0 && html`<ol class="top3">${ds.map((x, i) => html`<li>${anhDD(x.h)}<div><b>${x.h.hoTen}</b><small>Hạng ${i + 1}, cộng ${so1(x.d)} điểm</small></div></li>`)}</ol>`}<p class="phu">Xếp theo tổng điểm cộng trừ ${T.kh.nhan.toLowerCase()}; bằng điểm thì xét chuỗi ngày đi học đúng giờ.</p>`);
  const k = $('#canh'), khoa = JSON.stringify(ds.map(x => [x.h.id, soNV(x.h)])); if (k.dataset.khoa === khoa) return; k.dataset.khoa = khoa;
  if (!ds.length) { canh3D?.huy(); k.innerHTML = raHtml(html`<div class="trong-3d">${dv('cup', 'rat-lon')}<p>Chưa có bạn nào được cộng điểm trong khoảng này.</p></div>`); return; }
  k.innerHTML = '<p class="dang-3d">Đang dựng bục vinh danh…</p>';
  veBuc3D(k, ds.map(x => ({ id: x.h.id, ten: tenNgan(x.h.hoTen), nv: soNV(x.h) }))).then(c => { if (c) { $('.dang-3d', k)?.remove(); } }, e => { k.innerHTML = raHtml(trongO(e.message)); });
}

// Đo tiếng ồn: chỉ đọc độ lớn từ micrô ngay trên máy, không ghi âm, không gửi đi đâu
const on = { chay: null, nguong: 55 };
function khungOn() { return html`<div class="do-on"><div class="mat-on" id="matOn">${nhanVat(3, 'rat-lon')}</div><output id="chuOn" aria-live="polite">Bấm Bắt đầu đo</output><div class="cot-on" role="img" aria-label="Mức tiếng ồn"><i id="cotOn"></i><b id="vachOn" style="left:${on.nguong}%"></b></div><label class="o-ngay">Mức nhắc trật tự <input type="range" min="15" max="95" value="${on.nguong}" data-i="nguongOn"></label><button class="nut chinh to" data-a="doOn">Bắt đầu đo</button><p class="phu">Ứng dụng chỉ đo độ lớn ngay trên máy này, không ghi âm.</p></div>`; }
HANH.nguongOn = e => { on.nguong = +e.value; $('#vachOn').style.left = on.nguong + '%'; };
function tatOn() { if (!on.chay) return; on.chay.luong.getTracks().forEach(t => t.stop()); on.chay.ac.close(); on.chay = null; }
HANH.doOn = async e => {
  if (on.chay) { tatOn(); e.textContent = 'Bắt đầu đo'; $('#chuOn').textContent = 'Đã dừng đo'; $('#cotOn').style.width = '0'; return; }
  e.disabled = true;
  try {
    const luong = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (!e.isConnected) return luong.getTracks().forEach(t => t.stop());
    const ac = new AudioContext(), p = ac.createAnalyser(); p.fftSize = 1024; ac.createMediaStreamSource(luong).connect(p); on.chay = { luong, ac }; e.textContent = 'Dừng đo';
    const m = new Float32Array(1024); let tb = 0, mat = '', onTu = 0;
    const q = () => {
      if (!on.chay || on.chay.ac !== ac) return; if (!$('#cotOn')) return tatOn();
      p.getFloatTimeDomainData(m); let s = 0; for (const v of m) s += v * v; const db = 20 * Math.log10(Math.sqrt(s / 1024) + 1e-6); tb += (Math.max(0, Math.min(100, (db + 65) * 1.8)) - tb) * .18;
      const to = tb > on.nguong, gan = tb > on.nguong * .75, moi = to ? 'to' : gan ? 'gan' : 'em'; $('#cotOn').style.width = tb + '%';
      if (moi !== mat && Date.now() - onTu > 700) { mat = moi; onTu = Date.now(); $('#cotOn').className = moi; $('#chuOn').textContent = { em: 'Lớp rất trật tự', gan: 'Nói nhỏ lại một chút nhé', to: 'Lớp ồn quá!' }[moi]; $('#matOn').className = 'mat-on ' + moi; }
      requestAnimationFrame(q);
    }; q();
  } catch { baoLoi('Chưa dùng được micrô. Hãy cho phép trình duyệt dùng micrô rồi thử lại.'); } finally { e.disabled = false; }
};
let gheChon = null;
function lhSo() {
  const o = Object.fromEntries(T.hs.filter(h => h.ghe).map(h => [h.ghe, h])), hg = Math.max(7, ...T.hs.map(h => +(h.ghe || '0').split('-')[0] || 0)), cot = 6, chua = T.hs.filter(h => !h.ghe);
  vung('#k', html`<p class="phu">${gheChon ? 'Chạm vào ghế muốn chuyển tới. Chạm lại để bỏ chọn.' : 'Chạm một bạn rồi chạm ghế khác để đổi chỗ.'}</p><div class="hang"><button class="nut" data-a="xepGhe">${hinh('layout-grid')} Xếp lại theo tổ</button><span class="chu-giai-to"><i class="to1"></i>Tổ 1 <i class="to2"></i>Tổ 2 <i class="to3"></i>Tổ 3</span></div>${chua.length > 0 && html`<h3>Chưa có chỗ</h3><div class="luoi-hs">${chua.map(h => html`<button data-a="ghe" data-hs="${h.id}" aria-pressed="${gheChon === h.id}">${anhDD(h)}<span>${tenNgan(h.hoTen)}</span></button>`)}</div>`}`);
  vung('#v', html`<div class="cuon"><div class="so-do"><p class="bang-den">Bảng, bàn giáo viên</p>${Array.from({ length: hg * cot }, (_, i) => { const k = `${Math.floor(i / cot) + 1}-${i % cot + 1}`, h = o[k]; return html`<button data-a="ghe" data-g="${k}" data-hs="${h?.id || ''}" class="ghe ${h ? 'to' + h.to : 'trong-ghe'} ${h && T.bt.dd[h.id + '|' + S.homNay] in { P: 1, K: 1 } ? 'vang' : ''}" aria-pressed="${!!h && gheChon === h.id}" aria-label="Hàng ${k.replace('-', ' ghế ')}: ${h?.hoTen || 'trống'}">${h ? html`<b>${tenNgan(h.hoTen)}</b><small>Tổ ${h.to}</small>` : ''}</button>`; })}</div></div>`);
}
HANH.ghe = e => {
  const { g, hs } = e.dataset;
  if (!gheChon) { if (hs) { gheChon = hs; lhSo(); } return; }
  const a = T.ten[gheChon]; gheChon = null;
  if (!g || hs === a.id) return lhSo();
  lam(null, () => luu('hocSinh', [{ id: a.id, ghe: g }, ...(hs ? [{ id: hs, ghe: a.ghe || '' }] : [])]), 'Đã đổi chỗ.').then(lhSo);
};
HANH.xepGhe = async e => { if (!await hoi('Xếp lại toàn bộ chỗ ngồi?', 'Mỗi tổ ngồi hai dãy liền nhau, sơ đồ hiện tại sẽ bị thay thế.', 'Xếp lại')) return; const ds = []; ['1', '2', '3'].forEach((t, k) => T.hs.filter(h => h.to === t).forEach((h, j) => ds.push({ id: h.id, ghe: `${Math.floor(j / 2) + 1}-${k * 2 + j % 2 + 1}` }))); lam(e, () => luu('hocSinh', ds), 'Đã xếp lại chỗ ngồi.'); };
const coMat = () => T.hs.filter(h => !['P', 'K'].includes(T.bt.dd[h.id + '|' + S.homNay]));
let daGoi = [];
const tron_ = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function lhGoi() { const c = coMat(); vung('#v', c.length ? `Đã gọi ${daGoi.filter(id => c.some(h => h.id === id)).length}/${c.length} bạn có mặt hôm nay. Mỗi bạn được gọi một lần rồi mới lặp lại.` : ''); }
HANH.goiTen = e => {
  const c = coMat(), h = rutTen(); if (!h) return; const o = $('#tenGoi'), a = $('#anhGoi'); let n = itDong() ? 0 : 14; e.disabled = true;
  const dat = x => { o.textContent = x.hoTen; a.innerHTML = raHtml(anhDD(x, 'rat-lon')); };
  const q = () => { if (!o.isConnected) return; if (n-- > 0) { dat(c[Math.floor(Math.random() * c.length)]); setTimeout(q, 50 + (14 - n) * 8); } else { dat(h); a.className = 'bat'; o.classList.add('chon'); phaoGiay(); setTimeout(() => { o.classList.remove('chon'); a.className = ''; }, 900); e.disabled = false; lhGoi(); } }; q();
};
let nhom = [];
function lhNhom() { vung('#v', nhom.length ? html`<div class="luoi-nhom">${nhom.map((n, i) => html`<section class="khoi"><h3>Nhóm ${i + 1}</h3><ol class="nhom-nv">${n.map(h => html`<li>${anhDD(h)}<span>${h.hoTen}</span></li>`)}</ol></section>`)}</div>` : trongO('Chọn số nhóm rồi bấm Chia nhóm. Chỉ chia các bạn có mặt hôm nay, nam nữ được rải đều.')); }
HANH.chiaNhom = () => { const n = Math.max(2, Math.min(15, +$('#soNhom').value || 6)), c = coMat(); nhom = Array.from({ length: n }, () => []); [...tron_(c.filter(h => h.gioiTinh === 'Nữ')), ...tron_(c.filter(h => h.gioiTinh !== 'Nữ'))].forEach((h, i) => nhom[i % n].push(h)); lhNhom(); };
HANH.chepNhom = () => nhom.length ? saoChep(nhom.map((n, i) => `Nhóm ${i + 1}: ${n.map(h => h.hoTen).join(', ')}`).join('\n')) : baoLoi('Chưa chia nhóm.');
const gio = { con: 300, dat: 300, het: 0 };
let amThanh;
function veGio() { const e = $('#soGio'); if (!e) return; const s = gio.het ? Math.max(0, Math.ceil((gio.het - Date.now()) / 1000)) : gio.con; e.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; e.classList.toggle('sap-het', !!gio.het && s <= 10); $('#nutGio').textContent = gio.het ? 'Tạm dừng' : 'Bắt đầu'; }
HANH.datGio = e => { if (+e.dataset.v) gio.dat = +e.dataset.v * 60; gio.het = 0; gio.con = gio.dat; veGio(); };
HANH.chayGio = () => { try { amThanh ||= new AudioContext(); amThanh.resume(); } catch { /* không có âm thanh */ } if (gio.het) { gio.con = Math.max(0, Math.ceil((gio.het - Date.now()) / 1000)); gio.het = 0; } else gio.het = Date.now() + (gio.con || gio.dat) * 1000; veGio(); };
setInterval(() => { if (!gio.het) return; veGio(); if (Date.now() >= gio.het) { gio.het = 0; gio.con = gio.dat; veGio(); bao('Hết giờ!'); if (amThanh) [0, .35, .7].forEach(t => { const o = amThanh.createOscillator(), g = amThanh.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.25, amThanh.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, amThanh.currentTime + t + .3); o.connect(g).connect(amThanh.destination); o.start(amThanh.currentTime + t); o.stop(amThanh.currentTime + t + .3); }); } }, 250);
function lhHH() {
  const ch = T.hs.map(h => ({ h, n: T.bt.chuoi(h.id) })).sort((a, b) => b.n - a.n || xepTen(a.h, b.h)), hh = [...S.d.huyHieu].sort((a, b) => a.ngay < b.ngay ? 1 : -1);
  vung('#v', html`<button class="nut chinh" data-a="traoHH">${hinh('award')} Trao huy hiệu</button><div class="hai-cot"><section class="khoi"><h3>Huy hiệu đã trao</h3>${hh.length ? html`<ul class="huy-hieu">${hh.map(x => html`<li class="hh-${boDau(x.loai).replace(/\s/g, '')}">${hinh(HH[x.loai] || 'award')}<div><b>${T.ten[x.hs]?.hoTen}</b><span>${x.loai}${x.lyDo && `: ${x.lyDo}`}, ${ngayNgan(x.ngay)}</span></div><button class="nut-hinh" data-a="xoaHH" data-id="${x.id}" aria-label="Thu hồi huy hiệu">${hinh('x')}</button></li>`)}</ul>` : trongO('Chưa trao huy hiệu nào. Ghi nhận một việc tốt của các em nhé.')}</section>
  <section class="khoi"><h3>Chuỗi ngày đi học đúng giờ</h3><ul class="ds-cham">${ch.slice(0, 15).map(x => html`<li>${hinh('flame', 'cho')}<div>${tenHS(x.h.id)}</div><b>${x.n} ngày</b></li>`)}</ul>${ch.length > 15 && html`<details><summary>Xem cả lớp</summary><ul class="ds-cham">${ch.slice(15).map(x => html`<li>${hinh('flame', 'cho')}<div>${tenHS(x.h.id)}</div><b>${x.n} ngày</b></li>`)}</ul></details>`}<p class="phu">Nghỉ có phép không làm đứt chuỗi.</p></section></div>`);
}
HANH.traoHH = () => bieuMau('Trao huy hiệu', [['hs', 'Học sinh', 'chon', luaHS()], ['loai', 'Giá trị', 'chon', Object.keys(HH)], ['lyDo', 'Lý do (phụ huynh sẽ đọc được)'], ['ngay', 'Ngày', 'date']], { ngay: S.homNay }, async o => { canHS(o); await luu('huyHieu', { ...o, id: maMoi() }); bao('Đã trao huy hiệu.'); phaoGiay(); });
HANH.xoaHH = e => lam(e, () => xoaDong('huyHieu', e.dataset.id), 'Đã thu hồi huy hiệu.');

// ───────── 6. Khu vực mật ─────────
VE.khuMat = { the: [['td', 'Theo dõi đặc biệt'], ['hp', 'Học phí'], ['hn', 'Hướng nghiệp']], khung: () => html`<p class="chi-gv">${hinh('lock')} Chỉ GVCN thấy phần này. Ban cán sự và phụ huynh không nhận được dữ liệu này từ máy chủ.</p><div id="k"></div><div id="v"></div>`, ve() { ({ td: kmTD, hp: kmHP, hn: kmHN })[the.khuMat](); } };
const BUOC = ['Nhận diện', 'Hỗ trợ', 'Đánh giá lại'];
function kmTD() {
  const ds = [...S.d.theoDoi].sort((a, b) => !!a.xong - !!b.xong || (a.ngay < b.ngay ? 1 : -1));
  vung('#k', html`<button class="nut chinh" data-a="suaTD">${hinh('plus')} Ghi nhật ký mới</button>`);
  vung('#v', ds.length ? ds.map(t => html`<section class="khoi ${t.xong ? 'da-xong' : ''}"><div class="hang giua-hai"><h3>${tenHS(t.hs)} <i class="nhan">${t.loai}</i></h3><button class="nut nhe" data-a="suaTD" data-id="${t.id}">${hinh('pencil')} Cập nhật</button></div><p>${ngayVN(t.ngay)}: ${t.noiDung}</p><ol class="ba-buoc">${BUOC.map((b, i) => html`<li class="${t.xong || i + 1 < t.buoc ? 'qua' : i + 1 === t.buoc ? 'dang' : ''}"><b>${b}</b><span>${t['b' + (i + 1)] || 'Chưa ghi'}</span></li>`)}</ol></section>`) : trongO('Chưa có ca theo dõi nào.'));
}
HANH.suaTD = e => { const t = S.d.theoDoi.find(x => x.id === e.dataset.id); bieuMau(t ? 'Cập nhật theo dõi' : 'Ghi nhật ký mới', [['hs', 'Học sinh', 'chon', luaHS()], ['loai', 'Loại', 'chon', ['Phụ huynh', 'Tâm lý', 'Học tập', 'Khác']], ['ngay', 'Ngày', 'date'], ['buoc', 'Đang ở bước', 'chon', BUOC.map((b, i) => [i + 1, `${i + 1}. ${b}`])], ['noiDung', 'Nội dung làm việc', 'dai'], ['b1', 'Bước 1: Nhận diện vấn đề', 'dai'], ['b2', 'Bước 2: Biện pháp hỗ trợ', 'dai'], ['b3', 'Bước 3: Đánh giá lại', 'dai'], ['xong', 'Tình trạng', 'chon', [['', 'Đang theo dõi'], ['Có', 'Đã hoàn thành']]]], t || { ngay: S.homNay, buoc: 1 }, async o => { canHS(o); if (!o.noiDung.trim()) throw new LoiMay('Chưa nhập nội dung.'); await luu('theoDoi', { ...o, buoc: +o.buoc, id: t?.id || maMoi() }); bao('Đã lưu.'); }, { xoa: t && (() => xoaDong('theoDoi', t.id)) }); };
function kmHP() {
  const no = S.d.hocPhi.filter(conNo), du = S.d.hocPhi.length - no.length, con = no.reduce((a, p) => a + (p.soTien || 0) - (p.daNop || 0), 0);
  vung('#k', html`<div class="hang"><button class="nut chinh" data-a="taoHP">${hinh('plus')} Tạo khoản thu cho cả lớp</button><button class="nut" data-a="suaHP">Thêm khoản cho một em</button></div><dl class="so-lieu"><div><dt>Đã nộp đủ</dt><dd>${du}</dd></div><div><dt>Còn thiếu</dt><dd>${no.length}</dd></div><div><dt>Số tiền còn thiếu</dt><dd>${tien(con)}</dd></div></dl>`);
  const bang = ds => html`<div class="cuon"><table class="bang"><thead><tr><th>Học sinh</th><th>Khoản</th><th class="so">Còn thiếu</th><th>Hạn</th><th>Phân nhãn</th><th></th></tr></thead><tbody>${ds.map(p => html`<tr><td>${tenHS(p.hs)}</td><td>${p.khoan}</td><td class="so">${p.soTien ? tien(Math.max(0, p.soTien - (p.daNop || 0))) : 'Chưa nhập số tiền'}</td><td>${ngayNgan(p.han)}</td><td>${p.nhan && html`<i class="nhan ${p.nhan === 'Đóng chậm' ? 'cam' : 'tim'}">${p.nhan}</i>`}</td><td class="hang">${conNo(p) && html`<button class="nut nhe" data-a="nopDu" data-id="${p.id}">Đã nộp đủ</button>`}<button class="nut-hinh" data-a="suaHP" data-id="${p.id}" aria-label="Sửa">${hinh('pencil')}</button></td></tr>`)}</tbody></table></div>`;
  vung('#v', html`<h3>Chưa nộp đủ</h3>${no.length ? bang(no) : trongO('Không còn khoản nào thiếu.')}${du > 0 && html`<details><summary>Xem ${du} khoản đã nộp đủ</summary>${bang(S.d.hocPhi.filter(p => !no.includes(p)))}</details>`}`);
}
HANH.taoHP = () => bieuMau('Tạo khoản thu cho cả lớp', [['khoan', 'Tên khoản'], ['soTien', 'Số tiền', 'number'], ['han', 'Hạn nộp', 'date']], {}, async o => { if (!o.khoan.trim() || !(+o.soTien > 0)) throw new LoiMay('Nhập tên khoản và số tiền.'); await luu('hocPhi', T.hs.map(h => ({ id: maMoi(), hs: h.id, khoan: o.khoan, soTien: +o.soTien, daNop: 0, han: o.han, nhan: '', ghiChu: '' }))); bao(`Đã tạo cho ${T.hs.length} em.`); }, { nut: 'Tạo khoản thu' });
HANH.suaHP = e => { const p = S.d.hocPhi.find(x => x.id === e.dataset.id); bieuMau('Học phí', [['hs', 'Học sinh', 'chon', luaHS()], ['khoan', 'Khoản thu'], ['soTien', 'Số tiền', 'number'], ['daNop', 'Đã nộp', 'number'], ['han', 'Hạn nộp', 'date'], ['nhan', 'Phân nhãn', 'chon', [['', 'Không'], 'Khó khăn kinh tế', 'Đóng chậm']], ['ghiChu', 'Ghi chú', 'dai']], p || { daNop: 0 }, async o => { canHS(o); if (!o.khoan.trim() || !(+o.soTien > 0)) throw new LoiMay('Nhập tên khoản và số tiền.'); await luu('hocPhi', { ...o, soTien: +o.soTien, daNop: +o.daNop || 0, id: p?.id || maMoi() }); bao('Đã lưu.'); }, { xoa: p && (() => xoaDong('hocPhi', p.id)) }); };
HANH.nopDu = e => { const p = S.d.hocPhi.find(x => x.id === e.dataset.id); lam(e, () => luu('hocPhi', { id: p.id, daNop: p.soTien, ...(p.soTien ? {} : { nhan: '' }) }), 'Đã ghi nhận nộp đủ.'); };
function kmHN() {
  const k = {}; T.hs.forEach(h => { (k[h.khoiThi || 'Chưa đăng ký'] ||= []).push(h); });
  vung('#k', html`<button class="nut" data-a="chepKhoi">${hinh('copy')} Sao chép nhóm ôn tập</button>`);
  vung('#v', html`<div class="hai-cot">${Object.keys(k).sort().map(t => html`<section class="khoi"><h3>${t === 'Chưa đăng ký' ? t : 'Khối ' + t} (${k[t].length})</h3><ul class="ds-cham">${k[t].map(h => html`<li><div>${tenHS(h.id)}<small>${[h.nhomNganh, h.truongDH].filter(Boolean).join(', ') || 'Chưa có mục tiêu'}</small></div><button class="nut-hinh" data-a="suaHN" data-id="${h.id}" aria-label="Sửa hướng nghiệp ${h.hoTen}">${hinh('pencil')}</button></li>`)}</ul></section>`)}</div>`);
}
HANH.suaHN = e => { const h = T.ten[e.dataset.id]; bieuMau(`Hướng nghiệp: ${h.hoTen}`, [['khoiThi', 'Khối thi dự kiến'], ['nhomNganh', 'Nhóm ngành'], ['truongDH', 'Trường đại học mục tiêu']], h, async o => { await luu('hocSinh', { id: h.id, ...o, khoiThi: o.khoiThi.trim().toUpperCase() }); bao('Đã lưu.'); }); };
HANH.chepKhoi = () => { const k = {}; T.hs.forEach(h => { if (h.khoiThi) (k[h.khoiThi] ||= []).push(h.hoTen); }); saoChep(Object.keys(k).sort().map(t => `Nhóm ôn khối ${t}: ${k[t].join(', ')}`).join('\n')); };

// ───────── 7. Việc chung, thời khóa biểu ─────────
VE.viecChung = { the: [['viec', 'Nhiệm vụ'], ['tkb', 'Thời khóa biểu'], ['kt', 'Lịch kiểm tra'], ['tn', 'Trực nhật']], khung: () => html`<div id="k"></div><div id="v"></div>`, ve() { ({ viec: vcViec, tkb: vcTKB, kt: vcKT, tn: vcTN })[the.viecChung](); } };
function vcViec() {
  vung('#k', html`<button class="nut chinh" data-a="suaNV">${hinh('plus')} Thêm việc</button>`);
  const ds = [...S.d.nhiemVu].sort((a, b) => !!a.dong - !!b.dong || (a.han < b.han ? -1 : 1));
  vung('#v', ds.length ? ds.map(n => { const xong = n.xong ? n.xong.split(',') : [], chua = T.hs.filter(h => !xong.includes(h.id)), sx = T.hs.length - chua.length; return html`<section class="khoi ${n.dong ? 'da-xong' : ''}"><div class="hang giua-hai"><h3>${n.ten}</h3><button class="nut-hinh" data-a="suaNV" data-id="${n.id}" aria-label="Sửa ${n.ten}">${hinh('pencil')}</button></div><p class="phu">${n.han && `Hạn ${ngayVN(n.han)}. `}${n.vt ? `${T.cb[n.vt]?.chucVu} theo dõi. ` : ''}${sx}/${T.hs.length} em đã xong.</p><progress max="${T.hs.length || 1}" value="${sx}" aria-label="Tiến độ"></progress><div class="hang"><button class="nut" data-a="chepChua" data-id="${n.id}" ${new Html(chua.length ? '' : 'disabled')}>${hinh('copy')} Sao chép ${chua.length} em chưa xong</button></div><details class="viec" data-id="${n.id}" ${new Html(viecMo.has(n.id) ? 'open' : '')}><summary>Tích tiến độ từng em</summary><div class="ds-tick">${T.hs.map(h => html`<button data-a="tickGV" data-id="${n.id}" data-hs="${h.id}" aria-pressed="${xong.includes(h.id)}">${hinh(xong.includes(h.id) ? 'square-check' : 'square')} ${h.hoTen}</button>`)}</div></details></section>`; }) : trongO('Chưa có việc nào. Thêm việc như “Khảo sát”, “Nộp hồ sơ”, “Đoàn phí” và giao cho cán bộ phụ trách tích giúp.'));
}
HANH.suaNV = e => { const n = S.d.nhiemVu.find(x => x.id === e.dataset.id); bieuMau(n ? 'Sửa việc' : 'Thêm việc', [['ten', 'Tên việc'], ['han', 'Hạn', 'date'], ['vt', 'Giao cho', 'chon', [['', 'GVCN tự theo dõi'], ...S.d.canBo.map(c => [c.id, c.chucVu])]], ['dong', 'Tình trạng', 'chon', [['', 'Đang làm'], ['Có', 'Đã đóng']]]], n || {}, async o => { if (!o.ten.trim()) throw new LoiMay('Chưa nhập tên việc.'); await luu('nhiemVu', { ...o, id: n?.id || maMoi() }); bao('Đã lưu.'); }, { xoa: n && (() => xoaDong('nhiemVu', n.id)) }); };
HANH.tickGV = e => lam(e, () => api('tickNhiemVu', { id: e.dataset.id, hs: e.dataset.hs, xong: e.getAttribute('aria-pressed') !== 'true' }));
HANH.chepChua = e => { const n = S.d.nhiemVu.find(x => x.id === e.dataset.id), x = n.xong ? n.xong.split(',') : []; saoChep(`Nhắc việc “${n.ten}”${n.han ? `, hạn ${ngayVN(n.han)}` : ''}. Các bạn chưa hoàn thành:\n` + T.hs.filter(h => !x.includes(h.id)).map((h, i) => `${i + 1}. ${h.hoTen}`).join('\n')); };
let suaTKB = false;
function vcTKB() { vung('#k', html`<button class="nut ${suaTKB ? '' : 'chinh'}" data-a="suaTKB">${hinh(suaTKB ? 'x' : 'pencil')} ${suaTKB ? 'Bỏ sửa' : 'Sửa thời khóa biểu'}</button>`); vung('#v', suaTKB ? html`<form data-f="luuTKB">${bangTKB(S.d.tkb, thuSo(S.homNay) + 1, true)}<button class="nut chinh">Lưu thời khóa biểu</button></form>` : bangTKB(S.d.tkb, thuSo(S.homNay) + 1)); }
HANH.suaTKB = () => { suaTKB = !suaTKB; $('#v').innerHTML = ''; $('#v').__cu = ''; vcTKB(); };
MAU.luuTKB = (o, n) => lam(n, async () => { const ds = Object.entries(o).filter(([k, v]) => v.trim() || S.d.tkb.some(x => x.thu + '-' + x.tiet === k)).map(([k, v]) => { const [t, i] = k.split('-').map(Number), cu = S.d.tkb.find(x => x.thu === t && x.tiet === i); return { id: cu?.id || `T${t}-${i}`, thu: t, tiet: i, mon: v.trim() }; }); suaTKB = false; if (ds.length) await luu('tkb', ds); document.activeElement?.blur(); vcTKB(); }, 'Đã lưu thời khóa biểu.');
function vcKT() { const ds = [...S.d.lichKT].sort((a, b) => a.ngay < b.ngay ? -1 : 1), sap = ds.filter(k => k.ngay >= S.homNay), qua = ds.filter(k => k.ngay < S.homNay), d = k => html`<li><div><span><b>${k.mon}</b> ${k.noiDung}</span><small>${THU[thuSo(k.ngay)]} ${ngayVN(k.ngay)}</small></div><button class="nut-hinh" data-a="suaKT" data-id="${k.id}" aria-label="Sửa">${hinh('pencil')}</button></li>`; vung('#k', html`<button class="nut chinh" data-a="suaKT">${hinh('plus')} Thêm lịch kiểm tra</button>`); vung('#v', html`${sap.length ? html`<ul class="ds-cham khoi">${sap.map(d)}</ul>` : trongO('Chưa có lịch kiểm tra sắp tới. Lịch thêm ở đây sẽ hiện trong phiếu của phụ huynh.')}${qua.length > 0 && html`<details><summary>Đã qua (${qua.length})</summary><ul class="ds-cham">${qua.map(d)}</ul></details>`}`); }
HANH.suaKT = e => { const k = S.d.lichKT.find(x => x.id === e.dataset.id); bieuMau('Lịch kiểm tra', [['ngay', 'Ngày', 'date'], ['mon', 'Môn', 'chon', T.mon], ['noiDung', 'Nội dung', 'dai']], k || { ngay: S.homNay }, async o => { if (!o.ngay) throw new LoiMay('Chưa chọn ngày.'); await luu('lichKT', { ...o, id: k?.id || maMoi() }); bao('Đã lưu.'); }, { xoa: k && (() => xoaDong('lichKT', k.id)) }); };
function trucNhat(g) { // cùng quy tắc với máy chủ: theo thứ tự trong trang Học sinh
  const t = T.tuan.find(w => w.tu <= g && g <= w.den), th = thuSo(g), sn = T.c.hocThu7 === 'Không' ? 5 : 6; if (!t || th < 1 || th > sn) return [];
  return S.d.hocSinh.filter(h => h.trangThai !== 'Đã chuyển đi' && h.to === String((t.id - 1) % 3 + 1)).filter((h, i) => i % sn === th - 1);
}
function vcTN() { const t = T.tuan.find(w => w.tu <= S.ngay && S.ngay <= w.den); vung('#k', html`<div class="doi-ngay"><button class="nut-hinh" data-a="tuanTN" data-v="-7" aria-label="Tuần trước">${hinh('chevron-left')}</button><b>${t ? `Tuần ${t.id}, tổ ${(t.id - 1) % 3 + 1} trực nhật` : 'Tuần nghỉ'}</b><button class="nut-hinh" data-a="tuanTN" data-v="7" aria-label="Tuần sau">${hinh('chevron-right')}</button></div>`); vung('#v', t ? html`<section class="khoi"><dl class="ly-lich">${[0, 1, 2, 3, 4, 5].map(i => cong(t.tu, i)).filter(g => trucNhat(g).length).map(g => html`<div><dt>${THU[thuSo(g)]} ${ngayNgan(g)}</dt><dd>${trucNhat(g).map(h => h.hoTen).join(', ')}</dd></div>`)}</dl><button class="nut" data-a="chepTN">${hinh('copy')} Sao chép lịch tuần</button></section><p class="phu">Lịch tự xoay vòng theo tổ, mỗi tuần một tổ. Phụ huynh thấy lượt trực sắp tới của con.</p>` : trongO('Tuần nghỉ không có lịch trực.')); }
HANH.tuanTN = e => { S.ngay = cong(S.ngay, +e.dataset.v); window.doiKhoangGV(); };
HANH.chepTN = () => { const t = T.tuan.find(w => w.tu <= S.ngay && S.ngay <= w.den); saoChep(`Lịch trực nhật tuần ${t.id}:\n` + [0, 1, 2, 3, 4, 5].map(i => cong(t.tu, i)).filter(g => trucNhat(g).length).map(g => `- ${THU[thuSo(g)]} ${ngayNgan(g)}: ${trucNhat(g).map(h => h.hoTen).join(', ')}`).join('\n')); };

// ───────── 8. Báo cáo, xuất dữ liệu ─────────
VE.baoCao = { the: [['bgh', 'Sơ kết nộp BGH'], ['phieu', 'Phiếu cá nhân A4'], ['zalo', 'Bản tin Zalo'], ['xuat', 'Excel, sao lưu']], khung: () => html`<div id="k"></div><div id="v"></div>`, ve() { ({ bgh: bcBGH, phieu: bcPhieu, zalo: bcZalo, xuat: bcXuat })[the.baoCao](); } };
const demBac = f => { const d = [0, 0, 0, 0]; T.hs.forEach(h => { const v = f(h); if (v != null) d[v]++; }); return d; };
function noiDungBGH() {
  const n = T.hs.length, rl = demBac(h => T.nn[h.id].bac), hl = demBac(h => h._hl), tong = k => T.hs.reduce((a, h) => a + T.nn[h.id][k], 0), pt = x => n ? so1(x / n * 100) + '%' : '', v = diemVenh(), nang = T.bt.nk.filter(x => x.nang && x.ngay >= T.kh.tu && x.ngay <= T.kh.den);
  const dau = [...T.hs].filter(h => T.nn[h.id].diem != null).sort((a, b) => T.nn[b.id].diem - T.nn[a.id].diem).slice(0, 5), hh = S.d.huyHieu.filter(x => x.ngay >= T.kh.tu && x.ngay <= T.kh.den), cb = S.d.theoDoi.filter(t => !t.xong), kho = T.hs.filter(h => h.dienDacBiet);
  return html`<div class="to-a4"><div class="hai-ben"><p><b>${T.c.tenTruong}</b><br>Lớp ${T.c.tenLop}</p><p class="phai-chu">Năm học ${T.c.namHoc}<br>Ngày ${+S.homNay.slice(8)} tháng ${+S.homNay.slice(5, 7)} năm ${S.homNay.slice(0, 4)}</p></div>
  <h2>BÁO CÁO SƠ KẾT LỚP ${T.c.tenLop}</h2><p class="giua-chu">${T.kh.nhan}</p>
  <h3>I. Sĩ số và chuyên cần</h3><p>Sĩ số: ${n} học sinh (${T.hs.filter(h => h.gioiTinh === 'Nữ').length} nữ). Đi muộn: ${tong('M')} lượt. Vắng có phép: ${tong('P')} lượt. Vắng không phép: ${tong('K')} lượt.</p>
  <h3>II. Kết quả ước tính</h3><table class="bang gon"><thead><tr><th>Mức</th>${[3, 2, 1, 0].map(i => html`<th class="giua">${BAC[i]}</th>`)}</tr></thead><tbody><tr><th>Học tập (theo điểm thi)</th>${[3, 2, 1, 0].map(i => html`<td class="giua">${hl[i]} (${pt(hl[i])})</td>`)}</tr><tr><th>Rèn luyện (theo nề nếp)</th>${[3, 2, 1, 0].map(i => html`<td class="giua">${rl[i]} (${pt(rl[i])})</td>`)}</tr></tbody></table>
  <h3>III. Điểm sáng</h3><ul><li>Nề nếp tốt nhất: ${dau.map(h => `${h.hoTen} (${so1(T.nn[h.id].diem)})`).join(', ') || 'chưa có dữ liệu'}.</li><li>Đang đạt mức học tập Tốt: ${hl[3]} em.</li>${hh.length > 0 && html`<li>Huy hiệu đã trao: ${hh.map(x => `${T.ten[x.hs]?.hoTen} (${x.loai})`).join(', ')}.</li>`}</ul>
  <h3>IV. Điểm vênh và tồn tại</h3><ul><li>Điểm thi lệch với dự kiến: ${v.map(x => `${x.h.hoTen} (dự kiến ${BAC[x.dk]}, thực tế ${BAC[x.tt]})`).join(', ') || 'không có'}.</li><li>Lỗi nặng: ${nang.map(x => `${T.ten[x.hs]?.hoTen} (${T.tc[x.tc]?.ten})`).join(', ') || 'không có'}.</li><li>Cần thi bù: ${T.hs.filter(h => h._thieu.length).map(h => `${h.hoTen} (${h._thieu.join(', ')})`).join('; ') || 'không có'}.</li></ul>
  <h3>V. Các trường hợp đặc biệt</h3><ul><li>Diện đặc biệt: ${kho.map(h => `${h.hoTen} (${h.dienDacBiet})`).join(', ') || 'không có'}.</li><li>Đang theo dõi, hỗ trợ: ${cb.map(t => `${T.ten[t.hs]?.hoTen} (${t.loai.toLowerCase()}, bước ${t.buoc}/3)`).join(', ') || 'không có'}.</li></ul>
  <h3>VI. Đề xuất, kiến nghị</h3><p>…</p><div class="hai-ben"><p></p><p class="giua-chu"><b>Giáo viên chủ nhiệm</b><br><br><br>${T.c.gvcn}</p></div></div>`;
}
function bcBGH() { vung('#k', html`${chonKhoang(T.kh)}<div class="hang"><button class="nut chinh" data-a="inBGH">${hinh('printer')} In hoặc lưu PDF</button><button class="nut" data-a="chepBGH">${hinh('copy')} Sao chép chữ</button></div><p class="phu">Chạm vào báo cáo để sửa chữ trước khi in. Có tên học sinh diện đặc biệt: chỉ gửi người có trách nhiệm.</p>`); const e = $('#v'); if (!e.contains(document.activeElement)) { vung(e, html`<div class="khung-a4" contenteditable="true" id="bghTo" aria-label="Nội dung báo cáo, sửa được">${noiDungBGH()}</div>`); } }
function inRa(h) { $('#in').innerHTML = h; setTimeout(() => window.print(), 60); }
HANH.inBGH = () => inRa($('#bghTo').innerHTML);
HANH.chepBGH = () => saoChep($('#bghTo').innerText);
const phieuA4 = h => html`<div class="to-a4"><div class="hai-ben"><p><b>${T.c.tenTruong}</b><br>Lớp ${T.c.tenLop}, năm học ${T.c.namHoc}</p><p class="phai-chu">${T.kh.nhan}</p></div><h2>PHIẾU BÁO CÁO KẾT QUẢ RÈN LUYỆN VÀ HỌC TẬP</h2><p>Học sinh: <b>${h.hoTen}</b>. Ngày sinh: ${ngayVN(h.ngaySinh)}. Tổ ${h.to}.</p>${phieuCua(h, true)}<div class="hai-ben ky"><p class="giua-chu"><b>Ý kiến phụ huynh</b></p><p class="giua-chu"><b>Giáo viên chủ nhiệm</b><br><br><br>${T.c.gvcn}</p></div></div>`;
let hsPhieu = '';
function bcPhieu() { if (!T.ten[hsPhieu]) hsPhieu = T.hs[0]?.id || ''; vung('#k', html`${chonKhoang(T.kh)}<div class="hang"><label class="o-ngay">Học sinh <select data-c="chonPhieu">${T.hs.map(h => html`<option value="${h.id}" ${new Html(h.id === hsPhieu ? 'selected' : '')}>${h.hoTen}</option>`)}</select></label><button class="nut chinh" data-a="inPhieu" data-id="${hsPhieu}">${hinh('printer')} In phiếu này</button><button class="nut" data-a="inHet">In cả lớp (${T.hs.length} phiếu)</button></div>`); vung('#v', hsPhieu ? html`<div class="khung-a4">${phieuA4(T.ten[hsPhieu])}</div>` : trongO('Lớp chưa có học sinh.')); }
HANH.chonPhieu = e => { hsPhieu = e.value; e.blur(); bcPhieu(); };
HANH.inPhieu = e => inRa(raHtml(phieuA4(T.ten[e.dataset.id])));
HANH.inHet = () => inRa(raHtml(T.hs.map(phieuA4)));
function banTin() {
  const t = k => T.hs.reduce((a, h) => a + T.nn[h.id][k], 0), tot = T.hs.filter(h => T.nn[h.id].bac === 3).length, cong_ = T.bt.nk.filter(n => n.diem > 0 && n.ngay >= T.kh.tu && n.ngay <= T.kh.den), khen = [...new Set(cong_.map(n => n.hs))].map(id => ({ id, d: cong_.filter(n => n.hs === id).reduce((a, n) => a + n.diem, 0) })).sort((a, b) => b.d - a.d).slice(0, 6), hh = S.d.huyHieu.filter(x => x.ngay >= T.kh.tu && x.ngay <= T.kh.den), kt = S.d.lichKT.filter(k => k.ngay >= S.homNay && k.ngay <= cong(S.homNay, 10)).sort((a, b) => a.ngay < b.ngay ? -1 : 1), nv = S.d.nhiemVu.filter(n => !n.dong);
  return `BẢN TIN LỚP ${T.c.tenLop}\n${T.kh.nhan}\n\nKính gửi quý phụ huynh,\n\n1. Chuyên cần: cả lớp có ${t('M')} lượt đi muộn, ${t('P') + t('K')} lượt vắng.\n2. Nề nếp: trung bình ${so1(tbLop(h => T.nn[h.id].diem)) || 'chưa có'} điểm, ${tot}/${T.hs.length} em ở mức Tốt.\n${khen.length ? `3. Tuyên dương: ${khen.map(k => T.ten[k.id]?.hoTen).join(', ')}.\n` : ''}${hh.length ? `Huy hiệu: ${hh.map(x => `${T.ten[x.hs]?.hoTen} (${x.loai})`).join(', ')}.\n` : ''}${kt.length ? `\nLịch kiểm tra sắp tới:\n${kt.map(k => `- ${ngayNgan(k.ngay)}: ${k.mon}${k.noiDung ? `, ${k.noiDung}` : ''}`).join('\n')}\n` : ''}${nv.length ? `\nViệc cần hoàn thành:\n${nv.map(n => `- ${n.ten}${n.han ? ` (hạn ${ngayNgan(n.han)})` : ''}`).join('\n')}\n` : ''}\nQuý phụ huynh xem phiếu riêng của con trên ứng dụng lớp. Trân trọng cảm ơn!\n${T.c.gvcn}`;
}
function bcZalo() { vung('#k', html`${chonKhoang(T.kh)}<button class="nut chinh" data-a="chepTin">${hinh('copy')} Sao chép bản tin</button><p class="phu">Bản tin gửi nhóm chung chỉ nêu số liệu cả lớp và tên các em được khen, không nêu tên em vi phạm hay điểm số riêng. Sửa chữ trực tiếp trong ô.</p>`); vung('#v', html`<textarea class="ban-tin" id="tin" rows="22" aria-label="Nội dung bản tin">${banTin()}</textarea>`); }
HANH.chepTin = () => saoChep($('#tin').value);
function bcXuat() {
  vung('#v', html`<section class="khoi"><h3>Xuất bảng tính Excel</h3><p>Gồm xếp loại nề nếp (${T.kh.nhan.toLowerCase()}), điểm danh, nhật ký điểm, bảng điểm và nhiệm vụ.</p><div class="hang"><button class="nut chinh" data-a="xuatExcel">${hinh('file-spreadsheet')} Tải Excel</button><button class="nut" data-a="xuatExcel" data-v="mat">Tải Excel kèm hồ sơ, học phí, theo dõi</button></div><p class="phu">Bản kèm hồ sơ có số căn cước và thông tin sức khỏe. Chỉ lưu trên máy của thầy cô.</p></section>
  <section class="khoi"><h3>Sao lưu</h3><p>Máy chủ tự sao lưu lên Google Drive 2 giờ sáng Chủ nhật hằng tuần, giữ 8 bản gần nhất.</p><div class="hang"><button class="nut" data-a="saoLuu">${hinh('cloud-upload')} Sao lưu lên Drive ngay</button><button class="nut" data-a="taiSaoLuu">${hinh('download')} Tải tệp sao lưu về máy</button></div></section>
  <section class="khoi"><h3>Khôi phục từ tệp sao lưu</h3><p>Thay toàn bộ dữ liệu hiện tại bằng dữ liệu trong tệp. Ứng dụng tự sao lưu bản hiện tại lên Drive trước khi thay.</p><label class="nut">${hinh('upload')} Chọn tệp sao lưu<input type="file" accept=".json" data-c="khoiPhuc" class="an"></label></section>`);
}
HANH.xuatExcel = e => {
  const mat = e.dataset.v === 'mat', ten = id => T.ten[id]?.hoTen || id, tr = [
    { ten: 'Xếp loại nề nếp', dong: [['Mã', 'Họ và tên', 'Tổ', 'Điểm', 'Xếp loại dự kiến', 'Đi muộn', 'Vắng phép', 'Vắng không phép', 'Lỗi nặng', 'Chuỗi đúng giờ'], ...T.hs.map(h => { const x = T.nn[h.id]; return [h.id, h.hoTen, h.to, x.diem == null ? '' : tron(x.diem), x.bac == null ? '' : BAC[x.bac], x.M, x.P, x.K, x.nang, T.bt.chuoi(h.id)]; })] },
    { ten: 'Bảng điểm', dong: [['Mã', 'Họ và tên', 'Môn', ...DOT.map(d => d[1]), 'TB ước tính cả năm'], ...T.hs.flatMap(h => T.mon.map(m => { const r = T.diem[h.id]?.[m] || {}; return [h.id, h.hoTen, m, r.gk1 ?? '', r.ck1 ?? '', r.gk2 ?? '', r.ck2 ?? '', tbMon(r).nam ?? '']; }))] },
    { ten: 'Điểm danh', dong: [['Ngày', 'Họ và tên', 'Trạng thái'], ...Object.entries(T.bt.dd).filter(x => x[1] !== 'C').map(([k, v]) => [ngayVN(k.split('|')[1]), ten(k.split('|')[0]), TEN_TT[v]])] },
    { ten: 'Nhật ký điểm', dong: [['Ngày', 'Họ và tên', 'Nội dung', 'Điểm', 'Người chấm', 'Thời gian', 'Trạng thái'], ...S.d.nhatKy.map(n => [ngayVN(n.ngay), ten(n.hs), T.tc[n.tc]?.ten || n.tc, n.diem, n.boi, n.luc, TT_NK[n.tt]?.[0] || ''])] },
    { ten: 'Nhiệm vụ', dong: [['Việc', 'Hạn', 'Đã xong', 'Chưa xong'], ...S.d.nhiemVu.map(n => { const x = n.xong ? n.xong.split(',') : []; return [n.ten, ngayVN(n.han), x.length, T.hs.filter(h => !x.includes(h.id)).map(h => h.hoTen).join(', ')]; })] }];
  if (mat) { const cot = O_HS.filter(Array.isArray).filter(o => o[0] !== 'anh').concat([['khoiThi', 'Khối thi'], ['nhomNganh', 'Nhóm ngành'], ['truongDH', 'Trường mục tiêu']]); tr.push({ ten: 'Hồ sơ', dong: [['Mã', ...cot.map(c => c[1])], ...T.hs.map(h => [h.id, ...cot.map(c => c[2] === 'date' ? ngayVN(h[c[0]]) : h[c[0]])])] }, { ten: 'Học phí', dong: [['Họ và tên', 'Khoản', 'Số tiền', 'Đã nộp', 'Hạn', 'Phân nhãn', 'Ghi chú'], ...S.d.hocPhi.map(p => [ten(p.hs), p.khoan, p.soTien, p.daNop, ngayVN(p.han), p.nhan, p.ghiChu])] }, { ten: 'Theo dõi', dong: [['Ngày', 'Họ và tên', 'Loại', 'Nội dung', 'Bước', 'Nhận diện', 'Hỗ trợ', 'Đánh giá lại'], ...S.d.theoDoi.map(t => [ngayVN(t.ngay), ten(t.hs), t.loai, t.noiDung, t.buoc, t.b1, t.b2, t.b3])] }); }
  taiTep(`Lớp ${T.c.tenLop} ${ngayVN(S.homNay).replace(/\//g, '-')}${mat ? ' (mật)' : ''}.xlsx`, taoXlsx(tr), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); bao('Đã tạo tệp Excel.');
};
HANH.saoLuu = e => lam(e, async () => { const r = await api('saoLuu'); bao(`Đã lưu “${r.ten}” vào thư mục Sao lưu quản lý lớp.`); });
HANH.taiSaoLuu = () => { const b = Object.fromEntries(Object.entries(S.d).filter(x => x[0] !== 'heThong').map(([k, v]) => [k, v.map(r => Object.fromEntries(Object.entries(r).filter(x => x[0][0] !== '_')))])); taiTep(`Sao lưu lớp ${T.c.tenLop} ${ngayVN(S.homNay).replace(/\//g, '-')}.json`, JSON.stringify({ loai: 'qll', bang: b }), 'application/json'); bao('Đã tải tệp sao lưu. Tệp có dữ liệu nhạy cảm, hãy cất giữ cẩn thận.'); };
HANH.khoiPhuc = async e => { const f = e.files[0]; e.value = ''; if (!f) return; let d; try { d = JSON.parse(await f.text()); } catch { /* báo bên dưới */ } if (d?.loai !== 'qll' || !d.bang?.hocSinh) return baoLoi('Tệp này không phải tệp sao lưu của ứng dụng.'); if (await hoi('Thay toàn bộ dữ liệu?', `Tệp “${f.name}” có ${d.bang.hocSinh.length} học sinh. Dữ liệu hiện tại của lớp sẽ bị thay thế.`, 'Khôi phục', true)) lam(null, () => api('khoiPhuc', { bang: d.bang }), 'Đã khôi phục dữ liệu.'); };

// ───────── Cài đặt ─────────
VE.caiDat = { the: [['lop', 'Lớp học'], ['cb', 'Ban cán sự, mã PIN'], ['tuan', 'Lịch 35 tuần'], ['log', 'Nhật ký hệ thống']], khung: () => html`<div id="k"></div><div id="v"></div>`, ve() { ({ lop: cdLop, cb: cdCB, tuan: cdTuan, log: cdLog })[the.caiDat](); } };
const O_CD = ['Thông tin chung', ['tenLop', 'Tên lớp'], ['tenTruong', 'Tên trường'], ['namHoc', 'Năm học'], ['gvcn', 'Họ tên GVCN'], ['sdtGvcn', 'SĐT GVCN (phụ huynh thấy)', 'tel'], ['hocThu7', 'Học thứ bảy', 'chon', ['Có', 'Không']], ['monHoc', 'Các môn tính điểm, cách nhau dấu phẩy', 'dai'], 'Thi đua', ['diemNen', 'Điểm đầu tuần', 'number'], ['nguongTot', 'Mức Tốt từ', 'number'], ['nguongKha', 'Mức Khá từ', 'number'], ['nguongDat', 'Mức Đạt từ', 'number'], 'Bảo mật', ['phCanNgaySinh', 'Phụ huynh nhập thêm ngày sinh của con', 'chon', [['Có', 'Có (nên dùng)'], ['Không', 'Không']]]];
function cdLop() { vung('#v', html`<section class="khoi"><form class="luoi-o" data-f="luuCD">${O_CD.map(o => typeof o === 'string' ? html`<h3 class="rong">${o}</h3>` : oNhap(o, T.c[o[0]]))}<div class="rong"><button class="nut chinh">Lưu cài đặt</button></div></form></section><section class="khoi"><h3>Ảnh bìa lớp</h3><p>Ảnh hiện ở màn hình đăng nhập, ai có đường dẫn cũng thấy. Nên dùng ảnh trường hoặc ảnh tập thể đã được đồng ý.</p><div class="hang"><label class="nut">${hinh('image')} Chọn ảnh<input type="file" accept="image/*" data-c="anhBia" class="an"></label>${T.c.anhBia && html`<button class="nut" data-a="boAnhBia">Dùng tranh mặc định</button>`}</div></section><section class="khoi"><h3>Mã PIN của thầy cô</h3><button class="nut" data-a="doiPin">${hinh('key-round')} Đổi mã PIN</button></section>`); }
MAU.luuCD = (o, n) => lam(n, async () => { const s = ['nguongTot', 'nguongKha', 'nguongDat'].map(k => +o[k]); if (!(s[0] > s[1] && s[1] > s[2])) throw new LoiMay('Các mức phải giảm dần: Tốt, Khá, Đạt.'); if (o.sdtGvcn && !sdtDung(o.sdtGvcn)) throw new LoiMay('Số điện thoại GVCN chưa đúng.'); document.activeElement?.blur(); await luu('caiDat', Object.entries(o).map(([id, giaTri]) => ({ id, giaTri }))); }, 'Đã lưu cài đặt.');
HANH.anhBia = async e => { const f = e.files[0]; e.value = ''; if (!f) return; lam(null, async () => { const b = await createImageBitmap(f).catch(() => { throw new LoiMay('Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG.'); }); let r = 1000, q = .8, d; do { const c = document.createElement('canvas'), t = Math.min(1, r / b.width); c.width = b.width * t; c.height = b.height * t; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', q); r *= .85; q = Math.max(.5, q - .06); } while (d.length > 45000 && r > 150); await luu('caiDat', { id: 'anhBia', giaTri: d }); chung = { ...chung, tenLop: T.c.tenLop, anhBia: d }; }, 'Đã đổi ảnh bìa.'); };
HANH.boAnhBia = e => lam(e, async () => { await luu('caiDat', { id: 'anhBia', giaTri: '' }); if (chung) chung.anhBia = ''; }, 'Đã dùng lại tranh mặc định.');
function cdCB() { vung('#v', html`<p class="phu">Chọn người giữ chức vụ rồi bấm “Cấp mã PIN”, đưa mã riêng cho từng em. Đổi người thì mã cũ tự hết hiệu lực.</p><ul class="ds-cham khoi cb-pin">${S.d.canBo.map(c => html`<li><div><b>${c.chucVu}</b></div><select data-c="phanCong" data-id="${c.id}" aria-label="Người giữ chức ${c.chucVu}"><option value="">Chưa phân công</option>${T.hs.filter(h => !/^TT/.test(c.id) || h.to === c.id.slice(2) || h.id === c.hs).map(h => html`<option value="${h.id}" ${new Html(h.id === c.hs ? 'selected' : '')}>${h.hoTen}</option>`)}</select><button class="nut" data-a="capPin" data-id="${c.id}" ${new Html(c.hs ? '' : 'disabled')}>${hinh('key-round')} Cấp mã PIN</button></li>`)}</ul>`); }
HANH.phanCong = e => { const v = e.value; e.blur(); lam(null, () => api('phanCong', { id: e.dataset.id, hs: v }), v ? 'Đã phân công. Bấm Cấp mã PIN để em đăng nhập.' : 'Đã bỏ phân công.').then(r => { if (!r) { $('#v').__cu = ''; cdCB(); } }); };
HANH.capPin = e => lam(e, async () => { const c = T.cb[e.dataset.id], r = await api('capPin', { id: c.id }); hop('Mã PIN mới', html`<p>${c.chucVu}: <b>${T.ten[c.hs]?.hoTen}</b></p><p class="pin-moi">${r.pin}</p><p class="phu">Mã chỉ hiện một lần. Quên thì cấp mã mới. Em có thể tự đổi sau khi đăng nhập.</p><button class="nut chinh" data-a="dongHop">Đã ghi lại</button>`, 'nho'); });
function cdTuan() { vung('#k', html`<p class="phu">Lịch mặc định theo khung năm học 2026-2027 của Quảng Ninh, tạm nghỉ Tết hai tuần từ 1/2 đến 14/2/2027. Sửa ngày bắt đầu một tuần thì các tuần sau tự dời theo.</p>`); vung('#v', html`<div class="cuon"><table class="bang gon"><thead><tr><th class="giua">Tuần</th><th>Từ ngày</th><th>Đến ngày</th><th class="giua">Học kỳ</th><th>Sổ</th><th></th></tr></thead><tbody>${T.tuan.map(t => html`<tr><th class="giua">${t.id}</th><td>${ngayVN(t.tu)}</td><td>${ngayVN(t.den)}</td><td class="giua">${t.hk}</td><td>${t.chot ? 'Đã chốt' : ''}</td><td><button class="nut-hinh" data-a="suaTuan" data-id="${t.id}" aria-label="Sửa tuần ${t.id}">${hinh('pencil')}</button></td></tr>`)}</tbody></table></div>`); }
HANH.suaTuan = e => { const t = T.tuan.find(w => w.id === +e.dataset.id); bieuMau(`Tuần ${t.id}`, [['tu', 'Ngày bắt đầu (thứ hai)', 'date'], ['hk', 'Học kỳ', 'chon', [['1', 'Học kỳ 1'], ['2', 'Học kỳ 2']]]], t, async o => { if (!o.tu || thuSo(o.tu) !== 1) throw new LoiMay('Ngày bắt đầu phải là thứ hai.'); const lech = (Date.parse(o.tu) - Date.parse(t.tu)) / 864e5, truoc = T.tuan.find(w => w.id === t.id - 1); if (truoc && o.tu <= truoc.den) throw new LoiMay(`Phải sau tuần ${truoc.id} (kết thúc ${ngayVN(truoc.den)}).`); await luu('tuan', T.tuan.filter(w => w.id >= t.id).map(w => ({ id: w.id, tu: cong(w.tu, lech), den: cong(w.den, lech), hk: w.id === t.id ? +o.hk : w.hk }))); bao('Đã cập nhật lịch.'); }); };
function cdLog() { const d = [...S.d.heThong].reverse(); vung('#v', d.length ? html`<ul class="ds-cham khoi">${d.slice(0, 200).map(x => html`<li><div><span>${x.viec}${x.chiTiet && `: ${x.chiTiet}`}</span><small>${x.ai}, ${gioVN(x.luc)}</small></div></li>`)}</ul>` : trongO('Chưa có thao tác nào.')); }
