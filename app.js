// ════════════════════════════════════════════════════
//  APP.JS – Logic chính của Phiếu Học Phí
// ════════════════════════════════════════════════════

// ═══════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════
let subjects  = [{name:'Toán', price:100000, sessions:''}, {name:'Anh', price:300000, sessions:''}];
let dates     = [];
let qrData    = null;   // base64 of current QR in form
let pmQrData  = null;   // QR in payment modal
let invoices  = JSON.parse(localStorage.getItem('phieu_invoices') || '[]');
let payments  = [];     // loaded from CONFIG + runtime additions
let comments  = [];     // loaded from CONFIG + runtime additions
let currentViewId = null;

// ═══════════════════════════════════════════════
//  BOOT
// ═══════════════════════════════════════════════
window.onload = () => {
  // Load CONFIG data into runtime state
  payments = CONFIG.payments.map((p,i) => ({...p, id: 'cfg-'+i, isDefault: i===0}));
  comments = CONFIG.comments.map((c,i) => ({...c, id: 'cfg-'+i}));

  // Load any runtime additions from sessionStorage
  const sp = sessionStorage.getItem('runtime_payments');
  const sc = sessionStorage.getItem('runtime_comments');
  if (sp) JSON.parse(sp).forEach(p => payments.push(p));
  if (sc) JSON.parse(sc).forEach(c => comments.push(c));

  // Set form defaults
  const now = new Date();
  document.getElementById('f-month').value =
    now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0');
  document.getElementById('f-center').value = CONFIG.centerName;
  document.getElementById('f-site').value   = CONFIG.website;

  // Build payment selector
  buildPaymentSelect();

  // Init QR drag/drop
  initDrop('qr-zone', d => { qrData = d; showQrPrev(d); renderPhieu(); });
  initDrop('pm-qr-zone', d => { pmQrData = d; showPmQrPrev(d); });

  // Check session
  if (sessionStorage.getItem('logged_in') === '1') showApp();
  else showLogin();
};

// ═══════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════
function showLogin() {
  document.getElementById('screen-login').classList.add('active');
  document.getElementById('screen-app').classList.remove('active');
  setTimeout(() => document.getElementById('login-pw').focus(), 100);
}
function showApp() {
  document.getElementById('screen-login').classList.remove('active');
  document.getElementById('screen-app').classList.add('active');
  buildPresetChips();
  renderSubjects();
  renderPhieu();
}
function doLogin() {
  const pw = document.getElementById('login-pw').value;
  const err = document.getElementById('login-err');
  if (pw === CONFIG.password) {
    sessionStorage.setItem('logged_in','1');
    err.classList.remove('show');
    showApp();
  } else {
    err.classList.add('show');
    document.getElementById('login-pw').value = '';
    document.getElementById('login-pw').focus();
  }
}
function doLogout() {
  sessionStorage.removeItem('logged_in');
  document.getElementById('login-pw').value = '';
  showLogin();
}
function toggleEye() {
  const inp = document.getElementById('login-pw');
  const btn = document.getElementById('eye-btn');
  inp.type = inp.type === 'password' ? 'text' : 'password';
  btn.textContent = inp.type === 'password' ? '👁️' : '🙈';
}
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('screen-login').classList.contains('active')) doLogin();
});

// ═══════════════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════════════
function showPage(name) {
  ['create','history','settings'].forEach(p => {
    document.getElementById('page-'+p).style.display = p===name ? (p==='create' ? 'grid' : 'block') : 'none';
    document.getElementById('nav-'+p).classList.toggle('active', p===name);
  });
  if (name==='history') renderHistory();
  if (name==='settings') { renderCommentsTable(); renderPaymentsTable(); }
}

