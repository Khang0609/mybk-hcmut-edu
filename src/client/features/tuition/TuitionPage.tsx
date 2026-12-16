import type { StudentSession, TuitionRecordDto } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import { usePortalSlice } from '../../core/portalStore.ts';
import type { AppRoute } from '../../core/router.ts';
import { getTotalCredits } from '../dkmh/dkmhStore.ts';
import { useDkmhSnapshot } from '../dkmh/useDkmh.ts';

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

export function TuitionPage({
  session,
  onNavigate
}: {
  session: StudentSession;
  onNavigate: (route: AppRoute) => void;
}) {
  const snapshot = useDkmhSnapshot(session.studentId);
  const { data: invoices } = usePortalSlice('invoices', session.studentId);
  const currentCredits = getTotalCredits(snapshot.registrations, snapshot.courseById);
  const list = invoices ?? [];
  const totalPaid = list.reduce((s, inv) => s + inv.amountPaid, 0);

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader
        title="Học phí & BKPay"
        subtitle="Xem tiền học phí cần đóng và các lần đã nộp"
        session={session}
        onNavigate={onNavigate}
      />
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <TuitionSummaryCards totalPaid={totalPaid} invoiceCount={list.length} currentCredits={currentCredits} />
        <TuitionInvoicesTable invoices={list} />
      </main>
    </div>
  );
}

function TuitionSummaryCards({
  totalPaid,
  invoiceCount,
  currentCredits
}: {
  totalPaid: number;
  invoiceCount: number;
  currentCredits: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Tổng tiền học đã đóng</div>
        <div className="mt-1 text-2xl font-bold text-emerald-700">{formatVnd(totalPaid)}</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Số khoản thu đã quyết toán</div>
        <div className="mt-1 text-2xl font-bold text-slate-900">{invoiceCount} khoản</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Tín chỉ ĐKMH bổ sung (HK262_D2)</div>
        <div className="mt-1 text-2xl font-bold text-blue-700">{currentCredits} TC</div>
      </div>
    </div>
  );
}

function TuitionInvoicesTable({ invoices }: { invoices: readonly TuitionRecordDto[] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Danh sách khoản thu học phí (BKPay)</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-195 border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5 whitespace-nowrap">Mã khoản thu</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Học kỳ</th>
              <th className="px-3 py-2.5">Nội dung thu</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Số tiền</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Đã nộp</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Ngày nộp</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map(inv => (
              <tr key={inv.invoiceCode}>
                <td className="px-3 py-2.5 font-mono font-semibold whitespace-nowrap text-slate-900">{inv.invoiceCode}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{inv.semesterName}</td>
                <td className="px-3 py-2.5 text-slate-600">{inv.description}</td>
                <td className="px-3 py-2.5 font-mono whitespace-nowrap">{formatVnd(inv.amountDue)}</td>
                <td className="px-3 py-2.5 font-mono whitespace-nowrap text-emerald-700">{formatVnd(inv.amountPaid)}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{inv.paidAt}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold whitespace-nowrap text-emerald-700">
                    {inv.status === 'PAID' ? 'Đã nộp' : 'Chưa nộp'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
