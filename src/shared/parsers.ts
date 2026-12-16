import type {
  ClassGroup,
  Course,
  CourseDataset,
  CourseId,
  GroupId,
  KetquaId,
  PeriodId,
  ScheduleSlot,
  ServiceType,
  StudentId
} from './types.ts';

export const ALLOWED_SERVICE_TYPES: ReadonlySet<ServiceType> = new Set<ServiceType>([
  'CONFIRMATION_LETTER',
  'TRANSCRIPT',
  'EXAM_REVIEW',
  'EXAM_POSTPONE',
  'COURSE_WITHDRAW',
  'CARD_PRINT',
  'BKPAY_INVOICE',
  'GRADUATION'
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asStr(value: unknown): string {
  return typeof value === 'string' ? value : String(value ?? '');
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function normalizeSearchText(str: unknown): string {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

export function toStudentId(raw: unknown): StudentId | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 32) return null;
  return /^[a-zA-Z0-9_-]+$/.test(trimmed) ? (trimmed as StudentId) : null;
}

export function toGroupId(raw: unknown): GroupId | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isInteger(num) && num > 0 ? (num as GroupId) : null;
}

export function toCourseId(raw: unknown): CourseId | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isInteger(num) ? (num as CourseId) : null;
}

export function toKetquaId(raw: unknown): KetquaId | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isInteger(num) && num > 0 ? (num as KetquaId) : null;
}

export function toPeriodId(raw: unknown): PeriodId | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isInteger(num) && num > 0 ? (num as PeriodId) : null;
}

function parseScheduleSlot(raw: unknown): ScheduleSlot {
  const s = isRecord(raw) ? raw : {};
  return {
    thu: asStr(s.thu),
    tiet: asStr(s.tiet),
    phong: asStr(s.phong),
    cs: asStr(s.cs),
    btTn: asStr(s.btTn),
    tuanHoc: asStr(s.tuanHoc)
  };
}

function parseClassGroup(raw: unknown, nextSyntheticId: () => GroupId): ClassGroup {
  const g = isRecord(raw) ? raw : {};
  const explicitId = typeof g.nlmhId === 'number' && Number.isFinite(g.nlmhId)
    ? (g.nlmhId as GroupId)
    : nextSyntheticId();
  const schedulesRaw = Array.isArray(g.schedules) ? g.schedules : [];
  return {
    nlmhId: explicitId,
    nhomLop: asStr(g.nhomLop),
    siSoToiDa: asNullableNumber(g.siSoToiDa),
    daDangKy: asNullableNumber(g.daDangKy),
    ngonNgu: asStr(g.ngonNgu),
    nhomLT: asStr(g.nhomLT),
    giangVien: asStr(g.giangVien),
    nhomBT: asStr(g.nhomBT),
    giangVienBTTN: asStr(g.giangVienBTTN),
    siSoLT: asStr(g.siSoLT),
    schedules: schedulesRaw.map(parseScheduleSlot)
  };
}

function parseCourse(raw: unknown, nextSyntheticId: () => GroupId): Course | null {
  if (!isRecord(raw)) return null;
  const monHocId = toCourseId(raw.monHocId);
  if (monHocId === null) return null;
  const groupsRaw = Array.isArray(raw.classGroups) ? raw.classGroups : [];
  return {
    monHocId,
    maMH: asStr(raw.maMH),
    tenMH: asStr(raw.tenMH),
    soTinChi: asStr(raw.soTinChi),
    bbTc: asStr(raw.bbTc),
    classGroups: groupsRaw.map(g => parseClassGroup(g, nextSyntheticId))
  };
}

export function parseCourseDataset(raw: unknown): CourseDataset {
  if (!isRecord(raw) || !Array.isArray(raw.courses)) {
    throw new Error('Invalid course dataset payload');
  }
  let syntheticId = 90000000;
  const nextSyntheticId = (): GroupId => (syntheticId++) as GroupId;
  const courses: Course[] = [];
  for (const item of raw.courses) {
    const parsed = parseCourse(item, nextSyntheticId);
    if (parsed) courses.push(parsed);
  }
  return { courses };
}

export function parseRegisterPayload(raw: unknown): {
  studentId: StudentId;
  nlmhId: GroupId;
  checkConflict: boolean;
} | null {
  if (!isRecord(raw)) return null;
  const studentId = toStudentId(raw.studentId);
  const nlmhId = toGroupId(raw.nlmhId);
  if (!studentId || nlmhId === null) return null;
  const checkConflict = typeof raw.checkConflict === 'boolean' ? raw.checkConflict : true;
  return { studentId, nlmhId, checkConflict };
}

export function parseSwitchPayload(raw: unknown): {
  studentId: StudentId;
  ketquaId: KetquaId;
  nlmhId: GroupId;
  checkConflict: boolean;
} | null {
  if (!isRecord(raw)) return null;
  const studentId = toStudentId(raw.studentId);
  const ketquaId = toKetquaId(raw.ketquaId);
  const nlmhId = toGroupId(raw.nlmhId);
  if (!studentId || ketquaId === null || nlmhId === null) return null;
  const checkConflict = typeof raw.checkConflict === 'boolean' ? raw.checkConflict : true;
  return { studentId, ketquaId, nlmhId, checkConflict };
}

export function parseStudentBodyPayload(raw: unknown): { studentId: StudentId } | null {
  if (!isRecord(raw)) return null;
  const studentId = toStudentId(raw.studentId);
  return studentId ? { studentId } : null;
}

export function parseContactPayload(raw: unknown): { personalEmail: string; phone: string } | null {
  if (!isRecord(raw) || typeof raw.personalEmail !== 'string' || typeof raw.phone !== 'string') {
    return null;
  }
  const personalEmail = raw.personalEmail.trim();
  const phone = raw.phone.trim();
  if (personalEmail && !EMAIL_RE.test(personalEmail)) return null;
  if (phone && !PHONE_RE.test(phone)) return null;
  if (personalEmail.length > 120 || phone.length > 24) return null;
  return { personalEmail, phone };
}

export function parseServiceRequestPayload(raw: unknown): {
  serviceType: ServiceType;
  semester: string;
  note: string;
} | null {
  if (!isRecord(raw) || typeof raw.serviceType !== 'string' || typeof raw.note !== 'string') {
    return null;
  }
  const serviceType = raw.serviceType.trim() as ServiceType;
  if (!ALLOWED_SERVICE_TYPES.has(serviceType)) return null;
  const note = raw.note.trim();
  if (note.length < 1 || note.length > 500) return null;
  const semester = typeof raw.semester === 'string' && raw.semester.trim() ? raw.semester.trim().slice(0, 16) : '20261';
  return { serviceType, semester, note };
}
