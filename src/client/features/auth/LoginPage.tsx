import { useState, type FormEvent } from 'react';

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
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg">
        <div className="mb-6 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-base font-bold text-white shadow-sm">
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
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              placeholder="Nhập MSSV (VD: 2550299)"
            />
          </label>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            <i className="fa fa-sign-in" /> Đăng nhập vào trang sinh viên
          </button>
        </form>
        <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-xs text-slate-600">
          <i className="fa fa-info-circle text-blue-600" /> Chế độ xác thực giả lập cục bộ. Nhấn nút trên để vào thẳng cổng sinh viên.
        </div>
      </section>
    </main>
  );
}
