import type {
  ClassGroup,
  Course,
  CourseDataset,
  CourseId,
  GroupId,
  KetquaId,
  PeriodId,
  ScheduleSlot,
  StudentId
} from './types.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asStr(value: unknown): string {
  return typeof value === 'string' ? value : String(value ?? '');
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function toStudentId(raw: unknown): StudentId | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed ? (trimmed as StudentId) : null;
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
  return Number.isInteger(num) ? (num as KetquaId) : null;
}

export function toPeriodId(raw: unknown): PeriodId | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isInteger(num) ? (num as PeriodId) : null;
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

export function parseRegisterPayload(raw: unknown): { studentId: StudentId; nlmhId: GroupId } | null {
  if (!isRecord(raw)) return null;
  const studentId = toStudentId(raw.studentId);
  const nlmhId = toGroupId(raw.nlmhId);
  if (!studentId || nlmhId === null) return null;
  return { studentId, nlmhId };
}
