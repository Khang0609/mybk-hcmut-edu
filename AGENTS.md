# AGENTS.md — Hướng dẫn kiến trúc & chuẩn code

Dự án này là cổng thông tin sinh viên **MyBK (HCMUT)** phát triển theo hướng **Evolutionary Architecture**: React + Tailwind v4 + Hono + `node:sqlite`, giữ ranh giới module sạch để có thể tách service riêng mà không phải viết lại từ đầu.

## 1. Nguyên tắc kiến trúc (Bắt buộc)

1. **API chỉ trả JSON:** Backend chỉ trả JSON theo format chuẩn `{ ok, code, data }` hoặc `{ ok, code, message }`. Không trả HTML fragment.
2. **Frontend tách State/API khỏi UI:**
   - Mọi `fetch()` nằm trong `src/client/core/apiClient.ts` và trả `ApiResult<T>` (không ném exception sang UI).
   - Component `.tsx` trong `src/client/features/` là pure view: không `useEffect`, không `fetch()`, không `try/catch`, không `localStorage`.
   - `useEffect` chỉ dùng ở `src/client/core/` hoặc hook `src/client/features/*/use*.ts` để đồng bộ với API/DOM khi mount hoặc đổi dependency (không mutate store đồng bộ trong lúc render).
3. **Backend tách Module theo nghiệp vụ:**
   - Mỗi module (`dkmh`, `portal/records`, `academic`, `auth`) sở hữu bảng dữ liệu riêng.
   - Không viết SQL `JOIN` chéo sang bảng của module khác; giao tiếp giữa các module đi qua Service hoặc bảng read-projection thuộc module sở hữu.
   - Mọi `db.prepare(...)` phải được cache sẵn trong hàm `prepare*()` khi khởi tạo repository, không gọi lặp lại trong từng request.
   - Seeding dữ liệu phải idempotent (`INSERT OR IGNORE` / chỉ seed khi trống), không `INSERT OR REPLACE` hoặc `DELETE` đè dữ liệu người dùng khi restart.

## 2. Bảng Rule & Công cụ thực thi (Rule Enforcement Table)

| Quy tắc | Công cụ / Nơi thực thi |
| :--- | :--- |
| Không dual-channel error (`throw` + `return { ok: false }`) | ESLint `error-contract/no-dual-channel-error` |
| Không `try/catch` trong UI `.tsx` (dùng `ApiResult<T>`) | ESLint `error-contract/no-try-catch-in-features` |
| Không `useEffect`, `fetch()`, `localStorage` trong UI/feature `.tsx` | ESLint `no-restricted-syntax` (`eslint.config.ts`) |
| Không `db.prepare()` inline ngoài `prepare*()` ở repository | ESLint `architecture/no-inline-db-prepare` |
| Không SQL `JOIN` chéo module trong DKMH repository | ESLint `architecture/no-cross-module-sql-join` |
| Giới hạn kích thước file/hàm (`300`/`60`), `max-depth: 4`, `complexity: 12` | ESLint (`eslint.config.ts`, mức `error`) |
| Chuẩn Tailwind v4 (`src/style.css`) | ESLint `eslint-plugin-tailwindcss` |
| Type safety (client & server tách riêng) | `tsc -p tsconfig.client.json` & `tsconfig.server.json` |
| ĐKMH atomic, phân trang SQLite, persistence qua restart, GPA động | `node --test src/client/features/dkmh/dkmh.test.ts src/server/db.test.ts` |
