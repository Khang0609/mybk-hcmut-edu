# MyBK HCMUT Portal (Local Dev)

Cổng thông tin sinh viên MyBK (ĐHBK TP.HCM) phiên bản phát triển cục bộ: React 19 + Vite + Tailwind CSS v4 ở frontend, Hono + SQLite (`node:sqlite`) ở backend.

## Tính năng chính

- **Đăng ký môn học (`HK262_D2`):** Tìm kiếm/phân trang trực tiếp từ SQLite (1.719 môn / 4.797 nhóm lớp), kiểm tra trùng lịch bitmask, kiểm tra giới hạn 24 tín chỉ và sĩ số atomic (`BEGIN IMMEDIATE`).
- **Thông tin sinh viên & Học vụ:** Hồ sơ cá nhân (lưu bền vững qua restart), Thời khóa biểu & Lịch thi, Bảng điểm & GPA tính động từ DB, Học phí BKPay, và Dịch vụ sinh viên.

## Chạy cục bộ

```bash
pnpm dev:api   # Chạy API Hono + SQLite tại http://127.0.0.1:3000
pnpm dev       # Chạy Vite frontend tại http://localhost:5173 (proxy /api -> 3000)
pnpm check     # Chạy typecheck + lint + test
```
