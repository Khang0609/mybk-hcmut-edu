import { escapeHtml, openModal } from '../../core/utils.js';
import { parseDay, parsePeriods } from './schedule.js';
import { MAX_CREDITS, state, getEffectiveRegisteredCount, getTotalCredits } from './store.js';

export function renderKetQuaDangKy() {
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

export function renderKetQuaViewTable() {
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

export function renderSwitchGroupModal(ketquaId) {
  const reg = state.registrations.find(r => r.ketquaId === ketquaId);
  if (!reg) return;
  const course = state.courseById.get(reg.monHocId);
  if (!course) return;

  const rowsHtml = (course.classGroups || []).map(grp => renderSwitchGroupRow(course, grp, reg, ketquaId)).join('');
  document.getElementById('hieuChinhKetQuaDangKyResponseDiv').innerHTML = `
    <p>Môn học: <strong>${escapeHtml(course.maMH)} - ${escapeHtml(course.tenMH)}</strong> (${escapeHtml(course.soTinChi)} TC)</p>
    <table id="tblNhomLopMonHocHieuChinh" class="table table-bordered table-condensed">
      <thead>
        <tr class="active">
          <th>Nhóm lớp</th><th>Số SV tối đa</th><th>Đã ĐK</th><th>Ngôn ngữ</th><th>Lịch học (Thứ / Tiết / Phòng)</th><th>Thao tác</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
  openModal('hieuChinhKetQuaDangKyModal');
}

function renderSwitchGroupRow(course, grp, reg, ketquaId) {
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
             </button>`}
      </td>
    </tr>`;
}

export function renderHistoryModal() {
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
        <thead><tr class="active"><th>#</th><th>Thời gian</th><th>Thao tác</th><th>Mã MH</th><th>Nhóm</th><th>Chi tiết</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  }
  openModal('commonModal');
}

export function renderTimetableModal() {
  document.getElementById('commonModalTitle').innerHTML = '<i class="fa fa-calendar"></i> Thời khóa biểu dự kiến (HK262_D2)';
  const days = [2, 3, 4, 5, 6, 7];
  const grid = buildTimetableGrid(days);
  const bodyRows = Array.from({ length: 16 }, (_, idx) => renderTimetableRow(idx + 1, days, grid)).join('');

  document.getElementById('commonModalBody').innerHTML = `
    <table class="tkb-grid">
      <thead>
        <tr><th style="width: 65px;">Tiết</th><th>Thứ 2</th><th>Thứ 3</th><th>Thứ 4</th><th>Thứ 5</th><th>Thứ 6</th><th>Thứ 7</th></tr>
      </thead>
      <tbody>${bodyRows}</tbody>
    </table>`;
  openModal('commonModal');
}

function buildTimetableGrid(days) {
  const grid = {};
  for (let p = 1; p <= 16; p++) {
    grid[p] = {};
    for (const d of days) grid[p][d] = [];
  }
  for (const reg of state.registrations) {
    const entry = state.groupById.get(reg.nlmhId);
    if (!entry) continue;
    addEntryToGrid(grid, days, entry);
  }
  return grid;
}

function addEntryToGrid(grid, days, entry) {
  for (const s of entry.group.schedules || []) {
    const day = parseDay(s.thu);
    if (!day || !days.includes(day)) continue;
    for (const p of parsePeriods(s.tiet)) {
      if (grid[p]?.[day]) {
        grid[p][day].push({ maMH: entry.course.maMH, nhomLop: entry.group.nhomLop, phong: s.phong });
      }
    }
  }
}

function renderTimetableRow(period, days, grid) {
  const cells = days.map(d => {
    const items = grid[period][d];
    if (!items.length) return '<td></td>';
    return `<td>${items.map(it => `
      <div class="tkb-slot-card">
        <strong>${escapeHtml(it.maMH)}</strong> (${escapeHtml(it.nhomLop)})<br>
        <span class="text-muted">${escapeHtml(it.phong)}</span>
      </div>`).join('')}</td>`;
  }).join('');
  return `<tr><td><strong>Tiết ${period}</strong></td>${cells}</tr>`;
}
