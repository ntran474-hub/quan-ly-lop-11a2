/**
 * MÁY CHỦ ỨNG DỤNG QUẢN LÝ LỚP HỌC
 * Dán toàn bộ tệp này vào Apps Script của Google Trang tính, chạy hàm caiDat một lần,
 * rồi Triển khai thành Ứng dụng web (Thực thi: Tôi; Quyền truy cập: Bất kỳ ai).
 *
 * Mọi quyền đều được kiểm tra TẠI ĐÂY. Giao diện chỉ nhận đúng phần dữ liệu mà vai trò được phép thấy.
 * Mã PIN không nằm trong Trang tính hay mã nguồn: chỉ lưu bản băm trong Thuộc tính tập lệnh.
 */

// ───────────── 1. CẤU TRÚC BẢNG ─────────────
var BANG = {
  hocSinh: { ten: 'Học sinh', cot: {
    id: 'Mã', hoTen: 'Họ và tên', ngaySinh: 'Ngày sinh', gioiTinh: 'Giới tính', to: 'Tổ', trangThai: 'Trạng thái',
    canCuoc: 'Số căn cước', diaChi: 'Địa chỉ', sdtHS: 'SĐT học sinh',
    tenCha: 'Họ tên cha', sdtCha: 'SĐT cha', ngheCha: 'Nghề nghiệp cha',
    tenMe: 'Họ tên mẹ', sdtMe: 'SĐT mẹ', ngheMe: 'Nghề nghiệp mẹ',
    tenGH: 'Người giám hộ', sdtGH: 'SĐT giám hộ', banDaiDien: 'Ban đại diện CMHS',
    sucKhoe: 'Sức khỏe', dienDacBiet: 'Diện đặc biệt', anh: 'Ảnh (đường dẫn)', ghe: 'Ghế (hàng-cột)',
    duKienHL: 'Dự kiến học tập', duKienRL: 'Dự kiến rèn luyện',
    khoiThi: 'Khối thi', nhomNganh: 'Nhóm ngành', truongDH: 'Trường mục tiêu', ghiChu: 'Ghi chú',
    danToc: 'Dân tộc', thuTuCon: 'Thứ tự con', lienHe: 'Liên hệ chính', nhanVat: 'Nhân vật'
  }, ngay: ['ngaySinh'], so: [] },
  canBo: { ten: 'Cán bộ lớp', cot: { id: 'Vai trò', chucVu: 'Chức vụ', hs: 'Mã học sinh' }, ngay: [], so: [] },
  tieuChi: { ten: 'Tiêu chí', cot: { id: 'Mã', nhom: 'Nhóm', ten: 'Nội dung', diem: 'Điểm', nang: 'Lỗi nặng', vaiTro: 'Vai trò chấm', hinh: 'Biểu tượng', an: 'Ẩn' }, ngay: [], so: ['diem'] },
  diemDanh: { ten: 'Điểm danh', cot: { id: 'Mã', ngay: 'Ngày', hs: 'Mã học sinh', tt: 'Trạng thái', boi: 'Người ghi', luc: 'Thời gian' }, ngay: ['ngay'], so: [] },
  nhatKy: { ten: 'Nhật ký điểm', cot: { id: 'Mã', ngay: 'Ngày', hs: 'Mã học sinh', tc: 'Mã tiêu chí', diem: 'Điểm', nang: 'Lỗi nặng', ghiChu: 'Ghi chú', vt: 'Vai trò chấm', boi: 'Người chấm', luc: 'Thời gian', tt: 'Trạng thái', suaBoi: 'Người sửa', suaLuc: 'Sửa lúc' }, ngay: ['ngay'], so: ['diem'] },
  baoCao: { ten: 'Báo cáo ngày', cot: { id: 'Mã', ngay: 'Ngày', vt: 'Vai trò', boi: 'Người chốt', nhanXet: 'Nhận xét', luc: 'Thời gian' }, ngay: ['ngay'], so: [] },
  tuan: { ten: 'Lịch năm học', cot: { id: 'Tuần', tu: 'Từ ngày', den: 'Đến ngày', hk: 'Học kỳ', chot: 'Đã chốt', chotLuc: 'Chốt lúc' }, ngay: ['tu', 'den'], so: ['id', 'hk'] },
  diem: { ten: 'Điểm thi', cot: { id: 'Mã', hs: 'Mã học sinh', mon: 'Môn', gk1: 'Giữa kỳ 1', ck1: 'Cuối kỳ 1', gk2: 'Giữa kỳ 2', ck2: 'Cuối kỳ 2' }, ngay: [], so: ['gk1', 'ck1', 'gk2', 'ck2'] },
  huyHieu: { ten: 'Huy hiệu', cot: { id: 'Mã', ngay: 'Ngày', hs: 'Mã học sinh', loai: 'Giá trị', lyDo: 'Lý do' }, ngay: ['ngay'], so: [] },
  nhanXet: { ten: 'Nhận xét GVCN', cot: { id: 'Mã', ngay: 'Ngày', hs: 'Mã học sinh', noiDung: 'Nội dung gửi phụ huynh' }, ngay: ['ngay'], so: [] },
  theoDoi: { ten: 'Theo dõi đặc biệt', cot: { id: 'Mã', ngay: 'Ngày', hs: 'Mã học sinh', loai: 'Loại', noiDung: 'Nội dung', buoc: 'Bước', b1: 'Bước 1: Nhận diện', b2: 'Bước 2: Hỗ trợ', b3: 'Bước 3: Đánh giá lại', xong: 'Hoàn thành' }, ngay: ['ngay'], so: ['buoc'] },
  hocPhi: { ten: 'Học phí', cot: { id: 'Mã', hs: 'Mã học sinh', khoan: 'Khoản thu', soTien: 'Số tiền', daNop: 'Đã nộp', han: 'Hạn nộp', nhan: 'Phân nhãn', ghiChu: 'Ghi chú' }, ngay: ['han'], so: ['soTien', 'daNop'] },
  nhiemVu: { ten: 'Nhiệm vụ chung', cot: { id: 'Mã', ten: 'Tên việc', han: 'Hạn', vt: 'Vai trò phụ trách', xong: 'Mã học sinh đã xong', dong: 'Đã đóng' }, ngay: ['han'], so: [] },
  tkb: { ten: 'Thời khóa biểu', cot: { id: 'Mã', thu: 'Thứ', tiet: 'Tiết', mon: 'Môn', gv: 'Giáo viên' }, ngay: [], so: ['thu', 'tiet'] },
  lichKT: { ten: 'Lịch kiểm tra', cot: { id: 'Mã', ngay: 'Ngày', mon: 'Môn', noiDung: 'Nội dung' }, ngay: ['ngay'], so: [] },
  caiDat: { ten: 'Cài đặt', cot: { id: 'Khóa', giaTri: 'Giá trị' }, ngay: [], so: [] },
  heThong: { ten: 'Nhật ký hệ thống', cot: { id: 'Mã', luc: 'Thời gian', ai: 'Người thực hiện', viec: 'Thao tác', chiTiet: 'Chi tiết' }, ngay: [], so: [] }
};

var CHUC_VU = [['LT', 'Lớp trưởng'], ['TT1', 'Tổ trưởng tổ 1'], ['TT2', 'Tổ trưởng tổ 2'], ['TT3', 'Tổ trưởng tổ 3'], ['BT', 'Bí thư'], ['LPHT', 'Lớp phó Học tập'], ['LPLD', 'Lớp phó Lao động'], ['CD', 'Cờ đỏ']];

var CAI_DAT_MAC_DINH = {
  tenLop: '11A2', tenTruong: 'Trường TH, THCS và THPT Lê Thánh Tông', namHoc: '2026-2027', gvcn: 'Giáo viên chủ nhiệm', sdtGvcn: '',
  monHoc: 'Toán, Ngữ văn, Tiếng Anh, Lịch sử, Vật lí, Hóa học, Sinh học, Tin học, GDQP-AN',
  diemNen: '100', nguongTot: '90', nguongKha: '75', nguongDat: '60', hocThu7: 'Có', phCanNgaySinh: 'Có', anhBia: ''
};

