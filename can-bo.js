'use strict';
/* Đăng nhập, không gian Ban cán sự và không gian Phụ huynh. */

const HANH = {}; // tên thao tác -> hàm(phần tử, sự kiện)
let chung = null, khiCoDuLieu = () => {};

// ───────── Đăng nhập ─────────
let vaiChon = 'PH';
function luuPhien() { kho.dat('phien', { vt: S.vt, ma: S.ma, the: S.the }, S.vt !== 'CB'); }
function dangXuat() {
  kho.dat('phien', null); kho.dat('phien', null, true);
  Object.assign(S, { vt: null, ma: null, the: null, pb: {}, d: {}, xem: null, ngay: null, homNay: null, kieu: 'tuan' });
  khiCoDuLieu = () => {}; dongHop(); veDangNhap();
}
HANH.dangXuat = async () => {
  if (S.vt === 'CB' && hang.length && !await hoi('Còn lượt chấm chưa gửi', `${hang.length} thao tác chưa gửi được lên máy chủ vẫn được giữ trên máy này và sẽ gửi khi bạn đăng nhập lại.`, 'Vẫn đăng xuất')) return;
  dangXuat();
};
/** rong: tranh khổ ngang cho đầu trang. Có ảnh bìa thật thì dùng ảnh. */
function biaLop(rong) { const a = duongAnh(S.d.caiDat?.find(r => r.id === 'anhBia')?.giaTri ?? chung?.anhBia); return a ? html`<img src="${a}" alt="Ảnh bìa lớp">` : html`<img src="${rong ? ANH.rong : ANH.dung}" alt="Thầy chủ nhiệm và học sinh vui cười bên vịnh Hạ Long">`; }

