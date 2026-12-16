import type { DatabaseSync } from 'node:sqlite';

const STUDENT_PROFILE_JSON = JSON.stringify({
  phone: '0938313117',
  faculty: 'Khoa Khoa học và Kỹ thuật Máy tính',
  majorName: 'Chuyên ngành: KTM - Kỹ thuật Máy tính',
  programName: 'Chương trình Đại học Dạy và học bằng tiếng Anh',
  campus: 'ĐHBK Cơ Sở 1 - Lý Thường Kiệt, Diên Hồng',
  birthDate: '06/09/2007',
  gender: 'Nam',
  idCardNumber: '049207013849',
  idCardDate: '24/12/2024',
  idCardPlace: 'Bộ Công an',
  enrollmentDate: '08/2025',
  standardSemesters: 8,
  maxSemesters: 12,
  expectedGrad: '10/2029',
  permanentAddress: '687/24/34 Kinh Dương Vương, Phường An Lạc, Thành Phố Hồ Chí Minh',
  familyPhone: '0908680449',
  fatherName: 'Trần Xuân Đông',
  fatherJob: 'Quảng Cáo',
  motherName: 'Nguyễn Vũ Yên Thi',
  motherJob: 'Nội Trợ'
});

const TIMETABLE_20261 = [
  { code: 'SA0002', name: 'Sinh hoạt Sinh viên', credits: 0, group: 'CC76', day: '--', periods: '--', time: '--', room: 'CS1', campus: 'BK-CS1', weeks: '35-39, 43-50' },
  { code: 'CO2004', name: 'Cấu trúc Dữ liệu và Giải Thuật (Th)', credits: 0, group: 'CC07', day: 'Thứ 2', periods: '2 - 6', time: '7:00 - 11:50', room: 'C6-102', campus: 'BK-CS1', weeks: '38, 40, 44, 46, 48, 50' },
  { code: 'SK2001', name: 'Kỹ năng Tư duy khoa học', credits: 0, group: 'CC50', day: 'Thứ 3', periods: '3 - 5', time: '8:00 - 10:50', room: 'C5-304', campus: 'BK-CS1', weeks: '46, 47, 49, 50' },
  { code: 'CO1007', name: 'Cấu trúc Rời rạc cho Khoa học Máy tính', credits: 4, group: 'CC01', day: 'Thứ 3', periods: '10 - 12', time: '15:00 - 17:50', room: 'C5-503', campus: 'BK-CS1', weeks: '35, 37-41, 43-47, 49-50' },
  { code: 'CO2104', name: 'Mạch điện - điện tử (Th)', credits: 0, group: 'CC01', day: 'Thứ 4', periods: '2 - 6', time: '7:00 - 11:50', room: 'C6-105', campus: 'BK-CS1', weeks: '43, 45, 47, 49' },
  { code: 'CO2103', name: 'Mạch điện - điện tử', credits: 3, group: 'CC01', day: 'Thứ 4', periods: '10 - 11', time: '15:00 - 16:50', room: 'B4-405', campus: 'BK-CS1', weeks: '35, 37-41, 43-50' },
  { code: 'CO2003', name: 'Cấu trúc Dữ liệu và Giải Thuật', credits: 4, group: 'CC04', day: 'Thứ 5', periods: '8 - 9', time: '13:00 - 14:50', room: 'B1-313', campus: 'BK-CS1', weeks: '35-41, 43-50' },
  { code: 'SP1031', name: 'Triết học Mác - Lênin', credits: 3, group: 'CC04', day: 'Thứ 5', periods: '11 - 12', time: '16:00 - 17:50', room: 'C5-HOITRUONG', campus: 'BK-CS1', weeks: '35-41, 43-50' },
  { code: 'MT2013', name: 'Xác suất và Thống kê', credits: 4, group: 'CC02', day: 'Thứ 6', periods: '9 - 11', time: '14:00 - 16:50', room: 'B1-208', campus: 'BK-CS1', weeks: '35-41, 43-50' }
];

