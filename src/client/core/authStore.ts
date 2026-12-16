import { toStudentId } from '../../shared/parsers.ts';
import type { StudentId, StudentSession } from '../../shared/types.ts';

const SESSION_KEY = 'mybk_session_v1';

const DEFAULT_STUDENT_ID = '2550299' as StudentId;

const DEFAULT_STUDENT: Omit<StudentSession, 'loggedInAt'> = {
  studentId: DEFAULT_STUDENT_ID,
  fullName: 'Sinh viên thử nghiệm',
  email: '2550299@hcmut.edu.vn',
  faculty: 'Khoa Khoa học & Kỹ thuật Máy tính',
  program: 'Kỹ sư Chính quy - CQ2025',
  semester: 'HK262'
};

function parseSession(raw: unknown): StudentSession | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const studentId = toStudentId(obj.studentId);
  if (!studentId || typeof obj.fullName !== 'string') return null;
  return {
    studentId,
    fullName: obj.fullName,
    email: typeof obj.email === 'string' ? obj.email : `${studentId}@hcmut.edu.vn`,
    faculty: typeof obj.faculty === 'string' ? obj.faculty : DEFAULT_STUDENT.faculty,
    program: typeof obj.program === 'string' ? obj.program : DEFAULT_STUDENT.program,
    semester: typeof obj.semester === 'string' ? obj.semester : DEFAULT_STUDENT.semester,
    loggedInAt: typeof obj.loggedInAt === 'string' ? obj.loggedInAt : ''
  };
}

export function getSession(): StudentSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return parseSession(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

export function loginMockStudent(studentIdInput: string): StudentSession {
  const code = toStudentId(studentIdInput) ?? DEFAULT_STUDENT_ID;
  const session: StudentSession = {
    ...DEFAULT_STUDENT,
    studentId: code,
    email: `${code}@hcmut.edu.vn`,
    loggedInAt: new Date().toISOString()
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function logoutMockStudent(): void {
  localStorage.removeItem(SESSION_KEY);
}