async function veDangNhap() {
  document.body.className = 'trang-vao';
  const khung = $('#khung');
  khung.innerHTML = raHtml(html`<main class="vao"><div class="bia" id="bia">${biaLop()}</div><div class="vao-than" id="vaoThan"><div class="xuong" style="height:2.4rem;width:60%"></div><div class="xuong" style="height:12rem"></div></div></main>`);
  khung.firstElementChild.__cu = null;
  try { chung = await guiMay({ hanhDong: 'thongTinChung' }).then(r => { if (!r.ok) throw new LoiMay(r.loi); return r.duLieu; }); }
  catch (e) { if (S.the) return; return void ($('#vaoThan').innerHTML = raHtml(html`<h1>Chưa mở được lớp</h1><p>${e.message}</p><button class="nut chinh" data-a="thuLai">Thử lại</button>`)); }
  if (S.the) return;
  document.title = `Lớp ${chung.tenLop}`;
  $('#bia').innerHTML = raHtml(biaLop());
  $('#vaoThan').innerHTML = raHtml(html`<h1>Lớp ${chung.tenLop}</h1><p class="phu">${chung.tenTruong}, năm học ${chung.namHoc}</p>
    <div class="chon-vai" role="tablist" aria-label="Bạn là ai">${[['PH', 'Phụ huynh, học sinh', 'phuHuynh'], ['CB', 'Ban cán sự', 'neNep'], ['GV', 'Giáo viên', 'hocTap']].map(v => html`<button role="tab" data-a="chonVai" data-v="${v[0]}" id="vai-${v[0]}">${dv(v[2])}<span>${v[1]}</span></button>`)}</div>
    <div id="vaoMau" role="tabpanel"></div>`);
  veMauVao();
}
HANH.thuLai = () => veDangNhap();
HANH.chonVai = e => { vaiChon = e.dataset.v; veMauVao(); };
function veMauVao() {
  $$('[data-a=chonVai]').forEach(b => b.setAttribute('aria-selected', b.dataset.v === vaiChon));
  const m = $('#vaoMau');
  if (vaiChon === 'PH') m.innerHTML = raHtml(html`<form data-f="vaoPH">${oNhap(['dinhDanh', 'Số điện thoại phụ huynh, hoặc 4 số cuối căn cước của học sinh', 'tel'])}${chung.phCanNgaySinh && oNhap(['ngaySinh', 'Ngày sinh của học sinh', 'date'])}<button class="nut chinh to">Xem phiếu của con</button><p class="phu">Chỉ xem được phiếu của học sinh khớp thông tin. Chưa vào được, hãy nhờ GVCN kiểm tra số điện thoại trong hồ sơ.</p></form>`);
  if (vaiChon === 'GV') m.innerHTML = raHtml(html`<form data-f="vaoGV" class="vao-gv"><div class="thay-chao">${nhanVat(0, 'lon')}<p>Chào thầy cô! Nhập mã PIN để mở sổ chủ nhiệm.</p></div>${oNhap(['pin', 'Mã PIN giáo viên', 'password'])}<button class="nut chinh to">Vào sổ chủ nhiệm</button></form>`);
  if (vaiChon === 'CB') m.innerHTML = raHtml(chung.canBo.length ? html`<p>Chạm vào tên của em.</p><div class="luoi-cb">${chung.canBo.map(c => html`<button class="the-cb" data-a="chonCB" data-id="${c.id}">${anhDD(c, 'lon')}<b>${c.ten}</b><span>${c.chucVu}</span></button>`)}</div>` : html`<p class="trong">GVCN chưa phân công ban cán sự. Giáo viên vào mục Cài đặt, Ban cán sự để phân công.</p>`);
}
HANH.chonCB = e => {
  const c = chung.canBo.find(x => x.id === e.dataset.id);
  let pin = '';
  const h = hop(`${c.ten}, ${c.chucVu}`, html`<div class="nhap-pin"><p>Nhập mã PIN 4 số</p><output class="cham-pin" aria-live="polite"></output><div class="ban-phim">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'xoa'].map(k => k === '' ? html`<span></span>` : html`<button type="button" data-k="${k}" ${new Html(k === 'xoa' ? 'aria-label="Xóa số vừa nhập"' : '')}>${k === 'xoa' ? hinh('delete') : k}</button>`)}</div></div>`, 'nho');
  const ve = () => { $('.cham-pin', h).innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'day' : ''}"></i>`).join(''); };
  const bam = async k => {
    if (k === 'xoa') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
    ve();
    if (pin.length === 4) { const p = pin; $$('.ban-phim button', h).forEach(b => { b.disabled = true; }); const ok = await lam(null, () => vao({ vaiTro: 'CB', ma: c.id, pin: p })); if (!ok) { pin = ''; ve(); $$('.ban-phim button', h).forEach(b => { b.disabled = false; }); } }
  };
  ve();
  $$('.ban-phim button', h).forEach(b => { b.onclick = () => bam(b.dataset.k); });
  const phim = e2 => { if (/^\d$/.test(e2.key)) bam(e2.key); else if (e2.key === 'Backspace') bam('xoa'); };
  h.addEventListener('keydown', phim); h.addEventListener('close', () => h.removeEventListener('keydown', phim), { once: true });
};
const MAU = {
  vaoPH: (o, n) => lam(n, () => vao({ vaiTro: 'PH', ...o })),
  vaoGV: (o, n) => lam(n, () => vao({ vaiTro: 'GV', pin: o.pin }))
};
async function vao(d) {
  const khoa = d.ma || d.vaiTro, r = await guiMay({ hanhDong: 'dangNhap', duLieu: { ...d, thietBi: kho.lay('tb-' + khoa) } });
  if (!r.ok) throw new LoiMay(r.loi, r.ma);
  if (r.duLieu.thietBi) kho.dat('tb-' + khoa, r.duLieu.thietBi);
  Object.assign(S, { vt: d.vaiTro, ma: khoa, the: r.duLieu.the, pb: {} });
  luuPhien(); dongHop();
  await moKhongGian();
  if (r.duLieu.pinTam) doiPinHop(true);
}
function doiPinHop(batBuoc) {
  const gv = S.vt === 'GV';
  bieuMau(batBuoc ? 'Đặt mã PIN riêng của thầy cô' : 'Đổi mã PIN', [['cu', batBuoc ? 'Mã PIN tạm vừa dùng' : 'Mã PIN hiện tại', 'password'], ['moi', gv ? 'Mã PIN mới (6 đến 12 số)' : 'Mã PIN mới (4 số)', 'password'], ['lai', 'Nhập lại mã PIN mới', 'password']], {}, async o => {
    if (o.moi !== o.lai) throw new LoiMay('Hai lần nhập mã PIN mới chưa giống nhau.');
    const r = await api('doiPin', o); kho.dat('tb-' + S.ma, r.thietBi); bao('Đã đổi mã PIN. Các thiết bị khác phải đăng nhập lại.');
  }, { nut: 'Đổi mã PIN' });
}
HANH.doiPin = () => doiPinHop();

