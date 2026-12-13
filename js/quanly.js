/* Trang quản lý của cô giáo: tạo tài khoản học sinh, xem tiến độ và điểm. */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const box = $('#login'), main = $('#ql'), msg = box.querySelector('.msg');

if (!window.GS || !GS.needLogin) {
  box.hidden = false;
  box.querySelector('form').innerHTML = '<h1>Chưa bật đăng nhập</h1><p>Cô cần điền cấu hình Firebase vào <code>js/firebase-config.js</code> trước. Xem hướng dẫn trong <code>HUONG-DAN-FIREBASE.md</code>.</p>';
} else {
  const F = await import('./firebase.js');
  const C = window.THUYEDU;

  /* Tài khoản phụ để tạo học sinh mà cô giáo không bị đăng xuất. */
  const second = F.getAuth(F.initializeApp(C.firebase, 'tao-tai-khoan'));
  await F.setPersistence(second, F.inMemoryPersistence);

  const plainVi = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const suggestName = (ten, lop) => {
    const w = plainVi(ten).toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/).filter(Boolean);
    const base = w.length ? (w.slice(-1)[0] + (w.length > 1 ? w.slice(0, -1).map(x => x[0]).join('') : '')) : 'hs';
    return (base + '.' + plainVi(lop).toLowerCase().replace(/[^a-z0-9]/g, '')).replace(/\.$/, '');
  };
  const randomPass = () => String(Math.floor(100000 + Math.random() * 900000));

  const create = async (ten, lop, u, p) => {
    ten = ten.trim(); lop = lop.trim();
    u = F.cleanName(u) || suggestName(ten, lop);
    p = (p || '').trim() || randomPass();
    if (!ten || !lop) throw new Error('Thiếu họ tên hoặc lớp.');
    if (!F.validName(u)) throw new Error(`Tên đăng nhập “${u}” chưa đúng: chỉ dùng chữ thường không dấu, số, dấu chấm, gạch ngang; 3–30 ký tự.`);
    if (p.length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
    try { await F.createUserWithEmailAndPassword(second, F.emailOf(u), p); }
    catch (e) { throw new Error(F.loginError(e)); }
    await F.signOut(second);
    await F.setDoc(F.doc(F.db, 'hocsinh', u), { ten, lop, taoLuc: F.serverTimestamp() }, { merge: true });
    return { ten, lop, u, p };
  };

  const madeTable = rows => `<div class="scroll"><table class="qt"><tr><th>Họ và tên</th><th>Lớp</th><th>Tên đăng nhập</th><th>Mật khẩu</th><th></th></tr>${rows.map(r =>
    `<tr><td>${esc(r.ten)}</td><td>${esc(r.lop)}</td><td>${esc(r.u || '')}</td><td>${esc(r.p || '')}</td><td class="${r.err ? 'bad' : 'ok'}">${r.err ? esc(r.err) : 'Đã tạo'}</td></tr>`).join('')}</table></div>
    <p class="note">Cô chép bảng này lại để phát cho học sinh. Mật khẩu chỉ hiện một lần, web không lưu mật khẩu.</p>`;

  $('#one').onsubmit = async ev => {
    ev.preventDefault();
    const f = ev.target, btn = f.querySelector('button');
    btn.disabled = true;
    let row;
    try { row = await create(f.ten.value, f.lop.value, f.u.value, f.p.value); f.reset(); }
    catch (e) { row = { ten: f.ten.value, lop: f.lop.value, u: f.u.value, err: e.message }; }
    $('#made').innerHTML = madeTable([row]);
    btn.disabled = false; load();
  };
  $('#one').ten.oninput = $('#one').lop.oninput = () => {
    const f = $('#one'); if (!f.u.dataset.touched) f.u.value = f.ten.value && f.lop.value ? suggestName(f.ten.value, f.lop.value) : '';
  };
  $('#one').u.oninput = e => { e.target.dataset.touched = '1'; };
  $('#one').p.value = randomPass();

  $('#bulkgo').onclick = async () => {
    const lines = $('#bulk').value.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return;
    const btn = $('#bulkgo'); btn.disabled = true;
    const rows = [];
    for (const [i, l] of lines.entries()) {
      btn.textContent = `Đang tạo ${i + 1}/${lines.length}…`;
      const [ten = '', lop = '', u = '', p = ''] = l.split(/\s*[;\t]\s*/);
      try { rows.push(await create(ten, lop, u, p)); }
      catch (e) { rows.push({ ten, lop, u, err: e.message }); }
      $('#made').innerHTML = madeTable(rows);
    }
    btn.disabled = false; btn.textContent = 'Tạo các tài khoản';
    if (rows.every(r => !r.err)) $('#bulk').value = '';
    load();
  };

  /* ---------- Danh sách và điểm ---------- */
  const examName = k => {
    let m;
    if ((m = k.match(/^exam:(\d+)de-(giua|cuoi)-ky-(\d)$/))) return `Lớp ${m[1]} · ${m[2] === 'giua' ? 'Giữa' : 'Cuối'} kỳ ${m[3] === '1' ? 'I' : 'II'}`;
    if ((m = k.match(/^exam:(\d+)on-tap-(\d+)$/))) return `Lớp ${m[1]} · Ôn tập ${m[2]}`;
    if ((m = k.match(/^kt:(\d+)-(\d+)-(\w+)$/))) return `Lớp ${m[1]} · Unit ${m[2]} · ${m[3] === 'nhanh' ? '15 phút' : m[3] === 'unit' ? 'Kiểm tra' : 'Đề số ' + m[3].slice(2)}`;
    return null;
  };
  const mark = v => (v / 10).toFixed(1).replace('.', ',');
  let all = [];
  const summary = p => {
    p = p || {};
    const ex = Object.keys(p).filter(k => k.startsWith('ex:')).length;
    const vocab = Object.keys(p).filter(k => /^\d+-\d+-L\d$/.test(k)).length;
    const tests = Object.entries(p).filter(([k]) => examName(k)).map(([k, v]) => ({ name: examName(k), v }));
    return { ex, vocab, tests };
  };
  const when = t => t && t.toDate ? t.toDate().toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  const render = () => {
    const f = $('#flt').value;
    const rows = all.filter(s => !f || s.lop === f);
    $('#list').innerHTML = `<tr><th>Họ và tên</th><th>Lớp</th><th>Tên đăng nhập</th><th>Bài luyện tập</th><th>Bài từ vựng</th><th>Điểm kiểm tra (cao nhất)</th><th>Học gần nhất</th></tr>` +
      (rows.length ? rows.map(s => {
        const m = summary(s.progress);
        return `<tr><td>${esc(s.ten || '')}</td><td>${esc(s.lop || '')}</td><td>${esc(s.id)}</td><td>${m.ex}</td><td>${m.vocab}</td>
          <td>${m.tests.length ? m.tests.map(t => `<span class="sc">${esc(t.name)}: <b class="${t.v >= 50 ? 'ok' : 'bad'}">${mark(t.v)}</b></span>`).join('') : '—'}</td><td>${when(s.updated)}</td></tr>`;
      }).join('') : '<tr><td colspan="7">Chưa có học sinh nào.</td></tr>');
  };
  const load = async () => {
    try {
      const snap = await F.getDocs(F.collection(F.db, 'hocsinh'));
      all = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.lop).localeCompare(String(b.lop), 'vi') || String(a.ten).split(' ').pop().localeCompare(String(b.ten).split(' ').pop(), 'vi'));
      const cur = $('#flt').value;
      $('#flt').innerHTML = '<option value="">Tất cả</option>' + [...new Set(all.map(s => s.lop).filter(Boolean))].map(l => `<option ${l === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');
      render();
    } catch (e) { $('#list').innerHTML = `<tr><td class="bad">Không đọc được danh sách: ${esc(e.message)}. Cô kiểm tra lại firestore.rules (email cô giáo) nhé.</td></tr>`; }
  };
  $('#flt').onchange = render;
  $('#reload').onclick = load;
  $('#csv').onclick = () => {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Họ và tên', 'Lớp', 'Tên đăng nhập', 'Bài luyện tập', 'Bài từ vựng', 'Điểm kiểm tra', 'Học gần nhất'].map(q).join(',')];
    all.filter(s => !$('#flt').value || s.lop === $('#flt').value).forEach(s => {
      const m = summary(s.progress);
      lines.push([s.ten, s.lop, s.id, m.ex, m.vocab, m.tests.map(t => `${t.name}: ${mark(t.v)}`).join('; '), when(s.updated)].map(q).join(','));
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'diem-hoc-sinh.csv'; a.click();
  };

  /* ---------- Đăng nhập cô giáo ---------- */
  const form = box.querySelector('form');
  form.onsubmit = async ev => {
    ev.preventDefault(); msg.textContent = 'Đang đăng nhập…';
    try { await F.signInWithEmailAndPassword(F.auth, form.u.value.trim().toLowerCase(), form.p.value); form.p.value = ''; }
    catch (e) { msg.textContent = F.loginError(e); }
  };
  F.onAuthStateChanged(F.auth, user => {
    if (user && F.isTeacher(user)) {
      box.hidden = true; main.hidden = false; msg.textContent = '';
      $('#who').innerHTML = `<a class="tbtn" href="./">Về trang học</a><button class="tbtn" type="button" id="logout">Đăng xuất</button>`;
      $('#logout').onclick = () => F.signOut(F.auth);
      load();
    } else {
      main.hidden = true; box.hidden = false; $('#who').innerHTML = '';
      if (user) { msg.textContent = 'Tài khoản này không phải tài khoản cô giáo.'; F.signOut(F.auth); }
    }
  });
}
