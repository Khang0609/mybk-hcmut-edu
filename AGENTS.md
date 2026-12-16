# AGENTS.md — Hướng dẫn kiến trúc & chuẩn code

Dự án này là cổng thông tin sinh viên **MyBK (HCMUT)** phát triển theo hướng **Evolutionary Architecture**: bắt đầu đơn giản bằng Vanilla JS + Node.js/SQLite, nhưng giữ ranh giới module sạch để có thể nâng cấp lên React và tách service riêng mà không phải viết lại từ đầu.

## 1. Nguyên tắc kiến trúc (Bắt buộc)

1. **API chỉ trả JSON:** Backend chỉ trả JSON theo format chuẩn `{ ok, data, code, message }`. Không trả HTML fragment.
2. **Frontend tách State/API khỏi DOM:**
   - Không viết `fetch()` trực tiếp trong hàm thao tác DOM (`innerHTML`, `appendChild`, ...).
   - Tách thành: `apiClient` (gọi API) $\rightarrow$ `store` (giữ state) $\rightarrow$ `render` (nhận state và vẽ UI).
3. **Backend tách Module theo nghiệp vụ:**
   - Mỗi module (`dkmh`, `grades`, `finance`, `academic`, `auth`) sở hữu bảng dữ liệu riêng.
   - Không viết SQL `JOIN` chéo sang bảng của module khác; giao tiếp giữa các module phải đi qua hàm Service.

## 2. Chuẩn Code Clean & Linter

- Luôn chạy `pnpm lint` (ESLint) trước khi hoàn thành task.
- **Tổ chức thư mục:**
  - `data/`: chứa dữ liệu JSON/SQLite (`hk262_d2_courses.json`, `*.db`).
  - `tests/`: chứa E2E test và stress test (`stress_test_sqlite.mjs`).
  - Unit test đặt kế bên file nguồn (`*.test.mjs` trong `src/`).
- **Không God File:** Mỗi file tối đa **300 dòng** (trừ dòng trống và comment). Nếu vượt quá, phải tách theo feature/module.
- **Không hàm khổng lồ:** Mỗi hàm tối đa **60 dòng**, lồng tối đa **4 tầng** (`max-depth: 4`), độ phức tạp rẽ nhánh tối đa **12** (`complexity: 12`).
- **Cú pháp hiện đại:** Cấm `var`, dùng `const`/`let`, luôn dùng `===` (`eqeqeq`), không dùng API deprecated (`document.write`, ...).
