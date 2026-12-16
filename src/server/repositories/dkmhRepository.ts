import type {
  DkmhCatalogPage,
  DkmhStateDto,
  GroupId,
  KetquaId,
  PeriodId,
  StudentId
} from '../../shared/types.ts';

export type SeatReservationOutcome =
  | { kind: 'OK'; nlmhId: GroupId; maMH: string; tenMH: string; nhomLop: string }
  | { kind: 'NOT_FOUND' }
  | { kind: 'FULL'; nhomLop: string; maxSlots: number }
  | { kind: 'DUPLICATE'; maMH: string }
  | { kind: 'MAX_CREDITS'; currentCredits: number; maxCredits: number }
  | { kind: 'CONFLICT'; conflictMaMH: string; conflictNhomLop: string; slotThu: string }
  | { kind: 'DB_ERROR'; message: string };

export interface CatalogSearchParams {
  query: string;
  availOnly: boolean;
  page: number;
  pageSize: number;
  periodId: PeriodId;
}

export interface DkmhRepository {
  searchCatalog: (params: CatalogSearchParams) => DkmhCatalogPage;
  getStudentState: (studentId: StudentId, periodId: PeriodId) => DkmhStateDto;
  reserveSeatAtomic: (studentId: StudentId, nlmhId: GroupId, periodId: PeriodId, checkConflict?: boolean) => SeatReservationOutcome;
  switchGroupAtomic: (studentId: StudentId, ketquaId: KetquaId, newNlmhId: GroupId, periodId: PeriodId, checkConflict?: boolean) => SeatReservationOutcome;
  cancelRegistrationAtomic: (studentId: StudentId, ketquaId: KetquaId, periodId: PeriodId) => { ok: boolean; maMH?: string };
  confirmRegistrations: (studentId: StudentId, periodId: PeriodId) => { ok: boolean; count: number; totalCredits: number };
  resetStudentDkmh: (studentId: StudentId, periodId: PeriodId) => void;
}
