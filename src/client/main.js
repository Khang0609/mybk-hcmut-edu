import { escapeHtml, notify, closeModal } from './core/utils.js';
import { fetchCourseDataset } from './core/apiClient.js';
import {
  MAX_CREDITS,
  PAGE_SIZE,
  state,
  loadPersistedState,
  indexDataset,
  filterCourses,
  registerGroup,
  switchGroup,
  cancelRegistration,
  confirmRegistrations,
  resetDemoState
} from './features/dkmh/store.js';
import { renderCourseTable } from './features/dkmh/renderCourses.js';
import {
  renderKetQuaDangKy,
  renderKetQuaViewTable,
  renderSwitchGroupModal,
  renderHistoryModal,
  renderTimetableModal
} from './features/dkmh/renderResults.js';

function renderAll() {
  renderCourseTable();
  renderKetQuaDangKy();
  renderKetQuaViewTable();
}

function applyFilterFromDom() {
  const raw = document.getElementById('txtMSMHSearch').value || '';
  const availOnly = document.getElementById('checkMHAvail').checked;
  filterCourses(raw, availOnly);
}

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

function getDanhSachDotDK(_hocKyId) {
  document.getElementById('hdDotDKId').value = '791';
  renderKetQuaDangKy();
}

function getLichDangKyByDotDKId(el, _dotDKHocVienId, dotDKId, khongDangKyYN, lyDo) {
  if (khongDangKyYN) {
    notify('notice', `<b>Bạn không được đăng ký trong đợt này.<br/>Lý do: ${escapeHtml(lyDo)}</b>`);
    return;
  }
  document.querySelectorAll('#tblDotDK tr').forEach(tr => tr.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('hdDotDKId').value = String(dotDKId);
}

function searchMonHocDangKy() {
  applyFilterFromDom();
  renderCourseTable();
}

function clearSearch() {
  document.getElementById('txtMSMHSearch').value = '';
  searchMonHocDangKy();
}

function showAvailOnly() {
  applyFilterFromDom();
  renderCourseTable();
}

function goToPage(page) {
  const totalPages = Math.max(1, Math.ceil(state.filteredCourses.length / PAGE_SIZE));
  state.currentPage = Math.min(Math.max(1, page), totalPages);
  renderCourseTable();
  document.getElementById('divMonHocMoLopResponse').scrollTop = 0;
}

function getThongTinNhomLopMonHoc(_el, monHocId) {
  if (state.expandedCourseIds.has(monHocId)) {
    state.expandedCourseIds.delete(monHocId);
  } else {
    state.expandedCourseIds.add(monHocId);
  }
  renderCourseTable();
}

function notifyRegisterFailure(res) {
  if (res.reason === 'DUPLICATE_COURSE') {
    notify('error', `Môn <b>${escapeHtml(res.course.maMH)}</b> đã được đăng ký. Hãy dùng chức năng "Đổi nhóm" nếu muốn đổi.`);
  } else if (res.reason === 'MAX_CREDITS') {
    notify('error', `Không thể đăng ký: vượt quá giới hạn ${MAX_CREDITS} tín chỉ (hiện có ${res.currentCredits} TC).`);
  } else if (res.reason === 'FULL') {
    notify('error', `Nhóm lớp <b>${escapeHtml(res.group.nhomLop)}</b> đã đủ sĩ số (${res.group.siSoToiDa}/${res.group.siSoToiDa}).`);
  } else if (res.reason === 'CONFLICT') {
    const c = res.conflict;
    notify('error', `Trùng lịch học với môn <b>${escapeHtml(c.conflictCourse.maMH)} (${escapeHtml(c.conflictGroup.nhomLop)})</b> vào ${escapeHtml(c.slot.thu)}.`);
  }
}

function dangKyNhomLopMonHoc(_el, NLMHId, monHocId) {
  const checkConflict = document.getElementById('checkConflictGuard').checked;
  const res = registerGroup(NLMHId, monHocId, checkConflict);
  if (!res.ok) return notifyRegisterFailure(res);
  renderAll();
  notify('success', `Đăng ký thành công <b>${escapeHtml(res.course.maMH)} - ${escapeHtml(res.group.nhomLop)}</b>.`);
}

function hieuChinhKetQuaDangKy(ketquaId, nlmhId) {
  const checkConflict = document.getElementById('checkConflictGuard').checked;
  const res = switchGroup(ketquaId, nlmhId, checkConflict);
  if (!res.ok) {
    if (res.reason === 'CONFLICT') {
      const c = res.conflict;
      notify('error', `Trùng lịch học với môn <b>${escapeHtml(c.conflictCourse.maMH)} (${escapeHtml(c.conflictGroup.nhomLop)})</b>.`);
    }
    return;
  }
  closeModal('hieuChinhKetQuaDangKyModal');
  renderAll();
  notify('success', `Đã đổi nhóm <b>${escapeHtml(res.course.maMH)}</b> sang <b>${escapeHtml(res.group.nhomLop)}</b>.`);
}

function xoaKetQuaDangKy(ketquaId, monHocMa) {
  if (!confirm(`Bạn chắc chắn muốn hủy đăng ký ${monHocMa}?`)) return;
  if (!cancelRegistration(ketquaId)) return;
  renderAll();
  notify('success', `Đã hủy đăng ký ${escapeHtml(monHocMa)}!`);
}

function xacNhanKetQuaDangKy() {
  if (!confirmRegistrations()) {
    notify('warning', 'Bạn chưa đăng ký môn học nào để xác nhận.');
    return;
  }
  renderAll();
  notify('success', 'Kết quả đăng ký đã được xác nhận!');
}

function resetDemoData() {
  if (!confirm('Đặt lại toàn bộ kết quả đăng ký thử và lịch sử thao tác?')) return;
  resetDemoState();
  renderAll();
  notify('success', 'Đã đặt lại dữ liệu đăng ký thử.');
}

async function initApp() {
  loadPersistedState();
  try {
    const data = await fetchCourseDataset();
    const { totalCourses, totalGroups } = indexDataset(data);
    document.getElementById('totalCoursesCount').textContent = totalCourses.toLocaleString('vi-VN');
    document.getElementById('totalGroupsCount').textContent = totalGroups.toLocaleString('vi-VN');
    applyFilterFromDom();
    renderAll();
  } catch (err) {
    console.error(err);
    document.getElementById('tblMonHocMoLopBody').innerHTML =
      '<tr><td colspan="7" class="text-center text-red">Không thể tải <code>hk262_d2_courses.json</code>. Hãy mở trang qua HTTP server cục bộ.</td></tr>';
    notify('error', 'Không tải được dữ liệu môn học hk262_d2_courses.json.');
  }
}

Object.assign(window, {
  dangKyMonHocFormShow,
  ketQuaDangKyView,
  getDanhSachDotDK,
  getLichDangKyByDotDKId,
  searchMonHocDangKy,
  clearSearch,
  showAvailOnly,
  goToPage,
  getThongTinNhomLopMonHoc,
  dangKyNhomLopMonHoc,
  hieuChinhKetQuaDangKyForm: renderSwitchGroupModal,
  hieuChinhKetQuaDangKy,
  xoaKetQuaDangKy,
  xacNhanKetQuaDangKy,
  xemLichSuDangKy: renderHistoryModal,
  getThoiKhoaBieuDuKien: renderTimetableModal,
  closeModal,
  resetDemoData
});

document.getElementById('txtMSMHSearch')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') searchMonHocDangKy();
});

initApp();
