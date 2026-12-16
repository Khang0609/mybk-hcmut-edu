import type { StudentSession } from "../../../shared/types.ts";
import { PortalHeader } from "../../core/PortalHeader.tsx";
import { usePortalData } from "../../core/portalStore.ts";
import type { AppRoute } from "../../core/router.ts";
import { getTotalCredits } from "../dkmh/dkmhStore.ts";
import { useDkmhSnapshot } from "../dkmh/useDkmh.ts";

function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")} đ`;
}

export function TuitionPage({
  session,
  onNavigate,
}: {
  session: StudentSession;
  onNavigate: (route: AppRoute) => void;
}) {
  const snapshot = useDkmhSnapshot();
  const { invoices } = usePortalData(session.studentId);
  const currentCredits = getTotalCredits(
    snapshot.registrations,
    snapshot.courseById,
  );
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs text-slate-500">Tổng tiền học đã đóng</div>
            <div className="mt-1 text-2xl font-bold text-emerald-700">
              {formatVnd(totalPaid)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs text-slate-500">
              Số khoản thu đã quyết toán
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {list.length} khoản
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs text-slate-500">
              Tín chỉ ĐKMH bổ sung (HK262_D2)
            </div>
            <div className="mt-1 text-2xl font-bold text-blue-700">
              {currentCredits} TC
            </div>
          </div>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-800">
              Danh sách khoản thu học phí (BKPay)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-195 border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-3 py-2.5">
                    Mã khoản thu
                  </th>
                  <th className="whitespace-nowrap px-3 py-2.5">Học kỳ</th>
                  <th className="px-3 py-2.5">Nội dung thu</th>
                  <th className="whitespace-nowrap px-3 py-2.5">Số tiền</th>
                  <th className="whitespace-nowrap px-3 py-2.5">Đã nộp</th>
                  <th className="whitespace-nowrap px-3 py-2.5">Ngày nộp</th>
                  <th className="whitespace-nowrap px-3 py-2.5">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((inv) => (
                  <tr key={inv.invoiceCode}>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold text-slate-900">
                      {inv.invoiceCode}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {inv.semesterName}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {inv.description}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono">
                      {formatVnd(inv.amountDue)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-emerald-700">
                      {formatVnd(inv.amountPaid)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {inv.paidAt}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="whitespace-nowrap rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">
                        {inv.status === "PAID" ? "Đã nộp" : "Chưa nộp"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