// Mã CC-MUON, CC-PHEP, CC-KPHEP được dùng để tự tính điểm từ điểm danh: có thể sửa điểm, không đổi mã.
var TIEU_CHI_MAC_DINH = [
  ['CC-MUON', 'Chuyên cần', 'Đi học muộn', -2, '', '', 'clock'],
  ['CC-PHEP', 'Chuyên cần', 'Vắng có phép', 0, '', '', 'mail'],
  ['CC-KPHEP', 'Chuyên cần', 'Vắng không phép', -5, '', '', 'user-x'],
  ['CC-BOTIET', 'Chuyên cần', 'Bỏ tiết, trốn học', -15, 'Có', 'TT,LT,CD', 'door-open'],
  ['SDB-KEM', 'Sổ đầu bài', 'Bị ghi sổ đầu bài', -5, '', 'LPHT', 'book-x'],
  ['SDB-BAI', 'Sổ đầu bài', 'Không làm bài, soạn bài', -3, '', 'LPHT', 'notebook-pen'],
  ['SDB-PHATBIEU', 'Sổ đầu bài', 'Phát biểu xây dựng bài', 2, '', 'LPHT', 'hand'],
  ['SDB-DIEM', 'Sổ đầu bài', 'Đạt điểm 9, 10', 3, '', 'LPHT', 'star'],
  ['SDB-GIAN', 'Sổ đầu bài', 'Gian lận kiểm tra', -20, 'Có', 'LPHT', 'shield-alert'],
  ['TP-DONG', 'Trang phục', 'Sai đồng phục', -2, '', 'TT,LT,CD', 'shirt'],
  ['TP-THE', 'Trang phục', 'Thiếu thẻ, huy hiệu Đoàn', -1, '', 'TT,LT,CD', 'id-card'],
  ['GT-MU', 'An toàn giao thông', 'Không đội mũ bảo hiểm', -10, 'Có', 'TT,LT,CD', 'bike'],
  ['GT-XE', 'An toàn giao thông', 'Đi xe chưa đủ điều kiện', -10, 'Có', 'TT,LT,CD', 'traffic-cone'],
  ['UX-TRATTU', 'Ứng xử', 'Mất trật tự', -2, '', 'TT,LT,CD', 'volume-2'],
  ['UX-DT', 'Ứng xử', 'Dùng điện thoại sai quy định', -5, '', 'TT,LT,CD', 'smartphone'],
  ['UX-VOLE', 'Ứng xử', 'Vô lễ, gây gổ, đánh nhau', -30, 'Có', 'TT,LT,CD', 'triangle-alert'],
  ['UX-TOT', 'Ứng xử', 'Giúp bạn, việc làm tốt', 3, '', 'TT,LT,CD', 'heart-handshake'],
  ['VS-TRUC', 'Vệ sinh, tài sản', 'Không trực nhật', -3, '', 'LPLD', 'brush-cleaning'],
  ['VS-RAC', 'Vệ sinh, tài sản', 'Xả rác, để bẩn chỗ ngồi', -2, '', 'LPLD', 'trash-2'],
  ['VS-TAISAN', 'Vệ sinh, tài sản', 'Làm hỏng tài sản', -10, 'Có', 'LPLD', 'hammer'],
  ['VS-TOT', 'Vệ sinh, tài sản', 'Lao động tích cực', 3, '', 'LPLD', 'sprout'],
  ['PT-THAMGIA', 'Phong trào, Đoàn', 'Tham gia phong trào', 3, '', 'BT', 'flag'],
  ['PT-GIAI', 'Phong trào, Đoàn', 'Đạt giải phong trào', 5, '', 'BT', 'trophy'],
  ['PT-VANG', 'Phong trào, Đoàn', 'Vắng hoạt động Đoàn', -3, '', 'BT', 'calendar-x']
];

// ───────────── 2. CÀI ĐẶT BAN ĐẦU ─────────────
/** Chạy MỘT LẦN trong trình soạn thảo Apps Script. Chạy lại không làm mất dữ liệu. */
function caiDat() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(BANG).forEach(function (b) {
    var d = BANG[b], s = ss.getSheetByName(d.ten), tieuDe = giaTri_(d.cot);
    if (!s) {
      s = ss.insertSheet(d.ten);
      moRong_(s, 2, tieuDe.length);
      s.getRange(1, 1, s.getMaxRows(), tieuDe.length).setNumberFormat('@');
      s.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe]).setFontWeight('bold').setBackground('#DDF1EE');
      s.setFrozenRows(1);
    } else {
      var co = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getValues()[0].map(chuoi_);
      tieuDe.filter(function (t) { return co.indexOf(t) < 0; }).forEach(function (t) {
        var c = s.getLastColumn() + 1;
        moRong_(s, 1, c);
        s.getRange(1, c, s.getMaxRows(), 1).setNumberFormat('@');
        s.getRange(1, c).setValue(t);
      });
    }
  });
  if (!docBang_('caiDat').length) themDong_('caiDat', Object.keys(CAI_DAT_MAC_DINH).map(function (k) { return { id: k, giaTri: CAI_DAT_MAC_DINH[k] }; }));
  if (!docBang_('canBo').length) themDong_('canBo', CHUC_VU.map(function (c) { return { id: c[0], chucVu: c[1], hs: '' }; }));
  if (!docBang_('tieuChi').length) themDong_('tieuChi', TIEU_CHI_MAC_DINH.map(function (t) { return { id: t[0], nhom: t[1], ten: t[2], diem: t[3], nang: t[4], vaiTro: t[5], hinh: t[6] }; }));
  // Quảng Ninh 2026-2027: học kỳ I 7/9/2026 đến 9/1/2027, học kỳ II 11/1 đến 22/5/2027; tạm trừ 2 tuần Tết (1/2 đến 14/2).
  if (!docBang_('tuan').length) themDong_('tuan', taoTuan_('2026-09-07', 18, ['2027-02-01', '2027-02-08']));
  bimat_();
  var tt = thuocTinh_();
  if (!tt.getProperty('PIN_GV')) {
    var pin = pinNgauNhien_(6);
    datPin_('GV', pin);
    tt.setProperty('PIN_GV_TAM', '1');
    Logger.log('MÃ PIN TẠM CỦA GVCN: ' + pin + ' (đổi ngay ở lần đăng nhập đầu tiên)');
  } else Logger.log('Đã cài đặt từ trước. Quên PIN thì chạy hàm datLaiPinGVCN.');
  datLichSaoLuu_();
  Logger.log('Hoàn tất. Bước tiếp theo: Triển khai (Deploy) > Tùy chọn triển khai mới (New deployment) > Ứng dụng web (Web app).');
}

/** Chạy khi GVCN quên mã PIN. */
function datLaiPinGVCN() {
  var pin = pinNgauNhien_(6);
  datPin_('GV', pin);
  thuocTinh_().setProperty('PIN_GV_TAM', '1');
  CacheService.getScriptCache().removeAll(['s1|GV|la', 's2|GV|la', 's1|GV|quen', 's2|GV|quen']);
  Logger.log('MÃ PIN TẠM MỚI CỦA GVCN: ' + pin);
}

function datLichSaoLuu_() {
  var co = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'saoLuuHangTuan'; });
  if (!co) ScriptApp.newTrigger('saoLuuHangTuan').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).create();
}