// ═══════════════════════════════════════════════
//  SUBJECTS
// ═══════════════════════════════════════════════
function renderSubjects() {
  document.getElementById('subj-wrap').innerHTML = subjects.map((s,i) => `
    <div class="subj-block">
      <button class="rm" onclick="removeSubj(${i})">✕</button>
      <div class="g2">
        <div class="field">
          <label class="lbl">Tên môn</label>
          <input type="text" value="${esc(s.name)}" oninput="updSubj(${i},'name',this.value)" placeholder="VD: Toán">
        </div>
        <div class="field">
          <label class="lbl">Học phí (₫)</label>
          <input type="number" value="${s.price}" oninput="updSubj(${i},'price',this.value)" placeholder="100000">
        </div>
      </div>
      <div class="field">
        <label class="lbl">Số buổi (tùy chọn — VD: B1: 7 | B2: 5)</label>
        <input type="text" value="${esc(s.sessions)}" oninput="updSubj(${i},'sessions',this.value)" placeholder="B1: 7 | B2: 5">
      </div>
    </div>`).join('');
}
function addSubject() { subjects.push({name:'',price:0,sessions:''}); renderSubjects(); renderPhieu(); }
function removeSubj(i) { subjects.splice(i,1); renderSubjects(); renderPhieu(); }
function updSubj(i,k,v) { subjects[i][k] = k==='price' ? parseInt(v)||0 : v; renderPhieu(); }

// ═══════════════════════════════════════════════
//  DATES
// ═══════════════════════════════════════════════
function addDate() {
  const v = document.getElementById('f-date').value;
  if (!v || dates.includes(v)) return;
  dates.push(v); dates.sort(); renderDates(); renderPhieu();
}
function removeDate(d) { dates = dates.filter(x=>x!==d); renderDates(); renderPhieu(); }
function renderDates() {
  document.getElementById('dpills').innerHTML = dates.map(d => {
    const [,mm,dd] = d.split('-');
    return `<div class="dpill">${dd}/${mm}<span onclick="removeDate('${d}')">×</span></div>`;
  }).join('');
}

// ═══════════════════════════════════════════════
//  PRESET COMMENTS
// ═══════════════════════════════════════════════
function buildPresetChips() {
  document.getElementById('preset-chips').innerHTML = comments.map((c,i) =>
    `<button class="chip" id="chip-${i}" onclick="pickChip(${i})">${c.text.length>42 ? c.text.slice(0,40)+'…' : c.text}</button>`
  ).join('');
}
function pickChip(i) {
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
  document.getElementById('chip-'+i)?.classList.add('on');
  document.getElementById('f-nxet').value = comments[i].text;
  renderPhieu();
}

// ═══════════════════════════════════════════════
//  PAYMENT SELECT
// ═══════════════════════════════════════════════
function buildPaymentSelect() {
  const sel = document.getElementById('f-payment');
  sel.innerHTML = '<option value="">— Không chọn —</option>';
  payments.forEach((p,i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = p.label + (p.isDefault ? ' ⭐' : '');
    sel.appendChild(opt);
  });
  // Select default
  const defIdx = payments.findIndex(p => p.isDefault);
  if (defIdx >= 0) { sel.value = defIdx; fillPaymentFields(defIdx); }
}
function onPaymentChange() {
  const idx = document.getElementById('f-payment').value;
  if (idx === '') { clearPaymentFields(); return; }
  fillPaymentFields(parseInt(idx));
}
function fillPaymentFields(idx) {
  const p = payments[idx];
  if (!p) return;
  document.getElementById('f-bank').value = p.bankName || '';
  document.getElementById('f-acc').value  = p.accountNo || '';
  document.getElementById('f-acc-name').value = p.accountName || '';
  if (p.qrImage) { qrData = p.qrImage; showQrPrev(p.qrImage); }
  else { removeQr(); }
  renderPhieu();
}
function clearPaymentFields() {
  document.getElementById('f-bank').value = '';
  document.getElementById('f-acc').value  = '';
  document.getElementById('f-acc-name').value = '';
  removeQr(); renderPhieu();
}

