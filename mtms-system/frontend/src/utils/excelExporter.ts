import * as XLSX from 'xlsx';
import type {
  FacilitySettings,
  MoWorkloadReport,
  PppWorkloadReport,
} from '../types';
import { formatTimestampMY } from './dateFormatters';

export function exportPppWorkloadExcel(
  report: PppWorkloadReport,
  facility: FacilitySettings,
): void {
  const wb = XLSX.utils.book_new();
  const generatedTimestamp = formatTimestampMY(report.generatedAt);

  // Sheet 1: Ringkasan Beban Kerja PPP
  const summaryRows = [
    ['KEMENTERIAN KESIHATAN MALAYSIA'],
    ['RETEN BEBAN KERJA PENOLONG PEGAWAI PERUBATAN (PPP) — SARINGAN KLINIKAL'],
    ['Fasiliti', `${facility.facilityName} (${facility.facilityCode})`],
    ['PKD / JKN', `${facility.pkdName || '—'} / ${facility.jknName || '—'}`],
    ['Tempoh Reten', report.monthLabel],
    ['Cap Masa Jana Fail', generatedTimestamp],
    [''],
    ['KATEGORI UJIAN / SARINGAN DILAKSANAKAN', 'JUMLAH DILAKSANAKAN'],
    ['Ujian Urin 5-Strip (Lampiran 11)', report.counts.urineTests],
    ['RTK HIV', report.counts.rtkHiv],
    ['RTK Hepatitis B', report.counts.rtkHepB],
    ['RTK Hepatitis C', report.counts.rtkHepC],
    ['RPR (Sifilis)', report.counts.rprTests],
    ['JUMLAH KESELURUHAN BEBAN KERJA PPP', report.counts.totalExecuted],
    ['Bilangan Dapatan Positif', report.counts.positiveFindings],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 46 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Beban PPP');

  // Sheet 2: Line Listing Keseluruhan Saringan PPP (dengan Cap Masa)
  const lineHeader = [
    'Bil',
    'Cap Masa Rekod (ISO)',
    'Cap Masa Rekod (MY)',
    'Tarikh Ujian',
    'ID Methadone',
    'Nama Pesakit',
    'No. Kad Pengenalan',
    'Jenis Ujian / Saringan',
    'Jadual / Konteks',
    'Keputusan',
    'Butiran Terperinci',
    'Dilaksanakan Oleh (PPP / Staf)',
  ];
  const lineRows = report.items.map((item, idx) => [
    idx + 1,
    item.recordedAtTimestamp,
    formatTimestampMY(item.recordedAtTimestamp),
    item.recordDate,
    item.methadoneId,
    item.patientName,
    item.icNumber,
    item.testCategory,
    item.scheduleOrContext,
    item.result,
    item.details,
    item.performedBy,
  ]);
  const wsLines = XLSX.utils.aoa_to_sheet([
    ['LINE LISTING BEBAN KERJA PPP — URIN, RTK HIV, HEP B, HEP C & RPR'],
    [`Fasiliti: ${facility.facilityName} (${facility.facilityCode})`, `Tempoh: ${report.monthLabel}`, `Dijana pada: ${generatedTimestamp}`],
    [],
    lineHeader,
    ...lineRows,
  ]);
  wsLines['!cols'] = [
    { wch: 6 },
    { wch: 25 },
    { wch: 18 },
    { wch: 13 },
    { wch: 16 },
    { wch: 28 },
    { wch: 16 },
    { wch: 20 },
    { wch: 18 },
    { wch: 24 },
    { wch: 46 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, wsLines, 'Line Listing PPP');

  // Sheet 3: Perincian 5-Strip Urin
  const urineHeader = [
    'Bil',
    'Cap Masa Rekod (MY)',
    'Tarikh Ujian',
    'ID Methadone',
    'Jadual',
    'Heroin',
    'THC',
    'Benzo',
    'Meth',
    'Amp',
    'Ringkasan',
    'Staf Bertugas',
    'Catatan',
  ];
  const urineRows = report.urineRecords.map((u, idx) => {
    const matched = report.items.find((i) => i.id === `${u.id}_urine`);
    return [
      idx + 1,
      formatTimestampMY(u.createdAt),
      u.testDate,
      matched?.methadoneId || u.patientId,
      u.scheduleType,
      u.strips.heroin,
      u.strips.thc,
      u.strips.benzo,
      u.strips.meth,
      u.strips.amp,
      u.summary,
      u.staffName,
      u.notes || '—',
    ];
  });
  const wsUrine = XLSX.utils.aoa_to_sheet([
    ['PERINCIAN UJIAN SARINGAN URIN 5-STRIP'],
    [`Tempoh: ${report.monthLabel}`, `Dijana pada: ${generatedTimestamp}`],
    [],
    urineHeader,
    ...urineRows,
  ]);
  wsUrine['!cols'] = [
    { wch: 6 },
    { wch: 18 },
    { wch: 13 },
    { wch: 16 },
    { wch: 15 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 24 },
    { wch: 24 },
    { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, wsUrine, 'Perincian Urin 5-Strip');

  XLSX.writeFile(
    wb,
    `Reten_Beban_Kerja_PPP_${report.year}_${String(report.month).padStart(2, '0')}.xlsx`,
  );
}

export function exportMoWorkloadExcel(
  report: MoWorkloadReport,
  facility: FacilitySettings,
): void {
  const wb = XLSX.utils.book_new();
  const generatedTimestamp = formatTimestampMY(report.generatedAt);

  // Sheet 1: Ringkasan Beban Kerja Pegawai Perubatan
  const summaryRows = [
    ['KEMENTERIAN KESIHATAN MALAYSIA'],
    ['RETEN BEBAN KERJA PEGAWAI PERUBATAN (MO) — RAWATAN SUSULAN BULANAN'],
    ['Fasiliti', `${facility.facilityName} (${facility.facilityCode})`],
    ['PKD / JKN', `${facility.pkdName || '—'} / ${facility.jknName || '—'}`],
    ['Tempoh Reten', report.monthLabel],
    ['Cap Masa Jana Fail', generatedTimestamp],
    [''],
    ['INDIKATOR BEBAN KERJA PEGAWAI PERUBATAN', 'NILAI'],
    ['Jumlah Sesi Rawatan Susulan Bulan Ini', report.counts.totalFollowUps],
    ['Bilangan Pesakit Unik Disusul', report.counts.uniquePatients],
    ['Susulan Fasa Induksi', report.counts.phaseBreakdown.Induksi],
    ['Susulan Fasa Pentitratan', report.counts.phaseBreakdown.Pentitratan],
    ['Susulan Fasa Pengekalan', report.counts.phaseBreakdown.Pengekalan],
    ['Purata Skor OTI', report.counts.avgOtiScore ?? '—'],
    ['Purata Skor WHOQOL', report.counts.avgWhoqolScore ?? '—'],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 46 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Beban MO');

  // Sheet 2: Line Listing Pesakit Menerima Rawatan Susulan Bulanan
  const header = [
    'Bil',
    'Cap Masa Rekod (ISO)',
    'Cap Masa Rekod (MY)',
    'Tarikh Lawatan Susulan',
    'ID Methadone',
    'Nama Pesakit',
    'No. Kad Pengenalan',
    'Minggu Rawatan',
    'Fasa Semasa',
    'Fasa Cadangan',
    'Dos Semasa (mg)',
    'Skor OTI',
    'Skor WHOQOL',
    'Catatan Klinikal',
    'Susulan Klinik Seterusnya',
    'Ujian Urin Seterusnya',
    'Pegawai Perubatan Bertugas',
  ];
  const rows = report.items.map((item, idx) => [
    idx + 1,
    item.recordedAtTimestamp,
    formatTimestampMY(item.recordedAtTimestamp),
    item.visitDate,
    item.methadoneId,
    item.patientName,
    item.icNumber,
    item.treatmentWeek,
    item.currentPhase,
    item.suggestedPhase,
    item.currentDoseMg,
    item.otiScore ?? '—',
    item.whoqolScore ?? '—',
    item.clinicalNotes || '—',
    item.nextDoctorFollowUpDate,
    item.nextUrineDueDate,
    item.clinicianName,
  ]);

  const wsLine = XLSX.utils.aoa_to_sheet([
    ['LINE LISTING BEBAN KERJA PEGAWAI PERUBATAN — RAWATAN SUSULAN BULANAN'],
    [`Fasiliti: ${facility.facilityName} (${facility.facilityCode})`, `Tempoh: ${report.monthLabel}`, `Dijana pada: ${generatedTimestamp}`],
    [],
    header,
    ...rows,
  ]);
  wsLine['!cols'] = [
    { wch: 6 },
    { wch: 25 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 28 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 44 },
    { wch: 18 },
    { wch: 18 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, wsLine, 'Line Listing Susulan MO');

  XLSX.writeFile(
    wb,
    `Reten_Beban_Kerja_MO_${report.year}_${String(report.month).padStart(2, '0')}.xlsx`,
  );
}