async function moKhongGian() {
  const k = { GV: window.veGVCN, CB: veCanBo, PH: veSoLienLac }[S.vt];
  document.body.className = { GV: 'kg-gv', CB: 'kg-cb', PH: 'kg-ph' }[S.vt];
  $('#khung').innerHTML = raHtml(html`<div class="dang-tai" role="status"><p>Đang tải dữ liệu lớp…</p><div class="xuong"></div><div class="xuong"></div><div class="xuong"></div></div>`);
  let xong = false;
  khiCoDuLieu = () => { if (!xong) { xong = true; k(); } };
  if (S.vt === 'CB') hang = kho.lay('hang-' + S.ma) || [];
  try { await api('dongBo'); }
  catch (e) { if (S.the) $('#khung').innerHTML = raHtml(html`<div class="dang-tai"><h1>Chưa tải được dữ liệu</h1><p>${e.message}</p><div class="hang"><button class="nut chinh" data-a="taiLai">Thử lại</button><button class="nut" data-a="dangXuat">Đăng xuất</button></div></div>`); }
  if (S.vt === 'CB' && hang.length) henGui(100);
}
HANH.taiLai = () => { S.pb = {}; moKhongGian(); };

// ───────── Ban cán sự: điểm danh, chấm, chốt trong 30 giây ─────────
let hang = [], cbMan = null, henG, tinhTrang = '';
const chua = () => hang.filter(o => !o.hong);
/** Dữ liệu máy chủ cộng các thao tác đang chờ gửi, để bấm là thấy ngay. */
function xemCB() {
  const x = S.xem, nk = x.nhatKy.map(n => ({ ...n })), dd = [...x.diemDanh], tc = Object.fromEntries(x.tieuChi.map(t => [t.id, t]));
  for (const o of hang) {
    if (o.loai === 'dd') dd.push(o);
    if (o.loai === 'cham' && !nk.some(n => n.id === o.id)) nk.push({ ...o, diem: tc[o.tc]?.diem ?? 0, nang: tc[o.tc]?.nang, tt: 'moi', luc: o.luc, cho: true });
    if (o.loai === 'huy') { const n = nk.find(k => k.id === o.ma); if (n) n.tt = 'huy'; }
  }
  return { ...x, nhatKy: nk.filter(n => n.tt !== 'huy'), dd: gopDiemDanh(dd), tc };
}
function themHang(o) { hang.push({ id: maMoi(), ngay: S.ngay, luc: gioMay(), ...o }); kho.dat('hang-' + S.ma, hang); capNhatCB(); henGui(900); return hang[hang.length - 1]; }
const gioMay = () => { const d = new Date(Date.now() + 7 * 36e5).toISOString(); return d.slice(0, 10) + ' ' + d.slice(11, 19); };
function henGui(ms) { clearTimeout(henG); henG = setTimeout(() => guiHang().catch(() => {}), ms); }
let dangGui = null;
function guiHang() {
  if (dangGui) return dangGui.then(() => hang.length ? guiHang() : undefined);
  if (!hang.length) return Promise.resolve();
  const lo = hang.slice(0, 150), ma = S.ma;
  tinhTrang = 'Đang gửi…'; veTinhTrang();
  return (dangGui = api('ghiNgay', { ds: lo }).then(kq => {
    const hong = kq.filter(r => !r.ok);
    hang = hang.filter(o => !lo.some(l => l.id === o.id)); kho.dat('hang-' + ma, hang);
    tinhTrang = `Đã lưu lúc ${gioMay().slice(11, 16)}`;
    if (hong.length) baoLoi([...new Set(hong.map(r => r.loi))].join(' '));
    capNhatCB();
  }, e => { tinhTrang = e.ma === 'MANG' ? 'Mất mạng, sẽ tự gửi lại' : e.message; veTinhTrang(); if (S.the) henGui(6000); throw e; }).finally(() => { dangGui = null; }));
}
function veTinhTrang() { const e = $('#cbTinhTrang'); if (e) e.textContent = (hang.length ? `${hang.length} chưa gửi. ` : '') + tinhTrang; }

