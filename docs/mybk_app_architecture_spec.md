# Đặc tả kiến trúc MyBK App (`https://mybk.hcmut.edu.vn/app` - BKPortal v2.4.0)

Tài liệu tổng hợp từ quá trình phân tích chỉ đọc trên `https://mybk.hcmut.edu.vn/app` (đã xác thực qua CAS).

---

## 1. Kiến trúc Frontend hiện tại của trường
- **Mô hình:** Multi-Page Application (MPA) dùng AdminLTE v2 + Bootstrap 3 + jQuery 3.3.1 + DataTables + `jquery.i18n`. Mỗi lần chuyển trang tải lại toàn bộ CSS/JS và gọi lại API danh sách sidebar.
- **Core client:** `/app/js/main.js` định nghĩa `JQUERYBK` (`fetchApi`, `ajax`, `ajaxAsync`), đọc JWT (`#hid_Token`, HS512) và cấu hình từ DOM ẩn.
- **Các phân hệ chính:**
  1. **Trang chủ** (`/app/`): Thống kê lượt đăng nhập, lượt dùng dịch vụ.
  2. **Thông tin sinh viên** (`/app/he-thong-quan-ly/sinh-vien/thong-tin`): Dashboard 13 tab (Thông tin chung, Hồ sơ, Quyết định, Lớp/GVCN, Y tế, Kết quả ĐKMH, Lịch sử đóng học phí, Hỏi đáp, Ngoại khóa, Điểm rèn luyện, Học bổng, Khảo sát, Học phí BKPay2).
  3. **Thời khóa biểu** (`/app/he-thong-quan-ly/sinh-vien/tkb`) & **Lịch thi** (`/app/he-thong-quan-ly/sinh-vien/lich-thi`).
  4. **Thông tin tuyển sinh** (`/app/he-thong-quan-ly/sinh-vien/thong-tin-tuyen-sinh`) & **Văn bản ký số** (`/app/sinh-vien/bang-diem-ky-so`).
  5. **Kết quả học tập:** Bảng điểm học kỳ (`/app/sinh-vien/ket-qua-hoc-tap/bang-diem-mon-hoc`) & Tiến độ CTĐT (`/app/sinh-vien/ket-qua-hoc-tap/chuong-trinh-dao-tao`).
  6. **Dịch vụ sinh viên** (10 form SSR + reCAPTCHA v3): phúc tra, tốt nghiệp, in thẻ, kiểm tra tiếng Anh, xác nhận SV, hóa đơn BKPay, hoãn thi, văn bằng, rút môn, chứng chỉ tin học.

---

## 2. Danh mục API & Schema dữ liệu chính (`https://mybk.hcmut.edu.vn/api/`)

Envelope phổ biến: `{ code: "200", msg: "OK", data: <object|array>, sign?: string|null }`.

### 2.1. Auth & Sinh viên
- `GET /api/v1/my` $\rightarrow$ `{ profile: { id, userType, personId, hoVaTen, tenDonVi, maDonVi, maBoMon, userId, email, soCccd }, scopes }`
- `GET /api/v1/student/detail-info/{studentId}` $\rightarrow$ `{ id, code, lastName, firstName, dateOfBirth, isFemale, idCardNumber, personalEmail, orgEmail, phoneNumber, address, classCode, applyForYear, startYear, startMonth, totalSemester, totalSemesterMax, semesterStart, status, teachingDep, trainingType, trainingLevel, major, curriculum, campus, program }`
- `GET /api/v1/student/get-admission-info` $\rightarrow$ thông tin trúng tuyển, điểm đầu vào, trường THPT lớp 10/11/12.
- Các endpoint tab phụ của Sinh viên:
  - `/api/v1/student-profile/by-student-id/{studentId}`
  - `/api/v1/student/status-decision/by-student-code/{studentCode}`
  - `/api/v1/student-class/list-by-code?mssv={studentCode}`
  - `/api/v1/student/health-insurance/detail/{studentId}`
  - `/api/v1/course-register-results/by-student-code/{studentCode}`
  - `/api/v1/tuition-fees/by-student-code/{studentCode}`
  - `/api/v1/tuition-items?size=9999&studentId={studentId}&status.code=...`
  - `/api/v1/student-training-points?studentId={studentId}&size=9999`
  - `/api/v1/student-activities/social-workdays/by-student-code/{studentCode}`
  - `/api/v1/student-scholarships/by-student-code/{studentCode}`
  - `/api/v1/student-helpdesk/qna-history/by-student-code/{studentCode}`
  - `/api/v1/student-survey/by-student-code/{studentCode}`
  - `/api/v1/student/signed-docs/by-student-code/{studentCode}`