/** Tự chạy 2 giờ sáng Chủ nhật: giữ 8 bản sao gần nhất trong thư mục riêng trên Drive. */
function saoLuuHangTuan() {
  var ss = SpreadsheetApp.getActive(), tt = thuocTinh_(), thuMuc, idTM = tt.getProperty('THU_MUC_SAO_LUU');
  try { thuMuc = idTM && DriveApp.getFolderById(idTM); if (thuMuc && thuMuc.isTrashed()) thuMuc = null; } catch (e) { thuMuc = null; }
  if (!thuMuc) { thuMuc = DriveApp.createFolder('Sao lưu quản lý lớp'); tt.setProperty('THU_MUC_SAO_LUU', thuMuc.getId()); }
  var ten = 'Sao lưu ' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH.mm');
  var moi = DriveApp.getFileById(ss.getId()).makeCopy(ten, thuMuc);
  var ds = JSON.parse(tt.getProperty('DS_SAO_LUU') || '[]');
  ds.push(moi.getId());
  while (ds.length > 8) { try { DriveApp.getFileById(ds[0]).setTrashed(true); } catch (e) {} ds.shift(); }
  tt.setProperty('DS_SAO_LUU', JSON.stringify(ds));
  return ten;
}

/** Sửa tay trong Trang tính thì ứng dụng cũng tự cập nhật. */
function onEdit(e) {
  var ten = e.range.getSheet().getName();
  Object.keys(BANG).forEach(function (b) { if (BANG[b].ten === ten) tangPhienBan_([b]); });
}

function taoTuan_(batDau, soTuanHK1, nghi) {
  var kq = [], d = batDau, n = 1;
  while (n <= 35) {
    if (nghi.indexOf(d) < 0) { kq.push({ id: n, tu: d, den: congNgay_(d, 6), hk: n <= soTuanHK1 ? 1 : 2, chot: '' }); n++; }
    d = congNgay_(d, 7);
  }
  return kq;
}

// ───────────── 3. CỔNG VÀO ─────────────
function doGet() { return traLoi_({ ok: true, duLieu: 'Máy chủ quản lý lớp đang hoạt động.' }); }

/** Giao diện gửi POST dạng text/plain nên trình duyệt không hỏi trước (không vướng CORS). */
function doPost(e) {
  try { return traLoi_(xuLy_(JSON.parse(e.postData.contents))); }
  catch (loi) {
    if (!loi.nguoiDung) console.error(loi && loi.stack || loi);
    return traLoi_({ ok: false, ma: loi.ma || 'LOI', loi: loi.nguoiDung ? loi.message : 'Máy chủ gặp lỗi. Vui lòng thử lại sau ít phút.' });
  }
}
function traLoi_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function loi_(chu, ma) { var e = new Error(chu); e.nguoiDung = true; e.ma = ma || 'LOI'; return e; }

function xuLy_(y) {
  var d = y.duLieu || {};
  if (y.hanhDong === 'thongTinChung') return { ok: true, duLieu: thongTinChung_() };
  if (y.hanhDong === 'dangNhap') return { ok: true, duLieu: voiKhoa_(function () { return dangNhap_(d); }) };
  var toi = docThe_(y.the);
  var ds = { GV: VIEC_GV, CB: VIEC_CB, PH: {} }[toi.vt];
  var kq = null;
  if (y.hanhDong !== 'dongBo') {
    if (!Object.prototype.hasOwnProperty.call(ds, y.hanhDong)) throw loi_('Tài khoản không có quyền thực hiện thao tác này.', 'QUYEN');
    kq = voiKhoa_(function () { return ds[y.hanhDong](d, toi); });
    if (kq && kq.the) toi = docThe_(kq.the);
  }
  return { ok: true, duLieu: kq, dongBo: dongBo_(toi, y.pb || {}) };
}

function voiKhoa_(f) {
  var k = LockService.getScriptLock();
  try { k.waitLock(20000); } catch (e) { throw loi_('Nhiều người đang ghi cùng lúc. Vui lòng thử lại.', 'BAN'); }
  try { var r = f(); SpreadsheetApp.flush(); return r; } finally { k.releaseLock(); }
}

// ───────────── 4. ĐĂNG NHẬP, THẺ, MÃ PIN ─────────────
function thongTinChung_() {
  var c = caiDat_(), hs = bangTheoId_('hocSinh');
  return {
    tenLop: c.tenLop, tenTruong: c.tenTruong, namHoc: c.namHoc, anhBia: c.anhBia, phCanNgaySinh: c.phCanNgaySinh !== 'Không',
    // Trước khi đăng nhập chỉ lộ chức vụ và TÊN GỌI, không có họ tên đầy đủ.
    canBo: docBang_('canBo').filter(function (r) { return r.hs && hs[r.hs]; }).map(function (r) {
      return { id: r.id, chucVu: r.chucVu, ten: hs[r.hs].hoTen.trim().split(/\s+/).pop(), anh: hs[r.hs].anh, nhanVat: nv_(hs[r.hs]) };
    })
  };
}

function dangNhap_(d) {
  var vt = d.vaiTro, ma, khoa;
  if (vt === 'GV') { ma = 'GV'; khoa = 'GV'; }
  else if (vt === 'CB') {
    ma = chuoi_(d.ma); khoa = ma;
    if (!CHUC_VU.some(function (c) { return c[0] === ma; })) throw loi_('Chưa chọn cán bộ lớp.');
  } else if (vt === 'PH') return dangNhapPH_(d);
  else throw loi_('Chưa chọn vai trò đăng nhập.');

  // Thiết bị từng đăng nhập đúng có ngăn đếm riêng, nên người lạ bấm sai nhiều lần không khóa được GVCN.
  var quen = d.thietBi && d.thietBi === ky_('tb|' + khoa + '|' + phienPin_(khoa));
  var ngan = khoa + '|' + (quen ? 'quen' : 'la');
  kiemTraKhoa_(ngan);
  if (!dungPin_(khoa, chuoi_(d.pin))) {
    ghiSai_(ngan);
    throw loi_('Mã PIN chưa đúng.', 'PIN');
  }
  xoaSai_(ngan);
  var the = { vt: vt, ma: ma, pv: phienPin_(khoa), het: Date.now() + (vt === 'GV' ? 12 : 24 * 7) * 3600000 };
  if (vt === 'CB') {
    var cb = bangTheoId_('canBo')[ma];
    if (!cb || !cb.hs) throw loi_('Chức vụ này chưa được phân công.');
    the.hs = cb.hs;
  }
  return { the: taoThe_(the), vaiTro: vt, thietBi: ky_('tb|' + khoa + '|' + phienPin_(khoa)), pinTam: vt === 'GV' && thuocTinh_().getProperty('PIN_GV_TAM') === '1' };
}

function dangNhapPH_(d) {
  var so = chuoi_(d.dinhDanh).replace(/\D/g, ''), canNS = caiDat_().phCanNgaySinh !== 'Không', dt = sdt_(so);
  if (so.length !== 4 && !/^0\d{9}$/.test(dt)) throw loi_('Nhập số điện thoại phụ huynh (10 số) hoặc 4 số cuối căn cước của học sinh.');
  if (canNS && !/^\d{4}-\d\d-\d\d$/.test(d.ngaySinh || '')) throw loi_('Chọn ngày sinh của học sinh.');
  kiemTraKhoa_('PH|' + (so.length === 4 ? so : dt));
  kiemTraKhoa_('PH|chung', 60, 200);
  var thay = hsDangHoc_().filter(function (h) {
    var khop = so.length === 4 ? h.canCuoc.replace(/\D/g, '').length === 12 && h.canCuoc.replace(/\D/g, '').slice(-4) === so
      : [h.sdtCha, h.sdtMe, h.sdtGH].some(function (s) { return s && sdt_(s) === dt; });
    return khop && (!canNS || h.ngaySinh === d.ngaySinh);
  });
  // Trùng 4 số cuối mà không có ngày sinh để phân biệt: không được mở nhầm phiếu của bạn khác.
  if (so.length === 4 && thay.length > 1) throw loi_('Có nhiều học sinh trùng 4 số này. Vui lòng dùng số điện thoại phụ huynh.');
  if (!thay.length) {
    ghiSai_('PH|' + (so.length === 4 ? so : dt)); ghiSai_('PH|chung');
    throw loi_('Thông tin chưa khớp với hồ sơ lớp. Kiểm tra lại hoặc liên hệ GVCN.', 'PIN');
  }
  return { the: taoThe_({ vt: 'PH', ma: 'PH', ds: thay.map(function (h) { return h.id; }), het: Date.now() + 4 * 3600000 }), vaiTro: 'PH' };
}