// ═══════════════════════════════════════════════
//  QR (form)
// ═══════════════════════════════════════════════
function handleQr(e) { loadFile(e.target.files[0], d => { qrData=d; showQrPrev(d); renderPhieu(); }); }
function showQrPrev(src) {
  document.getElementById('qr-img-prev').src = src;
  document.getElementById('qr-prev').style.display = 'block';
  document.getElementById('qr-zone').style.display = 'none';
}
function removeQr() {
  qrData = null;
  document.getElementById('qr-prev').style.display = 'none';
  document.getElementById('qr-zone').style.display = 'block';
  document.getElementById('qr-file').value = '';
  renderPhieu();
}
// QR (payment modal)
function handlePmQr(e) { loadFile(e.target.files[0], d => { pmQrData=d; showPmQrPrev(d); }); }
function showPmQrPrev(src) {
  document.getElementById('pm-qr-img').src = src;
  document.getElementById('pm-qr-prev').style.display = 'block';
  document.getElementById('pm-qr-zone').style.display = 'none';
}
function clearPmQr() {
  pmQrData = null;
  document.getElementById('pm-qr-prev').style.display = 'none';
  document.getElementById('pm-qr-zone').style.display = 'block';
  document.getElementById('pm-qr-file').value = '';
}

// Generic file reader
function loadFile(file, cb) {
  if (!file || !file.type.startsWith('image/')) return;
  const r = new FileReader();
  r.onload = e => cb(e.target.result);
  r.readAsDataURL(file);
}

// Drag & drop helper
function initDrop(zoneId, cb) {
  const z = document.getElementById(zoneId);
  if (!z) return;
  z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('drag'); });
  z.addEventListener('dragleave', () => z.classList.remove('drag'));
  z.addEventListener('drop', e => {
    e.preventDefault(); z.classList.remove('drag');
    const f = e.dataTransfer.files[0];
    if (f) loadFile(f, cb);
  });
}

// ═══════════════════════════════════════════════
//  RENDER PHIEU
// ═══════════════════════════════════════════════
function renderPhieu() {
  const html = buildPhieuHtml({
    center:   document.getElementById('f-center').value,
    month:    document.getElementById('f-month').value,
    student:  document.getElementById('f-student').value,
    subjects, dates,
    comment:  document.getElementById('f-nxet').value,
    bank:     document.getElementById('f-bank').value,
    acc:      document.getElementById('f-acc').value,
    accName:  document.getElementById('f-acc-name').value,
    qr:       qrData,
    site:     document.getElementById('f-site').value,
  });
  document.getElementById('phieu-preview').innerHTML = html;
}

function buildPhieuHtml(d) {
  const total = (d.subjects||[]).reduce((s,x)=>s+(parseInt(x.price)||0),0);

  const subjRows = (d.subjects||[]).map(s => `
    <div class="ph-row"><span class="ph-lbl">💎 ${esc(s.name||'—')}</span><span class="ph-val ac">${vnd(parseInt(s.price)||0)}</span></div>
    ${s.sessions ? `<div class="ph-row" style="font-size:.8rem;opacity:.85">
      <span class="ph-lbl">📝 Số buổi</span><span class="ph-val">${esc(s.sessions)}</span></div>` : ''}
  `).join('');

  const pillsHtml = (d.dates||[]).map(dt => {
    const [,mm,dd] = dt.split('-');
    return `<span class="ph-pill">${dd}/${mm}</span>`;
  }).join('');

  const qrBlock = (d.qr || d.bank || d.acc) ? `
    <div class="ph-qr">
      <div class="ph-qr-t">Mã thanh toán</div>
      ${d.qr ? `<img src="${d.qr}" alt="QR">` : ''}
      ${d.bank ? `<div class="ph-qr-bank">${esc(d.bank)}</div>` : ''}
      ${d.acc  ? `<div class="ph-qr-acc">${esc(d.acc)}</div>` : ''}
      ${d.accName ? `<div class="ph-qr-name">${esc(d.accName)}</div>` : ''}
    </div>` : '';

  return `<div class="phieu" id="the-phieu">
    <div class="ph-head">
      <div class="ph-center">${esc(d.center||CONFIG.centerName)}</div>
      <div class="ph-title">PHIẾU HỌC PHÍ</div>
      <div class="ph-month">${fmtMonth(d.month)}</div>
    </div>
    <div class="ph-body">
      <div class="ph-row"><span class="ph-lbl">🧸 Học sinh</span><span class="ph-val">${esc(d.student||'—')}</span></div>
      ${subjRows}
      <div class="ph-tong">
        <div class="ph-tong-l">Tổng học phí</div>
        <div class="ph-tong-v">${total.toLocaleString('vi-VN')} <span style="font-size:1.1rem">₫</span></div>
      </div>
      ${pillsHtml ? `<div class="ph-ngay"><div class="ph-ngay-t">Ngày đi học</div><div class="ph-ngay-pills">${pillsHtml}</div></div>` : ''}
      ${d.comment ? `<div class="ph-nxet"><div class="ph-nxet-t">— Nhận xét —</div>${esc(d.comment)}</div>` : ''}
      ${qrBlock}
    </div>
    <div class="ph-foot">${esc(d.site||CONFIG.website)}</div>
  </div>`;
}

