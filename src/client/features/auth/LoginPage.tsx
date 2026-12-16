import { useState, type FormEvent } from 'react';
import { IconInfo, IconLogIn } from '../../core/Icons.tsx';

interface LoginPageProps {
  onLogin: (studentId: string) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [studentId, setStudentId] = useState('2550299');

  function handleSubmit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    onLogin(studentId);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-linear-to-br from-slate-100 via-blue-50 to-slate-200 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg">
        <div className="mb-6 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-base font-bold text-white shadow-sm">
            BK
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Cổng thông tin MyBK</h1>
            <p className="text-xs text-slate-500">HCMUT Student Portal (Phiên bản thử nghiệm cục bộ)</p>
          </div>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-slate-700">
            Mã số sinh viên
            <input
              type="text"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 transition outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              placeholder="Nhập MSSV (VD: 2550299)"
            />
          </label>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            <IconLogIn className="size-4" /> Đăng nhập vào trang sinh viên
          </button>
        </form>
        <div className="mt-4 flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-xs text-slate-600">
          <IconInfo className="size-4 text-blue-600" />
          <span>Nhập mã số sinh viên rồi bấm nút ở trên để vào trang của bạn.</span>
        </div>
      </section>
    </main>
  );
}
