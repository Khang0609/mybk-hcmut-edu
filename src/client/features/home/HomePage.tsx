import type { ComponentType, SVGProps } from 'react';
import type { StudentSession } from '../../../shared/types.ts';
import {
  IconCalendar,
  IconCreditCard,
  IconEdit,
  IconFileText,
  IconGraduationCap,
  IconIdCard,
  IconLogOut,
  IconUserCircle
} from '../../core/Icons.tsx';
import type { AppRoute } from '../../core/router.ts';
import { MAX_CREDITS } from '../dkmh/dkmhStore.ts';

interface PortalServiceItem {
  id: Exclude<AppRoute, 'login' | 'home'>;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  badge: string;
  badgeCls: string;
  desc: string;
}

const PORTAL_SERVICES: PortalServiceItem[] = [
  {
    id: 'dkmh',
    Icon: IconEdit,
    title: 'Đăng ký môn học',
    badge: 'Đang mở HK262_D2',
    badgeCls: 'bg-emerald-100 text-emerald-700',
    desc: 'Tìm kiếm nhóm lớp, kiểm tra trùng lịch và xác nhận phiếu đăng ký.'
  },
  {
    id: 'profile',
    Icon: IconIdCard,
    title: 'Thông tin sinh viên',
    badge: 'Hồ sơ & BHYT',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Hồ sơ cá nhân, lớp sinh hoạt, BHYT, điểm rèn luyện và ngày CTXH.'
  },
  {
    id: 'schedule',
    Icon: IconCalendar,
    title: 'Thời khóa biểu & Lịch thi',
    badge: 'HK262',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Lịch học theo tuần, phòng học và lịch thi giữa kỳ, cuối kỳ.'
  },
  {
    id: 'grades',
    Icon: IconGraduationCap,
    title: 'Kết quả học tập & CTĐT',
    badge: 'GPA & CTĐT',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Bảng điểm học kỳ, điểm thành phần, GPA và tiến độ tích lũy.'
  },
  {
    id: 'tuition',
    Icon: IconCreditCard,
    title: 'Học phí & BKPay',
    badge: 'Công nợ HK262',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Công nợ học phí theo tín chỉ đã đăng ký và lịch sử thanh toán.'
  },
  {
    id: 'services',
    Icon: IconFileText,
    title: 'Dịch vụ sinh viên',
    badge: 'Trực tuyến',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Giấy xác nhận sinh viên, phúc tra bài thi, hoãn thi và rút môn.'
  }
];

interface HomePageProps {
  session: StudentSession;
  regCount: number;
  totalCredits: number;
  onLogout: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function HomePage({ session, regCount, totalCredits, onLogout, onNavigate }: HomePageProps) {
  return (
    <div className="min-h-screen bg-slate-100">
      <HomeTopbar session={session} onLogout={onLogout} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <HeroBanner session={session} regCount={regCount} totalCredits={totalCredits} />
        <section>
          <h2 className="mb-3.5 text-sm font-semibold tracking-wide text-slate-500 uppercase">Phân hệ sinh viên</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PORTAL_SERVICES.map(s => (
              <button
                key={s.id}
                type="button"
                className="group flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                onClick={() => onNavigate(s.id)}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                    <s.Icon className="size-5" />
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.badgeCls}`}>{s.badge}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{s.desc}</p>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function HomeTopbar({ session, onLogout }: { session: StudentSession; onLogout: () => void }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5 font-bold text-slate-900">
          <span className="flex size-8 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white">BK</span>
          <span>MyBK Portal</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-flex">
            <IconUserCircle className="size-3.5 text-blue-700" />
            <span>{session.fullName}</span>
            <span className="text-slate-500">({session.studentId})</span>
          </span>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={onLogout}
          >
            <IconLogOut className="size-3.5" /> Thoát
          </button>
        </div>
      </div>
    </header>
  );
}

function HeroBanner({ session, regCount, totalCredits }: { session: StudentSession; regCount: number; totalCredits: number }) {
  return (
    <section className="flex flex-col justify-between gap-4 rounded-2xl bg-linear-to-r from-blue-800 to-blue-600 p-6 text-white shadow-md sm:flex-row sm:items-center">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Xin chào, {session.fullName}</h1>
        <p className="mt-1 text-sm text-blue-100">{session.faculty} • {session.program}</p>
      </div>
      <div className="flex gap-3">
        <div className="rounded-xl bg-white/15 px-4 py-2.5 backdrop-blur-xs">
          <div className="text-lg font-bold">{session.semester}</div>
          <div className="text-xs text-blue-100">Học kỳ hiện tại</div>
        </div>
        <div className="rounded-xl bg-white/15 px-4 py-2.5 backdrop-blur-xs">
          <div className="text-lg font-bold">{regCount} môn</div>
          <div className="text-xs text-blue-100">{totalCredits} / {MAX_CREDITS} tín chỉ</div>
        </div>
      </div>
    </section>
  );
}