function kiemTraKhoa_(ngan, m1, m2) {
  var c = CacheService.getScriptCache();
  if (Number(c.get('s2|' + ngan) || 0) >= (m2 || 15)) throw loi_('Nhập sai quá nhiều lần. Tạm khóa 6 giờ.', 'KHOA');
  if (Number(c.get('s1|' + ngan) || 0) >= (m1 || 5)) throw loi_('Nhập sai quá nhiều lần. Thử lại sau 15 phút.', 'KHOA');
}
function ghiSai_(ngan) {
  var c = CacheService.getScriptCache();
  c.put('s1|' + ngan, String(Number(c.get('s1|' + ngan) || 0) + 1), 900);
  c.put('s2|' + ngan, String(Number(c.get('s2|' + ngan) || 0) + 1), 21600);
}
function xoaSai_(ngan) { CacheService.getScriptCache().removeAll(['s1|' + ngan, 's2|' + ngan]); }

function thuocTinh_() { return PropertiesService.getScriptProperties(); }
function bimat_() {
  var t = thuocTinh_(), b = t.getProperty('BI_MAT');
  if (!b) { b = Utilities.getUuid() + Utilities.getUuid(); t.setProperty('BI_MAT', b); }
  return b;
}
function ky_(chu) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(chu, bimat_())).replace(/=+$/, ''); }
function datPin_(khoa, pin) { var muoi = Utilities.getUuid(); thuocTinh_().setProperty('PIN_' + khoa, muoi + '|' + ky_(muoi + ':' + khoa + ':' + pin)); }
function dungPin_(khoa, pin) {
  var p = (thuocTinh_().getProperty('PIN_' + khoa) || '').split('|');
  return p.length === 2 && ky_(p[0] + ':' + khoa + ':' + pin) === p[1];
}
function phienPin_(khoa) { return (thuocTinh_().getProperty('PIN_' + khoa) || '').slice(0, 8); }
function pinNgauNhien_(n) {
  var so = parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % Math.pow(10, n), s = String(so);
  while (s.length < n) s = '0' + s;
  return /^(\d)\1+$/.test(s) || '0123456789'.indexOf(s) >= 0 ? pinNgauNhien_(n) : s;
}
function taoThe_(o) {
  var t = Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, '');
  return t + '.' + ky_('the|' + t);
}
function docThe_(the) {
  var het = function () { return loi_('Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.', 'HET_PHIEN'); };
  var p = String(the || '').split('.');
  if (p.length !== 2 || ky_('the|' + p[0]) !== p[1]) throw het();
  var s = p[0]; while (s.length % 4) s += '=';
  var o = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(s)).getDataAsString());
  if (o.het < Date.now()) throw het();
  if (o.vt !== 'PH' && o.pv !== phienPin_(o.ma)) throw het();
  if (o.vt === 'CB') {
    var cb = bangTheoId_('canBo')[o.ma];
    if (!cb || cb.hs !== o.hs) throw het();
    o.ten = (bangTheoId_('hocSinh')[o.hs] || {}).hoTen || o.ma;
  }
  if (o.vt === 'GV') o.ten = 'GVCN';
  return o;
}

// ───────────── 5. ĐỒNG BỘ THEO VAI TRÒ ─────────────
function phienBan_() { return JSON.parse(thuocTinh_().getProperty('PHIEN_BAN') || '{}'); }
function tangPhienBan_(ds) {
  var p = phienBan_(), t = Date.now();
  ds.forEach(function (b) { p[b] = Math.max(t, (p[b] || 0) + 1); });
  thuocTinh_().setProperty('PHIEN_BAN', JSON.stringify(p));
}
function dongBo_(toi, cu) {
  var p = phienBan_(), homNay = homNay_();
  if (toi.vt === 'GV') {
    var kq = { bang: {}, pb: {}, homNay: homNay };
    Object.keys(BANG).forEach(function (b) {
      var moi = p[b] || 1;
      kq.pb[b] = moi;
      if (cu[b] !== moi) kq.bang[b] = b === 'heThong' ? docBang_(b).slice(-200) : docBang_(b);
    });
    return kq;
  }
  var tong = homNay + '|' + Object.keys(BANG).map(function (b) { return b === 'heThong' ? '' : p[b] || 1; }).join('.');
  if (cu.tong === tong) return { pb: cu, homNay: homNay };
  return { pb: { tong: tong }, homNay: homNay, xem: toi.vt === 'CB' ? xemCanBo_(toi) : xemPhuHuynh_(toi) };
}

function hsDuocCham_(toi) {
  var cb = docBang_('canBo'), toTruong = cb.filter(function (r) { return /^TT/.test(r.id) && r.hs; }).map(function (r) { return r.hs; });
  return hsDangHoc_().filter(function (h) {
    if (h.id === toi.hs) return false;
    if (/^TT/.test(toi.ma)) return h.to === toi.ma.slice(2);
    if (toi.ma === 'LT') return toTruong.indexOf(h.id) >= 0;
    return true;
  });
}
function duocDiemDanh_(toi) { return toi.ma === 'LT' || /^TT/.test(toi.ma); }
function tieuChiCua_(toi) {
  var v = /^TT/.test(toi.ma) ? 'TT' : toi.ma;
  return docBang_('tieuChi').filter(function (t) { return !t.an && t.vaiTro.split(/\s*,\s*/).indexOf(v) >= 0; });
}

/** Cán bộ lớp: KHÔNG có điểm học tập, hồ sơ, học phí, theo dõi, lượt chấm của người khác. */
function xemCanBo_(toi) {
  var homNay = homNay_(), tu = congNgay_(homNay, -6), hs = hsDuocCham_(toi), c = caiDat_();
  var trong = {}; hs.forEach(function (h) { trong[h.id] = 1; });
  var bc = docBang_('baoCao').filter(function (b) { return b.ngay >= tu; }), ten = {};
  hsDangHoc_().forEach(function (h) { ten[h.id] = { id: h.id, hoTen: h.hoTen, to: h.to, nhanVat: nv_(h) }; });
  return {
    toi: { ma: toi.ma, hoTen: toi.ten, chucVu: (bangTheoId_('canBo')[toi.ma] || {}).chucVu, diemDanh: duocDiemDanh_(toi), nhanVat: (ten[toi.hs] || {}).nhanVat },
    lop: { tenLop: c.tenLop, tenTruong: c.tenTruong, hocThu7: c.hocThu7 },
    tuan: docBang_('tuan').filter(function (t) { return t.den >= tu && t.tu <= homNay; }),
    hocSinh: hs.map(function (h) { return ten[h.id]; }),
    tieuChi: tieuChiCua_(toi).map(function (t) { return { id: t.id, nhom: t.nhom, ten: t.ten, diem: t.diem, nang: t.nang, hinh: t.hinh }; }),
    diemDanh: duocDiemDanh_(toi) ? docBang_('diemDanh').filter(function (d) { return d.ngay >= tu && trong[d.hs]; }).map(function (d) { return { ngay: d.ngay, hs: d.hs, tt: d.tt }; }) : [],
    nhatKy: docBang_('nhatKy').filter(function (n) { return n.ngay >= tu && n.vt === toi.ma && trong[n.hs]; }),
    baoCao: bc.filter(function (b) { return b.vt === toi.ma; }),
    tienDo: toi.ma === 'LT' ? docBang_('canBo').filter(function (r) { return r.hs && r.id !== 'LT'; }).map(function (r) {
      return { chucVu: r.chucVu, ten: (ten[r.hs] || {}).hoTen || '', nop: bc.filter(function (b) { return b.vt === r.id; }).map(function (b) { return { ngay: b.ngay, luc: b.luc }; }) };
    }) : null,
    nhiemVu: docBang_('nhiemVu').filter(function (n) { return n.vt === toi.ma && !n.dong; }).map(function (n) {
      return { id: n.id, ten: n.ten, han: n.han, xong: n.xong, ds: hsDangHoc_().map(function (h) { return ten[h.id]; }) };
    }),
    trucNhat: toi.ma === 'LPLD' ? [0, 1].map(function (i) { var g = congNgay_(homNay, i); return { ngay: g, ds: trucNhat_(g).map(function (id) { return ten[id].hoTen; }) }; }) : null
  };
}

