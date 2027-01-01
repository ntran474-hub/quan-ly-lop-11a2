'use strict';
/* Khởi động, lắng nghe sự kiện, tự cập nhật. */
HANH.dongHop = dongHop;
const CO = [100, 112, 125, 140];
const datCo = i => { document.documentElement.style.fontSize = CO[i] + '%'; };
HANH.coChu = () => { const i = ((kho.lay('co') || 0) + 1) % CO.length; kho.dat('co', i); datCo(i); bao(`Cỡ chữ ${CO[i]}%`); };
datCo(kho.lay('co') || 0);

document.addEventListener('click', e => {
  if (e.target === $('#hop')) return dongHop();
  const n = e.target.closest('[data-a]');
  if (n && !n.disabled && HANH[n.dataset.a]) HANH[n.dataset.a](n, e);
});
document.addEventListener('input', e => { const k = e.target.dataset?.i; if (k) HANH[k](e.target, e); });
document.addEventListener('change', e => { const k = e.target.dataset?.c; if (k) HANH[k](e.target, e); });
document.addEventListener('submit', e => { const k = e.target.dataset?.f; if (k) { e.preventDefault(); MAU[k](Object.fromEntries(new FormData(e.target)), $('button.chinh', e.target)); } });

// Chú thích khi rê chuột, chạm hoặc dùng bàn phím
const tip = $('#tip');
const hienTip = e => { const t = e.target.closest?.('[data-tip]'); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; const r = t.getBoundingClientRect(), w = tip.offsetWidth; tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (r.top > 56 ? Math.max(4, r.top - tip.offsetHeight - 6) : r.bottom + 6) + 'px'; };
document.addEventListener('pointerover', hienTip); document.addEventListener('focusin', hienTip);
addEventListener('scroll', () => { tip.hidden = true; }, { passive: true, capture: true });

// Tự cập nhật: GVCN 5 giây, cán bộ 15 giây; giãn ra khi không ai chạm máy để tiết kiệm hạn mức Google
let chamCuoi = Date.now();
['pointerdown', 'keydown'].forEach(k => addEventListener(k, () => { chamCuoi = Date.now(); }, { passive: true }));
async function tuCapNhat() {
  const nghi = Date.now() - chamCuoi > 300000, ms = S.vt === 'GV' ? (nghi ? 20000 : 5000) : nghi ? 60000 : 15000;
  if (S.the && S.vt !== 'PH' && !document.hidden && !dangGoi && S.homNay) {
    try { await api('dongBo'); S.loiMang = false; } catch { S.loiMang = true; }
  }
  setTimeout(tuCapNhat, ms);
}
addEventListener('online', () => { if (S.vt === 'CB') henGui(200); });
addEventListener('beforeunload', e => { if (Object.keys(choDiem).length) e.preventDefault(); });

(function batDau() {
  const p = kho.lay('phien', true) || kho.lay('phien');
  if (p?.the) { Object.assign(S, p); moKhongGian(); guiMay({ hanhDong: 'thongTinChung' }).then(r => { if (r.ok) chung = r.duLieu; }).catch(() => {}); } else veDangNhap();
  setTimeout(tuCapNhat, 5000);
})();
