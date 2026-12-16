import { useState, type FormEvent } from 'react';
import type { StudentSession } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import type { AppRoute } from '../../core/router.ts';
import { notify } from '../../core/toast.ts';

type ServiceType = 'CONFIRMATION_LETTER' | 'TRANSCRIPT' | 'EXAM_REVIEW' | 'EXAM_POSTPONE' | 'COURSE_WITHDRAW';
type RequestStatus = 'SUBMITTED' | 'COMPLETED';

interface ServiceRequestItem {
  id: number;
  serviceType: ServiceType;
  semester: string;
  note: string;
  status: RequestStatus;
  createdAt: string;
}

const SERVICE_LABELS: Record<ServiceType, string> = {
  CONFIRMATION_LETTER: 'Giấy xác nhận sinh viên',
  TRANSCRIPT: 'Cấp bảng điểm có xác nhận',
  EXAM_REVIEW: 'Phúc tra bài thi',
  EXAM_POSTPONE: 'Xin hoãn thi',
  COURSE_WITHDRAW: 'Xin rút môn học'
};

const STORAGE_KEY = 'mybk_service_requests_v1';

const INITIAL_REQUESTS: ServiceRequestItem[] = [
  {
    id: 1001,
    serviceType: 'CONFIRMATION_LETTER',
    semester: 'HK262',
    note: 'Bổ sung hồ sơ vay vốn sinh viên',
    status: 'COMPLETED',
    createdAt: '10/12/2026'
  }
];

function loadRequests(): ServiceRequestItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_REQUESTS;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ServiceRequestItem[]) : INITIAL_REQUESTS;
  } catch {
    return INITIAL_REQUESTS;
  }
}

export function ServicesPage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const [requests, setRequests] = useState<ServiceRequestItem[]>(() => loadRequests());
  const [serviceType, setServiceType] = useState<ServiceType>('CONFIRMATION_LETTER');
  const [note, setNote] = useState('');

  function saveRequests(next: ServiceRequestItem[]): void {
    setRequests(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      notify('warning', 'Vui lòng nhập lý do hoặc chi tiết yêu cầu.');
      return;
    }
    const item: ServiceRequestItem = {
      id: Date.now(),
      serviceType,
      semester: session.semester,
      note: trimmed,
      status: 'SUBMITTED',
      createdAt: new Date().toLocaleDateString('vi-VN')
    };
    saveRequests([item, ...requests]);
    setNote('');
    notify('success', `Đã gửi yêu cầu "${SERVICE_LABELS[serviceType]}".`);
  }

  function handleCancel(id: number): void {
    saveRequests(requests.filter(r => r.id !== id));
    notify('success', 'Đã hủy yêu cầu dịch vụ.');
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Dịch vụ sinh viên" subtitle="Nộp đơn trực tuyến & theo dõi tiến độ xử lý" session={session} onNavigate={onNavigate} />
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-[360px_1fr]">
        <RequestForm
          serviceType={serviceType}
          note={note}
          onTypeChange={setServiceType}
          onNoteChange={setNote}
          onSubmit={handleSubmit}
        />
        <RequestListTable requests={requests} onCancel={handleCancel} />
      </main>
    </div>
  );
}

function RequestForm({
  serviceType,
  note,
  onTypeChange,
  onNoteChange,
  onSubmit
}: {
  serviceType: ServiceType;
  note: string;
  onTypeChange: (v: ServiceType) => void;
  onNoteChange: (v: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h2 className="mb-3.5 text-sm font-semibold text-slate-900">
        <i className="fa fa-plus-circle mr-1.5 text-blue-700" /> Tạo yêu cầu mới
      </h2>
      <form className="space-y-3.5" onSubmit={onSubmit}>
        <label className="block text-xs font-medium text-slate-700">
          Loại dịch vụ
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            value={serviceType}
            onChange={e => onTypeChange(e.target.value as ServiceType)}
          >
            {Object.entries(SERVICE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Lý do / Ghi chú (mã môn, phòng nhận...)
          <textarea
            rows={4}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            value={note}
            onChange={e => onNoteChange(e.target.value)}
            placeholder="VD: Xin giấy xác nhận bổ sung hồ sơ thực tập..."
          />
        </label>
        <button
          type="submit"
          className="w-full cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
        >
          <i className="fa fa-paper-plane mr-1.5" /> Gửi yêu cầu
        </button>
      </form>
    </section>
  );
}

function RequestListTable({
  requests,
  onCancel
}: {
  requests: readonly ServiceRequestItem[];
  onCancel: (id: number) => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-800">Danh sách hồ sơ đã nộp ({requests.length})</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5">Loại yêu cầu</th>
              <th className="px-3 py-2.5">Học kỳ</th>
              <th className="px-3 py-2.5">Nội dung</th>
              <th className="px-3 py-2.5">Ngày nộp</th>
              <th className="px-3 py-2.5">Trạng thái</th>
              <th className="px-3 py-2.5">#</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map(req => (
              <tr key={req.id}>
                <td className="px-3 py-2.5 font-semibold text-slate-900">{SERVICE_LABELS[req.serviceType]}</td>
                <td className="px-3 py-2.5 font-mono">{req.semester}</td>
                <td className="px-3 py-2.5 text-slate-600">{req.note}</td>
                <td className="px-3 py-2.5">{req.createdAt}</td>
                <td className="px-3 py-2.5">
                  <span className={`rounded px-2 py-0.5 font-semibold ${req.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                    {req.status === 'COMPLETED' ? 'Đã hoàn tất' : 'Đang tiếp nhận'}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  {req.status === 'SUBMITTED' ? (
                    <button
                      type="button"
                      className="cursor-pointer rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                      onClick={() => onCancel(req.id)}
                    >
                      Hủy
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
