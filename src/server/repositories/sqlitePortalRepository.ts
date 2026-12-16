import type { DatabaseSync } from 'node:sqlite';
import type {
  CurriculumEntryDto,
  ExamScheduleDto,
  GradeEntryDto,
  GradesOverviewDto,
  ServiceRequestDto,
  StudentId,
  StudentProfileData,
  TuitionRecordDto
} from '../../shared/types.ts';
import type { PortalRepository } from './portalRepository.ts';

type PreparedStmt = ReturnType<DatabaseSync['prepare']>;

interface PortalStmts {
  getStudent: PreparedStmt;
  getProfileJson: PreparedStmt;
  updateContact: PreparedStmt;
  getRecords: PreparedStmt;
  getSingleRecord: PreparedStmt;
  getExams: PreparedStmt;
  getEnrollments: PreparedStmt;
  getCurriculum: PreparedStmt;
  getInvoices: PreparedStmt;
  getRequests: PreparedStmt;
  insertRequest: PreparedStmt;
  deleteRequest: PreparedStmt;
}

function preparePortalStmts(db: DatabaseSync): PortalStmts {
  return {
    getStudent: db.prepare('SELECT * FROM students WHERE student_id = ?'),
    getProfileJson: db.prepare('SELECT profile_json FROM students WHERE student_id = ?'),
    updateContact: db.prepare('UPDATE students SET personal_email = ?, profile_json = ? WHERE student_id = ?'),
    getRecords: db.prepare('SELECT semester_code, data_json, updated_at FROM student_records WHERE student_id = ? AND record_type = ? ORDER BY semester_code DESC'),
    getSingleRecord: db.prepare('SELECT data_json FROM student_records WHERE student_id = ? AND record_type = ? LIMIT 1'),
    getExams: db.prepare('SELECT * FROM exam_schedules ORDER BY exam_date ASC'),
    getEnrollments: db.prepare('SELECT * FROM student_enrollments WHERE student_id = ? ORDER BY semester_id DESC'),
    getCurriculum: db.prepare('SELECT * FROM curriculum_items ORDER BY recommended_sem ASC'),
    getInvoices: db.prepare('SELECT * FROM tuition_invoices WHERE student_id = ? ORDER BY semester_id DESC'),
    getRequests: db.prepare('SELECT * FROM service_requests WHERE student_id = ? ORDER BY request_id DESC'),
    insertRequest: db.prepare('INSERT INTO service_requests (student_id, service_type, payload_json, status, created_at) VALUES (?, ?, ?, ?, ?)'),
    deleteRequest: db.prepare('DELETE FROM service_requests WHERE request_id = ? AND student_id = ?')
  };
}