const ALL_GRADES: Array<[number, number, string, string, number, number | null, string, number | null, number, string]> = [
  [20252, 2001, 'PH1007', 'Thí nghiệm Vật lý', 1, 8.0, 'B+', 3.5, 1, 'PASSED'],
  [20252, 2002, 'CO1025', 'Thiết kế Luận lý Với HDL', 3, 7.8, 'B', 3.0, 1, 'PASSED'],
  [20252, 2003, 'SK1003', 'Kỹ năng Quản lý bản thân', 0, 9.2, 'A', 4.0, 1, 'PASSED'],
  [20252, 2004, 'MI1003', 'Giáo dục Quốc phòng', 0, 21, 'DT', null, 1, 'PASSED'],
  [20252, 2005, 'CO1027', 'Kỹ thuật Lập trình', 3, 8.7, 'A', 4.0, 1, 'PASSED'],
  [20252, 2006, 'MT1007', 'Đại số Tuyến tính', 3, 8.2, 'B+', 3.5, 1, 'PASSED'],
  [20252, 2007, 'MT1005', 'Giải tích 2', 4, 7.7, 'B', 3.0, 1, 'PASSED'],
  [20252, 2008, 'SA0001', 'Sinh hoạt Sinh viên', 0, 9.2, 'A', 4.0, 1, 'PASSED'],
  [20252, 2009, 'CH1003', 'Hóa đại cương', 3, 8.5, 'A', 4.0, 1, 'PASSED'],
  [20252, 2010, 'PE1039', 'Bóng rổ (Học phần 2)', 0, 10, 'A+', 4.0, 1, 'PASSED'],
  [20251, 2011, 'CO1005', 'Nhập môn Điện toán', 3, 9.1, 'A', 4.0, 1, 'PASSED'],
  [20251, 2012, 'SK1001', 'Kỹ năng Giao tiếp hiệu quả', 0, 9.8, 'A+', 4.0, 1, 'PASSED'],
  [20251, 2013, 'SA0001', 'Sinh hoạt Sinh viên', 0, 9.5, 'A+', 4.0, 1, 'PASSED'],
  [20251, 2014, 'CO1023', 'Hệ thống số', 3, 8.8, 'A', 4.0, 1, 'PASSED'],
  [20251, 2015, 'PE1015', 'Bóng rổ (Học phần 1)', 0, 6.0, 'C', 2.0, 1, 'PASSED'],
  [20251, 2016, 'PH1003', 'Vật lý 1', 4, 6.9, 'C+', 2.5, 1, 'PASSED'],
  [20251, 2017, 'MT1003', 'Giải tích 1', 4, 6.6, 'C+', 2.5, 1, 'PASSED'],
  [20250, 2018, 'ENG_GE_2', 'Điều kiện tiếng Anh tốt nghiệp (IELTS 6.5)', 0, 21, 'DT', null, 1, 'EXEMPT'],
  [20250, 2019, 'LA1009', 'Anh văn 4 (Miễn giảm IELTS 6.5)', 2, 12, 'MT', null, 1, 'EXEMPT'],
  [20250, 2020, 'LA1007', 'Anh văn 3 (Miễn giảm IELTS 6.5)', 2, 12, 'MT', null, 1, 'EXEMPT'],
  [20250, 2021, 'LA1005', 'Anh văn 2 (Miễn giảm IELTS 6.5)', 2, 12, 'MT', null, 1, 'EXEMPT'],
  [20250, 2022, 'LA1003', 'Anh văn 1 (Miễn giảm IELTS 6.5)', 2, 12, 'MT', null, 1, 'EXEMPT']
];

const CURRICULUM_BLOCKS: Array<[number, string, number, number, number]> = [
  [101, 'Nhập môn (3/3 TC)', 1, 3, 1],
  [102, 'Khoa học Tự nhiên (8/8 TC)', 1, 8, 1],
  [103, 'Ngoại ngữ (8/8 TC)', 1, 8, 1],
  [104, 'Toán (11/22 TC)', 1, 22, 2],
  [105, 'Bắt buộc cơ sở ngành (9/20 TC)', 1, 20, 3],
  [106, 'Bắt buộc ngành (0/21 TC)', 1, 21, 4],
  [107, 'Kinh tế - Chính trị - Xã hội - Luật (0/13 TC)', 1, 13, 3],
  [108, 'Con người & Kỹ năng nghề nghiệp (0/3 TC)', 1, 3, 4],
  [109, 'Học phần tốt nghiệp (0/8 TC)', 1, 8, 8],
  [110, 'Tự chọn ngành (0/1 TC)', 0, 1, 5],
  [111, 'Kiến thức quản lý / Khởi nghiệp (0/3 TC)', 0, 3, 5],
  [112, 'Tự chọn bổ sung / Tự do (0/9 TC)', 0, 9, 6],
  [113, 'Kỹ năng bổ trợ (Đã đạt 2 môn)', 0, 0, 2],
  [114, 'Giáo dục Quốc phòng (Đã đạt)', 1, 0, 2],
  [115, 'Giáo dục Thể chất HP1 & HP2 (Đã đạt)', 0, 0, 1]
];

