import { useState, type FormEvent } from 'react';
import type { ServiceRequestDto, StudentSession } from '../../../shared/types.ts';
import { IconPlusCircle, IconSend } from '../../core/Icons.tsx';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import { removeServiceRequest, submitServiceRequest, usePortalSlice } from '../../core/portalStore.ts';
import type { AppRoute } from '../../core/router.ts';
import { notify } from '../../core/toast.ts';

const SERVICE_LABELS: Record<string, string> = {
  CONFIRMATION_LETTER: 'Đăng ký xác nhận sinh viên',
  TRANSCRIPT: 'Văn bản ký số / Bảng điểm',
  EXAM_REVIEW: 'Đăng ký phúc tra điểm thi',
  EXAM_POSTPONE: 'Đăng ký hoãn thi',
  COURSE_WITHDRAW: 'Đăng ký rút môn học',
  CARD_PRINT: 'Đăng ký in thẻ sinh viên',
  BKPAY_INVOICE: 'Đăng ký TT xuất hóa đơn BKPay',
  GRADUATION: 'Đăng ký tốt nghiệp'
};

export function ServicesPage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const { data: requests } = usePortalSlice('requests', session.studentId);
  const [serviceType, setServiceType] = useState('CONFIRMATION_LETTER');
  const [note, setNote] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      notify('warning', 'Vui lòng nhập lý do hoặc chi tiết yêu cầu.');
      return;
    }
    const res = await submitServiceRequest(session.studentId, serviceType, session.semester, trimmed);
    if (!res.ok) {
      notify('error', res.message);
      return;
    }
    setNote('');
    notify('success', `Đã gửi đơn "${SERVICE_LABELS[serviceType] ?? serviceType}" thành công.`);
  }

  async function handleCancel(id: number): Promise<void> {
    const res = await removeServiceRequest(session.studentId, id);
    if (!res.ok) {
      notify('error', res.message);
      return;
    }
    notify('success', 'Đã hủy yêu cầu dịch vụ.');
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Dịch vụ sinh viên" subtitle="Gửi đơn xin giấy tờ và xem kết quả xử lý" session={session} onNavigate={onNavigate} />
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-[360px_1fr]">
        <RequestForm serviceType={serviceType} note={note} onTypeChange={setServiceType} onNoteChange={setNote} onSubmit={handleSubmit} />
        <RequestListTable requests={requests ?? []} onCancel={handleCancel} />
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
  serviceType: string;
  note: string;
  onTypeChange: (v: string) => void;
  onNoteChange: (v: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h2 className="mb-3.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
        <IconPlusCircle className="size-4 text-blue-700" /> Tạo yêu cầu mới
      </h2>
      <form className="space-y-3.5" onSubmit={onSubmit}>
        <label className="block text-xs font-medium text-slate-700">
          Loại dịch vụ
          <select className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" value={serviceType} onChange={e => onTypeChange(e.target.value)}>
            {Object.entries(SERVICE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Lý do / Ghi chú
          <textarea rows={4} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" value={note} onChange={e => onNoteChange(e.target.value)} placeholder="VD: Tạm hoãn nghĩa vụ quân sự..." />
        </label>
        <button type="submit" className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800">
          <IconSend className="size-3.5" /> Gửi yêu cầu
        </button>
      </form>
    </section>
  );
}

function RequestListTable({
  requests,
  onCancel
}: {
  requests: readonly ServiceRequestDto[];
  onCancel: (id: number) => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-800">Danh sách hồ sơ ({requests.length})</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-160 border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5 whitespace-nowrap">Loại yêu cầu</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Học kỳ</th>
              <th className="px-3 py-2.5">Nội dung</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Ngày nộp</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Trạng thái</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map(req => (
              <tr key={req.requestId}>
                <td className="px-3 py-2.5 font-semibold whitespace-nowrap text-slate-900">{SERVICE_LABELS[req.serviceType] ?? req.serviceType}</td>
                <td className="px-3 py-2.5 font-mono whitespace-nowrap">{req.semester}</td>
                <td className="px-3 py-2.5 text-slate-600">{req.note}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{req.createdAt}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span className={`rounded px-2 py-0.5 font-semibold whitespace-nowrap ${req.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                    {req.status === 'COMPLETED' ? 'Đã xử lý' : 'Đang tiếp nhận'}
                  </span>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  {req.status === 'SUBMITTED' ? (
                    <button type="button" className="cursor-pointer rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700" onClick={() => onCancel(req.requestId)}>
                      Hủy
                    </button>
                  ) : (
                    <span className="text-slate-400">--</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
