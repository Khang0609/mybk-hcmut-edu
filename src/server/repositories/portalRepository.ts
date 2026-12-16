import type {
  ExamScheduleDto,
  GradesOverviewDto,
  ServiceRequestDto,
  StudentId,
  StudentProfileData,
  TuitionRecordDto
} from '../../shared/types.ts';

export interface PortalRepository {
  getProfile: (studentId: StudentId) => StudentProfileData | null;
  updateContact: (studentId: StudentId, personalEmail: string, phone: string) => StudentProfileData | null;
  getExamSchedules: (studentId: StudentId) => ExamScheduleDto[];
  getGradesOverview: (studentId: StudentId) => GradesOverviewDto;
  getTuitionInvoices: (studentId: StudentId) => TuitionRecordDto[];
  getServiceRequests: (studentId: StudentId) => ServiceRequestDto[];
  createServiceRequest: (studentId: StudentId, serviceType: string, semester: string, note: string) => ServiceRequestDto;
  deleteServiceRequest: (studentId: StudentId, requestId: number) => boolean;
}