// ═══════════════════════════════════════════════
//  SAVE / HISTORY
// ═══════════════════════════════════════════════
function saveInvoice() {
  const student = document.getElementById('f-student').value.trim();
  if (!student) { toast('Vui lòng nhập tên học sinh', true); return; }
  const total = subjects.reduce((s,x)=>s+(parseInt(x.price)||0),0);
  const inv = {
    id: Date.now(),
    center:  document.getElementById('f-center').value,
    month:   document.getElementById('f-month').value,
    student,
    subjects: JSON.parse(JSON.stringify(subjects)),
    dates:   [...dates],
    comment: document.getElementById('f-nxet').value,
    bank:    document.getElementById('f-bank').value,
    acc:     document.getElementById('f-acc').value,
    accName: document.getElementById('f-acc-name').value,
    qr:      qrData,
    site:    document.getElementById('f-site').value,
    total,
    savedAt: new Date().toISOString(),
  };
  invoices.unshift(inv);
  localStorage.setItem('phieu_invoices', JSON.stringify(invoices));
  toast('✅ Đã lưu phiếu của ' + student);
}

// ═══════════════════════════════════════════════
//  HISTORY RENDER
// ═══════════════════════════════════════════════
function renderHistory() {
  const q = document.getElementById('hist-search').value.toLowerCase();
  const filtered = invoices.filter(i => i.student.toLowerCase().includes(q));
  document.getElementById('hist-count').textContent = `${filtered.length} phiếu`;

  if (!filtered.length) {
    document.getElementById('hist-body').innerHTML =
      '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--muted)">Chưa có phiếu nào</td></tr>';
    return;
  }
  document.getElementById('hist-body').innerHTML = filtered.map((inv, i) => `
    <tr>
      <td style="color:var(--muted);font-size:.78rem">${i+1}</td>
      <td><strong>${esc(inv.student)}</strong></td>
      <td>${fmtMonth(inv.month)}</td>
      <td style="font-size:.8rem;color:var(--muted)">${esc(inv.center||'')}</td>
      <td style="font-weight:700;color:var(--teal)">${vnd(inv.total)}</td>
      <td style="font-size:.78rem;color:var(--muted)">${fmtDate(inv.savedAt)}</td>
      <td style="display:flex;gap:5px">
        <button class="btn btn-o btn-sm" onclick="viewInvoice(${inv.id})">👁️</button>
        <button class="btn btn-d btn-sm" onclick="deleteInvoice(${inv.id})">🗑️</button>
      </td>
    </tr>`).join('');
}

function viewInvoice(id) {
  const inv = invoices.find(i => i.id === id);
  if (!inv) return;
  currentViewId = id;
  document.getElementById('modal-view-body').innerHTML = buildPhieuHtml({
    center:  inv.center, month: inv.month, student: inv.student,
    subjects:inv.subjects, dates: inv.dates, comment: inv.comment,
    bank:inv.bank, acc:inv.acc, accName:inv.accName, qr:inv.qr, site:inv.site
  });
  document.getElementById('modal-del-btn').onclick = () => { deleteInvoice(id); closeModal('modal-view'); };
  openModal('modal-view');
}

function deleteInvoice(id) {
  if (!confirm('Xóa phiếu này?')) return;
  invoices = invoices.filter(i => i.id !== id);
  localStorage.setItem('phieu_invoices', JSON.stringify(invoices));
  toast('🗑️ Đã xóa phiếu');
  renderHistory();
}
function clearAllHistory() {
  if (!confirm('Xóa toàn bộ lịch sử phiếu?')) return;
  invoices = [];
  localStorage.setItem('phieu_invoices', '[]');
  toast('🗑️ Đã xóa tất cả');
  renderHistory();
}