/** Phụ huynh: chỉ dữ liệu của con mình; không gồm căn cước, sức khỏe, học phí, theo dõi, ghi chú nội bộ. */
function xemPhuHuynh_(toi) {
  var c = caiDat_(), homNay = homNay_(), tc = bangTheoId_('tieuChi'), hs = bangTheoId_('hocSinh');
  var ngayHoc = ngayCoSo_();
  return {
    lop: { tenLop: c.tenLop, tenTruong: c.tenTruong, namHoc: c.namHoc, gvcn: c.gvcn, sdtGvcn: c.sdtGvcn, monHoc: c.monHoc, diemNen: c.diemNen, nguongTot: c.nguongTot, nguongKha: c.nguongKha, nguongDat: c.nguongDat },
    tuan: docBang_('tuan').map(function (t) { return { id: t.id, tu: t.tu, den: t.den, hk: t.hk }; }),
    tkb: docBang_('tkb').map(function (t) { return { thu: t.thu, tiet: t.tiet, mon: t.mon, gv: t.gv }; }),
    lichKT: docBang_('lichKT').filter(function (k) { return k.ngay >= homNay; }),
    ngayHoc: ngayHoc,
    diemCC: ['CC-MUON', 'CC-PHEP', 'CC-KPHEP'].map(function (k) { return tc[k] ? tc[k].diem : 0; }),
    con: toi.ds.filter(function (id) { return hs[id] && hs[id].trangThai !== 'Đã chuyển đi'; }).map(function (id) {
      var cua = function (r) { return r.hs === id; }, h = hs[id];
      return {
        hs: { id: id, hoTen: h.hoTen, ngaySinh: h.ngaySinh, gioiTinh: h.gioiTinh, to: h.to, nhanVat: nv_(h) },
        diemDanh: docBang_('diemDanh').filter(cua).map(function (r) { return { ngay: r.ngay, tt: r.tt, hs: id }; }),
        nhatKy: docBang_('nhatKy').filter(function (r) { return r.hs === id && r.tt !== 'huy'; }).map(function (r) { return { hs: id, ngay: r.ngay, diem: r.diem, nang: r.nang, noiDung: (tc[r.tc] || { ten: 'Điều chỉnh' }).ten }; }),
        diem: docBang_('diem').filter(cua).map(function (r) { return { hs: id, mon: r.mon, gk1: r.gk1, ck1: r.ck1, gk2: r.gk2, ck2: r.ck2 }; }),
        huyHieu: docBang_('huyHieu').filter(cua).map(function (r) { return { ngay: r.ngay, loai: r.loai, lyDo: r.lyDo }; }),
        nhanXet: docBang_('nhanXet').filter(cua).map(function (r) { return { ngay: r.ngay, noiDung: r.noiDung }; }),
        trucNhat: lichTrucCua_(id, homNay)
      };
    })
  };
}
function ngayCoSo_() {
  var s = {};
  docBang_('diemDanh').forEach(function (r) { s[r.ngay] = 1; });
  docBang_('baoCao').forEach(function (r) { s[r.ngay] = 1; });
  docBang_('nhatKy').forEach(function (r) { if (r.tt !== 'huy') s[r.ngay] = 1; });
  return Object.keys(s).sort();
}

/** Trực nhật tự xoay vòng: mỗi tuần một tổ, chia đều thành viên cho các ngày học trong tuần. */
function trucNhat_(ngay) {
  var t = tuanCua_(ngay), thu = thu_(ngay), soNgay = caiDat_().hocThu7 === 'Không' ? 5 : 6;
  if (!t || thu < 1 || thu > soNgay) return [];
  var to = String((t.id - 1) % 3 + 1);
  return hsDangHoc_().filter(function (h) { return h.to === to; }).filter(function (h, i) { return i % soNgay === thu - 1; }).map(function (h) { return h.id; });
}
function lichTrucCua_(id, tu) {
  var kq = [];
  for (var i = 0; i < 45 && kq.length < 2; i++) { var g = congNgay_(tu, i); if (trucNhat_(g).indexOf(id) >= 0) kq.push(g); }
  return kq;
}

// ───────────── 6. THAO TÁC CỦA CÁN BỘ LỚP ─────────────
var VIEC_CB = {
  ghiNgay: function (d, toi) { return ghiNgay_(d.ds, toi); },
  chotNgay: function (d, toi) {
    kiemTraNgayCB_(d.ngay, toi);
    themDong_('baoCao', [{ id: d.ngay + '-' + toi.ma, ngay: d.ngay, vt: toi.ma, boi: toi.ten, nhanXet: cat_(d.nhanXet, 1000), luc: bayGio_() }]);
  },
  tickNhiemVu: function (d, toi) {
    var n = bangTheoId_('nhiemVu')[d.id];
    if (!n || n.vt !== toi.ma || n.dong) throw loi_('Việc này không thuộc phần bạn phụ trách.', 'QUYEN');
    tick_(n, d.hs, d.xong);
  },
  doiPin: function (d, toi) { return doiPin_(toi, d, /^\d{4}$/, 'Mã PIN mới gồm đúng 4 chữ số.'); }
};

function kiemTraNgayCB_(ngay, toi) {
  var homNay = homNay_(), t = tuanCua_(ngay || '');
  if (!/^\d{4}-\d\d-\d\d$/.test(ngay || '') || ngay > homNay || ngay < congNgay_(homNay, -6)) throw loi_('Chỉ ghi được trong 7 ngày gần nhất.', 'NGAY');
  if (!t) throw loi_('Ngày này không thuộc tuần học nào.', 'NGAY');
  if (t.chot) throw loi_('Tuần ' + t.id + ' đã được GVCN chốt sổ, không thể sửa.', 'CHOT');
  if (docBang_('baoCao').some(function (b) { return b.ngay === ngay && b.vt === toi.ma; })) throw loi_('Bạn đã chốt báo cáo ngày này. Cần sửa thì nhờ GVCN mở lại.', 'CHOT');
}

