type Brand<T, Name extends string> = T & { readonly __brand: Name };

export type StudentId = Brand<string, 'StudentId'>;
export type CourseId = Brand<number, 'CourseId'>;
export type GroupId = Brand<number, 'GroupId'>;
export type KetquaId = Brand<number, 'KetquaId'>;
export type PeriodId = Brand<number, 'PeriodId'>;
export type SemesterId = Brand<number, 'SemesterId'>;

export interface ScheduleSlot {
  thu: string;
  tiet: string;
  phong: string;
  cs: string;
  btTn: string;
  tuanHoc: string;
}

export interface ClassGroup {
  nlmhId: GroupId;
  nhomLop: string;
  siSoToiDa: number | null;
  daDangKy: number | null;
  ngonNgu: string;
  nhomLT: string;
  giangVien: string;
  nhomBT: string;
  giangVienBTTN: string;
  siSoLT: string;
  schedules: ScheduleSlot[];
}

export interface Course {
  monHocId: CourseId;
  maMH: string;
  tenMH: string;
  soTinChi: string;
  bbTc: string;
  classGroups: ClassGroup[];
}

export interface CourseDataset {
  courses: Course[];
}

export interface StudentSession {
  studentId: StudentId;
  fullName: string;
  email: string;
  faculty: string;
  program: string;
  semester: string;
  loggedInAt: string;
}

export interface RegistrationRecord {
  ketquaId: KetquaId;
  monHocId: CourseId;
  nlmhId: GroupId;
  createdAt: string;
}

export interface HistoryEntry {
  time: string;
  action: string;
  maMH: string;
  tenMH: string;
  nhomLop: string;
  detail: string;
}

export interface ScheduleConflict {
  conflictCourse: Course;
  conflictGroup: ClassGroup;
  slot: ScheduleSlot;
}

export type RegisterResult =
  | { ok: true; course: Course; group: ClassGroup }
  | { ok: false; reason: 'NOT_FOUND' }
  | { ok: false; reason: 'DUPLICATE_COURSE'; course: Course }
  | { ok: false; reason: 'MAX_CREDITS'; currentCredits: number }
  | { ok: false; reason: 'FULL'; group: ClassGroup }
  | { ok: false; reason: 'CONFLICT'; conflict: ScheduleConflict };

export type ApiResponse<T> =
  | { ok: true; code: 'SUCCESS' | 'OK'; data: T; message?: string }
  | { ok: false; code: 'ERROR'; message: string; msg?: string };

export interface DkmhMetrics {
  totalRequests: number;
  registerOk: number;
  registerFull: number;
  registerDup: number;
  dbErrors: number;
}
