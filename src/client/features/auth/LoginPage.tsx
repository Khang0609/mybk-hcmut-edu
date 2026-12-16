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
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-header">
          <div className="brand-mark">BK</div>
          <div>
            <h1 className="auth-title">Cổng thông tin MyBK</h1>
            <p className="auth-sub">HCMUT Student Portal (Phiên bản thử nghiệm cục bộ)</p>
          </div>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-label">
            Mã số sinh viên
            <input
              type="text"
              className="form-control"
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              placeholder="Nhập MSSV (VD: 2550299)"
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block">
            <i className="fa fa-sign-in" /> Đăng nhập vào trang sinh viên
          </button>
        </form>
        <div className="auth-note">
          <i className="fa fa-info-circle" /> Chế độ xác thực giả lập cục bộ. Nhấn nút trên để vào thẳng cổng sinh viên.
        </div>
      </section>
    </main>
  );
}