/** Nhận một lô thao tác. Mỗi thao tác có mã riêng nên gửi lại khi mất mạng không bị ghi trùng. */
function ghiNgay_(ds, toi) {
  if (!Array.isArray(ds) || ds.length > 200) throw loi_('Dữ liệu gửi lên không hợp lệ.');
  var laGV = toi.vt === 'GV', hs = Object.create(null), tc = Object.create(null), nk = bangTheoId_('nhatKy'), dd = bangTheoId_('diemDanh'), ngayOk = Object.create(null), moiDD = [], moiNK = [], kq = [];
  (laGV ? hsDangHoc_() : hsDuocCham_(toi)).forEach(function (h) { hs[h.id] = 1; });
  (laGV ? docBang_('tieuChi') : tieuChiCua_(toi)).forEach(function (t) { tc[t.id] = t; });
  var kiemTraNgay = function (g) {
    if (laGV) { if (!/^\d{4}-\d\d-\d\d$/.test(g || '')) throw loi_('Ngày không hợp lệ.'); return; }
    if (ngayOk[g] === undefined) { try { kiemTraNgayCB_(g, toi); ngayOk[g] = null; } catch (e) { if (!e.nguoiDung) throw e; ngayOk[g] = e; } }
    if (ngayOk[g]) throw ngayOk[g];
  };
  ds.forEach(function (o) {
    try {
      if (!/^[\w-]{6,60}$/.test(o.id || '')) throw loi_('Thiếu mã thao tác.');
      if (o.loai === 'dd') {
        if (!dd[o.id]) {
          kiemTraNgay(o.ngay);
          if (!laGV && !duocDiemDanh_(toi)) throw loi_('Bạn không phụ trách điểm danh.', 'QUYEN');
          if (!hs[o.hs]) throw loi_('Học sinh này không thuộc phần bạn phụ trách.', 'QUYEN');
          if (['C', 'M', 'P', 'K'].indexOf(o.tt) < 0) throw loi_('Trạng thái điểm danh không hợp lệ.');
          var r = { id: o.id, ngay: o.ngay, hs: o.hs, tt: o.tt, boi: toi.ten, luc: bayGio_() };
          moiDD.push(r); dd[o.id] = r;
        }
      } else if (o.loai === 'cham') {
        if (!nk[o.id]) {
          kiemTraNgay(o.ngay);
          if (!hs[o.hs]) throw loi_('Học sinh này không thuộc phần bạn phụ trách.', 'QUYEN');
          var t = tc[o.tc];
          if (!t || /^CC-(MUON|PHEP|KPHEP)$/.test(o.tc)) throw loi_('Tiêu chí này không thuộc phần bạn phụ trách.', 'QUYEN');
          var n = { id: o.id, ngay: o.ngay, hs: o.hs, tc: t.id, diem: t.diem, nang: t.nang, ghiChu: cat_(o.ghiChu, 300), vt: toi.ma, boi: toi.ten, luc: bayGio_(), tt: laGV ? 'duyet' : 'moi' };
          moiNK.push(n); nk[o.id] = n;
        }
      } else if (o.loai === 'huy') {
        var x = nk[o.ma];
        if (!x) throw loi_('Không tìm thấy lượt chấm.');
        if (!laGV && x.vt !== toi.ma) throw loi_('Chỉ hoàn tác được lượt do bạn chấm.', 'QUYEN');
        if (!laGV && x.tt !== 'moi' && x.tt !== 'huy') throw loi_('GVCN đã duyệt lượt này.', 'CHOT');
        kiemTraNgay(x.ngay);
        if (x.tt !== 'huy') {
          x.tt = 'huy'; x.suaBoi = toi.ten; x.suaLuc = bayGio_();
          if (moiNK.indexOf(x) < 0) suaDong_('nhatKy', x.id, { tt: 'huy', suaBoi: x.suaBoi, suaLuc: x.suaLuc });
        }
      } else throw loi_('Thao tác không hợp lệ.');
      kq.push({ id: o.id, ok: true });
    } catch (e) {
      if (!e.nguoiDung) throw e;
      kq.push({ id: o.id, ok: false, loi: e.message });
    }
  });
  if (moiDD.length) themDong_('diemDanh', moiDD);
  if (moiNK.length) themDong_('nhatKy', moiNK);
  return kq;
}

function tick_(n, hs, xong) {
  var ds = n.xong ? n.xong.split(/\s*,\s*/) : [];
  (Array.isArray(hs) ? hs : [hs]).forEach(function (h) {
    if (!bangTheoId_('hocSinh')[h]) throw loi_('Không tìm thấy học sinh.');
    var i = ds.indexOf(h);
    if (xong && i < 0) ds.push(h);
    if (!xong && i >= 0) ds.splice(i, 1);
  });
  suaDong_('nhiemVu', n.id, { xong: ds.join(',') });
}
function doiPin_(toi, d, mau, chu) {
  kiemTraKhoa_(toi.ma + '|quen');
  if (!dungPin_(toi.ma, chuoi_(d.cu))) { ghiSai_(toi.ma + '|quen'); throw loi_('Mã PIN hiện tại chưa đúng.', 'PIN'); }
  if (!mau.test(chuoi_(d.moi))) throw loi_(chu);
  if (/^(\d)\1+$/.test(d.moi) || '01234567890'.indexOf(d.moi) >= 0) throw loi_('Mã PIN này quá dễ đoán. Hãy chọn mã khác.');
  datPin_(toi.ma, chuoi_(d.moi));
  if (toi.ma === 'GV') thuocTinh_().deleteProperty('PIN_GV_TAM');
  ghiNhan_(toi, 'Đổi mã PIN', toi.ma);
  var the = { vt: toi.vt, ma: toi.ma, pv: phienPin_(toi.ma), het: toi.het };
  if (toi.hs) the.hs = toi.hs;
  return { the: taoThe_(the), thietBi: ky_('tb|' + toi.ma + '|' + phienPin_(toi.ma)) };
}

