import type { StudentSession } from '../../shared/types.ts';
import { IconGrid, IconUserCircle } from './Icons.tsx';
import type { AppRoute } from './router.ts';

interface PortalHeaderProps {
  title: string;
  subtitle?: string;
  session: StudentSession;
  onNavigate: (route: AppRoute) => void;
}

export function PortalHeader({ title, subtitle, session, onNavigate }: PortalHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex cursor-pointer items-center gap-2 font-bold text-slate-900"
            onClick={() => onNavigate('home')}
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white">BK</span>
            <span className="hidden sm:inline">MyBK</span>
          </button>
          <span className="text-slate-300">/</span>
          <div>
            <h1 className="text-sm font-semibold text-slate-900">{title}</h1>
            {subtitle ? <p className="hidden text-[11px] text-slate-500 sm:block">{subtitle}</p> : null}
          </div>
        </div>
        <div className="flex items-center gap-2.5 text-xs">
          <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700 md:inline-flex">
            <IconUserCircle className="size-3.5 text-blue-700" />
            {session.fullName} ({session.studentId})
          </span>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={() => onNavigate('home')}
          >
            <IconGrid className="size-3.5" /> Trang chủ
          </button>
        </div>
      </div>
    </header>
  );
}
