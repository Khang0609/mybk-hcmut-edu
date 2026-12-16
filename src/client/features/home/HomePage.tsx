import type { StudentSession } from '../../../shared/types.ts';
import type { AppRoute } from '../../core/router.ts';
import { useToast } from '../../core/toastStore.tsx';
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
    badgeCls: 'label-success',
    desc: 'Tìm kiếm nhóm lớp, kiểm tra trùng lịch và xác nhận phiếu đăng ký.'
  },
  {
    id: 'profile',
    icon: 'fa-id-card-o',
    title: 'Thông tin sinh viên',
    badge: 'Sắp triển khai',
    badgeCls: 'label-primary',
    desc: 'Hồ sơ cá nhân, lớp sinh hoạt, BHYT, điểm rèn luyện và ngày CTXH.'
  },
  {
    id: 'schedule',
    icon: 'fa-calendar',
    title: 'Thời khóa biểu & Lịch thi',
    badge: 'Sắp triển khai',
    badgeCls: 'label-primary',
    desc: 'Lịch học theo tuần, phòng học và lịch thi giữa kỳ, cuối kỳ.'
  },
  {
    id: 'grades',
    icon: 'fa-graduation-cap',
    title: 'Kết quả học tập & CTĐT',
    badge: 'Sắp triển khai',
    badgeCls: 'label-primary',
    desc: 'Bảng điểm học kỳ, điểm thành phần, GPA và tiến độ tích lũy.'
  },
  {
    id: 'tuition',
    icon: 'fa-credit-card',
    title: 'Học phí & BKPay',
    badge: 'Sắp triển khai',
    badgeCls: 'label-primary',
    desc: 'Công nợ học phí theo tín chỉ đã đăng ký và lịch sử thanh toán.'
  },
  {
    id: 'services',
    icon: 'fa-file-text-o',
    title: 'Dịch vụ sinh viên',
    badge: 'Sắp triển khai',
    badgeCls: 'label-primary',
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
  const { notify } = useToast();

  function handleServiceClick(item: PortalServiceItem): void {
    if (item.id === 'dkmh') {
      onNavigate('dkmh');
      return;
    }
    notify('notice', 'đã có schema DB và sẽ được dựng ở bước tiếp theo.', `Phân hệ ${item.title}`);
  }

  return (
    <div className="portal-shell">
      <HomeTopbar session={session} onLogout={onLogout} />
      <main className="home-container">
        <HeroBanner session={session} regCount={regCount} totalCredits={totalCredits} />
        <section>
          <h2 className="section-heading">Phân hệ sinh viên</h2>
          <div className="service-grid">
            {PORTAL_SERVICES.map(s => (
              <button key={s.id} type="button" className="service-card" onClick={() => handleServiceClick(s)}>
                <div className="service-card-top">
                  <span className="service-icon"><i className={`fa ${s.icon}`} /></span>
                  <span className={`label ${s.badgeCls}`}>{s.badge}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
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
    <header className="topbar">
      <div className="topbar-brand">
        <span className="brand-mark">BK</span>
        <span>MyBK Portal</span>
      </div>
      <div className="topbar-actions">
        <span className="user-pill">
          <i className="fa fa-user-circle" />
          <span className="user-pill-name">{session.fullName}</span>
          <span>({session.studentId})</span>
        </span>
        <button type="button" className="btn btn-sm btn-default" onClick={onLogout}>
          <i className="fa fa-sign-out" /> Thoát
        </button>
      </div>
    </header>
  );
}

function HeroBanner({ session, regCount, totalCredits }: { session: StudentSession; regCount: number; totalCredits: number }) {
  return (
    <section className="hero-banner">
      <div>
        <h1>Xin chào, {session.fullName}</h1>
        <p className="hero-meta">{session.faculty} • {session.program}</p>
      </div>
      <div className="hero-stats">
        <div className="stat-chip">
          <div className="stat-chip-val">{session.semester}</div>
          <div className="stat-chip-lbl">Học kỳ hiện tại</div>
        </div>
        <div className="stat-chip">
          <div className="stat-chip-val">{regCount} môn</div>
          <div className="stat-chip-lbl">{totalCredits} / {MAX_CREDITS} tín chỉ</div>
        </div>
      </div>
    </section>
  );
}
