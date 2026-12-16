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

function parseJsonObj(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function createSqlitePortalRepository(db: DatabaseSync): PortalRepository {
  function getProfile(studentId: StudentId): StudentProfileData | null {
    const row = db.prepare('SELECT * FROM students WHERE student_id = ?').get(studentId) as Record<string, unknown> | undefined;
    if (!row) return null;
    const extra = parseJsonObj(typeof row.profile_json === 'string' ? row.profile_json : null);
    const recRows = db.prepare(
      'SELECT semester_code, data_json, updated_at FROM student_records WHERE student_id = ? AND record_type = ? ORDER BY semester_code DESC'
    ).all(studentId, 'TRAINING_POINTS') as Array<{ semester_code: string; data_json: string; updated_at: string }>;

    return {
      studentId,
      fullName: String(row.full_name ?? ''),
      orgEmail: String(row.org_email ?? ''),
      personalEmail: String(row.personal_email ?? ''),
      phone: String(extra.phone ?? ''),
      classCode: String(row.class_code ?? ''),
      majorName: String(extra.majorName ?? ''),
      programName: String(extra.programName ?? ''),
      faculty: String(extra.faculty ?? ''),
      campus: String(extra.campus ?? ''),
      statusCode: String(row.status_code ?? 'Đang học'),
      birthDate: String(extra.birthDate ?? ''),
      gender: String(extra.gender ?? ''),
      idCardNumber: String(extra.idCardNumber ?? ''),
      idCardDate: String(extra.idCardDate ?? ''),
      idCardPlace: String(extra.idCardPlace ?? ''),
      enrollmentDate: String(extra.enrollmentDate ?? ''),
      curriculumYear: Number(row.cohort_year ?? 2025),
      standardSemesters: Number(extra.standardSemesters ?? 8),
      maxSemesters: Number(extra.maxSemesters ?? 12),
      expectedGrad: String(extra.expectedGrad ?? ''),
      permanentAddress: String(extra.permanentAddress ?? ''),
      familyPhone: String(extra.familyPhone ?? ''),
      fatherName: String(extra.fatherName ?? ''),
      fatherJob: String(extra.fatherJob ?? ''),
      motherName: String(extra.motherName ?? ''),
      motherJob: String(extra.motherJob ?? ''),
      conductScores: recRows.map(r => {
        const d = parseJsonObj(r.data_json);
        return { semester: r.semester_code, score: Number(d.score ?? 0), rank: String(d.rank ?? ''), updatedAt: r.updated_at };
      })
    };
  }

  function updateContact(studentId: StudentId, personalEmail: string, phone: string): StudentProfileData | null {
    const row = db.prepare('SELECT profile_json FROM students WHERE student_id = ?').get(studentId) as { profile_json?: string | null } | undefined;
    if (!row) return null;
    const extra = parseJsonObj(row.profile_json ?? null);
    extra.phone = phone;
    db.prepare('UPDATE students SET personal_email = ?, profile_json = ? WHERE student_id = ?').run(personalEmail, JSON.stringify(extra), studentId);
    return getProfile(studentId);
  }

  function getExamSchedules(): ExamScheduleDto[] {
    const rows = db.prepare('SELECT * FROM exam_schedules ORDER BY exam_date ASC').all() as Array<Record<string, unknown>>;
    return rows.map(r => {
      const roomRaw = String(r.room ?? '');
      const parts = roomRaw.split('|');
      const room = (parts[0] ?? roomRaw).trim();
      const label = (parts[1] ?? '').trim();
      const [codePart, ...nameParts] = label.split(' - ');
      return {
        examId: Number(r.exam_id),
        semesterCode: String(r.semester_id),
        courseCode: (codePart || String(r.course_id)).trim(),
        courseName: nameParts.join(' - ').trim() || `Học phần ${r.course_id}`,
        groupCode: `L0${r.group_id ?? 1}`,
        examType: r.exam_type === 'GK' ? 'Giữa kỳ' : 'Cuối kỳ',
        examDate: String(r.exam_date),
        startTime: String(r.start_time ?? ''),
        durationMin: Number(r.duration_min ?? 60),
        room
      };
    });
  }

  function getGradesOverview(studentId: StudentId): GradesOverviewDto {
    const enrRows = db.prepare('SELECT * FROM student_enrollments WHERE student_id = ? ORDER BY semester_id DESC').all(studentId) as Array<Record<string, unknown>>;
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

    const currCoursesRow = db.prepare('SELECT data_json FROM student_records WHERE student_id = ? AND record_type = ? LIMIT 1').get(studentId, 'CURRICULUM_COURSES') as { data_json?: string } | undefined;
    const coursesMap = parseJsonObj(currCoursesRow?.data_json ?? null);

    const currRows = db.prepare('SELECT * FROM curriculum_items ORDER BY recommended_sem ASC').all() as Array<Record<string, unknown>>;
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

    return { gpa4: 3.3, avg10: 7.94, earnedCredits: 39, requiredCredits: 119, enrollments, curriculum };
  }

  function getTuitionInvoices(studentId: StudentId): TuitionRecordDto[] {
    const rows = db.prepare('SELECT * FROM tuition_invoices WHERE student_id = ? ORDER BY semester_id DESC').all(studentId) as Array<Record<string, unknown>>;
    return rows.map(r => {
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
    });
  }

  function getServiceRequests(studentId: StudentId): ServiceRequestDto[] {
    const rows = db.prepare('SELECT * FROM service_requests WHERE student_id = ? ORDER BY request_id DESC').all(studentId) as Array<Record<string, unknown>>;
    return rows.map(r => {
      const meta = parseJsonObj(typeof r.payload_json === 'string' ? r.payload_json : null);
      return {
        requestId: Number(r.request_id),
        serviceType: String(r.service_type),
        semester: String(meta.semester ?? '20261'),
        note: String(meta.note ?? ''),
        status: String(r.status),
        createdAt: String(r.created_at)
      };
    });
  }

  function createServiceRequest(studentId: StudentId, serviceType: string, semester: string, note: string): ServiceRequestDto {
    const createdAt = new Date().toLocaleDateString('vi-VN');
    const res = db.prepare(
      'INSERT INTO service_requests (student_id, service_type, payload_json, status, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(studentId, serviceType, JSON.stringify({ semester, note }), 'SUBMITTED', createdAt);
    return { requestId: Number(res.lastInsertRowid), serviceType, semester, note, status: 'SUBMITTED', createdAt };
  }

  function deleteServiceRequest(studentId: StudentId, requestId: number): boolean {
    const res = db.prepare('DELETE FROM service_requests WHERE request_id = ? AND student_id = ?').run(requestId, studentId);
    return Number(res.changes) > 0;
  }

  return {
    getProfile,
    updateContact,
    getExamSchedules,
    getGradesOverview,
    getTuitionInvoices,
    getServiceRequests,
    createServiceRequest,
    deleteServiceRequest
  };
}
