import { useState, type FormEvent } from 'react';
import type { StudentProfileData, StudentSession } from '../../../shared/types.ts';
import { IconBuilding, IconHeartPulse, IconHome, IconIdCard, IconSave, IconStar } from '../../core/Icons.tsx';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import { updateStudentContact, usePortalSlice } from '../../core/portalStore.ts';
import type { AppRoute } from '../../core/router.ts';
import { notify } from '../../core/toast.ts';
import { formatDateVi } from '../../core/utils.ts';

export function ProfilePage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const { data: profile, loading } = usePortalSlice('profile', session.studentId);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);

  const personalEmail = emailDraft ?? profile?.personalEmail ?? '';
  const phone = phoneDraft ?? profile?.phone ?? '';

  async function handleSaveContact(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const res = await updateStudentContact(session.studentId, personalEmail, phone);
    if (!res.ok) {
      notify('error', res.message);
      return;
    }
    setEmailDraft(null);
    setPhoneDraft(null);
    notify('success', 'Đã lưu email và số điện thoại mới.');
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Thông tin sinh viên" subtitle="Hồ sơ cá nhân, đào tạo, gia đình & Điểm rèn luyện" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <ProfileBody
          profile={profile}
          loading={loading}
          personalEmail={personalEmail}
          phone={phone}
          onEmailChange={setEmailDraft}
          onPhoneChange={setPhoneDraft}
          onSaveContact={handleSaveContact}
        />
      </main>
    </div>
  );
}

function ProfileBody({
  profile,
  loading,
  personalEmail,
  phone,
  onEmailChange,
  onPhoneChange,
  onSaveContact
}: {
  profile: StudentProfileData | null;
  loading: boolean;
  personalEmail: string;
  phone: string;
  onEmailChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onSaveContact: (e: FormEvent<HTMLFormElement>) => void;
}) {
  if (loading && !profile) {
    return <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">Đang tải thông tin của bạn...</div>;
  }
  if (!profile) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
        Chưa tải được thông tin sinh viên. Bạn hãy bật máy chủ hoặc kiểm tra MSSV rồi thử lại.
      </div>
    );
  }
  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <StudentIdentityCard profile={profile} />
        <div className="space-y-5 lg:col-span-2">
          <AcademicTrainingCard profile={profile} />
          <ContactUpdateCard personalEmail={personalEmail} phone={phone} onEmailChange={onEmailChange} onPhoneChange={onPhoneChange} onSubmit={onSaveContact} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <FamilyAndAddressCard profile={profile} />
        <div className="space-y-5">
          <HealthInsuranceCard studentId={profile.studentId} />
          <ConductCard scores={profile.conductScores} />
        </div>
      </div>
    </>
  );
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BK';
  if (parts.length === 1) return (parts[0] ?? 'BK').slice(0, 2).toUpperCase();
  const secondLast = parts[parts.length - 2] ?? '';
  const last = parts[parts.length - 1] ?? '';
  return `${secondLast[0] ?? ''}${last[0] ?? ''}`.toUpperCase();
}