function veCanBo() {
  const x = S.xem;
  const buoc = [...(x.toi.diemDanh ? [['diemdanh', 'Điểm danh', 'user-check']] : []), ['cham', 'Chấm điểm', 'list-plus'], ['chot', 'Chốt ngày', 'send'], ['viec', x.tienDo ? 'Theo dõi' : 'Việc khác', 'layout-list']];
  if (!buoc.some(b => b[0] === cbMan)) cbMan = buoc[0][0];
  $('#khung').innerHTML = raHtml(html`
    <header class="cb-dau"><div class="bia">${biaLop(true)}</div><div class="cb-ten">${nhanVat(x.toi.nhanVat || 1)}<div><h1>${tenNgan(x.toi.hoTen)}</h1><p>${x.toi.chucVu}, lớp ${x.lop.tenLop}</p></div></div><div class="hang"><button class="nut-hinh" data-a="coChu" aria-label="Đổi cỡ chữ">${hinh('a-large-small')}</button><button class="nut-hinh" data-a="menuCB" aria-label="Tài khoản">${hinh('circle-user')}</button></div></header>
    <div class="cb-ngay" id="cbNgay"></div><div id="cbBuoc"></div><main id="cbThan"></main>
    <nav class="day" aria-label="Các bước trong ngày">${buoc.map(b => html`<button data-a="cbMan" data-v="${b[0]}">${hinh(b[2])}<span>${b[1]}</span></button>`)}</nav>`);
  khiCoDuLieu = capNhatCB;
  veManCB();
}
HANH.menuCB = () => hop('Tài khoản', html`<p id="tt2">${hang.length ? `${hang.length} thao tác chưa gửi.` : 'Mọi thao tác đã được gửi.'}</p><div class="cot"><button class="nut" data-a="doiPin">${hinh('key-round')} Đổi mã PIN</button><button class="nut" data-a="taiLaiCB">${hinh('refresh-cw')} Tải lại dữ liệu</button><button class="nut" data-a="dangXuat">${hinh('log-out')} Đăng xuất</button></div>`, 'nho');
HANH.taiLaiCB = () => { dongHop(); S.pb = {}; lam(null, () => api('dongBo'), 'Đã tải dữ liệu mới nhất.'); };
HANH.cbMan = e => { cbMan = e.dataset.v; veManCB(); scrollTo(0, 0); };
HANH.cbNgay = e => { S.ngay = e.dataset.v; veManCB(); };

