import { useState, type FormEvent } from 'react';
import type { StudentSession } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import type { AppRoute } from '../../core/router.ts';
import { notify } from '../../core/toast.ts';

interface ConductRecord {
  semester: string;
  score: number;
  rank: string;
}

interface CtxhRecord {
  date: string;
  activity: string;
  days: number;
}

const CONDUCT_HISTORY: ConductRecord[] = [
  { semester: 'HK251', score: 86, rank: 'Tốt' },
  { semester: 'HK252', score: 91, rank: 'Xuất sắc' },
  { semester: 'HK261', score: 88, rank: 'Tốt' }
];

const CTXH_ACTIVITIES: CtxhRecord[] = [
  { date: '18/10/2025', activity: 'Ngày hội Hiến máu tình nguyện Bách Khoa', days: 4.0 },
  { date: '15/01/2026', activity: 'Xuân Tình Nguyện - Chiến sĩ mặt trận Thủ Đức', days: 6.5 },
  { date: '22/04/2026', activity: 'Hỗ trợ Ngày hội Tuyển sinh & Hướng nghiệp HCMUT', days: 3.0 }
];

export function ProfilePage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const [personalEmail, setPersonalEmail] = useState('sinhvien.bk@gmail.example');
  const [phone, setPhone] = useState('0900 000 000');

  function handleSaveContact(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    notify('success', 'Đã cập nhật thông tin liên hệ cá nhân.');
  }

  const totalCtxh = CTXH_ACTIVITIES.reduce((sum, item) => sum + item.days, 0);

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Thông tin sinh viên" subtitle="Hồ sơ cá nhân, BHYT, ĐRL & Ngày CTXH" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <StudentIdentityCard session={session} />
          <div className="space-y-5 lg:col-span-2">
            <ContactUpdateCard
              personalEmail={personalEmail}
              phone={phone}
              onEmailChange={setPersonalEmail}
              onPhoneChange={setPhone}
              onSubmit={handleSaveContact}
            />
            <HealthInsuranceCard studentId={session.studentId} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ConductCard records={CONDUCT_HISTORY} />
          <CtxhCard activities={CTXH_ACTIVITIES} totalDays={totalCtxh} />
        </div>
      </main>
    </div>
  );
}

function StudentIdentityCard({ session }: { session: StudentSession }) {
  const infoRows: Array<[string, string]> = [
    ['MSSV', session.studentId],
    ['Email trường', session.email],
    ['Khoa / Viện', session.faculty],
    ['Chương trình', session.program],
    ['Lớp sinh hoạt', 'MT25KHM1'],
    ['Hệ đào tạo', 'Chính quy (CQ2025)'],
    ['Học kỳ hiện tại', session.semester]
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-3.5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-700 text-xl font-bold text-white">
          {session.studentId.slice(-2)}
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">{session.fullName}</h2>
          <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            Đang học (ACTIVE)
          </span>
        </div>
      </div>
      <dl className="divide-y divide-slate-100 text-xs">
        {infoRows.map(([label, val]) => (
          <div key={label} className="flex justify-between gap-3 py-2.5">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium text-slate-900">{val}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ContactUpdateCard({
  personalEmail,
  phone,
  onEmailChange,
  onPhoneChange,
  onSubmit
}: {
  personalEmail: string;
  phone: string;
  onEmailChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        <i className="fa fa-address-book-o mr-1.5 text-blue-700" /> Thông tin liên hệ
      </h3>
      <form className="grid grid-cols-1 gap-3.5 sm:grid-cols-2" onSubmit={onSubmit}>
        <label className="text-xs font-medium text-slate-700">
          Email cá nhân
          <input
            type="email"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            value={personalEmail}
            onChange={e => onEmailChange(e.target.value)}
          />
        </label>
        <label className="text-xs font-medium text-slate-700">
          Số điện thoại liên hệ
          <input
            type="text"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            value={phone}
            onChange={e => onPhoneChange(e.target.value)}
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
          >
            <i className="fa fa-save mr-1" /> Lưu thông tin liên hệ
          </button>
        </div>
      </form>
    </section>
  );
}

function HealthInsuranceCard({ studentId }: { studentId: string }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">
          <i className="fa fa-medkit mr-1.5 text-emerald-600" /> Bảo hiểm y tế (BHYT)
        </h3>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">Còn hiệu lực</span>
      </div>
      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-slate-500">Mã thẻ BHYT</div>
          <div className="mt-1 font-mono font-semibold text-slate-900">SV47901{studentId.slice(-6)}</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-slate-500">Nơi ĐK KCB ban đầu</div>
          <div className="mt-1 font-semibold text-slate-900">Bệnh viện Đa khoa Khu vực Thủ Đức</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-slate-500">Thời hạn</div>
          <div className="mt-1 font-semibold text-slate-900">01/01/2026 – 31/12/2026</div>
        </div>
      </div>
    </section>
  );
}

function ConductCard({ records }: { records: readonly ConductRecord[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        <i className="fa fa-star mr-1.5 text-amber-500" /> Điểm rèn luyện (ĐRL)
      </h3>
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th className="px-3 py-2">Học kỳ</th>
            <th className="px-3 py-2">Điểm</th>
            <th className="px-3 py-2">Xếp loại</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {records.map(r => (
            <tr key={r.semester}>
              <td className="px-3 py-2.5 font-semibold">{r.semester}</td>
              <td className="px-3 py-2.5 font-mono font-semibold text-blue-700">{r.score} / 100</td>
              <td className="px-3 py-2.5">
                <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">{r.rank}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function CtxhCard({ activities, totalDays }: { activities: readonly CtxhRecord[]; totalDays: number }) {
  const pct = Math.min(100, Math.round((totalDays / 15) * 100));
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">
          <i className="fa fa-heart mr-1.5 text-rose-500" /> Ngày Công tác xã hội (CTXH)
        </h3>
        <span className="text-xs font-semibold text-slate-700">{totalDays} / 15 ngày</span>
      </div>
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
      </div>
      <ul className="divide-y divide-slate-100 text-xs">
        {activities.map(a => (
          <li key={a.activity} className="flex items-center justify-between gap-2 py-2">
            <div>
              <div className="font-medium text-slate-900">{a.activity}</div>
              <div className="text-slate-500">{a.date}</div>
            </div>
            <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">+{a.days} ngày</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
