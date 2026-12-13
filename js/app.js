/* Global Success – ứng dụng ôn tập. Không cần build, không cần server: mở index.html là chạy.
   Đường dẫn: #lop-6 · #lop-6-unit-3 · #lop-6-de-giua-ky-1 · #lop-6-de-cuoi-ky-1 · #lop-6-on-tap-1 */
{
  const app = document.getElementById('app');
  const crumbs = document.getElementById('crumbs');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  /* văn bản có đánh dấu gạch chân ‹ › từ tài liệu */
  const fmt = s => esc(s).replace(/‹/g, '<u>').replace(/›/g, '</u>').replace(/\n/g, '<br>');
  const plain = s => String(s ?? '').replace(/[‹›]/g, '');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => plain(s).toLowerCase().replace(/[’`]/g, "'").replace(/[.!?,;:"]+$/g, '').replace(/\s+/g, ' ').trim();
  const gradeInfo = n => GS.grades.find(g => g.n === n);
  const CAT = { nguam: 'Ngữ âm', tuvung: 'Từ vựng & ngữ pháp', giaotiep: 'Giao tiếp', doc: 'Đọc hiểu', viet: 'Viết', nghe: 'Nghe' };
  const CATC = { nguam: '#b45fd6', tuvung: '#e2408a', giaotiep: '#c9509f', doc: '#f0619f', viet: '#d9468e', nghe: '#a855c9' };
  let timer = null;
  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };

  /* ---------- Lưu tiến độ trong trình duyệt ---------- */
  /* Khi có đăng nhập (js/auth.js), mỗi học sinh có tiến độ riêng và được đồng bộ lên máy chủ qua GS.onSave. */
  let KEY = 'gs-progress-v1';
  let prog = {};
  try { prog = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { prog = {}; }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) {}
    if (GS.onSave) GS.onSave(prog);
  };
  /* Gọi sau khi đăng nhập: lấy tiến độ của học sinh (gộp bản trên máy chủ với bản trên máy, giữ điểm cao hơn). */
  GS.useProgress = (uid, remote) => {
    KEY = 'gs-progress-v1:' + uid;
    let local = {};
    try { local = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    prog = { ...local };
    for (const [k, v] of Object.entries(remote || {})) prog[k] = Math.max(prog[k] || 0, +v || 0);
    try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) {}
    return prog;
  };
  const setBest = (k, pct) => { prog[k] = Math.max(prog[k] || 0, pct); save(); };
  const best = (g, u, l) => prog[`${g}-${u}-L${l}`] || 0;
  const starsOf = pct => pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
  const starHtml = n => [0, 1, 2].map(i => `<span class="${i < n ? '' : 'off'}">★</span>`).join('');

  /* ---------- Phát âm bằng giọng đọc của trình duyệt (ưu tiên giọng Anh-Anh) ---------- */
  const voice = () => { try { const v = speechSynthesis.getVoices(); return v.find(x => x.lang === 'en-GB') || v.find(x => /^en/.test(x.lang)); } catch (e) { return null; } };
  const say = (text, rate = 0.9) => {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(plain(text));
      u.lang = 'en-GB'; u.rate = rate; const v = voice(); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  };

  /* ---------- Ngân hàng bài tập (tải khi cần) ---------- */
  GS.bank = {};
  const waiting = {};
  GS.loaded = (g, d) => { GS.bank[g] = d; (waiting[g] || []).forEach(f => f()); delete waiting[g]; };
  const BANKS = [6, 7, 8, 11];
  const loadBank = g => new Promise(res => {
    if (!BANKS.includes(g) || GS.bank[g]) return res(GS.bank[g]);
    (waiting[g] = waiting[g] || []).push(() => res(GS.bank[g]));
    if (waiting[g].length > 1) return;
    const s = document.createElement('script');
    s.src = `data/bank/g${g}.js`;
    s.onerror = () => { (waiting[g] || []).forEach(f => f()); delete waiting[g]; };
    document.body.appendChild(s);
  });

  /* Gộp nội dung một Unit: từ vựng có phiên âm (tài liệu GV) hoặc từ vựng mẫu, ngữ pháp, bài tập */
  const unitOf = (g, ui) => {
    const mine = (GS.data[g] || [])[ui - 1];
    const b = GS.bank[g] && GS.bank[g].units[ui];
    if (!mine && !b) return null;
    let vocab = [];
    if (b && b.vocab.length) vocab = b.vocab.map(v => ({ w: v[0], m: v[1], ipa: v[2], ty: v[3] }));
    else if (mine) vocab = mine.v.map(v => ({ w: v[0], m: v[1], ex: v[2] }));
    const ex = b ? b.ex.map((e, i) => ({ ...e, id: `${g}-${ui}-${i}` })) : [];
    const tests = b ? b.tests : [];
    return { g, ui, t: mine ? mine.t : `Unit ${ui}`, mine, vocab, theory: b ? b.theory : [], ex, tests };
  };

  /* ---------- Loại câu hỏi ---------- */
  const kind = it => it.o ? 'mc' : it.tf ? 'tf' : 'k';
  const gradable = it => kind(it) !== 'k' || plain(it.k).split(/\s+/).length <= 4;
  /* 'Hue is farther / further from Ha Noi' -> chấp nhận cả hai câu đầy đủ */
  const wordAlts = k => {
    const i = k.search(/\s*\/\s*/); if (i < 0) return [];
    const m = k.slice(i).match(/^\s*\/\s*/), left = k.slice(0, i), right = k.slice(i + m[0].length);
    const a = left + right.replace(/^\S+/, ''), b = left.replace(/\S+$/, '') + right;
    return [a, b, ...wordAlts(a), ...wordAlts(b)].slice(0, 16);
  };
  const keyOK = (it, val) => {
    const v = norm(val); if (!v) return false;
    const k = plain(it.k);
    const alts = [k, ...k.split(/\s*(?:\/|\bor\b|;)\s*/), (k.split(/=>|→/)[1] || ''), ...wordAlts(k)].map(norm).filter(Boolean);
    const loose = x => x.replace(/\s+[–-]\s+/g, ' ').replace(/[,]/g, '');
    return alts.includes(v) || alts.map(loose).includes(loose(v));
  };


  /* ---------- Giải thích đáp án (dùng khi tài liệu không có lời giải) ---------- */
  const D = w => (GS.dict || {})[norm(w)];
  const SUF = [[/(tion|sion|ment|ness|ity|ance|ence|ship|hood|er|or|ist|ism)$/, 'danh từ'], [/ly$/, 'trạng từ'], [/(ful|less|ous|ive|able|ible|al|ic|ish|ing|ed|y)$/, 'tính từ'], [/(ise|ize|ify|en|ate)$/, 'động từ']];
  const wclass = w => { const d = (SUF.find(([r]) => r.test(w)) || [])[1]; return d || ''; };
  const ORD = ['', 'thứ nhất', 'thứ hai', 'thứ ba', 'thứ tư', 'thứ năm'];
  const SIGNS = [
    [/\b(every (day|week|morning|evening|year|summer|weekend)|usually|always|often|sometimes|never|rarely|once a|twice a)\b/i, 'Dấu hiệu chỉ thói quen (every…, usually, always…) → dùng thì hiện tại đơn.'],
    [/\b(now|at the moment|at present|right now|Look!|Listen!|these days)\b/i, 'Dấu hiệu "now / at the moment / Look!" → hành động đang diễn ra, dùng thì hiện tại tiếp diễn (am/is/are + V-ing).'],
    [/\b(since|so far|already|yet|ever|never before|recently|lately|up to now)\b|\bfor (\d+|a long time|years|ages)/i, 'Dấu hiệu "since / for / already / yet / ever / so far" → dùng thì hiện tại hoàn thành (have/has + V3).'],
    [/\b(yesterday|last (week|night|year|month|summer|weekend|Sunday|Monday)|ago|in (1[89]\d\d|200\d|201\d))\b/i, 'Dấu hiệu thời gian trong quá khứ (yesterday, last…, ago) → dùng thì quá khứ đơn.'],
    [/\b(at \d+ (o'clock|p\.m\.|a\.m\.) (yesterday|last)|while|when .* (was|were))\b/i, 'Hành động đang diễn ra tại một thời điểm trong quá khứ hoặc bị hành động khác xen vào → quá khứ tiếp diễn (was/were + V-ing).'],
    [/\b(tomorrow|next (week|year|month|Sunday|summer)|in the future|in 20[3-9]\d)\b/i, 'Dấu hiệu thời gian tương lai → dùng will/be going to hoặc hiện tại tiếp diễn cho kế hoạch.'],
    [/^\s*If\b|, if\b|\bunless\b/i, 'Câu điều kiện: If + hiện tại đơn, S + will + V (loại 1); If + quá khứ đơn, S + would + V (loại 2).'],
    [/\b(enjoy|enjoys|mind|fancy|fancies|detest|detests|avoid|consider|finish|practise|keep)\s+_____/i, 'Sau enjoy, mind, fancy, detest, avoid, finish, keep… dùng V-ing.'],
    [/\b(good|interested|keen|fond|afraid|tired|bored) (at|in|on|of)\s+_____/i, 'Sau giới từ dùng V-ing.']
  ];
  const explain = (it, ex) => {
    if (it.x) return fmt(it.x);
    const k = kind(it), instr = (ex && ex.i) || '';
    if (k === 'tf') return `Câu này là <b>${it.tf === 'T' ? 'True (đúng)' : 'False (sai)'}</b> so với nội dung bài. Em đọc (hoặc nghe) lại đoạn có chứa từ khóa của câu để đối chiếu.`;
    if (k === 'k') return `Đáp án gợi ý: <b>${esc(plain(it.k))}</b>. Em so sánh với câu trả lời của mình; nếu khác cách viết nhưng cùng nghĩa và đúng ngữ pháp vẫn có thể được chấp nhận.`;
    const opts = it.o.map(plain), ans = opts[it.a];
    const ipaList = () => opts.map((o, j) => { const d = D(o); return `<li${j === it.a ? ' class="hl"' : ''}><b>${'ABCD'[j]}. ${esc(o)}</b> ${d && d[0] ? esc(d[0]) : ''}${/stress/i.test(instr) && d && d[1] ? ` · trọng âm âm tiết ${ORD[d[1]] || d[1]}` : ''}${d && d[3] ? ` · ${esc(d[3])}` : ''}</li>`; }).join('');
    if (ex && ex.c === 'nguam') {
      if (/stress/i.test(instr)) {
        const d = D(ans);
        return `Từ <b>${esc(ans)}</b> có trọng âm ${d && d[1] ? `rơi vào âm tiết <b>${ORD[d[1]] || d[1]}</b>` : 'khác'}, khác với ba từ còn lại.<ul class="ipal">${ipaList()}</ul>`;
      }
      return `Phần gạch chân của <b>${esc(ans)}</b> được phát âm khác ba từ còn lại. Đọc phiên âm từng từ để so sánh:<ul class="ipal">${ipaList()}</ul>`;
    }
    const parts = [`Đáp án đúng là <b>${'ABCD'[it.a]}. ${esc(ans)}</b>${D(ans) && D(ans)[3] ? ` (${esc(D(ans)[3])})` : ''}.`];
    const q = plain(it.q || '');
    const stem = s => s.toLowerCase().replace(/(ing|ed|es|s|er|est|ly|ment|tion|ness|ful|ive|al|ity)$/, '').slice(0, 5);
    const same = opts.filter(o => /^[A-Za-z-]+$/.test(o) && stem(o) === stem(ans)).length;
    if (same >= 3) {
      parts.push('Các lựa chọn là những dạng khác nhau của cùng một từ: em xác định chỗ trống cần loại từ nào (danh từ, động từ, tính từ, trạng từ).');
      parts.push(`<ul class="ipal">${opts.map((o, j) => { const d = D(o); const c = wclass(o.toLowerCase()); return `<li${j === it.a ? ' class="hl"' : ''}><b>${esc(o)}</b>${c ? ` · ${c}` : ''}${d && d[3] ? ` · ${esc(d[3])}` : ''}</li>`; }).join('')}</ul>`);
    } else if (/CLOSEST|OPPOSITE/i.test(instr)) {
      const u = (it.q.match(/‹([^›]+)›/) || [])[1];
      const du = u && D(u);
      parts.push(`${/OPPOSITE/i.test(instr) ? 'Từ trái nghĩa' : 'Từ đồng nghĩa'} với <b>${esc(u || 'từ gạch chân')}</b>${du && du[3] ? ` (${esc(du[3])})` : ''} là <b>${esc(ans)}</b>.`);
    } else {
      const sg = SIGNS.find(([r]) => r.test(q));
      if (sg) parts.push(sg[1]);
      const mean = opts.map((o, j) => j !== it.a && D(o) && D(o)[3] ? `${esc(o)}: ${esc(D(o)[3])}` : '').filter(Boolean);
      if (mean.length) parts.push(`Các lựa chọn khác: ${mean.join('; ')}.`);
    }
    if (ex && (ex.c === 'doc') && ex.p) parts.push('Em đọc lại câu chứa chỗ trống hoặc đoạn có từ khóa của câu hỏi.');
    return parts.join(' ');
  };

  /* Vẽ một câu hỏi; mode 'practice' chấm ngay, mode 'exam' chỉ ghi lại */
  const itemHtml = (it, n, uid) => {
    const k = kind(it);
    const q = it.q ? `<div class="s"><b>${n}.</b> ${fmt(it.q)}</div>` : `<div class="s"><b>${n}.</b></div>`;
    let body;
    if (k === 'mc') body = `<div class="opts">${it.o.map((o, j) => `<button class="opt" data-j="${j}"><b>${'ABCD'[j]}.</b> ${fmt(o)}</button>`).join('')}</div>`;
    else if (k === 'tf') body = `<div class="opts tf"><button class="opt" data-j="T">True</button><button class="opt" data-j="F">False</button></div>`;
    else body = `<form class="type"><input id="in-${uid}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu trả lời ${n}"><button class="btn" type="submit">Kiểm tra</button></form>`;
    return `<div class="gitem" data-uid="${uid}">${q}${body}<div class="fb" aria-live="polite"></div></div>`;
  };

  const showResult = (box, it, val, ok, ex) => {
    const k = kind(it), fb = box.querySelector('.fb');
    box.querySelectorAll('.opt').forEach(x => {
      x.disabled = true;
      const j = x.dataset.j;
      if ((k === 'mc' && +j === it.a) || (k === 'tf' && j === it.tf)) x.classList.add('right');
      if (val !== undefined && String(j) === String(val) && !ok) x.classList.add('wrong');
    });
    const inp = box.querySelector('input'); if (inp) inp.disabled = true;
    box.classList.add(ok ? 'is-ok' : 'is-no');
    const ans = k === 'mc' ? `${'ABCD'[it.a]}. ${plain(it.o[it.a])}` : k === 'tf' ? (it.tf === 'T' ? 'True' : 'False') : plain(it.k);
    fb.className = 'fb ' + (ok ? 'ok' : 'no');
    fb.innerHTML = (ok ? 'Đúng rồi!' : `Chưa đúng. Đáp án: <b>${esc(ans)}</b>`) +
      (k === 'k' && !ok && val !== undefined ? ` <button class="link" data-self="1">Em viết đúng ý</button>` : '') +
      `<details class="xp"${ok ? '' : ' open'}><summary>Giải thích</summary><div>${explain(it, ex)}</div></details>`;
  };

  /* Một bài tập hoàn chỉnh ở chế độ luyện tập */
  const playExercise = (pane, ex, back) => {
    let right = 0, done = 0;
    const items = ex.it;
    pane.innerHTML = `
      <div class="exhead"><button class="btn alt" id="back">← Danh sách bài</button>
        <span class="chip" style="background:${CATC[ex.c]}">${CAT[ex.c]}</span><span class="count" id="score">0 / ${items.length}</span></div>
      <p class="instr">${fmt(ex.i)}</p>
      ${ex.s ? `<div class="listen"><button class="btn hot" id="play">▶ Nghe bài</button><button class="btn alt" id="stopa">Dừng</button><details><summary>Xem lời thoại</summary><div>${ex.s.map(fmt).join('<br>')}</div></details><small>Giọng đọc của trình duyệt đọc lời thoại trong tài liệu.</small></div>` : ''}
      ${ex.p ? `<div class="passage">${ex.p.map(l => `<p>${fmt(l)}</p>`).join('')}</div>` : ''}
      <div class="gq">${items.map((it, i) => itemHtml(it, i + 1, i)).join('')}</div>
      <div class="exfoot" id="foot"></div>`;
    pane.querySelector('#back').onclick = back;
    if (ex.s) { pane.querySelector('#play').onclick = () => say(ex.s.join(' '), 0.9); pane.querySelector('#stopa').onclick = () => { try { speechSynthesis.cancel(); } catch (e) {} }; }
    const score = pane.querySelector('#score');
    const mark = ok => {
      done++; if (ok) right++;
      score.textContent = `${right} / ${items.length}`;
      if (done === items.length) {
        const pct = Math.round(right / items.length * 100);
        setBest('ex:' + ex.id, pct);
        pane.querySelector('#foot').innerHTML = `<div class="result small"><div class="score">${right}/${items.length}</div><div class="stars">${starHtml(starsOf(pct))}</div><button class="btn hot" id="again">Làm lại</button></div>`;
        pane.querySelector('#again').onclick = () => playExercise(pane, ex, back);
      }
    };
    pane.querySelectorAll('.gitem').forEach(box => {
      const it = items[+box.dataset.uid];
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const j = b.dataset.j, ok = kind(it) === 'mc' ? +j === it.a : j === it.tf;
        if (ex.c === 'nguam' && it.o) say(it.o[+j] || '');
        showResult(box, it, j, ok, ex); mark(ok);
      });
      const f = box.querySelector('form');
      if (f) f.onsubmit = e => {
        e.preventDefault();
        const inp = box.querySelector('input'); if (!inp.value.trim() || inp.disabled) return;
        const ok = keyOK(it, inp.value); showResult(box, it, inp.value, ok, ex); mark(ok);
        const self = box.querySelector('[data-self]');
        if (self) self.onclick = () => { right++; score.textContent = `${right} / ${items.length}`; box.classList.replace('is-no', 'is-ok'); self.remove(); };
      };
    });
  };

  /* ---------- Đề kiểm tra: chọn câu theo cấu trúc đề ---------- */
  const pools = (g, units, withTests) => {
    const P = { nguam: [], tuvung: [], giaotiep: [], viet: [], doc: [], passages: [] };
    units.forEach(ui => {
      const u = unitOf(g, ui); if (!u) return;
      const exs = u.ex.concat(withTests ? u.tests.flatMap(t => t.ex) : []);
      exs.forEach(ex => {
        if (ex.c === 'nghe') return;
        const its = ex.it.filter(gradable);
        if (ex.p) {
          if (ex.it.length >= 3 && ex.it.length <= 6 && its.length === ex.it.length && (ex.c === 'doc' || ex.c === 'giaotiep')) P.passages.push(ex);
          return;
        }
        its.forEach(it => (P[ex.c] || P.tuvung).push({ ex, it }));
      });
    });
    return P;
  };
  const buildExam = (g, units, spec, withTests) => {
    const P = pools(g, units, withTests);
    const pick = (arr, n) => shuffle(arr).slice(0, n);
    const groups = [];
    const addSingles = (list) => {
      const by = new Map();
      list.forEach(x => { const k = x.ex.i + '|' + x.ex.c; if (!by.has(k)) by.set(k, { ex: x.ex, items: [] }); by.get(k).items.push(x.it); });
      by.forEach(v => groups.push(v));
    };
    let short = 0;
    ['nguam', 'tuvung', 'giaotiep', 'viet'].forEach(c => {
      const want = (spec[c] || 0) + (c === 'tuvung' ? short : 0);
      const got = pick(P[c], want); short += want - got.length; addSingles(got);
    });
    pick(P.passages, spec.passages || 0).forEach(ex => groups.push({ ex, items: ex.it }));
    return capGroups(groups, spec.max || 25);
  };
  /* Giữ đề trong khoảng 20–25 câu: bớt câu lẻ ở nhóm đông nhất (không cắt đoạn văn) */
  const capGroups = (groups, max) => {
    let total = groups.reduce((s, g) => s + g.items.length, 0);
    while (total > max) {
      const g = groups.filter(x => !x.ex.p && x.items.length > 1).sort((a, b) => b.items.length - a.items.length)[0];
      if (!g) break; g.items = g.items.slice(0, -1); total--;
    }
    return groups;
  };
  /* Đề có sẵn trong tài liệu (40 câu): chọn các phần sao cho đủ 20–25 câu */
  const fromTest = t => {
    const gs = shuffle(t.ex.map(ex => ({ ex, items: ex.it.filter(gradable) })).filter(g => g.items.length));
    const out = []; let n = 0;
    gs.forEach(g => { if (n + g.items.length <= 25) { out.push(g); n += g.items.length; } });
    if (n < 20) { const rest = gs.find(g => !out.includes(g) && !g.ex.p); if (rest) { const k = Math.min(25 - n, rest.items.length); out.push({ ex: rest.ex, items: rest.items.slice(0, k) }); } }
    return t.ex.map(ex => out.find(g => g.ex === ex)).filter(Boolean);
  };
  const runExam = (pane, title, minutes, make, onBack, onScore) => {
    stopTimer();
    const groups = make();
    let n = 0; const flat = [], flatEx = [];
    const total = groups.reduce((s, gp) => s + gp.items.length, 0);
    if (!total) { pane.innerHTML = `<div class="empty"><h2>Chưa đủ câu hỏi để tạo đề</h2><p>Phần này cần thêm tài liệu có đáp án.</p></div>`; return; }
    const answers = {};
    pane.innerHTML = `
      <div class="exambar"><span class="et">${esc(title)}</span><span class="clock" id="clock">${minutes}:00</span><span class="count" id="done">0/${total} câu</span><button class="btn hot" id="submit">Nộp bài</button></div>
      <p class="hint2">${total} câu · ${minutes} phút · mỗi lần mở là một đề mới trộn ngẫu nhiên từ ngân hàng câu hỏi.</p>
      ${groups.map(gp => `<section class="egroup"><p class="instr"><span class="chip" style="background:${CATC[gp.ex.c]}">${CAT[gp.ex.c]}</span> ${fmt(gp.ex.i)}</p>
        ${gp.ex.p ? `<div class="passage">${gp.ex.p.map(l => `<p>${fmt(l)}</p>`).join('')}</div>` : ''}
        <div class="gq">${gp.items.map(it => { n++; flat.push(it); flatEx.push(gp.ex); return itemHtml(it, n, n - 1); }).join('')}</div></section>`).join('')}
      <div class="row" style="margin-top:20px"><button class="btn hot" id="submit2">Nộp bài</button><button class="btn alt" id="leave">Thoát</button></div>`;
    const doneEl = pane.querySelector('#done');
    const upd = () => doneEl.textContent = `${Object.keys(answers).length}/${total} câu`;
    pane.querySelectorAll('.gitem').forEach(box => {
      const i = +box.dataset.uid;
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        box.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel');
        answers[i] = b.dataset.j; upd();
      });
      const f = box.querySelector('form');
      if (f) { f.querySelector('button').remove(); const inp = f.querySelector('input'); f.onsubmit = e => e.preventDefault(); inp.oninput = () => { if (inp.value.trim()) answers[i] = inp.value; else delete answers[i]; upd(); }; }
    });
    let left = minutes * 60, submitted = false;
    const clock = pane.querySelector('#clock');
    const submit = () => {
      if (submitted) return; submitted = true; stopTimer();
      let right = 0;
      pane.querySelectorAll('.gitem').forEach(box => {
        const i = +box.dataset.uid, it = flat[i], v = answers[i];
        const k = kind(it);
        const ok = v !== undefined && (k === 'mc' ? +v === it.a : k === 'tf' ? v === it.tf : keyOK(it, v));
        if (ok) right++;
        box.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
        showResult(box, it, v, ok, flatEx[i]);
      });
      const mark10 = Math.round(right / total * 100) / 10;
      if (onScore) onScore(mark10);
      const bar = pane.querySelector('.exambar');
      bar.insertAdjacentHTML('afterend', `<div class="result"><span>${esc(title)}</span><div class="score">${mark10.toFixed(1).replace('.', ',')} điểm</div><p>Đúng ${right}/${total} câu. ${right < total ? `Có ${total - right} câu sai, mỗi câu đều có giải thích ngay bên dưới.` : 'Em làm đúng tất cả!'}</p><div class="row">${right < total ? '<button class="btn" id="onlywrong">Chỉ xem câu sai</button>' : ''}<button class="btn hot" id="redo">Làm đề mới</button><button class="btn alt" id="leave2">Thoát</button></div></div>`);
      pane.querySelector('#submit').remove(); pane.querySelector('#submit2').remove();
      pane.querySelector('#redo').onclick = () => runExam(pane, title, minutes, make, onBack, onScore);
      pane.querySelector('#leave2').onclick = onBack;
      const ow = pane.querySelector('#onlywrong');
      if (ow) ow.onclick = () => { const on = pane.classList.toggle('only-wrong'); ow.textContent = on ? 'Xem tất cả câu' : 'Chỉ xem câu sai'; };
      window.scrollTo({ top: 0 });
    };
    timer = setInterval(() => {
      left--; clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (left <= 60) clock.classList.add('warn');
      if (left <= 0) submit();
    }, 1000);
    pane.querySelector('#submit').onclick = submit;
    pane.querySelector('#submit2').onclick = submit;
    pane.querySelector('#leave').onclick = () => { stopTimer(); onBack(); };
  };

  /* ---------- Trang chủ ---------- */
  const home = () => {
    crumbs.innerHTML = '';
    app.innerHTML = `
      <section class="hero">
        <div class="wrap">
          <div>
            <img class="herologo" src="images/logo-ngang.svg" alt="Thuy Edu, Unleashing your potential" width="417" height="108">
            <h1>Tiếng Anh Cô Thùy</h1>
            <p>Ôn tập theo sách Global Success. Chọn lớp của em trên giá sách. Mỗi Unit có từ vựng kèm phiên âm, ngữ âm, ngữ pháp, bài tập theo dạng, bài kiểm tra 15 phút; mỗi lớp có đề giữa kỳ và cuối kỳ có đếm giờ.</p>
          </div>
          <div class="shelfbox">
            <div class="shelf">${GS.grades.map(g => {
              const ready = !!GS.data[g.n], full = BANKS.includes(g.n);
              return `<a class="book ${ready ? '' : 'soon'}" style="background:${g.color};height:${150 + g.n * 9}px" href="#lop-${g.n}" aria-label="Lớp ${g.n}${ready ? '' : ', đang biên soạn'}">
                ${full ? '<span class="tag">Có đề</span>' : ready ? '<span class="tag">Có bài</span>' : ''}<small>Tiếng Anh</small><strong>${g.n}</strong></a>`;
            }).join('')}</div>
            <div class="plank"></div>
          </div>
        </div>
      </section>
      <section class="band"><div class="wrap">
        <h2 class="sec">Ôn một Unit theo 5 bước</h2>
        <div class="steps">
          ${[['Từ vựng', 'Thẻ từ có phiên âm Anh-Anh, nghe phát âm, luyện 4 cấp độ từ dễ đến khó.', 'book'],
             ['Ngữ âm', 'Phân biệt cách phát âm phần gạch chân và vị trí trọng âm.', 'music'],
             ['Ngữ pháp', 'Lý thuyết đầy đủ từ tài liệu, ví dụ và bài tập có giải thích.', 'flask'],
             ['Luyện tập', 'Bài tập theo dạng: từ vựng, giao tiếp, đọc hiểu, viết, nghe.', 'chat'],
             ['Kiểm tra', 'Mỗi bài 20–25 câu: kiểm tra 15 phút, đề giữa kỳ và cuối kỳ có đếm giờ, tự chấm điểm thang 10.', 'trophy']]
            .map(([h, p, ic]) => `<div class="step"><svg viewBox="0 0 100 100" aria-hidden="true">${ART.I[ic]}</svg><h3>${h}</h3><p>${p}</p></div>`).join('')}
        </div>
      </div></section>`;
  };

  /* ---------- Trang lớp ---------- */
  const EXAMS = {
    6: [['de-giua-ky-1', 'Đề giữa kỳ I', [1, 2, 3]], ['de-cuoi-ky-1', 'Đề cuối kỳ I', [1, 2, 3, 4, 5, 6]]],
    7: [['de-giua-ky-1', 'Đề giữa kỳ I', [1, 2, 3]], ['de-cuoi-ky-1', 'Đề cuối kỳ I', [1, 2, 3, 4, 5, 6]]],
    8: [['de-giua-ky-1', 'Đề giữa kỳ I', [1, 2, 3]], ['de-cuoi-ky-1', 'Đề cuối kỳ I', [1, 2, 3, 4, 5, 6]]],
    11: [['de-giua-ky-1', 'Đề giữa kỳ I', [1, 2, 3]], ['de-cuoi-ky-1', 'Đề cuối kỳ I', [1, 2, 3, 4, 5]], ['de-giua-ky-2', 'Đề giữa kỳ II', [6, 7, 8]], ['de-cuoi-ky-2', 'Đề cuối kỳ II', [6, 7, 8, 9, 10]]]
  };
  const FULL = { nguam: 3, tuvung: 13, giaotiep: 3, viet: 3, passages: 1, max: 25 };
  const QUICK = { nguam: 2, tuvung: 11, giaotiep: 3, viet: 4, max: 20 };

  const gradePage = async n => {
    const g = gradeInfo(n);
    if (!g) return home();
    app.innerHTML = `<p class="loading wrap">Đang tải ngân hàng câu hỏi lớp ${n}…</p>`;
    await loadBank(n);
    const B = GS.bank[n];
    const count = Math.max((GS.data[n] || []).length, B ? Object.keys(B.units).length : 0);
    crumbs.innerHTML = `<a href="#">Giá sách</a><span>›</span><span>Lớp ${n}</span>`;
    if (!count) {
      app.innerHTML = `<section class="ghead" style="background:${g.color}"><div class="wrap"><h1>Tiếng Anh ${n}</h1><p>${g.units} Unit · đang biên soạn</p></div></section>
        <section class="band"><div class="wrap"><div class="empty"><h2>Lớp ${n} đang được biên soạn</h2><p>Hãy chọn một lớp khác trên <a href="#">giá sách</a>.</p></div></div></section>`;
      return;
    }
    const items = B ? Object.values(B.units).reduce((s, u) => s + u.ex.reduce((a, e) => a + e.it.length, 0) + u.tests.reduce((a, t) => a + t.ex.reduce((b, e) => b + e.it.length, 0), 0), 0) : 0;
    app.innerHTML = `
      <section class="ghead" style="background:${g.color}"><div class="wrap">
        <h1>Tiếng Anh ${n}</h1>
        <p>${count} Unit${items ? ` · ${items.toLocaleString('vi-VN')} câu hỏi có đáp án từ tài liệu ôn tập` : ''}</p>
      </div></section>
      ${B ? `<section class="band exams"><div class="wrap">
        <h2 class="sec">Đề kiểm tra định kỳ</h2>
        <div class="ecards">
          ${(B.reviews || []).map((r, i) => `<a class="ecard" href="#lop-${n}-on-tap-${i + 1}"><span class="chip" style="background:#d14df0">Ôn tập</span><h3>${esc(r.t)}</h3><p>${r.ex.length} bài · ${r.ex.reduce((s, e) => s + e.it.length, 0)} câu · có đáp án</p></a>`).join('')}
          ${EXAMS[n].map(([slug, t, us]) => `<a class="ecard" href="#lop-${n}-${slug}"><span class="chip" style="background:#ff3d8b">30 phút</span><h3>${t}</h3><p>Unit ${us[0]}–${us[us.length - 1]} · 25 câu · 30 phút · tự chấm điểm</p>${prog['exam:' + n + slug] ? `<span class="best">Điểm cao nhất ${(prog['exam:' + n + slug] / 10).toFixed(1).replace('.', ',')}</span>` : ''}</a>`).join('')}
        </div></div></section>` : ''}
      <section class="band"><div class="wrap">
        <h2 class="sec">Các Unit</h2>
        <div class="units">${Array.from({ length: count }, (_, i) => i + 1).map(ui => {
          const u = unitOf(n, ui); if (!u) return '';
          const nex = u.ex.reduce((s, e) => s + e.it.length, 0);
          return `<a class="unit" href="#lop-${n}-unit-${ui}">
            <div class="thumb">${ART.scene(n, ui, g.color, 't')}</div>
            <span class="no">Unit ${ui}</span><h3>${esc(u.t)}</h3>
            <span class="meta"><span>${nex ? `${nex} câu luyện tập` : 'Từ vựng & ngữ pháp'}</span><span>${u.vocab.length} từ</span></span></a>`;
        }).join('')}</div>
      </div></section>`;
  };

  /* ---------- Trang đề kiểm tra / ôn tập của lớp ---------- */
  const examPage = async (n, slug) => {
    const g = gradeInfo(n);
    await loadBank(n);
    const B = GS.bank[n];
    if (!B) return gradePage(n);
    const rev = slug.match(/^on-tap-(\d+)$/);
    const e = (EXAMS[n] || []).find(x => x[0] === slug);
    if (!rev && !e) return gradePage(n);
    const title = rev ? B.reviews[+rev[1] - 1].t : e[1];
    crumbs.innerHTML = `<a href="#">Giá sách</a><span>›</span><a href="#lop-${n}">Lớp ${n}</a><span>›</span><span>${esc(title)}</span>`;
    app.innerHTML = `<section class="uhead" style="background:${g.color}"><div class="wrap"><div class="no">Tiếng Anh ${n}</div><h1>${esc(title)}</h1></div></section><section class="band"><div class="wrap" id="pane"></div></section>`;
    const pane = document.getElementById('pane');
    if (rev) {
      const R = B.reviews[+rev[1] - 1];
      const list = () => exList(pane, R.ex.map((x, i) => ({ ...x, id: `${n}-rv${rev[1]}-${i}` })), list);
      return list();
    }
    const back = () => { location.hash = `#lop-${n}`; };
    runExam(pane, `${title} · Tiếng Anh ${n}`, 30, () => buildExam(n, e[2], FULL, n === 11), back,
      v => { const k = 'exam:' + n + slug; prog[k] = Math.max(prog[k] || 0, Math.round(v * 10)); save(); });
  };

  /* Danh sách bài tập theo dạng */
  const exList = (pane, exs, again) => {
    if (!exs.length) { pane.innerHTML = `<div class="empty"><h2>Chưa có bài tập</h2><p>Unit này hiện mới có từ vựng và ngữ pháp.</p></div>`; return; }
    const cats = Object.keys(CAT).filter(c => exs.some(e => e.c === c));
    pane.innerHTML = cats.map(c => `
      <h2 class="sec sm"><span class="dot" style="background:${CATC[c]}"></span>${CAT[c]}</h2>
      <div class="exs">${exs.map((e, i) => e.c !== c ? '' : `<button class="excard" data-i="${i}">
        <span class="ttl">${fmt(e.i.length > 120 ? e.i.slice(0, 117) + '…' : e.i)}</span>
        <span class="meta"><span>${e.it.length} câu${e.p ? ' · có đoạn văn' : ''}${e.s ? ' · có bài nghe' : ''}</span><span class="stars">${prog['ex:' + e.id] ? starHtml(starsOf(prog['ex:' + e.id])) : ''}</span></span></button>`).join('')}</div>`).join('');
    pane.querySelectorAll('.excard').forEach(b => b.onclick = () => { playExercise(pane, exs[+b.dataset.i], again); window.scrollTo({ top: pane.offsetTop - 80 }); });
  };

  /* ---------- Trang Unit ---------- */
  let st = {};
  const LEVELS = [
    { n: 1, name: 'Nhận biết', tag: 'Dễ', color: '#ff8fc8', desc: 'Nhìn từ tiếng Anh, chọn nghĩa tiếng Việt đúng.' },
    { n: 2, name: 'Ghi nhớ', tag: 'Trung bình', color: '#e85bb5', desc: 'Nhìn nghĩa tiếng Việt, chọn từ tiếng Anh đúng.' },
    { n: 3, name: 'Vận dụng', tag: 'Khá', color: '#b84ef0', desc: 'Chọn từ phù hợp để điền vào chỗ trống trong câu.' },
    { n: 4, name: 'Thành thạo', tag: 'Khó', color: '#c42f78', desc: 'Tự gõ đúng chính tả từ còn thiếu, không có lựa chọn.' }
  ];
  const head = w => w.split(/\s*[(\/]/)[0].trim();
  const buildQuiz = (u, l) => {
    const seen = new Set();
    const v = u.vocab.filter(x => { const k = head(x.w).toLowerCase(); if (seen.has(k) || !k) return false; seen.add(k); return true; });
    const pool = shuffle(v).slice(0, 10);
    const others = (x, f) => shuffle(v.filter(y => y !== x && f(y) !== f(x))).slice(0, 3).map(f);
    if (l === 3) {
      const words = new Map(v.map(x => [head(x.w).toLowerCase(), x]));
      const fromBank = shuffle(u.ex.filter(e => e.c === 'tuvung' && !e.p).flatMap(e => e.it))
        .filter(it => it.o && /_____/.test(it.q) && words.has(norm(it.o[it.a])) && !/[‹›]/.test(it.q)).slice(0, 10)
        .map(it => ({ k: 'Chọn từ điền vào chỗ trống', sent: plain(it.q), opts: it.o.map(plain), ans: plain(it.o[it.a]) }));
      const fromMine = (u.mine ? u.mine.v : []).map(([w, , ex]) => {
        const re = new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
        return re.test(ex) ? { k: 'Chọn từ điền vào chỗ trống', sent: ex.replace(re, '_____'), opts: shuffle([w, ...shuffle(u.mine.v.filter(y => y[0] !== w)).slice(0, 3).map(y => y[0])]), ans: w } : null;
      }).filter(Boolean);
      const qs = fromBank.concat(shuffle(fromMine)).slice(0, 10);
      if (qs.length >= 4) return shuffle(qs);
    }
    return pool.map(x => {
      const w = head(x.w);
      if (l === 1) return { k: 'Từ này nghĩa là gì?', big: w, sub: x.ipa, sayIt: w, opts: shuffle([x.m, ...others(x, y => y.m)]), ans: x.m };
      if (l === 2 || l === 3) return { k: 'Từ tiếng Anh nào có nghĩa là', big: x.m, opts: shuffle([w, ...others(x, y => head(y.w))]), ans: w };
      const hint = w.split('').map((c, j) => j === 0 || /[\s'-]/.test(c) ? c : '_').join(' ');
      return { k: `Gõ từ có nghĩa “${x.m}”`, sent: x.ipa || '', hint, ans: w, typed: true, sayIt: w };
    });
  };

  const unitPage = async (n, ui) => {
    const g = gradeInfo(n);
    await loadBank(n);
    const u = unitOf(n, ui);
    if (!g || !u) return gradePage(n);
    if (st.key !== `${n}-${ui}`) st = { key: `${n}-${ui}`, tab: 'tu', card: 0, flip: false, quiz: null };
    crumbs.innerHTML = `<a href="#">Giá sách</a><span>›</span><a href="#lop-${n}">Lớp ${n}</a><span>›</span><span>Unit ${ui}</span>`;
    const hasBank = u.ex.length > 0;
    const tabs = [['tu', 'Từ vựng'], hasBank && ['am', 'Ngữ âm'], ['ngu', 'Ngữ pháp'], hasBank && ['bt', 'Luyện tập'], hasBank && ['kt', 'Kiểm tra']].filter(Boolean);
    app.innerHTML = `
      <section class="uhead" style="background:${g.color}">
        <div class="banner">${ART.scene(n, ui, g.color)}</div>
        <div class="wrap">
          <div class="no">Tiếng Anh ${n} · Unit ${ui}</div>
          <h1>${esc(u.t)}</h1>
          <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" id="tab-${k}" aria-selected="${st.tab === k}" data-tab="${k}">${l}</button>`).join('')}</div>
        </div></section>
      <section class="band"><div class="wrap" id="pane"></div></section>`;
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { stopTimer(); st.tab = b.dataset.tab; st.quiz = null; unitPage(n, ui); });
    const pane = document.getElementById('pane');
    const again = () => unitPage(n, ui);
    if (st.tab === 'tu') { cards(pane, u, n, ui); }
    else if (st.tab === 'am') {
      const exs = u.ex.filter(e => e.c === 'nguam');
      pane.innerHTML = `<div class="tip"><h2>Mẹo làm bài ngữ âm</h2><p>Phần gạch chân: đọc to từng từ, so sánh âm của phần được gạch chân. Trọng âm: đếm số âm tiết, nhớ quy tắc từ 2 âm tiết (danh từ, tính từ thường nhấn âm 1; động từ thường nhấn âm 2) và các đuôi như -tion, -ic nhấn ngay trước đuôi. Bấm vào đáp án để nghe phát âm.</p></div><div id="list"></div>`;
      exList(pane.querySelector('#list'), exs, again);
    }
    else if (st.tab === 'ngu') grammar(pane, u);
    else if (st.tab === 'bt') exList(pane, u.ex.filter(e => e.c !== 'nguam'), again);
    else testsTab(pane, u, n, ui, again);
  };

  const testsTab = (pane, u, n, ui, back) => {
    const exams = [
      { k: 'nhanh', t: 'Kiểm tra nhanh 15 phút', d: '20 câu trộn từ ngữ âm, từ vựng, ngữ pháp, giao tiếp và viết.', min: 15, make: () => buildExam(n, [ui], QUICK, false), c: '#d14df0' },
      ...u.tests.map(t => ({ k: 'so' + t.n, t: `Đề kiểm tra Unit ${ui} số ${t.n}`, d: '20–25 câu theo cấu trúc đề thi, có giải thích.', min: 30, make: () => fromTest(t), c: '#ff3d8b' })),
      ...(u.tests.length ? [] : [{ k: 'unit', t: `Đề kiểm tra Unit ${ui}`, d: '25 câu trộn ngẫu nhiên, có đoạn văn đọc hiểu.', min: 30, make: () => buildExam(n, [ui], FULL, false), c: '#ff3d8b' }])
    ];
    const key = e => `kt:${n}-${ui}-${e.k}`;
    pane.innerHTML = `<div class="ecards">${exams.map((e, i) => `<button class="ecard" data-i="${i}"><span class="chip" style="background:${e.c}">${e.min} phút</span><h3>${esc(e.t)}</h3><p>${esc(e.d)}</p>${prog[key(e)] ? `<span class="best">Điểm cao nhất ${(prog[key(e)] / 10).toFixed(1).replace('.', ',')}</span>` : ''}</button>`).join('')}</div>`;
    pane.querySelectorAll('.ecard').forEach(b => b.onclick = () => {
      const e = exams[+b.dataset.i];
      runExam(pane, e.t, e.min, e.make, back, v => { prog[key(e)] = Math.max(prog[key(e)] || 0, Math.round(v * 10)); save(); });
      window.scrollTo({ top: 0 });
    });
  };

  const cards = (pane, u, n, ui) => {
    const v = u.vocab; if (!v.length) { pane.innerHTML = '<p>Chưa có từ vựng.</p>'; return; }
    if (st.quiz) return runQuiz(pane, n, ui, u);
    const i = Math.min(st.card, v.length - 1), w = v[i];
    pane.innerHTML = `
      <div class="fc">
        <div>
          <div class="card ${st.flip ? 'flip' : ''}" id="card" tabindex="0" role="button" aria-label="Lật thẻ">
            <div class="in">
              <div class="face front"><div class="w">${esc(head(w.w))}</div>${w.ipa ? `<div class="ipa">${esc(w.ipa)}</div>` : ''}${w.ty ? `<div class="ty">${esc(w.ty)}</div>` : ''}<button class="btn say" id="say">Nghe phát âm</button><div class="hint">Chạm vào thẻ để lật</div></div>
              <div class="face back"><div class="m">${esc(w.m)}</div>${w.ex ? `<div class="e">${esc(w.ex)}</div>` : `<div class="e">${esc(w.w)}</div>`}<div class="hint">Chạm để lật lại</div></div>
            </div>
          </div>
          <div class="cardnav">
            <button class="btn alt" id="prev" ${i === 0 ? 'disabled' : ''}>Trước</button>
            <span class="count">${i + 1} / ${v.length}</span>
            <button class="btn" id="next" ${i === v.length - 1 ? 'disabled' : ''}>Tiếp</button>
          </div>
          <h2 class="sec sm" style="margin-top:26px">Luyện từ vựng 4 cấp độ</h2>
          <div class="levels">${LEVELS.map(l => { const b = best(n, ui, l.n); return `<button class="level" data-l="${l.n}">
            <span class="tagl" style="background:${l.color}">Cấp ${l.n} · ${l.tag}</span><h3>${l.name}</h3><p>${l.desc}</p>
            <div class="bar"><i style="width:${b}%;background:${l.color}"></i></div>
            <span class="best"><span>${b ? 'Cao nhất ' + b + '%' : 'Chưa làm'}</span><span class="stars">${starHtml(starsOf(b))}</span></span></button>`; }).join('')}</div>
        </div>
        <div>
          <h2 class="sec sm">Bảng từ vựng (${v.length})</h2>
          <div class="scroll"><table class="words"><thead><tr><th>Từ</th><th>Phiên âm</th><th>Nghĩa</th></tr></thead><tbody>
          ${v.map((x, j) => `<tr data-j="${j}"><td><b>${esc(x.w)}</b>${x.ty ? ` <small>${esc(x.ty)}</small>` : ''}</td><td class="ipa2">${esc(x.ipa || '')}</td><td>${esc(x.m)}</td></tr>`).join('')}
          </tbody></table></div>
        </div>
      </div>`;
    const card = pane.querySelector('#card');
    const flip = () => { st.flip = !st.flip; card.classList.toggle('flip', st.flip); };
    card.onclick = e => { if (e.target.id !== 'say') flip(); };
    card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } };
    pane.querySelector('#say').onclick = () => say(head(w.w));
    const go = d => { st.card = Math.max(0, Math.min(v.length - 1, i + d)); st.flip = false; cards(pane, u, n, ui); };
    pane.querySelector('#prev').onclick = () => go(-1);
    pane.querySelector('#next').onclick = () => go(1);
    pane.querySelectorAll('tr[data-j]').forEach(r => r.onclick = () => { st.card = +r.dataset.j; st.flip = false; cards(pane, u, n, ui); window.scrollTo({ top: pane.offsetTop - 80 }); });
    pane.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const l = +b.dataset.l; st.quiz = { l, qs: buildQuiz(u, l), i: 0, right: 0 }; runQuiz(pane, n, ui, u); });
  };

  const runQuiz = (pane, n, ui, u) => {
    const q = st.quiz, L = LEVELS[q.l - 1];
    const restart = l => { st.quiz = { l, qs: buildQuiz(u, l), i: 0, right: 0 }; runQuiz(pane, n, ui, u); };
    if (q.i >= q.qs.length) {
      const pct = Math.round(q.right / q.qs.length * 100);
      if (!q.saved) { setBest(`${n}-${ui}-L${q.l}`, pct); q.saved = true; }
      const nextL = q.l < 4 ? LEVELS[q.l] : null;
      pane.innerHTML = `<div class="quiz"><div class="result">
        <span>Cấp ${q.l} · ${L.name}</span><div class="score">${q.right}/${q.qs.length}</div><div class="stars">${starHtml(starsOf(pct))}</div>
        <p>${pct >= 90 ? 'Xuất sắc! Em đã sẵn sàng lên cấp tiếp theo.' : pct >= 70 ? 'Làm tốt lắm! Thử lại để đạt 3 sao nhé.' : 'Cố gắng lên! Xem lại thẻ từ rồi làm lại nhé.'}</p>
        <div class="row"><button class="btn hot" id="again">Làm lại</button>${nextL ? `<button class="btn alt" id="up">Lên cấp ${nextL.n}: ${nextL.name}</button>` : ''}<button class="btn alt" id="back">Về thẻ từ</button></div></div></div>`;
      pane.querySelector('#again').onclick = () => restart(q.l);
      if (nextL) pane.querySelector('#up').onclick = () => restart(nextL.n);
      pane.querySelector('#back').onclick = () => { st.quiz = null; cards(pane, u, n, ui); };
      return;
    }
    const c = q.qs[q.i];
    pane.innerHTML = `<div class="quiz">
      <div class="qtop"><span class="chip" style="background:${L.color}">Cấp ${q.l} · ${L.tag}</span><span class="count">Câu ${q.i + 1} / ${q.qs.length} · Đúng ${q.right}</span></div>
      <div class="bar" style="margin-bottom:14px"><i style="width:${q.i / q.qs.length * 100}%;background:${L.color}"></i></div>
      <div class="qprompt"><div class="k">${esc(c.k)}</div>
        ${c.big ? `<div class="big">${esc(c.big)}</div>` : ''}${c.sub ? `<div class="k">${esc(c.sub)}</div>` : ''}
        ${c.sent ? `<div class="sent">${esc(c.sent)}</div>` : ''}
        ${c.sayIt && !c.typed ? `<button class="btn alt" id="sayq" style="margin-top:10px">Nghe</button>` : ''}
        ${c.hint ? `<div class="k" style="margin-top:10px">Gợi ý: ${esc(c.hint)}</div>` : ''}</div>
      ${c.typed ? `<form class="type" id="tf"><input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu trả lời"><button class="btn" type="submit">Kiểm tra</button></form>`
        : `<div class="opts">${c.opts.map((o, j) => `<button class="opt" data-o="${j}">${esc(o)}</button>`).join('')}</div>`}
      <div class="fb" id="fb" aria-live="polite"></div>
      <div class="row"><button class="btn" id="nx" hidden>${q.i === q.qs.length - 1 ? 'Xem kết quả' : 'Câu tiếp'}</button><button class="btn alt" id="quit">Thoát</button></div></div>`;
    const fb = pane.querySelector('#fb'), nx = pane.querySelector('#nx');
    const finish = ok => { if (ok) q.right++; fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.textContent = ok ? 'Chính xác!' : `Chưa đúng. Đáp án: ${c.ans}`; nx.hidden = false; nx.focus(); };
    if (c.sayIt && !c.typed) pane.querySelector('#sayq').onclick = () => say(c.sayIt);
    if (c.typed) {
      const inp = pane.querySelector('#ans'); inp.focus();
      pane.querySelector('#tf').onsubmit = e => { e.preventDefault(); if (inp.disabled || !inp.value.trim()) return; inp.disabled = true; finish(norm(inp.value) === norm(c.ans)); say(c.ans); };
    } else pane.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const ok = c.opts[+b.dataset.o] === c.ans;
      pane.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (c.opts[+x.dataset.o] === c.ans) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong'); finish(ok);
    });
    nx.onclick = () => { q.i++; runQuiz(pane, n, ui, u); };
    pane.querySelector('#quit').onclick = () => { st.quiz = null; cards(pane, u, n, ui); };
  };

  const grammar = (pane, u) => {
    const g = u.mine && u.mine.g;
    const th = u.theory.filter(b => b.h || b.t || (b.p && b.p.trim()));
    const block = b => b.h ? `<h3>${esc(b.h)}</h3>`
      : b.t ? `<div class="scroll"><table class="tt">${b.t.map((r, i) => `<tr>${r.map(c => i === 0 && b.t.length > 1 ? `<th>${fmt(c)}</th>` : `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</table></div>`
      : /^[-+•–]\s*/.test(b.p) ? `<p class="li">${fmt(b.p.replace(/^[-+•–]\s*/, ''))}</p>` : /^E\.?g\.?/i.test(b.p) ? `<p class="eg">${fmt(b.p)}</p>` : `<p>${fmt(b.p)}</p>`;
    pane.innerHTML = `<div class="gram">
      <div>${g ? `<div class="rule"><h2>${esc(g.t)}</h2><div class="f">${esc(g.f)}</div><p>${esc(g.n)}</p><ul>${g.ex.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
        ${g ? `<h2 class="sec sm" style="margin-top:22px">Bài tập nhanh</h2><div class="gq" id="gq">${g.q.map((q, i) => itemHtml({ q: q[0], o: q[1], a: q[2], x: q[3] }, i + 1, i)).join('')}</div>` : ''}</div>
      <div class="theory">${th.length ? `<h2 class="sec sm">Lý thuyết chi tiết</h2>${th.map(block).join('')}` : ''}</div></div>`;
    if (g) pane.querySelectorAll('#gq .gitem').forEach(box => {
      const q = g.q[+box.dataset.uid], it = { q: q[0], o: q[1], a: q[2], x: q[3] };
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => showResult(box, it, b.dataset.j, +b.dataset.j === it.a, { c: 'tuvung', i: '' }));
    });
  };

  /* ---------- Điều hướng ---------- */
  const route = () => {
    stopTimer();
    const h = location.hash.slice(1);
    let m;
    if ((m = h.match(/^lop-(\d+)-unit-(\d+)$/))) unitPage(+m[1], +m[2]);
    else if ((m = h.match(/^lop-(\d+)-((?:de-(?:giua|cuoi)-ky-\d)|(?:on-tap-\d+))$/))) examPage(+m[1], m[2]);
    else if ((m = h.match(/^lop-(\d+)$/))) gradePage(+m[1]);
    else home();
  };
  /* Có đăng nhập thì js/auth.js gọi GS.start() sau khi học sinh vào; không có thì chạy ngay. */
  let started = false;
  GS.start = () => {
    if (!started) { started = true; window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); }); }
    route();
  };
  if (!GS.needLogin) GS.start();
}
