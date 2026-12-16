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
  conflictCourse: { monHocId: CourseId; maMH: string; tenMH: string };
  conflictGroup: { nlmhId: GroupId; nhomLop: string };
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
  | { ok: false; code: 'ERROR'; message: string };

export interface DkmhCatalogPage {
  courses: Course[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  totalCourses: number;
  totalGroups: number;
  maxCredits: number;
}

export interface DkmhStateDto {
  registrations: RegistrationRecord[];
  registeredCourses: Course[];
  history: HistoryEntry[];
  confirmed: boolean;
  maxCredits: number;
}

export interface DkmhMetrics {
  totalRequests: number;
  registerOk: number;
  registerFull: number;
  registerDup: number;
  dbErrors: number;
}

export interface StudentProfileData {
  studentId: StudentId;
  fullName: string;
  orgEmail: string;
  personalEmail: string;
  phone: string;
  classCode: string;
  majorName: string;
  programName: string;
  faculty: string;
  campus: string;
  statusCode: string;
  birthDate: string;
  gender: string;
  idCardNumber: string;
  idCardDate: string;
  idCardPlace: string;
  enrollmentDate: string;
  curriculumYear: number;
  standardSemesters: number;
  maxSemesters: number;
  expectedGrad: string;
  permanentAddress: string;
  familyPhone: string;
  fatherName: string;
  fatherJob: string;
  motherName: string;
  motherJob: string;
  conductScores: Array<{ semester: string; score: number; rank: string; updatedAt: string }>;
}

export interface ExamScheduleDto {
  examId: number;
  semesterCode: string;
  courseCode: string;
  courseName: string;
  groupCode: string;
  examType: string;
  examDate: string;
  startTime: string;
  durationMin: number;
  room: string;
}

export interface GradeEntryDto {
  semesterCode: string;
  courseCode: string;
  courseName: string;
  credits: number;
  processScore: number | null;
  finalScore: number | null;
  letterGrade: string;
  gpaPoint: number | null;
  passed: boolean;
  status: string;
}

export interface CurriculumCourseDto {
  code: string;
  name: string;
  credits: number;
  score: string;
  letter: string;
  passed: boolean;
}

export interface CurriculumEntryDto {
  courseCode: string;
  courseName: string;
  knowledgeBlock: string;
  credits: number;
  mandatory: boolean;
  recommendedSem: number;
  courses?: CurriculumCourseDto[];
}

export interface GradesOverviewDto {
  gpa4: number;
  avg10: number;
  earnedCredits: number;
  requiredCredits: number;
  enrollments: GradeEntryDto[];
  curriculum: CurriculumEntryDto[];
}

export interface TuitionRecordDto {
  invoiceCode: string;
  semesterName: string;
  description: string;
  amountDue: number;
  discount: number;
  amountPaid: number;
  remaining: number;
  dueWindow: string;
  status: string;
  paidAt: string;
}

export type ServiceType =
  | 'CONFIRMATION_LETTER'
  | 'TRANSCRIPT'
  | 'EXAM_REVIEW'
  | 'EXAM_POSTPONE'
  | 'COURSE_WITHDRAW'
  | 'CARD_PRINT'
  | 'BKPAY_INVOICE'
  | 'GRADUATION';

export interface ServiceRequestDto {
  requestId: number;
  serviceType: ServiceType | string;
  semester: string;
  note: string;
  status: string;
  createdAt: string;
}
