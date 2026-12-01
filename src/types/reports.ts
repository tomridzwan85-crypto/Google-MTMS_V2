import type { DispensingRecord } from './dispensing';
import type { Patient, PatientStatus, TreatmentPhase } from './patient';
import type {
  ClinicalAssessment,
  EkgRecord,
  LabScreeningRecord,
  UrineTestRecord,
} from './screening';

export type IncidentCategory =
  | 'Kematian Pesakit'
  | 'Kecurian / Kehilangan Ubat'
  | 'Ancaman / Agresif Terhadap Staf'
  | 'Penyelewengan DBB'
  | 'Kesilapan Dos / Overdos'
  | 'Lain-lain';

export type IncidentStatus = 'Draf' | 'Dihantar ke PKD/JKN';

export interface IncidentReport {
  id: string;
  incidentDate: string; // YYYY-MM-DD
  incidentTime: string; // HH:mm
  category: IncidentCategory;
  patientId?: string;
  patientName?: string;
  methadoneId?: string;
  location: string;
  description: string;
  immediateAction: string;
  policeReportFiled: boolean;
  policeReportNo?: string;
  status: IncidentStatus;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type OfficialDocumentType =
  | 'Kad ID (Lamp. 7)'
  | 'Surat Perpindahan (Lamp. 27)'
  | 'Surat Perjalanan (Lamp. 15/16/18)'
  | 'Kontrak DBB (Lamp. 13)'
  | 'Slip Pemulangan Botol DBB'
  | 'Surat Pengesahan Majikan';

export interface OfficialDocumentLog {
  id: string;
  docType: OfficialDocumentType;
  patientId: string;
  patientName: string;
  methadoneId: string;
  details: string;
  issuedBy: string;
  issuedAt: string;
}

export interface CompiledMonthlyReport {
  year: number;
  month: number; // 1-12
  monthLabel: string;
  lampiran24A: {
    cumulativeRegistered: number;
    activePatients: number;
    newRegistrations: number;
    exitedOrSuspendedOrTransferred: number;
    phaseCounts: {
      Induksi: number;
      Pentitratan: number;
      Pengekalan: number;
    };
    highDoseOver100MgCount: number;
    dotSessionsCount: number;
    dbbSessionsCount: number;
  };
  lampiran24B: {
    urineTotalTests: number;
    urinePositiveByStrip: {
      heroin: number;
      thc: number;
      benzo: number;
      meth: number;
      amp: number;
    };
    infectiousCounts: {
      hivScreened: number;
      hivPositive: number;
      hepBScreened: number;
      hepBPositive: number;
      hepCScreened: number;
      hepCPositive: number;
      tbScreened: number;
      tbAbnormal: number;
    };
    ledgerSummary: {
      openingBalanceMl: number;
      totalInMl: number;
      totalOutMl: number;
      closingBalanceMl: number;
    };
  };
}

export interface IndividualPatientMonthlySummaryRow {
  patientId: string;
  methadoneId: string;
  fullName: string;
  icNumber: string;
  phase: TreatmentPhase;
  status: PatientStatus;
  currentDoseMg: number;
  dotSessions: number;
  dbbSessions: number;
  dbbBottlesTotal: number;
  splitDoseSessions: number;
  tcaAgencySessions: number;
  totalDispensingSessions: number;
  totalSyrupMl: number;
  followUpCount: number;
  urineCount: number;
  urinePositiveCount: number;
  labCount: number;
  ekgCount: number;
  incidentCount: number;
  documentCount: number;
}

export interface IndividualPatientMonthlyReport {
  year: number;
  month: number;
  monthPrefix: string;
  monthLabel: string;
  patient: Patient;
  summary: IndividualPatientMonthlySummaryRow;
  dispensingRecords: DispensingRecord[];
  clinicalAssessments: ClinicalAssessment[];
  urineTests: UrineTestRecord[];
  labScreeningsInMonth: LabScreeningRecord[];
  latestLabReference: LabScreeningRecord | null;
  ekgRecordsInMonth: EkgRecord[];
  latestEkgReference: EkgRecord | null;
  incidentReports: IncidentReport[];
  officialDocumentLogs: OfficialDocumentLog[];
}

export type PppScreeningTestCategory =
  | 'Ujian Urin 5-Strip'
  | 'RTK HIV'
  | 'RTK Hepatitis B'
  | 'RTK Hepatitis C'
  | 'RPR (Sifilis)';

export interface PppWorkloadLineItem {
  id: string;
  recordDate: string; // YYYY-MM-DD
  recordedAtTimestamp: string; // ISO timestamp
  patientId: string;
  methadoneId: string;
  patientName: string;
  icNumber: string;
  testCategory: PppScreeningTestCategory;
  scheduleOrContext: string;
  result: string;
  details: string;
  performedBy: string;
}

export interface PppWorkloadReport {
  year: number;
  month: number;
  monthPrefix: string;
  monthLabel: string;
  generatedAt: string;
  counts: {
    totalExecuted: number;
    urineTests: number;
    rtkHiv: number;
    rtkHepB: number;
    rtkHepC: number;
    rprTests: number;
    positiveFindings: number;
  };
  items: PppWorkloadLineItem[];
  urineRecords: UrineTestRecord[];
}

export interface MoWorkloadLineItem {
  id: string;
  visitDate: string; // YYYY-MM-DD
  recordedAtTimestamp: string; // ISO timestamp
  patientId: string;
  methadoneId: string;
  patientName: string;
  icNumber: string;
  treatmentWeek: number;
  currentPhase: TreatmentPhase;
  suggestedPhase: TreatmentPhase;
  currentDoseMg: number;
  otiScore?: number;
  whoqolScore?: number;
  clinicalNotes: string;
  nextDoctorFollowUpDate: string;
  nextUrineDueDate: string;
  clinicianName: string;
}

export interface MoWorkloadReport {
  year: number;
  month: number;
  monthPrefix: string;
  monthLabel: string;
  generatedAt: string;
  counts: {
    totalFollowUps: number;
    uniquePatients: number;
    phaseBreakdown: {
      Induksi: number;
      Pentitratan: number;
      Pengekalan: number;
    };
    avgOtiScore: number | null;
    avgWhoqolScore: number | null;
  };
  items: MoWorkloadLineItem[];
}
