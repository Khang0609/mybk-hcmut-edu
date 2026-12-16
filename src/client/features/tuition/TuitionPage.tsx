import { useState } from 'react';
import type { StudentSession } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import type { AppRoute } from '../../core/router.ts';
import { notify } from '../../core/toast.ts';
import { getTotalCredits } from '../dkmh/dkmhStore.ts';
import { useDkmhSnapshot } from '../dkmh/useDkmh.ts';

const UNIT_PRICE_VND = 980_000;

interface PastInvoice {
  semester: string;
  credits: number;
  amountDue: number;
  amountPaid: number;
  paidAt: string;
}

const PAST_INVOICES: PastInvoice[] = [
  { semester: 'HK251', credits: 16, amountDue: 15_680_000, amountPaid: 15_680_000, paidAt: '12/09/2025' },
  { semester: 'HK252', credits: 18, amountDue: 17_640_000, amountPaid: 17_640_000, paidAt: '18/01/2026' },
  { semester: 'HK261', credits: 17, amountDue: 16_660_000, amountPaid: 16_660_000, paidAt: '05/09/2026' }
];

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

export function TuitionPage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const snapshot = useDkmhSnapshot();
  const [paidCurrent, setPaidCurrent] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);

  const currentCredits = getTotalCredits(snapshot.registrations, snapshot.courseById);
  const amountDue = currentCredits * UNIT_PRICE_VND;
  const amountPaid = paidCurrent ? amountDue : 0;
  const remaining = Math.max(0, amountDue - amountPaid);

  function confirmBkPay(): void {
    setPaidCurrent(true);
    setShowPayModal(false);
    notify('success', `Thanh toán BKPay thành công ${formatVnd(amountDue)} cho học kỳ ${session.semester}.`);
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Học phí & BKPay" subtitle="Công nợ theo tín chỉ ĐKMH & lịch sử thanh toán" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <CurrentInvoiceCard
          semester={session.semester}
          credits={currentCredits}
          amountDue={amountDue}
          amountPaid={amountPaid}
          remaining={remaining}
          onPay={() => setShowPayModal(true)}
          onGoDkmh={() => onNavigate('dkmh')}
        />
        <PastInvoicesTable invoices={PAST_INVOICES} />
      </main>
      {showPayModal ? (
        <BkPayModal semester={session.semester} amount={remaining} onConfirm={confirmBkPay} onClose={() => setShowPayModal(false)} />
      ) : null}
    </div>
  );
}

function CurrentInvoiceCard({
  semester,
  credits,
  amountDue,
  amountPaid,
  remaining,
  onPay,
  onGoDkmh
}: {
  semester: string;
  credits: number;
  amountDue: number;
  amountPaid: number;
  remaining: number;
  onPay: () => void;
  onGoDkmh: () => void;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Hóa đơn học kỳ {semester}</h2>
          <p className="text-xs text-slate-500">Đơn giá tạm tính: {formatVnd(UNIT_PRICE_VND)} / tín chỉ (từ phiếu ĐKMH hiện tại)</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${remaining === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
          {amountDue === 0 ? 'Chưa phát sinh công nợ' : remaining === 0 ? 'Đã thanh toán' : 'Chưa thanh toán'}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="rounded-lg bg-slate-50 p-3.5">
          <div className="text-xs text-slate-500">Số tín chỉ ĐK</div>
          <div className="mt-1 text-lg font-bold text-slate-900">{credits} TC</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3.5">
          <div className="text-xs text-slate-500">Phải đóng</div>
          <div className="mt-1 text-lg font-bold text-slate-900">{formatVnd(amountDue)}</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3.5">
          <div className="text-xs text-slate-500">Đã đóng</div>
          <div className="mt-1 text-lg font-bold text-emerald-700">{formatVnd(amountPaid)}</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3.5">
          <div className="text-xs text-slate-500">Còn nợ</div>
          <div className={`mt-1 text-lg font-bold ${remaining > 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatVnd(remaining)}</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {remaining > 0 ? (
          <button type="button" className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800" onClick={onPay}>
            <i className="fa fa-credit-card mr-1.5" /> Thanh toán qua BKPay
          </button>
        ) : null}
        <button type="button" className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50" onClick={onGoDkmh}>
          Xem chi tiết môn học ĐKMH
        </button>
      </div>
    </section>
  );
}

function PastInvoicesTable({ invoices }: { invoices: readonly PastInvoice[] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-800">Lịch sử thanh toán các học kỳ trước</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5">Học kỳ</th><th className="px-3 py-2.5">Số tín chỉ</th><th className="px-3 py-2.5">Số tiền</th>
              <th className="px-3 py-2.5">Đã thanh toán</th><th className="px-3 py-2.5">Ngày ghi nhận</th><th className="px-3 py-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map(inv => (
              <tr key={inv.semester}>
                <td className="px-3 py-2.5 font-semibold">{inv.semester}</td>
                <td className="px-3 py-2.5">{inv.credits} TC</td>
                <td className="px-3 py-2.5 font-mono">{formatVnd(inv.amountDue)}</td>
                <td className="px-3 py-2.5 font-mono text-emerald-700">{formatVnd(inv.amountPaid)}</td>
                <td className="px-3 py-2.5">{inv.paidAt}</td>
                <td className="px-3 py-2.5">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">Đã quyết toán</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BkPayModal({
  semester,
  amount,
  onConfirm,
  onClose
}: {
  semester: string;
  amount: number;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
          <h4 className="text-sm font-semibold text-slate-900"><i className="fa fa-qrcode mr-1.5 text-blue-700" /> Cổng thanh toán BKPay</h4>
          <button type="button" className="cursor-pointer text-lg text-slate-400 hover:text-slate-700" onClick={onClose}>&times;</button>
        </div>
        <div className="space-y-3 p-5 text-center text-xs text-slate-600">
          <p>Thanh toán học phí học kỳ <strong>{semester}</strong></p>
          <div className="text-2xl font-bold text-blue-700">{formatVnd(amount)}</div>
          <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400">
            <i className="fa fa-qrcode text-5xl" />
          </div>
          <p className="text-[11px] text-slate-500">Chế độ mô phỏng cục bộ. Nhấn xác nhận để ghi nhận giao dịch.</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
          <button type="button" className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700" onClick={onClose}>
            Hủy
          </button>
          <button type="button" className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700" onClick={onConfirm}>
            Xác nhận đã thanh toán
          </button>
        </div>
      </div>
    </div>
  );
}