// ═══════════════════════════════════════════════
//  DOWNLOAD PNG
// ═══════════════════════════════════════════════
async function downloadPng() {
  const el = document.getElementById('the-phieu');
  if (!el) { toast('Chưa có phiếu để tải', true); return; }
  toast('⏳ Đang tạo ảnh...');
  try {
    const canvas = await html2canvas(el, { scale: 3, useCORS: true, backgroundColor: '#fff' });
    const a = document.createElement('a');
    const name = document.getElementById('f-student').value.trim() || 'phieu';
    a.href = canvas.toDataURL('image/png');
    a.download = 'phieu-hoc-phi-' + name.replace(/\s+/g,'-') + '.png';
    a.click();
    toast('✅ Đã tải ảnh PNG');
  } catch(e) { toast('Lỗi tạo ảnh: ' + e.message, true); }
}

async function downloadFromModal() {
  const el = document.getElementById('modal-view-body').querySelector('.phieu');
  if (!el) return;
  toast('⏳ Đang tạo ảnh...');
  const canvas = await html2canvas(el, { scale: 3, useCORS: true, backgroundColor: '#fff' });
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'phieu-hoc-phi-' + (currentViewId||Date.now()) + '.png';
  a.click();
  toast('✅ Đã tải ảnh PNG');
}

// ═══════════════════════════════════════════════
//  SETTINGS – COMMENTS
// ═══════════════════════════════════════════════
function renderCommentsTable() {
  document.getElementById('comments-tbl').innerHTML = comments.map((c,i) => `
    <tr>
      <td>${esc(c.text)}</td>
      <td><span class="badge badge-t">${esc(c.cat)}</span></td>
      <td style="display:flex;gap:5px">
        <button class="btn btn-o btn-sm" onclick='openEditComment(${i})'>✏️</button>
        <button class="btn btn-d btn-sm" onclick="deleteComment(${i})">🗑️</button>
      </td>
    </tr>`).join('');
}
function addComment() {
  const text = document.getElementById('nc-text').value.trim();
  const cat  = document.getElementById('nc-cat').value;
  if (!text) { toast('Nhập nội dung nhận xét', true); return; }
  comments.push({ id: 'rt-'+Date.now(), text, cat });
  syncRuntimeComments();
  buildPresetChips();
  renderCommentsTable();
  document.getElementById('nc-text').value = '';
  toast('✅ Đã thêm nhận xét');
}
function openEditComment(i) {
  document.getElementById('ec-idx').value = i;
  document.getElementById('ec-text').value = comments[i].text;
  document.getElementById('ec-cat').value  = comments[i].cat;
  openModal('modal-cmt');
}
function saveEditComment() {
  const i = parseInt(document.getElementById('ec-idx').value);
  comments[i].text = document.getElementById('ec-text').value.trim();
  comments[i].cat  = document.getElementById('ec-cat').value;
  syncRuntimeComments();
  buildPresetChips();
  renderCommentsTable();
  closeModal('modal-cmt');
  toast('✅ Đã cập nhật');
}
function deleteComment(i) {
  if (!confirm('Xóa nhận xét này?')) return;
  comments.splice(i,1);
  syncRuntimeComments();
  buildPresetChips();
  renderCommentsTable();
  toast('🗑️ Đã xóa');
}
function syncRuntimeComments() {
  const rt = comments.filter(c => !String(c.id).startsWith('cfg-'));
  sessionStorage.setItem('runtime_comments', JSON.stringify(rt));
}