function StudentIdentityCard({ profile }: { profile: StudentProfileData }) {
  const rows: Array<[string, string]> = [
    ['MSSV', profile.studentId],
    ['Ngày sinh', profile.birthDate],
    ['Giới tính', profile.gender],
    ['Số CCCD', profile.idCardNumber],
    ['Ngày cấp / Nơi cấp', `${profile.idCardDate} • ${profile.idCardPlace}`],
    ['Email trường', profile.orgEmail],
    ['Mã lớp', profile.classCode]
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-3.5">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-blue-700 text-lg font-bold text-white">
          {getInitials(profile.fullName)}
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">{profile.fullName}</h2>
          <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            {profile.statusCode}
          </span>
        </div>
      </div>
      <dl className="divide-y divide-slate-100 text-xs">
        {rows.map(([label, val]) => (
          <div key={label} className="flex justify-between gap-3 py-2.5">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium text-slate-900">{val || '--'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function AcademicTrainingCard({ profile }: { profile: StudentProfileData }) {
  const items: Array<[string, string]> = [
    ['Khoa / Đơn vị quản lý', profile.faculty],
    ['Ngành đào tạo', profile.majorName],
    ['Chương trình', profile.programName],
    ['Cơ sở đào tạo', profile.campus],
    ['Nhập học / Năm CTĐT', `${profile.enrollmentDate} (CTĐT ${profile.curriculumYear})`],
    ['Số HK chuẩn / tối đa', `${profile.standardSemesters} HK / ${profile.maxSemesters} HK (TN chuẩn ${profile.expectedGrad})`]
  ];
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
        <IconBuilding className="size-4 text-blue-700" /> Thông tin đào tạo
      </h3>
      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        {items.map(([k, v]) => (
          <div key={k} className="rounded-lg bg-slate-50 p-3">
            <div className="text-slate-500">{k}</div>
            <div className="mt-0.5 font-semibold text-slate-900">{v || '--'}</div>
          </div>
        ))}
      </div>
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
      <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
        <IconIdCard className="size-4 text-blue-700" /> Thông tin liên lạc
      </h3>
      <form className="grid grid-cols-1 gap-3.5 sm:grid-cols-2" onSubmit={onSubmit}>
        <label className="text-xs font-medium text-slate-700">
          Email liên lạc
          <input type="email" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" value={personalEmail} onChange={e => onEmailChange(e.target.value)} />
        </label>
        <label className="text-xs font-medium text-slate-700">
          Số điện thoại
          <input type="text" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" value={phone} onChange={e => onPhoneChange(e.target.value)} />
        </label>
        <div className="sm:col-span-2">
          <button type="submit" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800">
            <IconSave className="size-3.5" /> Lưu thông tin
          </button>
        </div>
      </form>
    </section>
  );
}

function FamilyAndAddressCard({ profile }: { profile: StudentProfileData }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
        <IconHome className="size-4 text-blue-700" /> Thường trú &amp; Gia đình
      </h3>
      <dl className="divide-y divide-slate-100 text-xs">
        <div className="flex justify-between gap-3 py-2"><dt className="shrink-0 text-slate-500">Nơi thường trú</dt><dd className="text-right font-medium text-slate-900">{profile.permanentAddress}</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="shrink-0 text-slate-500">SĐT gia đình</dt><dd className="font-mono font-medium text-slate-900">{profile.familyPhone}</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="shrink-0 text-slate-500">Cha</dt><dd className="text-right font-medium text-slate-900">{profile.fatherName} ({profile.fatherJob})</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="shrink-0 text-slate-500">Mẹ</dt><dd className="text-right font-medium text-slate-900">{profile.motherName} ({profile.motherJob})</dd></div>
      </dl>
    </section>
  );
}

function HealthInsuranceCard({ studentId }: { studentId: string }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <IconHeartPulse className="size-4 text-emerald-600" /> Thông tin y tế (BHYT)
        </h3>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-emerald-700">Còn hiệu lực</span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-slate-500">Mã thẻ BHYT</div>
          <div className="mt-0.5 font-mono font-semibold text-slate-900">SV47901{studentId.slice(-6)}</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-slate-500">Nơi ĐK khám chữa bệnh</div>
          <div className="mt-0.5 font-semibold text-slate-900">BV Đa khoa KV Thủ Đức</div>
        </div>
      </div>
    </section>
  );
}

function ConductCard({ scores }: { scores: StudentProfileData['conductScores'] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
        <IconStar className="size-4 text-amber-500" /> Điểm rèn luyện
      </h3>
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr><th className="px-3 py-2">Học kỳ</th><th className="px-3 py-2">Điểm</th><th className="px-3 py-2">Xếp loại</th><th className="px-3 py-2">Cập nhật</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {scores.map(r => (
            <tr key={r.semester}>
              <td className="px-3 py-2.5 font-semibold">{r.semester}</td>
              <td className="px-3 py-2.5 font-mono font-semibold text-blue-700">{r.score}</td>
              <td className="px-3 py-2.5"><span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold whitespace-nowrap text-emerald-700">{r.rank}</span></td>
              <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">{formatDateVi(r.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
