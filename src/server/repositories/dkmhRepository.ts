import type { GroupId, PeriodId, StudentId } from '../../shared/types.ts';

export type SeatReservationOutcome =
  | { kind: 'OK'; nlmhId: GroupId }
  | { kind: 'NOT_FOUND' }
  | { kind: 'FULL' }
  | { kind: 'DUPLICATE' }
  | { kind: 'DB_ERROR'; message: string };

export interface DkmhRepository {
  reserveSeatAtomic: (studentId: StudentId, nlmhId: GroupId, periodId: PeriodId) => SeatReservationOutcome;
}