### 2.2. Học kỳ, Thời khóa biểu & Lịch thi
- `GET /api/v1/semester-year/short` $\rightarrow$ `[{ id, isCurrent, code, nameVi, nameEn }]`
- `GET /api/v1/student/schedule?studentId={id}&semesterYear={code}` $\rightarrow$ `[{ id, mssv, subject: { id, code, nameVi, nameEn, numOfCredits, numOfCourseCredits }, academicYear, semester, semesterYearCode, employee, subjectClassGroup, room: { id, code, building: { id, code, campus } }, dayOfWeek, startLesson, numOfLesson, startTime, endTime, weekSeriesDisplay }]`
- `GET /api/thoi-khoa-bieu/lich-thi-sinh-vien/v1?masv={code}&namhoc={year}&hocky={sem}` $\rightarrow$ `{ data: [{ ID, NAMHOC, HOCKY, MANAMHOCHOCKY, NHOMLOPMONHOCID, MANHOMLOPMONHOC, MONHOCID, MAMONHOC, TENMONHOC, SOTC, NHOMLOP, MACOSO, MAPHONG, THU, TIETBD, SOTIET, TIETKT, GIOBD, GIO_SOPHUT, NGAYTHI, LOAITHI, NHAPDIEM_DEADLINE }] }`

### 2.3. Kết quả học tập & CTĐT (dùng `POST` để truy vấn)
- `POST /api/share/ket-qua-hoc-tap/danh-sach-diem-hoc-ky-mon-hoc/v2?tuychon=BANGDIEM_MONHOC` $\rightarrow$ `[{ sinhVienId, namHocHocKyId, maHocKy, monHocId, maMonHoc, tenMonHoc, soTinChi, diemChu, diemSo, diemDat, tinhTrangDiem, diemKhongIn, nhomTo, ghiChu }]`
- `POST /api/share/ket-qua-hoc-tap/danh-sach-diem-hoc-ky-mon-hoc/v2?tuychon=BANGDIEM_HOCKY` $\rightarrow$ `[{ sinhVienId, namHocHocKyId, maNamHocHocKy, namHocHocKyTen, soTCTLHocKy, diemTBTLHocKy, soTCTLChung, diemTBTLChung, capNhatCuoi }]`
- `POST /api/share/ket-qua-hoc-tap/thong-tin-tinh-trang-diem-thanh-phan-mon-hoc/v2` $\rightarrow$ `[{ sinhVienId, namHocHocKyId, monHocId, maTinhTrang, tenTinhTrang, diemThanhPhanJson }]`
- `POST /api/share/ket-qua-hoc-tap/thong-tin-mo-ta-ctdt/v2?tuychon=VIEWONLINE` $\rightarrow$ `{ masv, malop, hovaten, sotctl, tbtlhe10, tbtlhe4, mactdt, namapdung, tenctdt, tenkhoa }`
- `POST /api/share/ket-qua-hoc-tap/danh-sach-mon-hoc-ctdt/v2` $\rightarrow$ `[{ stt, tcyeucau, mhyeucau, tcdat, mhdat, khoikienthucid, tenkhoikienthuc, hoanthanh, khoikienthucbatbuoc, monhocid, mamonhoc, tenmonhoc, sotc, diemso, diemchu, diemdat }]`

---

## 3. Các điểm nghẽn & lỗi kiến trúc của trang gốc (cần tối ưu khi xây lại)
1. **Synchronous XHR (`async: false`):** `JQUERYBK.ajax` chặn main thread trình duyệt khi gọi API.
2. **MPA tải lại toàn bộ tài nguyên:** Mỗi lần chuyển menu phải nạp lại AdminLTE, jQuery, i18n và gọi lại sidebar API; `/api/v1/semester-year/short` trả toàn bộ học kỳ từ 1990 nhưng để `no-cache, no-store`.
3. **Không đồng nhất format giữa các microservice:** `/api/v1/*` dùng camelCase tiếng Anh, `/api/thoi-khoa-bieu/*` dùng UPPERCASE tiếng Việt kiểu Oracle, `/api/share/ket-qua-hoc-tap/*` dùng `POST` cho truy vấn đọc và nhúng cả chuỗi JSON + thẻ HTML `<b>` trong field.
4. **Lỗi JS & Query-string:** `JQUERYBK.ajaxAsync` nối `?""` hoặc `?null` vào URL GET; console bị lỗi `Cannot read properties of null (reading 'addEventListener')` trên mọi trang.
