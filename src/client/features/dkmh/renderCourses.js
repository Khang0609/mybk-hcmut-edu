import { escapeHtml } from '../../core/utils.js';
import {
  PAGE_SIZE,
  state,
  isCourseRegistered,
  getEffectiveRegisteredCount
} from './store.js';

function renderScheduleRows(schedules) {
  if (!schedules?.length) {
    return '<tr><td colspan="6" class="text-muted">Chưa có lịch cụ thể</td></tr>';
  }
  return schedules.map(s => `
    <tr>
      <td>${escapeHtml(s.thu)}</td>
      <td class="tiet-mono">${escapeHtml(s.tiet)}</td>
      <td>${escapeHtml(s.phong)}</td>
      <td>${escapeHtml(s.cs)}</td>
      <td>${escapeHtml(s.btTn)}</td>
      <td class="tuan-mono">${escapeHtml(s.tuanHoc)}</td>
    </tr>
  `).join('');
}

function renderGroupRow(course, grp, registered) {
  const effCount = getEffectiveRegisteredCount(grp);
  const maxCount = grp.siSoToiDa ?? '?';
  const isFull = typeof grp.siSoToiDa === 'number' && effCount >= grp.siSoToiDa;
  const isSelectedGroup = state.registrations.some(r => r.nlmhId === grp.nlmhId);
  const actionHtml = isSelectedGroup
    ? '<span class="label label-success"><i class="fa fa-check"></i> Đã chọn</span>'
    : `<button type="button" class="btn btn-xs btn-primary" ${registered || isFull ? 'disabled' : ''}
         onclick="dangKyNhomLopMonHoc(this, ${grp.nlmhId}, ${course.monHocId})">
         ${isFull ? 'Đầy' : 'Chọn'}
       </button>`;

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
      <td>${actionHtml}</td>
    </tr>
    <tr>
      <td></td>
      <td colspan="8">
        <table class="schedule-subtable">
          <thead>
            <tr><th>Thứ</th><th>Tiết</th><th>Phòng</th><th>CS</th><th>BT/TN</th><th>Tuần học</th></tr>
          </thead>
          <tbody>${renderScheduleRows(grp.schedules)}</tbody>
        </table>
      </td>
    </tr>
  `;
}

export function renderCourseDetailHtml(course) {
  const registered = isCourseRegistered(course.monHocId);
  const groupsHtml = (course.classGroups || [])
    .map(grp => renderGroupRow(course, grp, registered))
    .join('');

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

function renderCourseRow(c, stt) {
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
}

function renderPaginationBar(total, totalPages) {
  document.getElementById('paginationBar').innerHTML = `
    <span class="text-muted">Trang ${state.currentPage} / ${totalPages} (${total} môn)</span>
    <div class="pagination-btns">
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage <= 1 ? 'disabled' : ''} onclick="goToPage(1)">Đầu</button>
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage <= 1 ? 'disabled' : ''} onclick="goToPage(${state.currentPage - 1})">Trước</button>
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage >= totalPages ? 'disabled' : ''} onclick="goToPage(${state.currentPage + 1})">Sau</button>
      <button type="button" class="btn btn-xs btn-default" ${state.currentPage >= totalPages ? 'disabled' : ''} onclick="goToPage(${totalPages})">Cuối</button>
    </div>
  `;
}

export function renderCourseTable() {
  const tbody = document.getElementById('tblMonHocMoLopBody');
  const total = state.filteredCourses.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (state.currentPage - 1) * PAGE_SIZE;
  const slice = state.filteredCourses.slice(start, start + PAGE_SIZE);

  document.getElementById('searchStats').textContent = `Tìm thấy ${total.toLocaleString('vi-VN')} môn học`;
  tbody.innerHTML = slice.length === 0
    ? '<tr><td colspan="7" class="text-center text-muted">Không tìm thấy môn học phù hợp.</td></tr>'
    : slice.map((c, idx) => renderCourseRow(c, start + idx + 1)).join('');

  renderPaginationBar(total, totalPages);
}