function parseJsonObj(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function strVal(obj: Record<string, unknown>, key: string, fallback = ''): string {
  const v = obj[key];
  return typeof v === 'string' ? v : fallback;
}

function numVal(obj: Record<string, unknown>, key: string, fallback = 0): number {
  const v = obj[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function mapProfileRow(
  studentId: StudentId,
  row: Record<string, unknown>,
  recRows: Array<{ semester_code: string; data_json: string; updated_at: string }>
): StudentProfileData {
  const extra = parseJsonObj(typeof row.profile_json === 'string' ? row.profile_json : null);
  return {
    studentId,
    fullName: String(row.full_name ?? ''),
    orgEmail: String(row.org_email ?? ''),
    personalEmail: String(row.personal_email ?? ''),
    phone: strVal(extra, 'phone'),
    classCode: String(row.class_code ?? ''),
    majorName: strVal(extra, 'majorName'),
    programName: strVal(extra, 'programName'),
    faculty: strVal(extra, 'faculty'),
    campus: strVal(extra, 'campus'),
    statusCode: String(row.status_code ?? 'Đang học'),
    birthDate: strVal(extra, 'birthDate'),
    gender: strVal(extra, 'gender'),
    idCardNumber: strVal(extra, 'idCardNumber'),
    idCardDate: strVal(extra, 'idCardDate'),
    idCardPlace: strVal(extra, 'idCardPlace'),
    enrollmentDate: strVal(extra, 'enrollmentDate'),
    curriculumYear: Number(row.cohort_year ?? 2025),
    standardSemesters: numVal(extra, 'standardSemesters', 8),
    maxSemesters: numVal(extra, 'maxSemesters', 12),
    expectedGrad: strVal(extra, 'expectedGrad'),
    permanentAddress: strVal(extra, 'permanentAddress'),
    familyPhone: strVal(extra, 'familyPhone'),
    fatherName: strVal(extra, 'fatherName'),
    fatherJob: strVal(extra, 'fatherJob'),
    motherName: strVal(extra, 'motherName'),
    motherJob: strVal(extra, 'motherJob'),
    conductScores: recRows.map(r => {
      const d = parseJsonObj(r.data_json);
      return { semester: r.semester_code, score: numVal(d, 'score'), rank: strVal(d, 'rank'), updatedAt: r.updated_at };
    })
  };
}

function mapExamRow(r: Record<string, unknown>): ExamScheduleDto {
  return {
    examId: Number(r.exam_id),
    semesterCode: String(r.semester_id),
    courseCode: String(r.course_code ?? r.course_id),
    courseName: String(r.course_name ?? `Học phần ${r.course_id}`),
    groupCode: String(r.group_code ?? `L0${r.group_id ?? 1}`),
    examType: r.exam_type === 'GK' ? 'Giữa kỳ' : 'Cuối kỳ',
    examDate: String(r.exam_date),
    startTime: String(r.start_time ?? ''),
    durationMin: Number(r.duration_min ?? 60),
    room: String(r.room ?? '')
  };
}

function computeGpaSummary(
  enrollments: readonly GradeEntryDto[],
  curriculum: readonly CurriculumEntryDto[]
): { gpa4: number; avg10: number; earnedCredits: number; requiredCredits: number } {
  let gradedCredits = 0;
  let sumGpa4 = 0;
  let sumAvg10 = 0;
  let earnedCredits = 0;

  for (const e of enrollments) {
    if (e.passed) earnedCredits += e.credits;
    if (e.credits > 0 && e.gpaPoint !== null && e.finalScore !== null) {
      gradedCredits += e.credits;
      sumGpa4 += e.gpaPoint * e.credits;
      sumAvg10 += e.finalScore * e.credits;
    }
  }

  const requiredCredits = curriculum.reduce((s, c) => s + c.credits, 0);
  return {
    gpa4: gradedCredits > 0 ? Number((sumGpa4 / gradedCredits).toFixed(2)) : 0,
    avg10: gradedCredits > 0 ? Number((sumAvg10 / gradedCredits).toFixed(2)) : 0,
    earnedCredits,
    requiredCredits
  };
}

function mapGradesOverview(
  enrRows: Array<Record<string, unknown>>,
  currRows: Array<Record<string, unknown>>,
  coursesMap: Record<string, unknown>
): GradesOverviewDto {
  const enrollments: GradeEntryDto[] = enrRows.map(r => {
    const meta = parseJsonObj(typeof r.components_json === 'string' ? r.components_json : null);
    return {
      semesterCode: String(r.semester_id),
      courseCode: String(meta.code ?? r.course_id),
      courseName: String(meta.name ?? `Môn ${r.course_id}`),
      credits: Number(r.credits ?? 0),
      processScore: typeof r.process_score === 'number' ? r.process_score : null,
      finalScore: typeof r.final_score === 'number' ? r.final_score : null,
      letterGrade: String(r.letter_grade ?? '-'),
      gpaPoint: typeof r.gpa_point === 'number' ? r.gpa_point : null,
      passed: Number(r.is_passed ?? 0) === 1,
      status: String(r.status ?? 'IN_PROGRESS')
    };
  });

  const curriculum: CurriculumEntryDto[] = currRows.map(c => {
    const code = String(c.course_id);
    const rawCourses = coursesMap[code];
    return {
      courseCode: code,
      courseName: String(c.knowledge_block_name ?? ''),
      knowledgeBlock: String(c.knowledge_block_name ?? ''),
      credits: Number(c.required_credits ?? 0),
      mandatory: Number(c.is_mandatory ?? 1) === 1,
      recommendedSem: Number(c.recommended_sem ?? 1),
      courses: Array.isArray(rawCourses) ? (rawCourses as CurriculumEntryDto['courses']) : []
    };
  });

  return { ...computeGpaSummary(enrollments, curriculum), enrollments, curriculum };
}

function mapTuitionRow(studentId: StudentId, r: Record<string, unknown>): TuitionRecordDto {
  const meta = parseJsonObj(typeof r.items_json === 'string' ? r.items_json : null);
  const due = Number(r.amount_due ?? 0);
  const paid = Number(r.amount_paid ?? 0);
  return {
    invoiceCode: String(meta.invoiceCode ?? `INV.${r.semester_id}.${studentId}`),
    semesterName: String(meta.semesterName ?? String(r.semester_id)),
    description: String(meta.description ?? ''),
    amountDue: due,
    discount: 0,
    amountPaid: paid,
    remaining: Math.max(0, due - paid),
    dueWindow: String(meta.dueWindow ?? ''),
    status: String(r.status ?? 'UNPAID'),
    paidAt: String(meta.paidAt ?? '')
  };
}

function mapServiceRow(r: Record<string, unknown>): ServiceRequestDto {
  const meta = parseJsonObj(typeof r.payload_json === 'string' ? r.payload_json : null);
  return {
    requestId: Number(r.request_id),
    serviceType: String(r.service_type),
    semester: String(meta.semester ?? '20261'),
    note: String(meta.note ?? ''),
    status: String(r.status),
    createdAt: String(r.created_at)
  };
}

export function createSqlitePortalRepository(db: DatabaseSync): PortalRepository {
  const stmts = preparePortalStmts(db);

  function getProfile(studentId: StudentId): StudentProfileData | null {
    const row = stmts.getStudent.get(studentId) as Record<string, unknown> | undefined;
    if (!row) return null;
    const recRows = stmts.getRecords.all(studentId, 'TRAINING_POINTS') as Array<{
      semester_code: string; data_json: string; updated_at: string;
    }>;
    return mapProfileRow(studentId, row, recRows);
  }

  return {
    getProfile,
    updateContact(studentId, personalEmail, phone) {
      const row = stmts.getProfileJson.get(studentId) as { profile_json?: string | null } | undefined;
      if (!row) return null;
      const extra = parseJsonObj(row.profile_json ?? null);
      extra.phone = phone;
      stmts.updateContact.run(personalEmail, JSON.stringify(extra), studentId);
      return getProfile(studentId);
    },
    getExamSchedules(studentId) {
      const hasStudent = stmts.getStudent.get(studentId);
      if (!hasStudent) return [];
      const rows = stmts.getExams.all() as Array<Record<string, unknown>>;
      return rows.map(mapExamRow);
    },
    getGradesOverview(studentId) {
      const enrRows = stmts.getEnrollments.all(studentId) as Array<Record<string, unknown>>;
      const currCoursesRow = stmts.getSingleRecord.get(studentId, 'CURRICULUM_COURSES') as { data_json?: string } | undefined;
      const coursesMap = parseJsonObj(currCoursesRow?.data_json ?? null);
      const currRows = enrRows.length > 0 ? (stmts.getCurriculum.all() as Array<Record<string, unknown>>) : [];
      return mapGradesOverview(enrRows, currRows, coursesMap);
    },
    getTuitionInvoices(studentId) {
      const rows = stmts.getInvoices.all(studentId) as Array<Record<string, unknown>>;
      return rows.map(r => mapTuitionRow(studentId, r));
    },
    getServiceRequests(studentId) {
      const rows = stmts.getRequests.all(studentId) as Array<Record<string, unknown>>;
      return rows.map(mapServiceRow);
    },
    createServiceRequest(studentId, serviceType, semester, note) {
      const createdAt = new Date().toLocaleDateString('vi-VN');
      const res = stmts.insertRequest.run(studentId, serviceType, JSON.stringify({ semester, note }), 'SUBMITTED', createdAt);
      return { requestId: Number(res.lastInsertRowid), serviceType, semester, note, status: 'SUBMITTED', createdAt };
    },
    deleteServiceRequest(studentId, requestId) {
      const res = stmts.deleteRequest.run(requestId, studentId);
      return Number(res.changes) > 0;
    }
  };
}
