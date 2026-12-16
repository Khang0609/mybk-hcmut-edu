import { useRef, useState } from 'react';
import type { Course, CourseId, GroupId, RegistrationRecord } from '../../../shared/types.ts';
import { CourseTable } from './CourseTable.tsx';
import { PAGE_SIZE, filterCourseList } from './dkmhStore.ts';

interface CourseSearchPanelProps {
  courses: readonly Course[];
  registrations: readonly RegistrationRecord[];
  loading: boolean;
  loadError: boolean;
  conflictGuard: boolean;
  onConflictGuardChange: (checked: boolean) => void;
  onRegisterGroup: (nlmhId: GroupId, monHocId: CourseId) => void;
}

export function CourseSearchPanel({
  courses,
  registrations,
  loading,
  loadError,
  conflictGuard,
  onConflictGuardChange,
  onRegisterGroup
}: CourseSearchPanelProps) {
  const [draftQuery, setDraftQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [availOnly, setAvailOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Set<CourseId>>(() => new Set());
  const scrollWrapRef = useRef<HTMLDivElement>(null);

  const filtered = filterCourseList(courses, appliedQuery, availOnly);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;

  function goToPage(page: number): void {
    setCurrentPage(Math.min(Math.max(1, page), totalPages));
    if (scrollWrapRef.current) scrollWrapRef.current.scrollTop = 0;
  }

  function toggleCourse(monHocId: CourseId): void {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(monHocId)) next.delete(monHocId);
      else next.add(monHocId);
      return next;
    });
  }

  return (
    <div id="divDanhSachMH" className="box box-primary">
      <div className="box-header with-border">
        <h3 className="box-title"><i className="fa fa-search" /> Chọn môn học đăng ký</h3>
        <div className="box-tools">
          <span className="text-muted small">Tìm thấy {filtered.length.toLocaleString('vi-VN')} môn học</span>
        </div>
      </div>
      <div className="box-body">
        <SearchBar
          draftQuery={draftQuery}
          availOnly={availOnly}
          conflictGuard={conflictGuard}
          onDraftChange={setDraftQuery}
          onApply={() => { setAppliedQuery(draftQuery); setCurrentPage(1); }}
          onClear={() => { setDraftQuery(''); setAppliedQuery(''); setCurrentPage(1); }}
          onAvailChange={checked => { setAvailOnly(checked); setCurrentPage(1); }}
          onConflictGuardChange={onConflictGuardChange}
        />
        <div ref={scrollWrapRef} className="course-list-scroll">
          <CourseTable courses={filtered.slice(start, start + PAGE_SIZE)} startIndex={start} loading={loading} loadError={loadError} registrations={registrations} expandedIds={expandedIds} onToggle={toggleCourse} onRegisterGroup={onRegisterGroup} />
        </div>
        <PaginationBar currentPage={safePage} totalPages={totalPages} total={filtered.length} onGoToPage={goToPage} />
      </div>
    </div>
  );
}

function SearchBar({
  draftQuery,
  availOnly,
  conflictGuard,
  onDraftChange,
  onApply,
  onClear,
  onAvailChange,
  onConflictGuardChange
}: {
  draftQuery: string;
  availOnly: boolean;
  conflictGuard: boolean;
  onDraftChange: (v: string) => void;
  onApply: () => void;
  onClear: () => void;
  onAvailChange: (v: boolean) => void;
  onConflictGuardChange: (v: boolean) => void;
}) {
  return (
    <div className="search-bar">
      <div className="input-group">
        <input
          type="text"
          className="form-control"
          value={draftQuery}
          onChange={e => onDraftChange(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') onApply(); }}
          placeholder="Nhập Mã môn học hoặc Tên môn học (VD: CO2003, Giải tích...)"
        />
        <span className="input-group-btn">
          <button type="button" className="btn btn-primary" onClick={onApply}>
            <i className="fa fa-search" /> Tìm kiếm
          </button>
          <button type="button" className="btn btn-default" onClick={onClear}>
            <i className="fa fa-times" /> Xóa
          </button>
        </span>
      </div>
      <div className="filter-row">
        <label className="checkbox-inline">
          <input type="checkbox" checked={availOnly} onChange={e => onAvailChange(e.target.checked)} /> Chỉ hiển thị môn còn nhóm trống chỗ
        </label>
        <label className="checkbox-inline">
          <input type="checkbox" checked={conflictGuard} onChange={e => onConflictGuardChange(e.target.checked)} /> Kiểm tra trùng lịch học khi chọn nhóm
        </label>
      </div>
    </div>
  );
}

function PaginationBar({
  currentPage,
  totalPages,
  total,
  onGoToPage
}: {
  currentPage: number;
  totalPages: number;
  total: number;
  onGoToPage: (page: number) => void;
}) {
  return (
    <div className="pagination-bar">
      <span className="text-muted">Trang {currentPage} / {totalPages} ({total} môn)</span>
      <div className="pagination-btns">
        <button type="button" className="btn btn-xs btn-default" disabled={currentPage <= 1} onClick={() => onGoToPage(1)}>Đầu</button>
        <button type="button" className="btn btn-xs btn-default" disabled={currentPage <= 1} onClick={() => onGoToPage(currentPage - 1)}>Trước</button>
        <button type="button" className="btn btn-xs btn-default" disabled={currentPage >= totalPages} onClick={() => onGoToPage(currentPage + 1)}>Sau</button>
        <button type="button" className="btn btn-xs btn-default" disabled={currentPage >= totalPages} onClick={() => onGoToPage(totalPages)}>Cuối</button>
      </div>
    </div>
  );
}