// ═══════════════════════════════════════════════
//  SETTINGS – PAYMENTS
// ═══════════════════════════════════════════════
function renderPaymentsTable() {
  document.getElementById('payments-tbl').innerHTML = payments.map((p,i) => `
    <tr>
      <td><strong>${esc(p.label)}</strong></td>
      <td>${esc(p.bankName||'—')}</td>
      <td style="font-family:monospace;font-size:.82rem">${esc(p.accountNo||'—')}</td>
      <td>${p.qrImage ? '✅' : '—'}</td>
      <td>${p.isDefault ? '<span class="badge badge-g">⭐ Mặc định</span>' : ''}</td>
      <td style="display:flex;gap:5px">
        <button class="btn btn-o btn-sm" onclick="editPayment(${i})">✏️</button>
        <button class="btn btn-d btn-sm" onclick="deletePayment(${i})">🗑️</button>
      </td>
    </tr>`).join('');
}
function openPayModal(editIdx) {
  pmQrData = null;
  document.getElementById('pay-modal-title').textContent = editIdx !== undefined ? '✏️ Sửa tài khoản' : '➕ Thêm tài khoản thanh toán';
  document.getElementById('pay-edit-idx').value = editIdx !== undefined ? editIdx : '';
  document.getElementById('pm-label').value = '';
  document.getElementById('pm-bank').value  = '';
  document.getElementById('pm-acc').value   = '';
  document.getElementById('pm-name').value  = '';
  document.getElementById('pm-default').checked = false;
  clearPmQr();

  if (editIdx !== undefined) {
    const p = payments[editIdx];
    document.getElementById('pm-label').value = p.label;
    document.getElementById('pm-bank').value  = p.bankName || '';
    document.getElementById('pm-acc').value   = p.accountNo || '';
    document.getElementById('pm-name').value  = p.accountName || '';
    document.getElementById('pm-default').checked = !!p.isDefault;
    if (p.qrImage) { pmQrData = p.qrImage; showPmQrPrev(p.qrImage); }
  }
  openModal('modal-pay');
}
function editPayment(i) { openPayModal(i); }
function savePayment() {
  const label = document.getElementById('pm-label').value.trim();
  if (!label) { toast('Nhập nhãn tài khoản', true); return; }
  const isDefault = document.getElementById('pm-default').checked;
  if (isDefault) payments.forEach(p => p.isDefault = false);
  const p = {
    id: 'rt-'+Date.now(), label,
    bankName:    document.getElementById('pm-bank').value.trim(),
    accountNo:   document.getElementById('pm-acc').value.trim(),
    accountName: document.getElementById('pm-name').value.trim(),
    qrImage:     pmQrData || '',
    isDefault,
  };
  const editIdx = document.getElementById('pay-edit-idx').value;
  if (editIdx !== '') payments[parseInt(editIdx)] = {...payments[parseInt(editIdx)], ...p};
  else payments.push(p);
  syncRuntimePayments();
  buildPaymentSelect();
  renderPaymentsTable();
  closeModal('modal-pay');
  toast('✅ Đã lưu tài khoản');
}
function deletePayment(i) {
  if (!confirm('Xóa tài khoản này?')) return;
  payments.splice(i,1);
  syncRuntimePayments();
  buildPaymentSelect();
  renderPaymentsTable();
  toast('🗑️ Đã xóa');
}
function syncRuntimePayments() {
  const rt = payments.filter(p => !String(p.id).startsWith('cfg-'));
  sessionStorage.setItem('runtime_payments', JSON.stringify(rt));
}

// ═══════════════════════════════════════════════
//  SETTINGS TABS
// ═══════════════════════════════════════════════
function switchStab(btn, tabId) {
  document.querySelectorAll('.stab').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  ['stab-comments','stab-payments'].forEach(id =>
    document.getElementById(id).style.display = id===tabId ? 'block' : 'none'
  );
}

// ═══════════════════════════════════════════════
//  MODAL HELPERS
// ═══════════════════════════════════════════════
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.modal-bg').forEach(bg =>
  bg.addEventListener('click', e => { if (e.target===bg) bg.classList.remove('open'); })
);

// ═══════════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════════
let _toastTimer;
function toast(msg, isErr=false) {
  clearTimeout(_toastTimer);
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show' + (isErr ? ' err' : '');
  _toastTimer = setTimeout(() => t.className = '', 3200);
}

// ═══════════════════════════════════════════════
//  UTILS
// ═══════════════════════════════════════════════
function esc(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
}
function vnd(n) { return Number(n).toLocaleString('vi-VN') + ' ₫'; }
function fmtMonth(v) {
  if (!v) return '—';
  const [y,m] = v.split('-');
  return 'Tháng ' + parseInt(m) + ' / ' + y;
}
function fmtDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear();
}