function trangThaiNgay(g) {
  const t = S.xem.tuan.find(w => w.tu <= g && g <= w.den);
  if (!t) return 'Ngày này không thuộc tuần học.';
  if (t.chot) return `GVCN đã chốt sổ tuần ${t.id}.`;
  if (S.xem.baoCao.some(b => b.ngay === g)) return 'Đã chốt báo cáo ngày này.';
  return '';
}
function veManCB() {
  $$('.day button').forEach(b => b.setAttribute('aria-current', b.dataset.v === cbMan ? 'page' : 'false'));
  const than = $('#cbThan');
  than.innerHTML = cbMan === 'chot' ? raHtml(html`<div id="cbVung"></div><div id="cbForm"></div>`) : '<div id="cbVung"></div>';
  capNhatCB();
}
function capNhatCB() {
  if (S.vt !== 'CB' || !$('#cbThan')) return;
  const x = xemCB(), khoa = trangThaiNgay(S.ngay), ngays = [];
  for (let i = 0; i < 7 && ngays.length < 5; i++) { const g = cong(S.homNay, -i), th = thuSo(g); if (i === 0 || th !== 0 && !(th === 6 && x.lop.hocThu7 === 'Không')) ngays.push(g); }
  vung('#cbNgay', html`<div class="chon-ngay">${ngays.map(g => html`<button data-a="cbNgay" data-v="${g}" aria-pressed="${g === S.ngay}"><b>${g === S.homNay ? 'Hôm nay' : THU[thuSo(g)]}</b><span>${ngayNgan(g)}${S.xem.baoCao.some(b => b.ngay === g) && hinh('check')}</span></button>`)}</div><p class="tinh-trang" id="cbTinhTrang"></p>`);
  const xongNgay = S.xem.baoCao.some(b => b.ngay === S.ngay), cb3 = [...(x.toi.diemDanh ? ['diemdanh'] : []), 'cham', 'chot'], o = cb3.indexOf(cbMan);
  vung('#cbBuoc', o >= 0 && html`<div class="buoc-ngay" role="img" aria-label="${xongNgay ? 'Đã hoàn thành' : `Bước ${o + 1} trên ${cb3.length}`}">${cb3.map((_, i) => html`<i class="${xongNgay || i < o ? 'qua' : i === o ? 'dang' : ''}"></i>`)}</div>`);
  veTinhTrang();
  ({ diemdanh: veDiemDanh, cham: veCham, chot: veChot, viec: veViecCB }[cbMan])(x, khoa);
}
const baoKhoa = k => k && html`<div class="khoa-so">${hinh('lock')}<p>${k}${/Đã chốt/.test(k) && ' Cần sửa thì nhờ GVCN mở lại.'}</p></div>`;
function veDiemDanh(x, khoa) {
  const ds = [...x.hocSinh].sort(xepTen), dem = { M: 0, P: 0, K: 0 };
  ds.forEach(h => { const t = x.dd[h.id + '|' + S.ngay]; if (dem[t] !== undefined) dem[t]++; });
  vung('#cbVung', html`<h2>${ds.length - dem.P - dem.K} trên ${ds.length} bạn có mặt${dem.M ? `, ${dem.M} đi muộn` : ''}</h2><p class="phu">Mặc định cả tổ có mặt. Chỉ chạm vào bạn đi muộn hoặc vắng; chạm lần nữa để bỏ.</p>${baoKhoa(khoa)}
    <ul class="ds-dd">${ds.map(h => { const t = x.dd[h.id + '|' + S.ngay] || 'C'; return html`<li class="tt-${t}">${anhDD(h)}<span class="ten">${h.hoTen}</span><span class="nhom-nut">${[['M', 'Muộn'], ['P', 'Phép'], ['K', 'K.phép']].map(n => html`<button data-a="dd" data-hs="${h.id}" data-v="${n[0]}" aria-pressed="${t === n[0]}" aria-label="${h.hoTen}: ${TEN_TT[n[0]]}" ${new Html(khoa ? 'disabled' : '')}>${n[1]}</button>`)}</span></li>`; })}</ul>
    ${!khoa && html`<button class="nut chinh to" data-a="cbMan" data-v="cham">Xong điểm danh, sang chấm điểm</button>`}`);
}
HANH.dd = e => { const cu = xemCB().dd[e.dataset.hs + '|' + S.ngay]; themHang({ loai: 'dd', hs: e.dataset.hs, tt: cu === e.dataset.v ? 'C' : e.dataset.v }); navigator.vibrate?.(12); };
function veCham(x, khoa) {
  const nk = x.nhatKy.filter(n => n.ngay === S.ngay).sort((a, b) => a.luc < b.luc ? 1 : -1), ten = Object.fromEntries(x.hocSinh.map(h => [h.id, h.hoTen])), to = [...new Set(x.hocSinh.map(h => h.to))].sort();
  const luoi = ds => html`<div class="luoi-hs">${[...ds].sort(xepTen).map(h => { const s = nk.filter(n => n.hs === h.id).reduce((a, n) => a + n.diem, 0), co = nk.some(n => n.hs === h.id); return html`<button data-a="chonHS" data-hs="${h.id}" ${new Html(khoa ? 'disabled' : '')}>${anhDD(h)}<span>${tenNgan(h.hoTen)}</span>${co && html`<b class="${s < 0 ? 'am' : 'duong'}">${dauDiem(s)}</b>`}</button>`; })}</div>`;
  vung('#cbVung', html`<h2>Chạm vào bạn cần cộng hoặc trừ điểm</h2>${baoKhoa(khoa)}${to.length > 1 && x.toi.ma !== 'LT' ? to.map(t => html`<h3>Tổ ${t}</h3>${luoi(x.hocSinh.filter(h => h.to === t))}`) : luoi(x.hocSinh)}
    <h3>Đã chấm trong ngày</h3>${nk.length ? html`<ul class="ds-cham">${nk.map(n => html`<li><b class="${n.diem < 0 ? 'am' : 'duong'}">${dauDiem(n.diem)}</b><div><span>${ten[n.hs]}</span><small>${x.tc[n.tc]?.ten || 'Tiêu chí cũ'}, ${(n.luc || '').slice(11, 16)}${n.cho ? ', đang gửi' : ''}</small></div>${!khoa && n.tt === 'moi' && html`<button class="nut nhe" data-a="hoanTac" data-id="${n.id}">${hinh('undo-2')} Hoàn tác</button>`}</li>`)}</ul>` : html`<p class="trong">Chưa có lượt nào. Không có gì để ghi thì sang bước chốt ngày.</p>`}
    ${!khoa && html`<button class="nut chinh to" data-a="cbMan" data-v="chot">Sang bước chốt ngày</button>`}`);
}
function luoiTieuChi(ds, hs, a = 'chamTC') {
  const nhom = [...new Set(ds.map(t => t.nhom))];
  return nhom.map(n => html`<h3>${n}</h3><div class="luoi-tc">${ds.filter(t => t.nhom === n).map(t => html`<button class="${t.diem < 0 ? 'tru' : 'cong'} ${t.nang ? 'nang' : ''}" data-a="${a}" data-hs="${hs}" data-tc="${t.id}">${hinh(t.hinh || 'star')}<span>${t.ten}</span><b>${dauDiem(t.diem)}${t.nang && ', lỗi nặng'}</b></button>`)}</div>`);
}
HANH.chonHS = e => { const h = S.xem.hocSinh.find(x => x.id === e.dataset.hs); hop(h.hoTen, luoiTieuChi(S.xem.tieuChi, h.id), 'duoi'); };
HANH.chamTC = async e => {
  const t = S.xem.tieuChi.find(x => x.id === e.dataset.tc), h = S.xem.hocSinh.find(x => x.id === e.dataset.hs);
  if (t.nang && !await hoi('Ghi lỗi nặng?', `${h.hoTen}: ${t.ten} (${dauDiem(t.diem)} điểm). Lỗi nặng báo đỏ ngay cho GVCN và hạ một bậc thi đua.`, 'Ghi nhận', true)) return;
  dongHop();
  const o = themHang({ loai: 'cham', hs: h.id, tc: t.id }); navigator.vibrate?.(12);
  bao(`${tenNgan(h.hoTen)}: ${dauDiem(t.diem)}, ${t.ten}`, { ten: 'Hoàn tác', lam: () => hoanTac(o.id) });
};
function hoanTac(id) {
  const o = hang.find(x => x.id === id);
  // Chưa gửi thì bỏ khỏi hàng chờ; đã gửi (hoặc đang gửi) thì ghi một lượt hủy để còn dấu vết.
  if (o && !dangGui) { hang = hang.filter(x => x.id !== id); kho.dat('hang-' + S.ma, hang); capNhatCB(); } else themHang({ loai: 'huy', ma: id });
  bao('Đã hoàn tác.');
}
HANH.hoanTac = e => hoanTac(e.dataset.id);
const CAU_MAU = ['Cả tổ đi học đúng giờ.', 'Chuẩn bị bài đầy đủ.', 'Giờ học sôi nổi.', 'Còn mất trật tự trong giờ.', 'Trang phục cần chỉnh tề hơn.', 'Vệ sinh lớp sạch sẽ.'];
function veChot(x, khoa) {
  const nk = x.nhatKy.filter(n => n.ngay === S.ngay), tt = x.hocSinh.map(h => x.dd[h.id + '|' + S.ngay]).filter(t => t && t !== 'C'), bc = S.xem.baoCao.find(b => b.ngay === S.ngay);
  vung('#cbVung', bc ? html`<div class="da-chot">${hinh('circle-check-big')}<h2>Đã chốt báo cáo ${S.ngay === S.homNay ? 'hôm nay' : 'ngày ' + ngayNgan(S.ngay)}</h2><p>Gửi lúc ${gioVN(bc.luc)}.${bc.nhanXet && html` Nhận xét: “${bc.nhanXet}”`}</p></div>` : html`<h2>Xem lại rồi chốt</h2>${baoKhoa(khoa)}<dl class="so-lieu">${x.toi.diemDanh && html`<div><dt>Đi muộn</dt><dd>${tt.filter(t => t === 'M').length}</dd></div><div><dt>Vắng</dt><dd>${tt.filter(t => t !== 'M').length}</dd></div>`}<div><dt>Lượt cộng</dt><dd>${nk.filter(n => n.diem > 0).length}</dd></div><div><dt>Lượt trừ</dt><dd>${nk.filter(n => n.diem < 0).length}</dd></div></dl>`);
  const f = $('#cbForm');
  if (khoa) f.innerHTML = '';
  else if (!f.firstElementChild) f.innerHTML = raHtml(html`<form data-f="chotNgay"><div class="o"><label for="nxNgay">Nhận xét trong ngày (không bắt buộc)</label><div class="cau-mau">${CAU_MAU.map(c => html`<button type="button" data-a="cauMau">${c}</button>`)}</div><textarea id="nxNgay" name="nhanXet" rows="3" maxlength="1000"></textarea></div><p class="phu">Chốt xong sẽ không sửa được nữa.</p><button class="nut chinh to">${hinh('send')} Chốt báo cáo ngày</button></form>`);
}
HANH.cauMau = e => { const t = $('#nxNgay'); t.value = (t.value.trim() + ' ' + e.textContent).trim(); };
MAU.chotNgay = (o, n) => lam(n, async () => { if (hang.length || dangGui) await guiHang(); await api('chotNgay', { ngay: S.ngay, nhanXet: o.nhanXet }); phaoGiay(); }, `Chúc mừng ${tenGoi(S.xem.toi.hoTen)}, đã hoàn thành báo cáo ngày!`);
function phaoGiay() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = document.createElement('div'); g.className = 'phao'; g.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 46; i++) { const m = document.createElement('i'); m.style.cssText = `left:${Math.random() * 100}%;--x:${(Math.random() - .5) * 30}vw;--q:${Math.random() * 900}deg;animation-delay:${Math.random() * .35}s;background:${['#00857A', '#FFC845', '#D9730D', '#6D4BC3', '#E4572E'][i % 5]}`; g.append(m); }
  document.body.append(g); setTimeout(() => g.remove(), 2800);
}
function veViecCB(x) {
  vung('#cbVung', html`
    ${x.tienDo && html`<h2>Tiến độ nộp báo cáo ${S.ngay === S.homNay ? 'hôm nay' : 'ngày ' + ngayNgan(S.ngay)}</h2><ul class="ds-cham">${x.tienDo.map(t => { const n = t.nop.find(k => k.ngay === S.ngay); return html`<li>${hinh(n ? 'circle-check-big' : 'clock', n ? 'duong' : 'cho')}<div><span>${t.ten}</span><small>${t.chucVu}</small></div><small>${n ? 'Đã nộp ' + n.luc.slice(11, 16) : 'Chưa nộp'}</small></li>`; })}</ul>
      ${x.tienDo.some(t => !t.nop.some(k => k.ngay === S.ngay)) && html`<button class="nut to" data-a="nhacNop">${hinh('copy')} Sao chép lời nhắc các bạn chưa nộp</button>`}`}
    ${x.trucNhat && html`<h2>Trực nhật</h2>${x.trucNhat.map((t, i) => html`<p><b>${i ? 'Ngày mai' : 'Hôm nay'}:</b> ${t.ds.length ? t.ds.join(', ') : 'không có lịch trực'}</p>`)}`}
    <h2>Việc được giao</h2>${x.nhiemVu.length ? x.nhiemVu.map(n => { const xong = n.xong ? n.xong.split(',') : []; return html`<details class="viec" data-id="${n.id}" ${new Html(viecMo.has(n.id) ? 'open' : '')}><summary><b>${n.ten}</b><span>${xong.length}/${n.ds.length} bạn xong${n.han && `, hạn ${ngayNgan(n.han)}`}</span></summary><div class="ds-tick">${[...n.ds].sort(xepTen).map(h => html`<button data-a="tickCB" data-id="${n.id}" data-hs="${h.id}" aria-pressed="${xong.includes(h.id)}">${hinh(xong.includes(h.id) ? 'square-check' : 'square')} ${h.hoTen}</button>`)}</div></details>`; }) : html`<p class="trong">Chưa có việc nào GVCN giao cho em.</p>`}`);
}
const viecMo = new Set();
document.addEventListener('toggle', e => { if (e.target.matches?.('details.viec')) e.target.open ? viecMo.add(e.target.dataset.id) : viecMo.delete(e.target.dataset.id); }, true);
HANH.nhacNop = () => saoChep('Nhắc nộp báo cáo ngày ' + ngayNgan(S.ngay) + ': ' + S.xem.tienDo.filter(t => !t.nop.some(k => k.ngay === S.ngay)).map(t => `${t.ten} (${t.chucVu})`).join(', ') + '. Các bạn vào ứng dụng lớp chốt giúp nhé!');
HANH.tickCB = e => lam(e, () => api('tickNhiemVu', { id: e.dataset.id, hs: e.dataset.hs, xong: e.getAttribute('aria-pressed') !== 'true' }));

