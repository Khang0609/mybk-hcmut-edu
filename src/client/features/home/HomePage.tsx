import type { StudentSession } from '../../../shared/types.ts';
import type { AppRoute } from '../../core/router.ts';
import { notify } from '../../core/toast.ts';
import { MAX_CREDITS } from '../dkmh/dkmhStore.ts';

interface PortalServiceItem {
  id: string;
  icon: string;
  title: string;
  badge: string;
  badgeCls: string;
  desc: string;
}

const PORTAL_SERVICES: PortalServiceItem[] = [
  {
    id: 'dkmh',
    icon: 'fa-edit',
    title: 'Đăng ký môn học',
    badge: 'Đang mở HK262_D2',
    badgeCls: 'bg-emerald-100 text-emerald-700',
    desc: 'Tìm kiếm nhóm lớp, kiểm tra trùng lịch và xác nhận phiếu đăng ký.'
  },
  {
    id: 'profile',
    icon: 'fa-id-card-o',
    title: 'Thông tin sinh viên',
    badge: 'Sắp triển khai',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Hồ sơ cá nhân, lớp sinh hoạt, BHYT, điểm rèn luyện và ngày CTXH.'
  },
  {
    id: 'schedule',
    icon: 'fa-calendar',
    title: 'Thời khóa biểu & Lịch thi',
    badge: 'Sắp triển khai',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Lịch học theo tuần, phòng học và lịch thi giữa kỳ, cuối kỳ.'
  },
  {
    id: 'grades',
    icon: 'fa-graduation-cap',
    title: 'Kết quả học tập & CTĐT',
    badge: 'Sắp triển khai',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Bảng điểm học kỳ, điểm thành phần, GPA và tiến độ tích lũy.'
  },
  {
    id: 'tuition',
    icon: 'fa-credit-card',
    title: 'Học phí & BKPay',
    badge: 'Sắp triển khai',
    badgeCls: 'bg-blue-50 text-blue-700',
    desc: 'Công nợ học phí theo tín chỉ đã đăng ký và lịch sử thanh toán.'
  },
  {
    id: 'services',
    icon: 'fa-file-text-o',
    title: 'Dịch vụ sinh viên',
    badge: 'Sắp triển khai',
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
  function handleServiceClick(item: PortalServiceItem): void {
    if (item.id === 'dkmh') {
      onNavigate('dkmh');
      return;
    }
    notify('notice', 'đã có schema DB và sẽ được dựng ở bước tiếp theo.', `Phân hệ ${item.title}`);
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <HomeTopbar session={session} onLogout={onLogout} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <HeroBanner session={session} regCount={regCount} totalCredits={totalCredits} />
        <section>
          <h2 className="mb-3.5 text-sm font-semibold uppercase tracking-wide text-slate-500">Phân hệ sinh viên</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PORTAL_SERVICES.map(s => (
              <button
                key={s.id}
                type="button"
                className="group flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                onClick={() => handleServiceClick(s)}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                    <i className={`fa ${s.icon}`} />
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
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white">BK</span>
          <span>MyBK Portal</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-flex">
            <i className="fa fa-user-circle text-blue-700" />
            <span>{session.fullName}</span>
            <span className="text-slate-500">({session.studentId})</span>
          </span>
          <button
            type="button"
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={onLogout}
          >
            <i className="fa fa-sign-out" /> Thoát
          </button>
        </div>
      </div>
    </header>
  );
}

function HeroBanner({ session, regCount, totalCredits }: { session: StudentSession; regCount: number; totalCredits: number }) {
  return (
    <section className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-blue-800 to-blue-600 p-6 text-white shadow-md sm:flex-row sm:items-center">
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