// ───────────── 7. THAO TÁC CỦA GVCN ─────────────
// Các bảng GVCN sửa trực tiếp được; nhật ký điểm, điểm danh, cán bộ có đường ghi riêng bên dưới.
var BANG_GV_SUA = ['hocSinh', 'tieuChi', 'diem', 'huyHieu', 'nhanXet', 'theoDoi', 'hocPhi', 'nhiemVu', 'tkb', 'lichKT', 'tuan', 'caiDat'];
var VIEC_GV = {
  ghiNgay: function (d, toi) { return ghiNgay_(d.ds, toi); },
  luu: function (d, toi) {
    if (BANG_GV_SUA.indexOf(d.bang) < 0) throw loi_('Không sửa được bảng này.', 'QUYEN');
    if (!Array.isArray(d.ds) || !d.ds.length || d.ds.length > 2000) throw loi_('Dữ liệu gửi lên không hợp lệ.');
    luuNhieu_(d.bang, d.ds);
    if (['hocSinh', 'caiDat', 'tieuChi', 'diem', 'tuan'].indexOf(d.bang) >= 0) ghiNhan_(toi, 'Cập nhật ' + BANG[d.bang].ten, d.ds.length + ' dòng: ' + d.ds.slice(0, 5).map(function (r) { return r.id; }).join(', '));
  },
  xoa: function (d, toi) {
    if (BANG_GV_SUA.indexOf(d.bang) < 0 || d.bang === 'caiDat' || d.bang === 'tuan') throw loi_('Không xóa được ở bảng này.', 'QUYEN');
    if (d.bang === 'tieuChi' && /^CC-(MUON|PHEP|KPHEP)$/.test(d.id)) throw loi_('Tiêu chí điểm danh là mặc định, chỉ sửa được điểm.');
    if (d.bang === 'hocSinh' && docBang_('canBo').some(function (c) { return c.hs === d.id; })) throw loi_('Học sinh này đang giữ chức vụ. Đổi cán bộ trước khi xóa.');
    xoaDong_(d.bang, d.id);
    ghiNhan_(toi, 'Xóa ở ' + BANG[d.bang].ten, d.id);
  },
  duyet: function (d, toi) {
    var nk = bangTheoId_('nhatKy'), ds = d.ds.filter(function (id) { return nk[id] && nk[id].tt === 'moi'; });
    luuNhieu_('nhatKy', ds.map(function (id) { return { id: id, tt: 'duyet', suaBoi: toi.ten, suaLuc: bayGio_() }; }));
  },
  suaDiem: function (d, toi) {
    var n = bangTheoId_('nhatKy')[d.id], diem = Number(d.diem);
    if (!n) throw loi_('Không tìm thấy lượt chấm.');
    if (!isFinite(diem) || Math.abs(diem) > 100) throw loi_('Điểm phải là số từ -100 đến 100.');
    suaDong_('nhatKy', d.id, { diem: diem, tt: 'duyet', suaBoi: toi.ten, suaLuc: bayGio_() });
    ghiNhan_(toi, 'Sửa điểm nề nếp', d.id + ': ' + n.diem + ' thành ' + diem);
  },
  chotTuan: function (d, toi) {
    if (!bangTheoId_('tuan')[d.id]) throw loi_('Không tìm thấy tuần học.');
    suaDong_('tuan', d.id, { chot: d.chot ? 'Có' : '', chotLuc: d.chot ? bayGio_() : '' });
    ghiNhan_(toi, d.chot ? 'Chốt sổ tuần' : 'Mở lại sổ tuần', 'Tuần ' + d.id);
  },
  moBaoCao: function (d, toi) { xoaDong_('baoCao', d.id); ghiNhan_(toi, 'Mở lại báo cáo ngày', d.id); },
  tickNhiemVu: function (d) {
    var n = bangTheoId_('nhiemVu')[d.id];
    if (!n) throw loi_('Không tìm thấy việc này.');
    tick_(n, d.hs, d.xong);
  },
  phanCong: function (d, toi) {
    var cb = bangTheoId_('canBo'), hs = bangTheoId_('hocSinh');
    if (!cb[d.id]) throw loi_('Không tìm thấy chức vụ.');
    if (d.hs && !hs[d.hs]) throw loi_('Không tìm thấy học sinh.');
    if (d.hs && docBang_('canBo').some(function (c) { return c.hs === d.hs && c.id !== d.id; })) throw loi_('Học sinh này đang giữ chức vụ khác.');
    if (d.hs && /^TT/.test(d.id) && hs[d.hs].to !== d.id.slice(2)) throw loi_('Tổ trưởng phải là thành viên của tổ ' + d.id.slice(2) + '.');
    if (cb[d.id].hs === (d.hs || '')) return;
    suaDong_('canBo', d.id, { hs: d.hs || '' });
    thuocTinh_().deleteProperty('PIN_' + d.id); // đổi người thì mã PIN cũ hết hiệu lực
    ghiNhan_(toi, 'Phân công cán bộ', d.id + ': ' + (d.hs || 'để trống'));
  },
  /** Nhập danh sách từ Excel: học sinh, chức vụ, ghi chú theo dõi và học phí ban đầu trong một lần ghi. Không xóa học sinh nào. */
  nhapDS: function (d, toi) {
    var ds = d.hocSinh, cu = bangTheoId_('hocSinh'), to = {}, dung = {};
    if (!Array.isArray(ds) || !ds.length || ds.length > 200) throw loi_('Danh sách nhập không hợp lệ.');
    ds.forEach(function (h) {
      if (!chuoi_(h.hoTen) && !cu[h.id]) throw loi_('Có dòng thiếu họ và tên.');
      if (dung[h.id]) throw loi_('Mã ' + h.id + ' bị trùng trong tệp.');
      dung[h.id] = 1; to[h.id] = h.to !== undefined ? h.to : (cu[h.id] || {}).to;
    });
    var cb = bangTheoId_('canBo'), phan = d.canBo || [], giu = {};
    phan.forEach(function (c) {
      if (!cb[c.id] || (!dung[c.hs] && !cu[c.hs])) throw loi_('Chức vụ trong tệp không hợp lệ.');
      if (giu[c.hs]) throw loi_('Một học sinh đang được giao hai chức vụ.');
      if (/^TT/.test(c.id) && to[c.hs] !== c.id.slice(2)) throw loi_('Tổ trưởng phải là thành viên của tổ ' + c.id.slice(2) + '.');
      giu[c.hs] = 1;
    });
    luuNhieu_('hocSinh', ds);
    var doi = phan.filter(function (c) { return cb[c.id].hs !== c.hs; }), moi = {};
    phan.forEach(function (c) { moi[c.id] = 1; });
    // Người đang giữ chức khác mà tệp giao chức mới thì chức cũ để trống.
    docBang_('canBo').forEach(function (c) { if (c.hs && giu[c.hs] && !moi[c.id]) doi.push({ id: c.id, hs: '' }); });
    if (doi.length) { luuNhieu_('canBo', doi.map(function (c) { return { id: c.id, hs: c.hs }; })); doi.forEach(function (c) { thuocTinh_().deleteProperty('PIN_' + c.id); }); }
    ['theoDoi', 'hocPhi'].forEach(function (b) { var co = bangTheoId_(b); themDong_(b, (d[b] || []).filter(function (r) { return r.id && !co[r.id] && dung[r.hs]; })); });
    if (d.gvcn && caiDat_().gvcn === CAI_DAT_MAC_DINH.gvcn) luuNhieu_('caiDat', [{ id: 'gvcn', giaTri: cat_(d.gvcn, 80) }]);
    ghiNhan_(toi, 'Nhập danh sách từ Excel', ds.length + ' học sinh');
  },
  capPin: function (d, toi) {
    var c = bangTheoId_('canBo')[d.id];
    if (!c || !c.hs) throw loi_('Chức vụ này chưa có người phụ trách.');
    var pin = pinNgauNhien_(4);
    datPin_(d.id, pin);
    CacheService.getScriptCache().removeAll(['s1|' + d.id + '|la', 's2|' + d.id + '|la', 's1|' + d.id + '|quen', 's2|' + d.id + '|quen']);
    ghiNhan_(toi, 'Cấp mã PIN', c.chucVu);
    return { pin: pin };
  },
  doiPin: function (d, toi) { return doiPin_(toi, d, /^\d{6,12}$/, 'Mã PIN của GVCN gồm 6 đến 12 chữ số.'); },
  saoLuu: function (d, toi) { var ten = saoLuuHangTuan(); ghiNhan_(toi, 'Sao lưu lên Drive', ten); return { ten: ten }; },
  khoiPhuc: function (d, toi) {
    var ds = d.bang || {}, ten = Object.keys(ds).filter(function (b) { return BANG[b] && b !== 'heThong'; });
    if (ten.indexOf('hocSinh') < 0 || !Array.isArray(ds.hocSinh) || !ds.hocSinh.length || ten.some(function (b) { return !Array.isArray(ds[b]); })) throw loi_('Tệp sao lưu không đúng định dạng.');
    saoLuuHangTuan(); // luôn giữ một bản hiện tại trước khi ghi đè
    ten.forEach(function (b) { ghiDe_(b, ds[b]); });
    ghiNhan_(toi, 'Khôi phục từ tệp sao lưu', ten.length + ' bảng');
  }
};
function ghiNhan_(toi, viec, chiTiet) { themDong_('heThong', [{ id: Utilities.getUuid().slice(0, 12), luc: bayGio_(), ai: toi.ten || toi.ma, viec: viec, chiTiet: chiTiet || '' }]); }