// ───────── Phụ huynh và học sinh: chỉ xem ─────────
let conChon = 0;
function veSoLienLac() {
  const x = S.xem;
  if (!x.con.length) { $('#khung').innerHTML = raHtml(html`<div class="dang-tai"><h1>Không tìm thấy phiếu</h1><p>Hồ sơ đã thay đổi. Vui lòng liên hệ GVCN.</p><button class="nut" data-a="dangXuat">Quay lại</button></div>`); return; }
  conChon = Math.min(conChon, x.con.length - 1);
  khiCoDuLieu = veSoLienLac;
  const con = x.con[conChon], kh = khoangCua(S.ngay, S.kieu, x.tuan), thuHN = thuSo(S.homNay);
  const bt = boTinh({ c: x.lop, tuan: x.tuan, diemDanh: con.diemDanh, nhatKy: con.nhatKy, diemCC: x.diemCC, ngayHoc: x.ngayHoc });
  const sdt = sdtChuan(x.lop.sdtGvcn), mon = x.lop.monHoc.split(',').map(s => s.trim()).filter(Boolean);
  $('#khung').innerHTML = raHtml(html`<header class="ph-dau"><div class="bia">${biaLop(true)}</div><div class="ph-ten">${anhDD(con.hs, 'lon')}<div class="gian"><h1>${con.hs.hoTen}</h1><p>Tổ ${con.hs.to}, lớp ${x.lop.tenLop}, năm học ${x.lop.namHoc}</p></div><div class="hang"><button class="nut-hinh" data-a="coChu" aria-label="Đổi cỡ chữ">${hinh('a-large-small')}</button><button class="nut-hinh" data-a="dangXuat" aria-label="Đăng xuất">${hinh('log-out')}</button></div></div></header>
    <main class="ph-than">${x.con.length > 1 && html`<div class="phan-doan">${x.con.map((c, i) => html`<button data-a="chonCon" data-v="${i}" aria-pressed="${i === conChon}">${tenNgan(c.hs.hoTen)}</button>`)}</div>`}
    ${chonKhoang(kh)}
    ${phieu({ hs: con.hs, diem: con.diem, mon, bt, kh, huyHieu: con.huyHieu, nhanXet: con.nhanXet, nkTen: n => n.noiDung, trucNhat: con.trucNhat })}
    <section class="khoi"><h3>Lịch kiểm tra sắp tới</h3>${x.lichKT.length ? html`<ul class="dong-thoi-gian">${[...x.lichKT].sort((a, b) => a.ngay < b.ngay ? -1 : 1).map(k => html`<li><time>${ngayNgan(k.ngay)}</time><span><b>${k.mon}</b> ${k.noiDung}</span></li>`)}</ul>` : html`<p class="trong">Chưa có lịch kiểm tra.</p>`}</section>
    <section class="khoi"><h3>Thời khóa biểu</h3>${bangTKB(x.tkb, thuHN + 1)}</section>
    ${sdtDung(sdt) && html`<section class="khoi"><h3>Liên hệ GVCN</h3><p>${x.lop.gvcn}</p><div class="hang"><a class="nut chinh" href="tel:${sdt}">${hinh('phone')} Gọi điện</a><a class="nut" href="https://zalo.me/${sdt}" target="_blank" rel="noopener noreferrer">${hinh('message-circle')} Nhắn Zalo</a></div></section>`}</main>`);
}
HANH.chonCon = e => { conChon = +e.dataset.v; veSoLienLac(); };
const KIEU = [['tuan', 'Tuần'], ['thang', 'Tháng'], ['hk', 'Học kỳ'], ['nam', 'Cả năm']];
/** Thanh chọn khoảng thời gian dùng chung cho GVCN và phụ huynh. */
function chonKhoang(kh) {
  return html`<div class="khoang"><div class="phan-doan" role="group" aria-label="Khoảng thời gian">${KIEU.map(k => html`<button data-a="kieu" data-v="${k[0]}" aria-pressed="${S.kieu === k[0]}">${k[1]}</button>`)}</div><div class="doi-ngay"><button class="nut-hinh" data-a="doiNgay" data-v="-1" aria-label="Lùi lại">${hinh('chevron-left')}</button><b>${kh.nhan}</b><button class="nut-hinh" data-a="doiNgay" data-v="1" aria-label="Tiếp theo">${hinh('chevron-right')}</button></div></div>`;
}
const veLaiKhoang = () => S.vt === 'GV' ? window.doiKhoangGV() : veSoLienLac();
HANH.kieu = e => { S.kieu = e.dataset.v; veLaiKhoang(); };
HANH.doiNgay = e => {
  const tuan = S.xem ? S.xem.tuan : S.d.tuan, kh = khoangCua(S.ngay, S.kieu, tuan), n = +e.dataset.v;
  if (S.kieu === 'nam') return;
  let g = n > 0 ? cong(kh.den, 1) : cong(kh.tu, -1);
  if (S.kieu === 'hk') g = (n > 0 ? tuan.find(t => t.hk === 2) : tuan.filter(t => t.hk === 1).pop())?.tu || S.ngay;
  const k2 = khoangCua(g, S.kieu, tuan);
  S.ngay = k2.tu <= S.homNay && S.homNay <= k2.den ? S.homNay : g;
  veLaiKhoang();
};
function bangTKB(tkb, thuNay, sua) {
  const thu = [2, 3, 4, 5, 6, 7].filter(t => sua || t < 7 || tkb.some(x => x.thu === 7)), tiet = Math.max(5, ...tkb.map(x => x.tiet || 0)), o = Object.fromEntries(tkb.map(x => [x.thu + '-' + x.tiet, x]));
  if (!tkb.length && !sua) return html`<p class="trong">GVCN chưa nhập thời khóa biểu.</p>`;
  return html`<div class="cuon"><table class="bang gon tkb"><thead><tr><th>Tiết</th>${thu.map(t => html`<th class="${t === thuNay ? 'nay' : ''}">Thứ ${t}</th>`)}</tr></thead><tbody>${Array.from({ length: sua ? Math.max(tiet, 10) : tiet }, (_, i) => html`<tr><th>${i + 1}</th>${thu.map(t => { const x = o[t + '-' + (i + 1)]; return html`<td class="${t === thuNay ? 'nay' : ''}">${sua ? html`<input name="${t}-${i + 1}" value="${x?.mon || ''}" aria-label="Thứ ${t} tiết ${i + 1}">` : x?.mon || ''}</td>`; })}</tr>`)}</tbody></table></div>`;
}
