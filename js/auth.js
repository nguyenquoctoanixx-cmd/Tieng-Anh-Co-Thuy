/* Đăng nhập học sinh: chỉ chạy khi js/firebase-config.js đã điền apiKey. */
if (window.GS && GS.needLogin) {
  const box = document.getElementById('login');
  const userBox = document.getElementById('who');
  const show = on => { box.hidden = !on; document.getElementById('app').hidden = on; };
  show(true);
  box.querySelector('.msg').textContent = 'Đang kết nối…';
  try {
    const F = await import('./firebase.js');
    const form = box.querySelector('form');
    box.querySelector('.msg').textContent = '';
    let pending = null, last = null, uname = '';
    const bye = async text => { await F.signOut(F.auth); box.querySelector('.msg').textContent = text; };
    /* Lưu tiến độ lên máy chủ: gom thay đổi trong 2 giây rồi ghi một lần. */
    const push = () => {
      if (!last || !uname) return;
      F.setDoc(F.doc(F.db, 'hocsinh', uname), { progress: last, updated: F.serverTimestamp() }, { merge: true })
        .catch(e => console.warn('Chưa lưu được tiến độ', e));
    };
    GS.onSave = p => { last = { ...p }; clearTimeout(pending); pending = setTimeout(push, 2000); };
    addEventListener('pagehide', push);

    form.onsubmit = async ev => {
      ev.preventDefault();
      const name = F.cleanName(form.u.value), msg = box.querySelector('.msg');
      if (!name || !form.p.value) { msg.textContent = 'Em nhập tên đăng nhập và mật khẩu nhé.'; return; }
      form.querySelector('button').disabled = true; msg.textContent = 'Đang đăng nhập…';
      try {
        await F.setPersistence(F.auth, F.browserLocalPersistence);
        await F.signInWithEmailAndPassword(F.auth, F.emailOf(name), form.p.value);
        form.p.value = '';
      } catch (e) { msg.textContent = F.loginError(e); }
      form.querySelector('button').disabled = false;
    };

    F.onAuthStateChanged(F.auth, async user => {
      clearTimeout(pending); last = null;
      if (!user) {
        uname = ''; userBox.innerHTML = '';
        show(true); form.u.focus(); return;
      }
      const teacher = F.isTeacher(user);
      let info = {};
      if (!teacher) {
        /* Chỉ học sinh có hồ sơ do cô giáo tạo (trang quản lý) mới được vào học. */
        let snap;
        try { snap = await F.getDoc(F.doc(F.db, 'hocsinh', F.nameOf(user.email))); }
        catch (e) { console.warn(e); return bye(e.code === 'unavailable' ? 'Không có mạng. Em kiểm tra kết nối Internet nhé.' : 'Tài khoản này chưa được cô giáo cấp.'); }
        if (!snap.exists()) return bye('Tài khoản này chưa được cô giáo cấp.');
        info = snap.data();
        uname = F.nameOf(user.email);
        GS.useProgress(uname, info.progress);
      } else { uname = ''; GS.useProgress('co-giao', {}); }
      const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      userBox.innerHTML = `${teacher ? '<a class="tbtn" href="quan-ly.html">Quản lý lớp</a>' : ''}<span class="hi">Chào ${esc(info.ten || (teacher ? 'cô' : uname))}</span><button class="tbtn" type="button" id="logout">Đăng xuất</button>`;
      userBox.querySelector('#logout').onclick = async () => { clearTimeout(pending); push(); await F.signOut(F.auth); };
      box.querySelector('.msg').textContent = '';
      show(false);
      GS.start();
    });
  } catch (e) {
    console.error(e);
    box.querySelector('.msg').textContent = 'Không tải được phần đăng nhập. Em kiểm tra mạng rồi tải lại trang nhé.';
  }
}