const CURRICULUM_COURSES: Record<number, Array<{ code: string; name: string; credits: number; score: string; letter: string; passed: boolean }>> = {
  101: [{ code: 'CO1005', name: 'Nhập môn Điện toán', credits: 3, score: '9.1', letter: 'A', passed: true }],
  102: [
    { code: 'CH1003', name: 'Hóa đại cương', credits: 3, score: '8.5', letter: 'A', passed: true },
    { code: 'PH1003', name: 'Vật lý 1', credits: 4, score: '6.9', letter: 'C+', passed: true },
    { code: 'PH1007', name: 'Thí nghiệm Vật lý', credits: 1, score: '8.0', letter: 'B+', passed: true }
  ],
  103: [
    { code: 'LA1003', name: 'Anh văn 1', credits: 2, score: '12', letter: 'MT', passed: true },
    { code: 'LA1005', name: 'Anh văn 2', credits: 2, score: '12', letter: 'MT', passed: true },
    { code: 'LA1007', name: 'Anh văn 3', credits: 2, score: '12', letter: 'MT', passed: true },
    { code: 'LA1009', name: 'Anh văn 4', credits: 2, score: '12', letter: 'MT', passed: true }
  ],
  104: [
    { code: 'CO1007', name: 'Cấu trúc Rời rạc cho KHMT', credits: 4, score: '--', letter: '--', passed: false },
    { code: 'CO2011', name: 'Mô hình hóa Toán học', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'MT1003', name: 'Giải tích 1', credits: 4, score: '6.6', letter: 'C+', passed: true },
    { code: 'MT1005', name: 'Giải tích 2', credits: 4, score: '7.7', letter: 'B', passed: true },
    { code: 'MT1007', name: 'Đại số Tuyến tính', credits: 3, score: '8.2', letter: 'B+', passed: true },
    { code: 'MT2013', name: 'Xác suất và Thống kê', credits: 4, score: '--', letter: '--', passed: false }
  ],
  105: [
    { code: 'CO1023', name: 'Hệ thống số', credits: 3, score: '8.8', letter: 'A', passed: true },
    { code: 'CO1025', name: 'Thiết kế Luận lý Với HDL', credits: 3, score: '7.8', letter: 'B', passed: true },
    { code: 'CO1027', name: 'Kỹ thuật Lập trình', credits: 3, score: '8.7', letter: 'A', passed: true },
    { code: 'CO2003', name: 'Cấu trúc Dữ liệu và Giải Thuật', credits: 4, score: '--', letter: '--', passed: false },
    { code: 'CO2007', name: 'Kiến trúc Máy tính', credits: 4, score: '--', letter: '--', passed: false },
    { code: 'CO2103', name: 'Mạch điện - điện tử', credits: 3, score: '--', letter: '--', passed: false }
  ],
  106: [
    { code: 'CO2017', name: 'Hệ điều hành', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'CO3001', name: 'Công nghệ Phần mềm', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'CO3009', name: 'Vi xử lý - Vi điều khiển', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'CO3053', name: 'Hệ thống nhúng', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'CO3093', name: 'Mạng máy tính', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'CO3097', name: 'Thiết kế Vi mạch', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'CO3117', name: 'Học máy', credits: 3, score: '--', letter: '--', passed: false }
  ],
  107: [
    { code: 'SP1007', name: 'Pháp luật Việt Nam Đại cương', credits: 2, score: '--', letter: '--', passed: false },
    { code: 'SP1031', name: 'Triết học Mác - Lênin', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'SP1033', name: 'Kinh tế Chính trị Mác - Lênin', credits: 2, score: '--', letter: '--', passed: false },
    { code: 'SP1035', name: 'Chủ nghĩa Xã hội Khoa học', credits: 2, score: '--', letter: '--', passed: false },
    { code: 'SP1037', name: 'Tư tưởng Hồ Chí Minh', credits: 2, score: '--', letter: '--', passed: false },
    { code: 'SP1039', name: 'Lịch sử Đảng Cộng sản Việt Nam', credits: 2, score: '--', letter: '--', passed: false }
  ],
  108: [{ code: 'CO2001', name: 'Kỹ năng Chuyên nghiệp cho Kỹ sư', credits: 3, score: '--', letter: '--', passed: false }],
  109: [
    { code: 'CO3345', name: 'Thực tập Ngoài trường', credits: 2, score: '--', letter: '--', passed: false },
    { code: 'CO4041', name: 'Đồ án môn học Kỹ thuật Máy tính', credits: 2, score: '--', letter: '--', passed: false },
    { code: 'CO4347', name: 'Đồ án Tốt nghiệp (Kỹ thuật Máy tính)', credits: 4, score: '--', letter: '--', passed: false }
  ],
  110: [
    { code: 'CO3107', name: 'TT Đồ án Đa ngành - Hướng AI', credits: 1, score: '--', letter: '--', passed: false },
    { code: 'CO3109', name: 'TT Đồ án Đa ngành - Hướng CNPM', credits: 1, score: '--', letter: '--', passed: false },
    { code: 'CO3111', name: 'TT Đồ án Đa ngành - Hướng HTTT', credits: 1, score: '--', letter: '--', passed: false },
    { code: 'CO3119', name: 'Đồ án Mạng máy tính', credits: 1, score: '--', letter: '--', passed: false }
  ],
  111: [
    { code: 'IM1023', name: 'Quản lý Sản xuất cho Kỹ sư', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'IM1025', name: 'Quản lý Dự án cho Kỹ sư', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'IM1031', name: 'Khởi nghiệp và đổi mới sáng tạo', credits: 3, score: '--', letter: '--', passed: false },
    { code: 'ME1019', name: 'Quản lý năng suất và chất lượng', credits: 3, score: '--', letter: '--', passed: false }
  ],
  112: [],
  113: [
    { code: 'SK1001', name: 'Kỹ năng Giao tiếp hiệu quả', credits: 0, score: '9.8', letter: 'A+', passed: true },
    { code: 'SK1003', name: 'Kỹ năng Quản lý bản thân', credits: 0, score: '9.2', letter: 'A', passed: true },
    { code: 'SK2001', name: 'Kỹ năng Tư duy khoa học', credits: 0, score: '--', letter: '--', passed: false }
  ],
  114: [{ code: 'MI1003', name: 'Giáo dục Quốc phòng', credits: 0, score: '21', letter: 'DT', passed: true }],
  115: [
    { code: 'PE1015', name: 'Bóng rổ (Học phần 1)', credits: 0, score: '6.0', letter: 'C', passed: true },
    { code: 'PE1039', name: 'Bóng rổ (Học phần 2)', credits: 0, score: '10', letter: 'A+', passed: true }
  ]
};

