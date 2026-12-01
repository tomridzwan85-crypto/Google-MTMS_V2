import { MALAY_MONTHS } from '../constants/sopDefaults';
import type {
  CompiledMonthlyReport,
  IndividualPatientMonthlyReport,
  IndividualPatientMonthlySummaryRow,
  MoWorkloadLineItem,
  MoWorkloadReport,
  MtmsDatabase,
  Patient,
  PppWorkloadLineItem,
  PppWorkloadReport,
} from '../types';

export function compileMonthlyReport(
  db: MtmsDatabase,
  year: number,
  month: number, // 1..12
): CompiledMonthlyReport {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = `${MALAY_MONTHS[month - 1] ?? month} ${year}`;
  const monthEndDate = `${monthPrefix}-31`;

  const patientsUpToMonth = db.patients.filter(
    (p) => p.startDate.slice(0, 7) <= monthPrefix,
  );
  const activePatients = patientsUpToMonth.filter((p) => p.status === 'Aktif');
  const newRegistrations = db.patients.filter(
    (p) => p.startDate.slice(0, 7) === monthPrefix,
  );
  const exitedOrSuspended = patientsUpToMonth.filter(
    (p) => p.status !== 'Aktif',
  );

  const phaseCounts = {
    Induksi: activePatients.filter((p) => p.phase === 'Induksi').length,
    Pentitratan: activePatients.filter((p) => p.phase === 'Pentitratan').length,
    Pengekalan: activePatients.filter((p) => p.phase === 'Pengekalan').length,
  };

  const highDoseOver100MgCount = activePatients.filter(
    (p) => p.activePrescription.doseMg > db.sopConfig.ekgThresholdMg,
  ).length;

  const monthDispensing = db.dispensingRecords.filter(
    (d) => d.dispensedDate.slice(0, 7) === monthPrefix,
  );
  const dotSessionsCount = monthDispensing.filter(
    (d) => d.dispensingType === 'DOT',
  ).length;
  const dbbSessionsCount = monthDispensing.filter(
    (d) => d.dispensingType === 'DBB',
  ).length;

  const monthUrine = db.urineTests.filter(
    (u) => u.testDate.slice(0, 7) === monthPrefix,
  );

  const urinePositiveByStrip = {
    heroin: monthUrine.filter((u) => u.strips.heroin === 'Positif').length,
    thc: monthUrine.filter((u) => u.strips.thc === 'Positif').length,
    benzo: monthUrine.filter((u) => u.strips.benzo === 'Positif').length,
    meth: monthUrine.filter((u) => u.strips.meth === 'Positif').length,
    amp: monthUrine.filter((u) => u.strips.amp === 'Positif').length,
  };

  const labsUpToMonth = db.labScreenings.filter(
    (l) => l.testDate <= monthEndDate,
  );
  const latestLabByPatient = new Map<string, (typeof labsUpToMonth)[number]>();
  for (const lab of [...labsUpToMonth].sort((a, b) =>
    a.testDate.localeCompare(b.testDate),
  )) {
    latestLabByPatient.set(lab.patientId, lab);
  }
  const latestLabs = Array.from(latestLabByPatient.values());

  const infectiousCounts = {
    hivScreened: latestLabs.filter((l) => l.hivStatus !== 'Pending').length,
    hivPositive: latestLabs.filter((l) => l.hivStatus === 'Positif').length,
    hepBScreened: latestLabs.filter((l) => l.hepBStatus !== 'Pending').length,
    hepBPositive: latestLabs.filter((l) => l.hepBStatus === 'Positif').length,
    hepCScreened: latestLabs.filter((l) => l.hepCStatus !== 'Pending').length,
    hepCPositive: latestLabs.filter((l) => l.hepCStatus === 'Positif').length,
    tbScreened: latestLabs.filter((l) => l.tbXrayStatus !== 'Pending').length,
    tbAbnormal: latestLabs.filter(
      (l) =>
        l.tbXrayStatus === 'Abnormal / Suspicious TB' ||
        l.tbSymptoms.length > 0,
    ).length,
  };

  const sortedLedger = [...db.psychotropicLedger].sort((a, b) => {
    const d = a.entryDate.localeCompare(b.entryDate);
    if (d !== 0) return d;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const beforeMonthEntries = sortedLedger.filter(
    (e) => e.entryDate.slice(0, 7) < monthPrefix,
  );
  const monthEntries = sortedLedger.filter(
    (e) => e.entryDate.slice(0, 7) === monthPrefix,
  );

  const openingBalanceMl =
    beforeMonthEntries.length > 0
      ? beforeMonthEntries[beforeMonthEntries.length - 1].balanceAfterMl
      : 0;
  const totalInMl = monthEntries
    .filter((e) => e.entryType === 'MASUK')
    .reduce((acc, e) => acc + e.volumeMl, 0);
  const totalOutMl = monthEntries
    .filter((e) => e.entryType === 'KELUAR')
    .reduce((acc, e) => acc + e.volumeMl, 0);
  const closingBalanceMl = Number(
    (openingBalanceMl + totalInMl - totalOutMl).toFixed(2),
  );

  return {
    year,
    month,
    monthLabel,
    lampiran24A: {
      cumulativeRegistered: patientsUpToMonth.length,
      activePatients: activePatients.length,
      newRegistrations: newRegistrations.length,
      exitedOrSuspendedOrTransferred: exitedOrSuspended.length,
      phaseCounts,
      highDoseOver100MgCount,
      dotSessionsCount,
      dbbSessionsCount,
    },
    lampiran24B: {
      urineTotalTests: monthUrine.length,
      urinePositiveByStrip,
      infectiousCounts,
      ledgerSummary: {
        openingBalanceMl: Number(openingBalanceMl.toFixed(2)),
        totalInMl: Number(totalInMl.toFixed(2)),
        totalOutMl: Number(totalOutMl.toFixed(2)),
        closingBalanceMl,
      },
    },
  };
}

function buildSummaryRowForPatient(
  db: MtmsDatabase,
  patient: Patient,
  monthPrefix: string,
): IndividualPatientMonthlySummaryRow {
  const dispensing = db.dispensingRecords.filter(
    (d) =>
      d.patientId === patient.id && d.dispensedDate.slice(0, 7) === monthPrefix,
  );
  const dotSessions = dispensing.filter(
    (d) => d.dispensingType === 'DOT',
  ).length;
  const dbbRecords = dispensing.filter((d) => d.dispensingType === 'DBB');
  const dbbSessions = dbbRecords.length;
  const dbbBottlesTotal = dbbRecords.reduce(
    (acc, d) => acc + (d.bottleCount || 0),
    0,
  );
  const splitDoseSessions = dispensing.filter(
    (d) => d.regimenCategory === 'Split Dose' || d.mode === 'Split-Dose',
  ).length;
  const tcaAgencySessions = dispensing.filter(
    (d) => d.regimenCategory === 'Request Due to TCA other agency',
  ).length;
  const totalSyrupMl = Number(
    dispensing.reduce((acc, d) => acc + (d.volumeMl || 0), 0).toFixed(2),
  );

  const followUpCount = db.clinicalAssessments.filter(
    (c) =>
      c.patientId === patient.id && c.visitDate.slice(0, 7) === monthPrefix,
  ).length;

  const urineInMonth = db.urineTests.filter(
    (u) =>
      u.patientId === patient.id && u.testDate.slice(0, 7) === monthPrefix,
  );
  const urinePositiveCount = urineInMonth.filter((u) =>
    Object.values(u.strips).some((v) => v === 'Positif'),
  ).length;

  const labCount = db.labScreenings.filter(
    (l) =>
      l.patientId === patient.id && l.testDate.slice(0, 7) === monthPrefix,
  ).length;
  const ekgCount = db.ekgRecords.filter(
    (e) =>
      e.patientId === patient.id && e.testDate.slice(0, 7) === monthPrefix,
  ).length;
  const incidentCount = db.incidentReports.filter(
    (i) =>
      i.patientId === patient.id &&
      i.incidentDate.slice(0, 7) === monthPrefix,
  ).length;
  const documentCount = db.officialDocumentLogs.filter(
    (doc) =>
      doc.patientId === patient.id && doc.issuedAt.slice(0, 7) === monthPrefix,
  ).length;

  return {
    patientId: patient.id,
    methadoneId: patient.methadoneId,
    fullName: patient.fullName,
    icNumber: patient.icNumber,
    phase: patient.phase,
    status: patient.status,
    currentDoseMg: patient.activePrescription.doseMg,
    dotSessions,
    dbbSessions,
    dbbBottlesTotal,
    splitDoseSessions,
    tcaAgencySessions,
    totalDispensingSessions: dispensing.length,
    totalSyrupMl,
    followUpCount,
    urineCount: urineInMonth.length,
    urinePositiveCount,
    labCount,
    ekgCount,
    incidentCount,
    documentCount,
  };
}

export function compileAllPatientsMonthlyOverview(
  db: MtmsDatabase,
  year: number,
  month: number,
): IndividualPatientMonthlySummaryRow[] {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  return [...db.patients]
    .sort((a, b) => a.methadoneId.localeCompare(b.methadoneId))
    .map((patient) => buildSummaryRowForPatient(db, patient, monthPrefix));
}

export function compileIndividualPatientMonthlyReport(
  db: MtmsDatabase,
  patientId: string,
  year: number,
  month: number,
): IndividualPatientMonthlyReport | null {
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) return null;

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = `${MALAY_MONTHS[month - 1] ?? month} ${year}`;
  const monthEndDate = `${monthPrefix}-31`;

  const dispensingRecords = db.dispensingRecords
    .filter(
      (d) =>
        d.patientId === patient.id &&
        d.dispensedDate.slice(0, 7) === monthPrefix,
    )
    .sort((a, b) => {
      const dateCmp = a.dispensedDate.localeCompare(b.dispensedDate);
      return dateCmp !== 0 ? dateCmp : a.dispensedAt.localeCompare(b.dispensedAt);
    });

  const clinicalAssessments = db.clinicalAssessments
    .filter(
      (c) =>
        c.patientId === patient.id && c.visitDate.slice(0, 7) === monthPrefix,
    )
    .sort((a, b) => a.visitDate.localeCompare(b.visitDate));

  const urineTests = db.urineTests
    .filter(
      (u) =>
        u.patientId === patient.id && u.testDate.slice(0, 7) === monthPrefix,
    )
    .sort((a, b) => a.testDate.localeCompare(b.testDate));

  const labsUpToMonth = db.labScreenings
    .filter((l) => l.patientId === patient.id && l.testDate <= monthEndDate)
    .sort((a, b) => a.testDate.localeCompare(b.testDate));
  const labScreeningsInMonth = labsUpToMonth.filter(
    (l) => l.testDate.slice(0, 7) === monthPrefix,
  );
  const latestLabReference =
    labsUpToMonth.length > 0 ? labsUpToMonth[labsUpToMonth.length - 1] : null;

  const ekgsUpToMonth = db.ekgRecords
    .filter((e) => e.patientId === patient.id && e.testDate <= monthEndDate)
    .sort((a, b) => a.testDate.localeCompare(b.testDate));
  const ekgRecordsInMonth = ekgsUpToMonth.filter(
    (e) => e.testDate.slice(0, 7) === monthPrefix,
  );
  const latestEkgReference =
    ekgsUpToMonth.length > 0 ? ekgsUpToMonth[ekgsUpToMonth.length - 1] : null;

  const incidentReports = db.incidentReports
    .filter(
      (i) =>
        i.patientId === patient.id &&
        i.incidentDate.slice(0, 7) === monthPrefix,
    )
    .sort((a, b) => a.incidentDate.localeCompare(b.incidentDate));

  const officialDocumentLogs = db.officialDocumentLogs
    .filter(
      (doc) =>
        doc.patientId === patient.id &&
        doc.issuedAt.slice(0, 7) === monthPrefix,
    )
    .sort((a, b) => a.issuedAt.localeCompare(b.issuedAt));

  return {
    year,
    month,
    monthPrefix,
    monthLabel,
    patient,
    summary: buildSummaryRowForPatient(db, patient, monthPrefix),
    dispensingRecords,
    clinicalAssessments,
    urineTests,
    labScreeningsInMonth,
    latestLabReference,
    ekgRecordsInMonth,
    latestEkgReference,
    incidentReports,
    officialDocumentLogs,
  };
}

export function compilePppWorkloadReport(
  db: MtmsDatabase,
  year: number,
  month: number,
): PppWorkloadReport {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = `${MALAY_MONTHS[month - 1] ?? month} ${year}`;
  const patientMap = new Map(db.patients.map((p) => [p.id, p]));
  const items: PppWorkloadLineItem[] = [];

  const urineRecords = db.urineTests
    .filter((u) => u.testDate.slice(0, 7) === monthPrefix)
    .sort((a, b) => {
      const d = a.testDate.localeCompare(b.testDate);
      return d !== 0 ? d : a.createdAt.localeCompare(b.createdAt);
    });

  for (const u of urineRecords) {
    const p = patientMap.get(u.patientId);
    items.push({
      id: `${u.id}_urine`,
      recordDate: u.testDate,
      recordedAtTimestamp: u.createdAt,
      patientId: u.patientId,
      methadoneId: p?.methadoneId || '—',
      patientName: p?.fullName || 'Pesakit Tidak Dikenali',
      icNumber: p?.icNumber || '—',
      testCategory: 'Ujian Urin 5-Strip',
      scheduleOrContext: u.scheduleType,
      result: u.summary,
      details: `Heroin: ${u.strips.heroin} | THC: ${u.strips.thc} | Benzo: ${u.strips.benzo} | Meth: ${u.strips.meth} | Amp: ${u.strips.amp}${u.notes ? ` (${u.notes})` : ''}`,
      performedBy: u.staffName,
    });
  }

  const labRecords = db.labScreenings
    .filter((l) => l.testDate.slice(0, 7) === monthPrefix)
    .sort((a, b) => {
      const d = a.testDate.localeCompare(b.testDate);
      return d !== 0 ? d : a.createdAt.localeCompare(b.createdAt);
    });

  for (const l of labRecords) {
    const p = patientMap.get(l.patientId);
    const context = l.isYearlyScreening ? 'Saringan Tahunan' : 'Saringan Klinikal';

    const serologyEntries: Array<{
      key: 'hiv' | 'hepB' | 'hepC' | 'rpr';
      category: PppWorkloadLineItem['testCategory'];
      status: string | undefined;
    }> = [
      { key: 'hiv', category: 'RTK HIV', status: l.hivStatus },
      { key: 'hepB', category: 'RTK Hepatitis B', status: l.hepBStatus },
      { key: 'hepC', category: 'RTK Hepatitis C', status: l.hepCStatus },
      { key: 'rpr', category: 'RPR (Sifilis)', status: l.rprStatus },
    ];

    for (const s of serologyEntries) {
      if (!s.status || s.status === 'Pending') continue;
      items.push({
        id: `${l.id}_${s.key}`,
        recordDate: l.testDate,
        recordedAtTimestamp: l.createdAt,
        patientId: l.patientId,
        methadoneId: p?.methadoneId || '—',
        patientName: p?.fullName || 'Pesakit Tidak Dikenali',
        icNumber: p?.icNumber || '—',
        testCategory: s.category,
        scheduleOrContext: context,
        result: s.status,
        details: l.infectiousMonitoringNote || `Status direkodkan: ${s.status}`,
        performedBy: l.recordedBy,
      });
    }
  }

  items.sort((a, b) => {
    const d = a.recordDate.localeCompare(b.recordDate);
    if (d !== 0) return d;
    return a.recordedAtTimestamp.localeCompare(b.recordedAtTimestamp);
  });

  const urineTests = items.filter(
    (i) => i.testCategory === 'Ujian Urin 5-Strip',
  ).length;
  const rtkHiv = items.filter((i) => i.testCategory === 'RTK HIV').length;
  const rtkHepB = items.filter(
    (i) => i.testCategory === 'RTK Hepatitis B',
  ).length;
  const rtkHepC = items.filter(
    (i) => i.testCategory === 'RTK Hepatitis C',
  ).length;
  const rprTests = items.filter(
    (i) => i.testCategory === 'RPR (Sifilis)',
  ).length;
  const positiveFindings = items.filter((i) =>
    i.result.includes('Positif'),
  ).length;

  return {
    year,
    month,
    monthPrefix,
    monthLabel,
    generatedAt: new Date().toISOString(),
    counts: {
      totalExecuted: items.length,
      urineTests,
      rtkHiv,
      rtkHepB,
      rtkHepC,
      rprTests,
      positiveFindings,
    },
    items,
    urineRecords,
  };
}

export function compileMoWorkloadReport(
  db: MtmsDatabase,
  year: number,
  month: number,
): MoWorkloadReport {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = `${MALAY_MONTHS[month - 1] ?? month} ${year}`;
  const patientMap = new Map(db.patients.map((p) => [p.id, p]));

  const assessments = db.clinicalAssessments
    .filter((c) => c.visitDate.slice(0, 7) === monthPrefix)
    .sort((a, b) => {
      const d = a.visitDate.localeCompare(b.visitDate);
      return d !== 0 ? d : a.createdAt.localeCompare(b.createdAt);
    });

  const items: MoWorkloadLineItem[] = assessments.map((c) => {
    const p = patientMap.get(c.patientId);
    return {
      id: c.id,
      visitDate: c.visitDate,
      recordedAtTimestamp: c.createdAt,
      patientId: c.patientId,
      methadoneId: p?.methadoneId || '—',
      patientName: p?.fullName || 'Pesakit Tidak Dikenali',
      icNumber: p?.icNumber || '—',
      treatmentWeek: c.treatmentWeek,
      currentPhase: c.currentPhase,
      suggestedPhase: c.suggestedPhase,
      currentDoseMg: p?.activePrescription.doseMg ?? 0,
      otiScore: c.otiScore,
      whoqolScore: c.whoqolScore,
      clinicalNotes: c.clinicalNotes,
      nextDoctorFollowUpDate: c.nextDoctorFollowUpDate,
      nextUrineDueDate: c.nextUrineDueDate,
      clinicianName: c.clinicianName,
    };
  });

  const uniquePatients = new Set(items.map((i) => i.patientId)).size;
  const phaseBreakdown = {
    Induksi: items.filter((i) => i.currentPhase === 'Induksi').length,
    Pentitratan: items.filter((i) => i.currentPhase === 'Pentitratan').length,
    Pengekalan: items.filter((i) => i.currentPhase === 'Pengekalan').length,
  };

  const otiValues = items
    .map((i) => i.otiScore)
    .filter((v): v is number => typeof v === 'number');
  const whoqolValues = items
    .map((i) => i.whoqolScore)
    .filter((v): v is number => typeof v === 'number');

  const avgOtiScore =
    otiValues.length > 0
      ? Number(
          (
            otiValues.reduce((acc, v) => acc + v, 0) / otiValues.length
          ).toFixed(1),
        )
      : null;
  const avgWhoqolScore =
    whoqolValues.length > 0
      ? Number(
          (
            whoqolValues.reduce((acc, v) => acc + v, 0) / whoqolValues.length
          ).toFixed(1),
        )
      : null;

  return {
    year,
    month,
    monthPrefix,
    monthLabel,
    generatedAt: new Date().toISOString(),
    counts: {
      totalFollowUps: items.length,
      uniquePatients,
      phaseBreakdown,
      avgOtiScore,
      avgWhoqolScore,
    },
    items,
  };
}