// ───────────── 8. ĐỌC, GHI TRANG TÍNH ─────────────
var BO_NHO = {}; // chỉ sống trong một lần gọi; được xóa mỗi khi ghi
function trang_(b) {
  var s = SpreadsheetApp.getActive().getSheetByName(BANG[b].ten);
  if (!s) throw loi_('Chưa có trang "' + BANG[b].ten + '". Hãy chạy hàm caiDat trong Apps Script.');
  return s;
}
function viTriCot_(b, dau) {
  var v = {}, cot = BANG[b].cot;
  Object.keys(cot).forEach(function (k) { v[k] = dau.indexOf(cot[k]); });
  if (v.id < 0) throw loi_('Trang "' + BANG[b].ten + '" thiếu cột "' + cot.id + '".');
  return v;
}
function docBang_(b) {
  if (BO_NHO[b]) return BO_NHO[b];
  var gt = trang_(b).getDataRange().getValues(), dau = gt[0].map(chuoi_), vt = viTriCot_(b, dau), kq = [], thieu = [];
  for (var i = 1; i < gt.length; i++) {
    var r = {}, co = false;
    Object.keys(vt).forEach(function (k) {
      r[k] = docO_(b, k, vt[k] < 0 ? '' : gt[i][vt[k]]);
      if (r[k] !== '') co = true;
    });
    if (!co) continue;
    if (r.id === '') { if (b === 'hocSinh' && !r.hoTen) continue; thieu.push([i + 1, r]); }
    kq.push(r);
  }
  // Dán danh sách từ Excel vào Trang tính mà bỏ trống cột Mã: máy chủ tự điền.
  if (thieu.length) {
    var s = trang_(b), lon = kq.reduce(function (m, r) { return Math.max(m, Number((/^HS(\d+)$/.exec(r.id) || [])[1] || 0)); }, 0);
    thieu.forEach(function (x) { x[1].id = b === 'hocSinh' ? 'HS' + ('0' + (++lon)).slice(-Math.max(2, String(lon).length)) : Utilities.getUuid().slice(0, 12); s.getRange(x[0], vt.id + 1).setValue(x[1].id); });
  }
  return (BO_NHO[b] = kq);
}
function docO_(b, k, v) {
  if (BANG[b].ngay.indexOf(k) >= 0) return ngayISO_(v);
  if (BANG[b].so.indexOf(k) >= 0) {
    if (v === '' || v === null) return '';
    var n = Number(String(v).replace(',', '.'));
    return isFinite(n) ? n : '';
  }
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
  v = chuoi_(v);
  // Ô kiểu số làm rơi số 0 ở đầu: bù lại cho số điện thoại và căn cước.
  if (b === 'hocSinh' && /^sdt/.test(k) && /^\d{9}$/.test(v)) return '0' + v;
  if (b === 'hocSinh' && k === 'canCuoc' && /^\d{9,11}$/.test(v)) return ('000' + v).slice(-12);
  if (b === 'hocSinh' && k === 'to') return v.replace(/\D/g, '');
  return v;
}
/** Chặn chèn công thức: chữ bắt đầu bằng = + - @ luôn được ghi thành văn bản. */
function ghiO_(v) { v = v === null || v === undefined ? '' : v; if (typeof v === 'number') return String(v); v = String(v).slice(0, 49000); return /^[=+\-@']/.test(v) ? "'" + v : v; }
function dongGhi_(b, dau, o, cu) {
  var nguoc = {}, cot = BANG[b].cot;
  Object.keys(cot).forEach(function (k) { nguoc[cot[k]] = k; });
  return dau.map(function (t, i) { var k = nguoc[t]; return k && o[k] !== undefined ? ghiO_(o[k]) : cu ? ghiO_(cu[i]  instanceof Date ? docO_(b, k, cu[i]) : cu[i]) : ''; });
}
/** Trang mới chỉ có 1000 hàng, 26 cột: nới thêm trước khi ghi để nhật ký cả năm không bị tràn. */
function moRong_(s, hang, cot) {
  if (hang > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), hang - s.getMaxRows() + 200);
  if (cot > s.getMaxColumns()) s.insertColumnsAfter(s.getMaxColumns(), cot - s.getMaxColumns());
}
function tieuDe_(s) { return s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(chuoi_); }
function xong_(b) { delete BO_NHO[b]; tangPhienBan_([b]); }
function themDong_(b, ds) {
  if (!ds.length) return;
  var s = trang_(b), dau = tieuDe_(s), dong = ds.map(function (o) { return dongGhi_(b, dau, o); });
  moRong_(s, s.getLastRow() + dong.length, dau.length);
  s.getRange(s.getLastRow() + 1, 1, dong.length, dau.length).setNumberFormat('@').setValues(dong);
  xong_(b);
}
function suaDong_(b, id, o) { luuNhieu_(b, [tron_({ id: id }, o)], true); }
function tron_(a, b) { var r = {}; [a, b].forEach(function (x) { Object.keys(x).forEach(function (k) { r[k] = x[k]; }); }); return r; }
function luuNhieu_(b, ds, phaiCo) {
  if (!ds.length) return;
  docBang_(b); // bảo đảm mọi dòng đã có mã
  var s = trang_(b), gt = s.getDataRange().getValues(), dau = gt[0].map(chuoi_), vt = viTriCot_(b, dau), dong = {}, moi = [];
  for (var i = 1; i < gt.length; i++) dong[chuoi_(gt[i][vt.id])] = i;
  var sua = [];
  ds.forEach(function (o) {
    var id = chuoi_(o.id);
    if (!/^[\p{L}\w .,-]{1,80}$/u.test(id)) throw loi_('Mã dòng không hợp lệ.');
    (BANG[b].ngay).forEach(function (k) { if (o[k] !== undefined) o[k] = ngayISO_(o[k]); });
    var i = dong[id];
    if (i === undefined) { if (phaiCo) throw loi_('Dữ liệu đã thay đổi. Vui lòng tải lại.'); moi.push(o); }
    else { gt[i] = dongGhi_(b, dau, o, gt[i]); if (sua.indexOf(i) < 0) sua.push(i); }
  });
  if (sua.length > 20) s.getRange(2, 1, gt.length - 1, dau.length).setNumberFormat('@').setValues(gt.slice(1).map(function (r, j) { return sua.indexOf(j + 1) >= 0 ? r : dongGhi_(b, dau, {}, r); }));
  else sua.forEach(function (i) { s.getRange(i + 1, 1, 1, dau.length).setNumberFormat('@').setValues([gt[i]]); });
  if (moi.length) themDong_(b, moi);
  xong_(b);
}
function xoaDong_(b, id) {
  var s = trang_(b), gt = s.getDataRange().getValues(), c = viTriCot_(b, gt[0].map(chuoi_)).id;
  for (var i = gt.length - 1; i > 0; i--) if (chuoi_(gt[i][c]) === chuoi_(id)) s.deleteRow(i + 1);
  xong_(b);
}
function ghiDe_(b, ds) {
  var s = trang_(b), n = s.getLastRow();
  if (n > 1) s.getRange(2, 1, n - 1, s.getLastColumn()).clearContent();
  xong_(b);
  themDong_(b, ds);
}

// ───────────── 9. TIỆN ÍCH ─────────────
function giaTri_(o) { return Object.keys(o).map(function (k) { return o[k]; }); }
function chuoi_(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function cat_(v, n) { return chuoi_(v).slice(0, n); }
function sdt_(v) { v = chuoi_(v).replace(/\D/g, ''); return v.indexOf('84') === 0 && v.length === 11 ? '0' + v.slice(2) : v; }
function bangTheoId_(b) { var m = Object.create(null); docBang_(b).forEach(function (r) { m[r.id] = r; }); return m; }
function caiDat_() { var c = {}; Object.keys(CAI_DAT_MAC_DINH).forEach(function (k) { c[k] = CAI_DAT_MAC_DINH[k]; }); docBang_('caiDat').forEach(function (r) { c[r.id] = r.giaTri; }); return c; }
/** Nhân vật 3D: 1 đến 30 là nam, 31 đến 50 là nữ. Chưa chọn thì lấy cố định theo mã. */
function nv_(h) {
  var n = Number(h.nhanVat), nu = h.gioiTinh === 'Nữ', t = 7;
  if (n >= 1 && n <= 50) return n;
  String(h.id).split('').forEach(function (c) { t = (t * 31 + c.charCodeAt(0)) % 100003; });
  return nu ? 31 + t % 20 : 1 + t % 30;
}
function hsDangHoc_() { return docBang_('hocSinh').filter(function (h) { return h.trangThai !== 'Đã chuyển đi'; }); }
function tuanCua_(ngay) { return docBang_('tuan').filter(function (t) { return t.tu && t.tu <= ngay && ngay <= t.den; })[0] || null; }
function homNay_() { return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'); }
function bayGio_() { return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss'); }
function congNgay_(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function thu_(iso) { return new Date(iso + 'T00:00:00Z').getUTCDay(); }
/** Nhận ô kiểu Ngày, 2010-03-15, 15/3/2010 hoặc 15-03-2010. */
function ngayISO_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  v = chuoi_(v);
  var m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(v);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return /^\d{4}-\d\d-\d\d/.test(v) ? v.slice(0, 10) : '';
}