/**
 * Idempotently seeds student portal demo data only when absent so user updates persist across restarts.
 */
export function seedStudentPortalData(db: DatabaseSync): void {
  db.exec('BEGIN');
  try {
    seedStudentProfileAndRecords(db);
    seedAcademicAndGrades(db);
    seedExamsTuitionAndServices(db);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function seedStudentProfileAndRecords(db: DatabaseSync): void {
  const existing = db.prepare('SELECT profile_json FROM students WHERE student_id = ?').get('2550299') as { profile_json?: string | null } | undefined;
  if (!existing) {
    db.prepare(
      `INSERT INTO students
        (student_id, code, full_name, org_email, personal_email, class_code, major_code, curriculum_code, cohort_year, status_code, profile_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      '2550299', '2550299', 'TRẦN NGUYÊN KHANG', 'khang.trangiggs69@hcmut.edu.vn', 'trannguyenkhang836@gmail.com',
      'CC25KTM1', 'KTM', 'DH_CTTA_MT_NG_7480106_2025', 2025, 'Đang học', STUDENT_PROFILE_JSON
    );
  } else if (!existing.profile_json) {
    db.prepare(
      `UPDATE students SET full_name = ?, org_email = ?, personal_email = ?, class_code = ?, major_code = ?, curriculum_code = ?, cohort_year = ?, status_code = ?, profile_json = ?
       WHERE student_id = ?`
    ).run(
      'TRẦN NGUYÊN KHANG', 'khang.trangiggs69@hcmut.edu.vn', 'trannguyenkhang836@gmail.com',
      'CC25KTM1', 'KTM', 'DH_CTTA_MT_NG_7480106_2025', 2025, 'Đang học', STUDENT_PROFILE_JSON, '2550299'
    );
  }

  const recCount = db.prepare('SELECT COUNT(*) AS c FROM student_records WHERE student_id = ?').get('2550299') as { c: number };
  if (recCount.c === 0) {
    const insertRec = db.prepare(
      'INSERT INTO student_records (student_id, record_type, semester_code, data_json, updated_at) VALUES (?, ?, ?, ?, ?)'
    );
    insertRec.run('2550299', 'TRAINING_POINTS', '20252', JSON.stringify({ score: 92, rank: 'Xuất sắc' }), '2026-12-11T14:32:05');
    insertRec.run('2550299', 'TRAINING_POINTS', '20251', JSON.stringify({ score: 95, rank: 'Xuất sắc' }), '2026-10-30T10:41:23');
    insertRec.run('2550299', 'TIMETABLE_20261', '20261', JSON.stringify(TIMETABLE_20261), '2026-11-30T14:13:25');
    insertRec.run('2550299', 'CURRICULUM_COURSES', '2025', JSON.stringify(CURRICULUM_COURSES), '2026-12-09T09:10:00');
  }
}

function seedAcademicAndGrades(db: DatabaseSync): void {
  const insSem = db.prepare('INSERT OR IGNORE INTO semesters (semester_id, code, name_vi, is_current) VALUES (?, ?, ?, ?)');
  insSem.run(20250, 'MIEN', 'Môn học chuyển điểm / Miễn điểm', 0);
  insSem.run(20251, '20251', 'Học kỳ 1 Năm học 2025 - 2026', 0);
  insSem.run(20252, '20252', 'Học kỳ 2 Năm học 2025 - 2026', 0);
  insSem.run(20261, '20261', 'Học kỳ 1 Năm học 2026 - 2027', 1);

  const currCount = db.prepare('SELECT COUNT(*) AS c FROM curriculum_items WHERE curriculum_code = ?').get('DH_CTTA_MT_NG_7480106_2025') as { c: number };
  if (currCount.c === 0) {
    const insCurr = db.prepare(
      'INSERT INTO curriculum_items (curriculum_code, course_id, knowledge_block_id, knowledge_block_name, is_mandatory, required_credits, recommended_sem) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const [cid, name, mand, credits, sem] of CURRICULUM_BLOCKS) {
      insCurr.run('DH_CTTA_MT_NG_7480106_2025', cid, cid, name, mand, credits, sem);
    }
  }

  const enrCount = db.prepare('SELECT COUNT(*) AS c FROM student_enrollments WHERE student_id = ?').get('2550299') as { c: number };
  if (enrCount.c === 0) {
    const insEnr = db.prepare(
      `INSERT INTO student_enrollments
        (student_id, semester_id, course_id, credits, process_score, final_score, letter_grade, gpa_point, is_passed, components_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const [sem, cid, code, name, credits, score, letter, gpa, passed, status] of ALL_GRADES) {
      insEnr.run('2550299', sem, cid, credits, null, score, letter, gpa, passed, JSON.stringify({ code, name }), status);
    }
  }
}

function seedExamsTuitionAndServices(db: DatabaseSync): void {
  const exCount = db.prepare('SELECT COUNT(*) AS c FROM exam_schedules WHERE semester_id = 20261').get() as { c: number };
  if (exCount.c === 0) {
    const insEx = db.prepare(
      'INSERT INTO exam_schedules (semester_id, course_id, course_code, course_name, group_id, group_code, exam_type, exam_date, start_time, duration_min, room) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const exams: Array<[number, string, string, number, string, string, string, string, number, string]> = [
      [1007, 'CO1007', 'Cấu trúc Rời rạc cho KHMT', 1, 'CC01', 'GK', '2026-10-12', '15:00', 60, 'B4-406 (BK-CS1)'],
      [2103, 'CO2103', 'Mạch điện - điện tử', 1, 'CC01', 'GK', '2026-10-14', '07:00', 60, 'B6-302 (BK-CS1)'],
      [2003, 'CO2003', 'Cấu trúc Dữ liệu & Giải thuật', 4, 'CC04', 'GK', '2026-10-15', '07:00', 60, 'B4-504 (BK-CS1)'],
      [2013, 'MT2013', 'Xác suất và Thống kê', 2, 'CC02', 'GK', '2026-10-15', '13:00', 50, 'B4-305 (BK-CS1)'],
      [9901, 'CNTTNC', 'CNTT Nâng cao', 16, 'L16', 'CK', '2026-12-05', '13:30', 90, 'C6-102 (BK-CS1)'],
      [2103, 'CO2103', 'Mạch điện - điện tử', 1, 'CC01', 'CK', '2026-12-21', '15:30', 90, 'B6-305 (BK-CS1)'],
      [1031, 'SP1031', 'Triết học Mác - Lênin', 4, 'CC04', 'CK', '2026-12-22', '13:00', 50, 'B8-303 (BK-CS1)'],
      [1007, 'CO1007', 'Cấu trúc Rời rạc cho KHMT', 1, 'CC01', 'CK', '2026-12-23', '09:30', 70, 'B4-303 (BK-CS1)'],
      [2003, 'CO2003', 'Cấu trúc Dữ liệu & Giải thuật', 4, 'CC04', 'CK', '2026-12-25', '15:30', 90, 'B4-301 (BK-CS1)'],
      [2013, 'MT2013', 'Xác suất và Thống kê', 2, 'CC02', 'CK', '2026-12-29', '13:00', 70, 'B8-304 (BK-CS1)']
    ];
    for (const [cid, code, name, gid, gcode, type, date, time, dur, room] of exams) {
      insEx.run(20261, cid, code, name, gid, gcode, type, date, time, dur, room);
    }
  }

  const invCount = db.prepare('SELECT COUNT(*) AS c FROM tuition_invoices WHERE student_id = ?').get('2550299') as { c: number };
  if (invCount.c === 0) {
    const insInv = db.prepare(
      'INSERT OR IGNORE INTO tuition_invoices (student_id, semester_id, total_credits, amount_due, amount_paid, status, items_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insInv.run('2550299', 20261, 18, 44_000_000, 44_000_000, 'PAID', JSON.stringify({
      invoiceCode: 'PDTQCTTA20261.02.2550299', semesterName: 'Học kỳ 1 Năm học 2026 - 2027',
      description: '[2] Học phí chương trình Dạy và học bằng tiếng Anh HK1 2026-2027',
      dueWindow: '15/09/2026 - 22/09/2026', paidAt: '17/09/2026 16:54'
    }), '2026-09-17T16:55:00');
    insInv.run('2550299', 20252, 17, 42_000_000, 42_000_000, 'PAID', JSON.stringify({
      invoiceCode: 'PDTQCTTA20252.05.2550299', semesterName: 'Học kỳ 2 Năm học 2025 - 2026',
      description: 'Học phí chương trình Dạy và học bằng tiếng Anh HK2 2025-2026',
      dueWindow: '24/02/2026 - 03/03/2026', paidAt: '25/02/2026 20:47'
    }), '2026-02-25T20:47:00');
    insInv.run('2550299', 20251, 14, 42_789_750, 42_789_750, 'PAID', JSON.stringify({
      invoiceCode: 'PDTNHOC20251.01.2550299', semesterName: 'Học kỳ 1 Năm học 2025 - 2026',
      description: 'Tiền nhập học K2025 (HP + Phí BHYT)',
      dueWindow: '23/08/2025 - 30/09/2025', paidAt: '24/08/2025 14:13'
    }), '2025-08-24T14:13:00');
  }

  const svcCount = db.prepare('SELECT COUNT(*) AS c FROM service_requests WHERE student_id = ?').get('2550299') as { c: number };
  if (svcCount.c === 0) {
    db.prepare('INSERT INTO service_requests (student_id, service_type, payload_json, status, created_at) VALUES (?, ?, ?, ?, ?)').run(
      '2550299', 'CONFIRMATION_LETTER', JSON.stringify({ semester: '20261', note: 'CNSV.2550299.2 - Tạm hoãn nghĩa vụ quân sự (cấp lại)' }), 'COMPLETED', '25/08/2026 14:36'
    );
  }
}
