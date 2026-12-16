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
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <h3 className="text-sm font-semibold text-slate-800"><i className="fa fa-search mr-1.5 text-blue-700" /> Chọn môn học đăng ký</h3>
        <span className="text-xs text-slate-500">Tìm thấy {filtered.length.toLocaleString('vi-VN')} môn học</span>
      </div>
      <div className="space-y-3 p-3.5">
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
        <div ref={scrollWrapRef} className="max-h-[420px] overflow-auto rounded-lg border border-slate-200">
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
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          value={draftQuery}
          onChange={e => onDraftChange(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') onApply(); }}
          placeholder="Nhập Mã môn học hoặc Tên môn học (VD: CO2003, Giải tích...)"
        />
        <button type="button" className="cursor-pointer rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800" onClick={onApply}>
          <i className="fa fa-search mr-1" /> Tìm kiếm
        </button>
        <button type="button" className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" onClick={onClear}>
          <i className="fa fa-times mr-1" /> Xóa
        </button>
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={availOnly} onChange={e => onAvailChange(e.target.checked)} /> Chỉ hiển thị môn còn nhóm trống chỗ
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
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
    <div className="flex items-center justify-between text-xs text-slate-500">
      <span>Trang {currentPage} / {totalPages} ({total.toLocaleString('vi-VN')} môn)</span>
      <div className="flex gap-1.5">
        <button type="button" className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40" disabled={currentPage <= 1} onClick={() => onGoToPage(1)}>Đầu</button>
        <button type="button" className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40" disabled={currentPage <= 1} onClick={() => onGoToPage(currentPage - 1)}>Trước</button>
        <button type="button" className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40" disabled={currentPage >= totalPages} onClick={() => onGoToPage(currentPage + 1)}>Sau</button>
        <button type="button" className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40" disabled={currentPage >= totalPages} onClick={() => onGoToPage(totalPages)}>Cuối</button>
      </div>
    </div>
  );
}
