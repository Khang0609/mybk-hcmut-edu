const STORAGE_KEY = 'dkmh_hk262_d2_state_v1';
const MAX_CREDITS = 24;
const PAGE_SIZE = 50;

const state = {
  dataset: null,
  courseById: new Map(),
  groupById: new Map(),
  filteredCourses: [],
  expandedCourseIds: new Set(),
  currentPage: 1,
  registrations: [], // [{ ketquaId, monHocId, nlmhId, createdAt }]
  history: [],       // [{ time, action, maMH, tenMH, nhomLop, detail }]
  confirmed: false,
  nextKetquaId: 900001
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeText(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function notify(clazz, msg) {
  const container = document.getElementById('toastContainer');
  const map = {
    success: { cls: 'toast-info', icon: 'fa-check' },
    notice: { cls: 'toast-warning', icon: 'fa-exclamation-triangle' },
    warning: { cls: 'toast-warning', icon: 'fa-exclamation-triangle' },
    error: { cls: 'toast-danger', icon: 'fa-ban' }
  };
  const cfg = map[String(clazz).toLowerCase()] || map.notice;
  const el = document.createElement('div');
  el.className = `toast ${cfg.cls}`;
  el.innerHTML = `<i class="fa ${cfg.icon}"></i><div>${msg}</div>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), clazz.toLowerCase() === 'error' ? 7000 : 4000);
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.registrations)) state.registrations = saved.registrations;
    if (Array.isArray(saved.history)) state.history = saved.history;
    state.confirmed = Boolean(saved.confirmed);
    if (typeof saved.nextKetquaId === 'number') state.nextKetquaId = saved.nextKetquaId;
  } catch (e) {
    console.warn('Could not restore saved state:', e);
  }
}

function savePersistedState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    registrations: state.registrations,
    history: state.history,
    confirmed: state.confirmed,
    nextKetquaId: state.nextKetquaId
  }));
}

function addHistory(action, course, group, detail) {
  state.history.unshift({
    time: new Date().toLocaleString('vi-VN'),
    action,
    maMH: course?.maMH || '',
    tenMH: course?.tenMH || '',
    nhomLop: group?.nhomLop || '',
    detail
  });
  if (state.history.length > 100) state.history.length = 100;
}

function resetDemoData() {
  if (!confirm('Đặt lại toàn bộ kết quả đăng ký thử và lịch sử thao tác?')) return;
  state.registrations = [];
  state.history = [];
  state.confirmed = false;
  savePersistedState();
  renderAll();
  notify('success', 'Đã đặt lại dữ liệu đăng ký thử.');
}

async function initApp() {
  loadPersistedState();
  try {
    const resp = await fetch('hk262_d2_courses.json');
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    state.dataset = data;

    let totalGroups = 0;
    let syntheticId = 90000000;
    for (const course of data.courses || []) {
      state.courseById.set(course.monHocId, course);
      for (const grp of course.classGroups || []) {
        if (grp.nlmhId === null || grp.nlmhId === undefined) {
          grp.nlmhId = syntheticId++;
        }
        state.groupById.set(grp.nlmhId, { course, group: grp });
        totalGroups++;
      }
    }

    document.getElementById('totalCoursesCount').textContent = (data.courses || []).length.toLocaleString('vi-VN');
    document.getElementById('totalGroupsCount').textContent = totalGroups.toLocaleString('vi-VN');

    applyCourseFilter();
    renderAll();
  } catch (err) {
    console.error(err);
    document.getElementById('tblMonHocMoLopBody').innerHTML =
      `<tr><td colspan="7" class="text-center text-red">Không thể tải <code>hk262_d2_courses.json</code>. Hãy mở trang qua HTTP server cục bộ (VD: <code>python -m http.server</code>).</td></tr>`;
    notify('error', 'Không tải được dữ liệu môn học hk262_d2_courses.json.');
  }
}

/* =========================================================
 * View Switching & Period Loaders (Spec Section 2 & 3)
 * ========================================================= */
function dangKyMonHocFormShow(id) {
  document.getElementById('div-DanhSachHocKy').style.display = 'none';
  document.getElementById('div-KetQuaDKView').style.display = 'none';
  document.getElementById('div-DangKyMonHoc').style.display = 'none';
  document.getElementById(id).style.display = 'block';
  renderKetQuaViewTable();
}

function ketQuaDangKyView(hocKyId, callback) {
  renderKetQuaViewTable();
  dangKyMonHocFormShow('div-KetQuaDKView');
  if (typeof callback === 'function') callback(hocKyId);
}

function getDanhSachDotDK(hocKyId) {
  document.getElementById('hdDotDKId').value = '791';
  renderKetQuaDangKy();
}

function getLichDangKyByDotDKId(el, dotDKHocVienId, dotDKId, khongDangKyYN, lyDo) {
  if (khongDangKyYN) {
    notify('notice', `<b>Bạn không được đăng ký trong đợt này.<br/>Lý do: ${escapeHtml(lyDo)}</b>`);
    return;
  }
  document.querySelectorAll('#tblDotDK tr').forEach(tr => tr.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('hdDotDKId').value = String(dotDKId);
}

/* =========================================================
 * Course Search, Filtering & Pagination
 * ========================================================= */
function isCourseRegistered(monHocId) {
  return state.registrations.some(r => r.monHocId === monHocId);
}

function hasAvailableSlot(course) {
  return (course.classGroups || []).some(g => {
    if (typeof g.daDangKy === 'number' && typeof g.siSoToiDa === 'number') {
      return g.daDangKy < g.siSoToiDa;
    }
    return true;
  });
}

function applyCourseFilter() {
  if (!state.dataset) return;
  const raw = document.getElementById('txtMSMHSearch').value || '';
  const query = normalizeText(raw);
  const availOnly = document.getElementById('checkMHAvail').checked;

  state.filteredCourses = (state.dataset.courses || []).filter(c => {
    if (availOnly && !hasAvailableSlot(c)) return false;
    if (!query) return true;
    return normalizeText(c.maMH).includes(query) || normalizeText(c.tenMH).includes(query);
  });
  state.currentPage = 1;
}

function searchMonHocDangKy() {
  applyCourseFilter();
  renderCourseTable();
}

function clearSearch() {
  document.getElementById('txtMSMHSearch').value = '';
  searchMonHocDangKy();
}

function showAvailOnly() {
  applyCourseFilter();
  renderCourseTable();
}

function goToPage(page) {
  const totalPages = Math.max(1, Math.ceil(state.filteredCourses.length / PAGE_SIZE));
  state.currentPage = Math.min(Math.max(1, page), totalPages);
  renderCourseTable();
  document.getElementById('divMonHocMoLopResponse').scrollTop = 0;
}

function getThongTinNhomLopMonHoc(el, monHocId) {
  if (state.expandedCourseIds.has(monHocId)) {
    state.expandedCourseIds.delete(monHocId);
  } else {
    state.expandedCourseIds.add(monHocId);
  }
  renderCourseTable();
}

/* =========================================================
 * Schedule Conflict & Capacity Validation
 * ========================================================= */
function parseDay(thuStr) {
  const m = String(thuStr || '').match(/(\d)/);
  if (m) return Number(m[1]);
  if (normalizeText(thuStr).includes('cn')) return 8;
  return null;
}

function parsePeriods(tietStr) {
  const set = new Set();
  const tokens = String(tietStr || '').trim().split(/\s+/);
  for (const t of tokens) {
    if (/^\d+$/.test(t)) set.add(Number(t));
  }
  return set;
}

function parseWeeks(tuanStr) {
  const set = new Set();
  const s = String(tuanStr || '').trim();
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '-' && s[i] !== ' ') set.add(i);
  }
  return set;
}

function schedulesConflict(schedA, schedB) {
  const dayA = parseDay(schedA.thu);
  const dayB = parseDay(schedB.thu);
  if (!dayA || !dayB || dayA !== dayB) return false;

  const periodsA = parsePeriods(schedA.tiet);
  const periodsB = parsePeriods(schedB.tiet);
  let periodOverlap = false;
  for (const p of periodsA) {
    if (periodsB.has(p)) {
      periodOverlap = true;
      break;
    }
  }
  if (!periodOverlap) return false;

  const weeksA = parseWeeks(schedA.tuanHoc);
  const weeksB = parseWeeks(schedB.tuanHoc);
  if (weeksA.size === 0 || weeksB.size === 0) return true;
  for (const w of weeksA) {
    if (weeksB.has(w)) return true;
  }
  return false;
}

function findScheduleConflict(candidateGroup, ignoreKetquaId = null) {
  for (const reg of state.registrations) {
    if (ignoreKetquaId && reg.ketquaId === ignoreKetquaId) continue;
    const entry = state.groupById.get(reg.nlmhId);
    if (!entry) continue;
    for (const sNew of candidateGroup.schedules || []) {
      for (const sOld of entry.group.schedules || []) {
        if (schedulesConflict(sNew, sOld)) {
          return {
            conflictCourse: entry.course,
            conflictGroup: entry.group,
            slot: sNew
          };
        }
      }
    }
  }
  return null;
}

function getEffectiveRegisteredCount(group) {
  const base = typeof group.daDangKy === 'number' ? group.daDangKy : 0;
  const added = state.registrations.some(r => r.nlmhId === group.nlmhId) ? 1 : 0;
  return base + added;
}

function getTotalCredits() {
  return state.registrations.reduce((sum, r) => {
    const c = state.courseById.get(r.monHocId);
    return sum + (c ? parseFloat(c.soTinChi) || 0 : 0);
  }, 0);
}

/* =========================================================
 * Registration Mutations (Client-Side Simulation)
 * ========================================================= */
function dangKyNhomLopMonHoc(el, NLMHId, monHocId) {
  const entry = state.groupById.get(NLMHId);
  if (!entry) return;
  const { course, group } = entry;

  if (isCourseRegistered(monHocId)) {
    notify('error', `Môn <b>${escapeHtml(course.maMH)}</b> đã được đăng ký. Hãy dùng chức năng "Đổi nhóm" nếu muốn đổi.`);
    return;
  }

  const currentCredits = getTotalCredits();
  const courseCredits = parseFloat(course.soTinChi) || 0;
  if (currentCredits + courseCredits > MAX_CREDITS) {
    notify('error', `Không thể đăng ký: vượt quá giới hạn ${MAX_CREDITS} tín chỉ (hiện có ${currentCredits} TC).`);
    return;
  }

  if (typeof group.siSoToiDa === 'number' && getEffectiveRegisteredCount(group) >= group.siSoToiDa) {
    notify('error', `Nhóm lớp <b>${escapeHtml(group.nhomLop)}</b> đã đủ sĩ số (${group.siSoToiDa}/${group.siSoToiDa}).`);
    return;
  }

  if (document.getElementById('checkConflictGuard').checked) {
    const conflict = findScheduleConflict(group);
    if (conflict) {
      notify(
        'error',
        `Trùng lịch học với môn <b>${escapeHtml(conflict.conflictCourse.maMH)} (${escapeHtml(conflict.conflictGroup.nhomLop)})</b> vào ${escapeHtml(conflict.slot.thu)}.`
      );
      return;
    }
  }

  const ketquaId = state.nextKetquaId++;
  state.registrations.push({
    ketquaId,
    monHocId,
    nlmhId: NLMHId,
    createdAt: new Date().toISOString()
  });
  state.confirmed = false;
  addHistory('Đăng ký', course, group, `Đăng ký nhóm ${group.nhomLop} (${course.soTinChi} TC)`);
  savePersistedState();
  renderAll();
  notify('success', `Đăng ký thành công <b>${escapeHtml(course.maMH)} - ${escapeHtml(group.nhomLop)}</b>.`);
}

function hieuChinhKetQuaDangKyForm(ketquaId) {
  const reg = state.registrations.find(r => r.ketquaId === ketquaId);
  if (!reg) return;
  const course = state.courseById.get(reg.monHocId);
  if (!course) return;

  const rowsHtml = (course.classGroups || []).map(grp => {
    const isCurrent = grp.nlmhId === reg.nlmhId;
    const effCount = getEffectiveRegisteredCount(grp);
    const maxCount = grp.siSoToiDa ?? '-';
    const isFull = typeof grp.siSoToiDa === 'number' && !isCurrent && effCount >= grp.siSoToiDa;
    const schedText = (grp.schedules || [])
      .map(s => `${escapeHtml(s.thu)} | Tiết ${escapeHtml(s.tiet.replace(/[-\s]+/g, ' ').trim())} | ${escapeHtml(s.phong)}`)
      .join('<br>');

    return `
      <tr class="${isCurrent ? 'active' : ''}">
        <td><strong>${escapeHtml(grp.nhomLop)}</strong> ${isCurrent ? '<span class="label label-success">Hiện tại</span>' : ''}</td>
        <td>${escapeHtml(maxCount)}</td>
        <td>${effCount}</td>
        <td>${escapeHtml(grp.ngonNgu || '-')}</td>
        <td>${schedText || '<span class="text-muted">Chưa xếp lịch</span>'}</td>
        <td>
          ${isCurrent
            ? '<span class="text-muted">Đang chọn</span>'
            : `<button type="button" class="btn btn-xs btn-primary" ${isFull ? 'disabled' : ''}
                 onclick="hieuChinhKetQuaDangKy(${ketquaId}, ${grp.nlmhId}, ${course.monHocId}, this)">
                 ${isFull ? 'Hết chỗ' : 'Đổi sang nhóm này'}
               </button>`
          }
        </td>
      </tr>`;
  }).join('');

  document.getElementById('hieuChinhKetQuaDangKyResponseDiv').innerHTML = `
    <p>Môn học: <strong>${escapeHtml(course.maMH)} - ${escapeHtml(course.tenMH)}</strong> (${escapeHtml(course.soTinChi)} TC)</p>
    <table id="tblNhomLopMonHocHieuChinh" class="table table-bordered table-condensed">
      <thead>
        <tr class="active">
          <th>Nhóm lớp</th>
          <th>Số SV tối đa</th>
          <th>Đã ĐK</th>
          <th>Ngôn ngữ</th>
          <th>Lịch học (Thứ / Tiết / Phòng)</th>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
  openModal('hieuChinhKetQuaDangKyModal');
}

function hieuChinhKetQuaDangKy(ketquaId, nlmhId, monHocId, el) {
  const reg = state.registrations.find(r => r.ketquaId === ketquaId);
  const entry = state.groupById.get(nlmhId);
  if (!reg || !entry) return;
  const { course, group } = entry;

  if (document.getElementById('checkConflictGuard').checked) {
    const conflict = findScheduleConflict(group, ketquaId);
    if (conflict) {
      notify(
        'error',
        `Trùng lịch học với môn <b>${escapeHtml(conflict.conflictCourse.maMH)} (${escapeHtml(conflict.conflictGroup.nhomLop)})</b>.`
      );
      return;
    }
  }

  const oldGroup = state.groupById.get(reg.nlmhId)?.group;
  reg.nlmhId = nlmhId;
  state.confirmed = false;
  addHistory('Đổi nhóm', course, group, `Đổi từ ${oldGroup?.nhomLop || '?'} sang ${group.nhomLop}`);
  savePersistedState();
  closeModal('hieuChinhKetQuaDangKyModal');
  renderAll();
  notify('success', `Đã đổi nhóm <b>${escapeHtml(course.maMH)}</b> sang <b>${escapeHtml(group.nhomLop)}</b>.`);
}

function xoaKetQuaDangKy(ketquaId, monHocMa) {
  if (!confirm(`Bạn chắc chắn muốn hủy đăng ký ${monHocMa}?`)) return;
  const idx = state.registrations.findIndex(r => r.ketquaId === ketquaId);
  if (idx === -1) return;
  const reg = state.registrations[idx];
  const entry = state.groupById.get(reg.nlmhId);
  state.registrations.splice(idx, 1);
  state.confirmed = false;
  addHistory('Hủy ĐK', entry?.course, entry?.group, `Hủy đăng ký nhóm ${entry?.group?.nhomLop || ''}`);
  savePersistedState();
  renderAll();
  notify('success', `Đã hủy đăng ký ${escapeHtml(monHocMa)}!`);
}

function xacNhanKetQuaDangKy() {
  if (state.registrations.length === 0) {
    notify('warning', 'Bạn chưa đăng ký môn học nào để xác nhận.');
    return;
  }
  state.confirmed = true;
  addHistory('Xác nhận', null, null, `Xác nhận ${state.registrations.length} môn (${getTotalCredits()} TC)`);
  savePersistedState();
  renderAll();
  notify('success', 'Kết quả đăng ký đã được xác nhận!');
}

/* =========================================================
 * Modals: Lịch sử ĐK & Thời khóa biểu dự kiến
 * ========================================================= */
function openModal(id) {
  document.getElementById(id).style.display = 'flex';
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

function xemLichSuDangKy() {
  document.getElementById('commonModalTitle').innerHTML = '<i class="fa fa-history"></i> Lịch sử đăng ký (Phiên cục bộ)';
  if (state.history.length === 0) {
    document.getElementById('commonModalBody').innerHTML = '<p class="text-muted">Chưa có thao tác đăng ký nào được ghi nhận.</p>';
  } else {
    const rows = state.history.map((h, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(h.time)}</td>
        <td><span class="label label-primary">${escapeHtml(h.action)}</span></td>
        <td><strong>${escapeHtml(h.maMH)}</strong></td>
        <td>${escapeHtml(h.nhomLop)}</td>
        <td>${escapeHtml(h.detail)}</td>
      </tr>
    `).join('');
    document.getElementById('commonModalBody').innerHTML = `
      <table class="table table-striped table-condensed">
        <thead>
          <tr class="active"><th>#</th><th>Thời gian</th><th>Thao tác</th><th>Mã MH</th><th>Nhóm</th><th>Chi tiết</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }
  openModal('commonModal');
}

function getThoiKhoaBieuDuKien() {
  document.getElementById('commonModalTitle').innerHTML = '<i class="fa fa-calendar"></i> Thời khóa biểu dự kiến (HK262_D2)';
  const days = [2, 3, 4, 5, 6, 7];
  const grid = {};
  for (let p = 1; p <= 16; p++) {
    grid[p] = {};
    for (const d of days) grid[p][d] = [];
  }

  for (const reg of state.registrations) {
    const entry = state.groupById.get(reg.nlmhId);
    if (!entry) continue;
    for (const s of entry.group.schedules || []) {
      const day = parseDay(s.thu);
      if (!day || !days.includes(day)) continue;
      for (const p of parsePeriods(s.tiet)) {
        if (grid[p]?.[day]) {
          grid[p][day].push({
            maMH: entry.course.maMH,
            nhomLop: entry.group.nhomLop,
            phong: s.phong
          });
        }
      }
    }
  }

  let bodyRows = '';
  for (let p = 1; p <= 16; p++) {
    const cells = days.map(d => {
      const items = grid[p][d];
      if (!items.length) return '<td></td>';
      return `<td>${items.map(it => `
        <div class="tkb-slot-card">
          <strong>${escapeHtml(it.maMH)}</strong> (${escapeHtml(it.nhomLop)})<br>
          <span class="text-muted">${escapeHtml(it.phong)}</span>
        </div>`).join('')}</td>`;
    }).join('');
    bodyRows += `<tr><td><strong>Tiết ${p}</strong></td>${cells}</tr>`;
  }

  document.getElementById('commonModalBody').innerHTML = `
    <table class="tkb-grid">
      <thead>
        <tr>
          <th style="width: 65px;">Tiết</th>
          <th>Thứ 2</th><th>Thứ 3</th><th>Thứ 4</th><th>Thứ 5</th><th>Thứ 6</th><th>Thứ 7</th>
        </tr>
      </thead>
      <tbody>${bodyRows}</tbody>
    </table>`;
  openModal('commonModal');
}

/* =========================================================
 * Rendering
 * ========================================================= */
function renderCourseDetailHtml(course) {
  const registered = isCourseRegistered(course.monHocId);
  const groupsHtml = (course.classGroups || []).map(grp => {
    const effCount = getEffectiveRegisteredCount(grp);
    const maxCount = grp.siSoToiDa ?? '?';
    const isFull = typeof grp.siSoToiDa === 'number' && effCount >= grp.siSoToiDa;
    const isSelectedGroup = state.registrations.some(r => r.nlmhId === grp.nlmhId);

    const schedRows = (grp.schedules || []).map(s => `
      <tr>
        <td>${escapeHtml(s.thu)}</td>
        <td class="tiet-mono">${escapeHtml(s.tiet)}</td>
        <td>${escapeHtml(s.phong)}</td>
        <td>${escapeHtml(s.cs)}</td>
        <td>${escapeHtml(s.btTn)}</td>
        <td class="tuan-mono">${escapeHtml(s.tuanHoc)}</td>
      </tr>
    `).join('');

    return `
      <tr class="group-header-row">
        <td><strong>${escapeHtml(grp.nhomLop)}</strong></td>
        <td><span class="${isFull ? 'text-red' : 'text-green'}"><strong>${effCount}/${maxCount}</strong></span></td>
        <td>${escapeHtml(grp.ngonNgu)}</td>
        <td>${escapeHtml(grp.nhomLT)}</td>
        <td>${escapeHtml(grp.giangVien)}</td>
        <td>${escapeHtml(grp.nhomBT)}</td>
        <td>${escapeHtml(grp.giangVienBTTN)}</td>
        <td>${escapeHtml(grp.siSoLT)}</td>
        <td>
          ${isSelectedGroup
            ? '<span class="label label-success"><i class="fa fa-check"></i> Đã chọn</span>'
            : `<button type="button" class="btn btn-xs btn-primary" ${registered || isFull ? 'disabled' : ''}
                 onclick="dangKyNhomLopMonHoc(this, ${grp.nlmhId}, ${course.monHocId})">
                 ${isFull ? 'Đầy' : 'Chọn'}
               </button>`
          }
        </td>
      </tr>
      <tr>
        <td></td>
        <td colspan="8">
          <table class="schedule-subtable">
            <thead>
              <tr><th>Thứ</th><th>Tiết</th><th>Phòng</th><th>CS</th><th>BT/TN</th><th>Tuần học</th></tr>
            </thead>
            <tbody>${schedRows || '<tr><td colspan="6" class="text-muted">Chưa có lịch cụ thể</td></tr>'}</tbody>
          </table>
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div class="detail-panel">
      <div class="detail-panel-header">${escapeHtml(course.maMH)} - ${escapeHtml(course.tenMH)}</div>
      <table id="tkbLT${course.monHocId}" class="gridTable">
        <thead>
          <tr>
            <th>Nhóm lớp</th><th>DK / Sĩ số</th><th>Ngôn ngữ</th><th>Nhóm LT</th>
            <th>Giảng viên</th><th>Nhóm BT</th><th>GV BT/TN</th><th>Sĩ số LT</th><th>#</th>
          </tr>
        </thead>
        <tbody>${groupsHtml}</tbody>
      </table>
    </div>
  `;
}

function renderCourseTable() {
  const tbody = document.getElementById('tblMonHocMoLopBody');
  const total = state.filteredCourses.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (state.currentPage - 1) * PAGE_SIZE;
  const slice = state.filteredCourses.slice(start, start + PAGE_SIZE);

  document.getElementById('searchStats').textContent = `Tìm thấy ${total.toLocaleString('vi-VN')} môn học`;

  if (slice.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Không tìm thấy môn học phù hợp.</td></tr>';
  } else {
    tbody.innerHTML = slice.map((c, idx) => {
      const stt = start + idx + 1;
      const expanded = state.expandedCourseIds.has(c.monHocId);
      const checked = isCourseRegistered(c.monHocId);
      return `
        <tr id="monHoc${c.monHocId}" class="course-row ${checked ? 'checked' : ''}"
            onclick="getThongTinNhomLopMonHoc(this, ${c.monHocId})">
          <td>${stt}</td>
          <td>${checked ? '<i class="fa fa-check text-green"></i>' : ''}</td>
          <td><strong>${escapeHtml(c.maMH)}</strong></td>
          <td>${escapeHtml(c.tenMH)}</td>
          <td>${escapeHtml(c.soTinChi)}</td>
          <td>${escapeHtml(c.bbTc)}</td>
          <td><i class="arrow fa ${expanded ? 'fa-angle-down' : 'fa-angle-right'}"></i></td>
        </tr>
        <tr class="detail-row" style="display: ${expanded ? 'table-row' : 'none'};">
          <td colspan="7">
            <div id="divTKBMonHoc${c.monHocId}">${expanded ? renderCourseDetailHtml(c) : ''}</div>
          </td>
        </tr>
      `;
    }).join('');
  }

  const pagBar = document.getElementById('paginationBar');
  pagBar.innerHTML = `
    <span class="text-muted">Trang ${state.currentPage} / ${totalPages} (${total} môn)</span>
    <div class="pagination-btns">
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage <= 1 ? 'disabled' : ''} onclick="goToPage(1)">Đầu</button>
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage <= 1 ? 'disabled' : ''} onclick="goToPage(${state.currentPage - 1})">Trước</button>
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage >= totalPages ? 'disabled' : ''} onclick="goToPage(${state.currentPage + 1})">Sau</button>
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage >= totalPages ? 'disabled' : ''} onclick="goToPage(${totalPages})">Cuối</button>
    </div>
  `;
}

function renderKetQuaDangKy() {
  const badge = document.getElementById('confirmStatusBadge');
  badge.className = `label ${state.confirmed ? 'label-success' : 'label-warning'}`;
  badge.textContent = state.confirmed ? 'Đã xác nhận' : 'Chưa xác nhận';

  const wrap = document.getElementById('phieuDangKyBody');
  if (state.registrations.length === 0) {
    wrap.innerHTML = '<p class="text-muted">Chưa có môn học nào trong phiếu đăng ký. Hãy chọn môn học ở bảng phía trên.</p>';
    return;
  }

  const rows = state.registrations.map((r, idx) => {
    const entry = state.groupById.get(r.nlmhId);
    if (!entry) return '';
    const { course, group } = entry;
    return `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(course.maMH)}</strong></td>
        <td>${escapeHtml(course.tenMH)}</td>
        <td>${escapeHtml(course.soTinChi)}</td>
        <td><span class="label label-primary">${escapeHtml(group.nhomLop)}</span></td>
        <td>${getEffectiveRegisteredCount(group)}/${escapeHtml(group.siSoToiDa ?? '?')}</td>
        <td>
          <button type="button" class="btn btn-xs btn-info" onclick="hieuChinhKetQuaDangKyForm(${r.ketquaId})">
            <i class="fa fa-exchange"></i> Đổi nhóm
          </button>
          <button type="button" class="btn btn-xs btn-danger" onclick="xoaKetQuaDangKy(${r.ketquaId}, '${escapeHtml(course.maMH)}')">
            <i class="fa fa-trash"></i> Hủy
          </button>
        </td>
      </tr>
    `;
  }).join('');

  wrap.innerHTML = `
    <table class="table table-striped table-condensed">
      <thead>
        <tr class="active">
          <th>STT</th><th>Mã MH</th><th>Tên môn học</th><th>Số TC</th><th>Nhóm lớp</th><th>Sĩ số</th><th>Thao tác</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr class="active">
          <td colspan="3"><strong>Tổng cộng (${state.registrations.length} môn)</strong></td>
          <td colspan="4"><strong>${getTotalCredits()} / ${MAX_CREDITS} tín chỉ</strong></td>
        </tr>
      </tfoot>
    </table>
  `;
}

function renderKetQuaViewTable() {
  const wrap = document.getElementById('ketQuaViewTableWrap');
  if (!wrap) return;
  if (state.registrations.length === 0) {
    wrap.innerHTML = '<p class="text-muted">Bạn chưa đăng ký môn học nào cho học kỳ HK262_D2. Nhấn <strong>ĐĂNG KÝ / HIỆU CHỈNH</strong> để bắt đầu.</p>';
    return;
  }
  const rows = state.registrations.map((r, idx) => {
    const entry = state.groupById.get(r.nlmhId);
    if (!entry) return '';
    return `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(entry.course.maMH)}</strong></td>
        <td>${escapeHtml(entry.course.tenMH)}</td>
        <td>${escapeHtml(entry.course.soTinChi)}</td>
        <td>${escapeHtml(entry.group.nhomLop)}</td>
        <td>${state.confirmed ? '<span class="label label-success">Đã xác nhận</span>' : '<span class="label label-warning">Chưa xác nhận</span>'}</td>
      </tr>
    `;
  }).join('');

  wrap.innerHTML = `
    <table class="table table-bordered table-condensed">
      <thead>
        <tr class="active"><th>STT</th><th>Mã MH</th><th>Tên môn học</th><th>Số TC</th><th>Nhóm lớp</th><th>Trạng thái</th></tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr class="active"><td colspan="3"><strong>Tổng tín chỉ</strong></td><td colspan="3"><strong>${getTotalCredits()} TC</strong></td></tr>
      </tfoot>
    </table>
  `;
}

function renderAll() {
  renderCourseTable();
  renderKetQuaDangKy();
  renderKetQuaViewTable();
}

document.getElementById('txtMSMHSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchMonHocDangKy();
});

initApp();
