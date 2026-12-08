import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Download,
  Mic,
  MicOff,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  DevelopmentIntervention,
  IndicatorKey,
  Language,
  PageId,
  SchemeDocument,
  SecurityAuditEntry,
  VillagePriorityResult,
  VillageRecord,
} from '../types/graminsight';
import {
  computeDataQualityMonitoring,
  computeDevelopmentImpactAttribution,
  computeImpactTrackingSummary,
  computeProvenanceSummary,
  DEFAULT_INTERVENTIONS,
  getVillageProvenance,
  INDICATOR_KEYS,
  INDICATOR_LABELS,
  profileUploadedDataset,
} from '../engine/analyticsEngine';
import { KANNADA_SAMPLE_QUESTIONS, TRANSLATIONS } from '../i18n/translations';

export interface OfficerProfile {
  name: string;
  role: string;
  jurisdiction: string;
  email: string;
}

interface AdminAndSettingsModuleProps {
  mode: 'login' | 'kannada' | 'datasets' | 'admin';
  officer: OfficerProfile;
  onUpdateOfficer: (o: OfficerProfile) => void;
  language: Language;
  onChangeLanguage: (l: Language) => void;
  villages: VillageRecord[];
  rankings: VillagePriorityResult[];
  schemeDocuments: SchemeDocument[];
  onBulkUploadVillages: (
    records: Partial<VillageRecord>[],
    replaceExisting: boolean
  ) => Promise<void>;
  onAddSingleVillage: (v: Partial<VillageRecord>) => Promise<void>;
  onDeleteVillage: (id: string) => Promise<void>;
  onCleanDataset: (options: {
    removeDuplicates: boolean;
    imputeMissingWithDistrictMedian: boolean;
  }) => Promise<void>;
  onResetDemoData: () => Promise<void>;
  onNavigate: (page: PageId, villageId?: string, sector?: IndicatorKey) => void;
}

const SAMPLE_CSV_TEMPLATE = `village_name,district,taluk,population,households,water,electricity,roads,healthcare,education,sanitation
Honnali Pura,Davanagere,Honnali,2950,590,52,74,61,55,68,58
Humnabad Wadi,Bidar,Humnabad,3310,660,39,65,48,43,60,45
Kollegal Doddi,Chamarajanagar,Kollegal,2420,485,61,71,59,58,69,62`;

export const AdminAndSettingsModule: React.FC<AdminAndSettingsModuleProps> = ({
  mode,
  officer,
  onUpdateOfficer,
  language,
  onChangeLanguage,
  villages,
  rankings,
  schemeDocuments,
  onBulkUploadVillages,
  onAddSingleVillage,
  onDeleteVillage,
  onCleanDataset,
  onResetDemoData,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];

  // Login form state
  const [loginName, setLoginName] = useState(officer.name);
  const [loginRole, setLoginRole] = useState(officer.role);
  const [loginJurisdiction, setLoginJurisdiction] = useState(officer.jurisdiction);
  const [loginEmail, setLoginEmail] = useState(officer.email);
  const [rbacTokenInfo, setRbacTokenInfo] = useState<{
    token: string;
    permissions: string[];
  } | null>(null);

  // Dataset upload & column mapping state
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [rawUploadedRows, setRawUploadedRows] = useState<Record<string, any>[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, string>>({
    name: 'village_name',
    district: 'district',
    taluk: 'taluk',
    population: 'population',
    households: 'households',
    water: 'water',
    electricity: 'electricity',
    roads: 'roads',
    healthcare: 'healthcare',
    education: 'education',
    sanitation: 'sanitation',
  });
  const [replaceOnImport, setReplaceOnImport] = useState(false);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string | null>(null);

  // Automatic Data Analyst Gemini explanation in Datasets tab
  const [autoAnalystNarrative, setAutoAnalystNarrative] = useState<string | null>(null);
  const [autoAnalystLoading, setAutoAnalystLoading] = useState(false);

  // Manual village record form
  const [manualName, setManualName] = useState('');
  const [manualDistrict, setManualDistrict] = useState('Raichur');
  const [manualTaluk, setManualTaluk] = useState('Manvi');
  const [manualPop, setManualPop] = useState(2600);
  const [manualHH, setManualHH] = useState(520);
  const [manualWater, setManualWater] = useState(42);
  const [manualHealth, setManualHealth] = useState(48);
  const [manualRoads, setManualRoads] = useState(51);
  const [manualPower, setManualPower] = useState(68);
  const [manualEdu, setManualEdu] = useState(62);
  const [manualSan, setManualSan] = useState(46);

  // Development Impact Tracking & Security Audit Log state
  const [interventions, setInterventions] = useState<DevelopmentIntervention[]>(
    DEFAULT_INTERVENTIONS
  );
  const [securityAuditLogs, setSecurityAuditLogs] = useState<SecurityAuditEntry[]>([]);
  const [intVillageId, setIntVillageId] = useState(villages[0]?.id || 'kar-v01');
  const [intTitle, setIntTitle] = useState('');
  const [intScheme, setIntScheme] = useState('Jal Jeevan Mission (JJM)');
  const [intSector, setIntSector] = useState<IndicatorKey>('water');
  const [intBeforeScore, setIntBeforeScore] = useState(28);
  const [intAfterScore, setIntAfterScore] = useState(46);
  const [intCostLakhs, setIntCostLakhs] = useState(16.5);
  const [intSource, setIntSource] = useState('RDPR Field Engineering Verification & VWSC Log');

  // Kannada Voice Assistant state on Kannada page
  const [knVoiceTranscript, setKnVoiceTranscript] = useState('');
  const [knListening, setKnListening] = useState(false);

  const provenanceSummary = useMemo(
    () => computeProvenanceSummary(villages),
    [villages]
  );

  const datasetProfile = useMemo(
    () => profileUploadedDataset(villages, uploadedFileName || 'Karnataka Rural Baseline Cohort'),
    [villages, uploadedFileName]
  );

  const impactSummary = useMemo(
    () => computeImpactTrackingSummary(interventions),
    [interventions]
  );

  const dataQualityReport = useMemo(
    () => computeDataQualityMonitoring(villages),
    [villages]
  );

  const attributionSummary = useMemo(
    () => computeDevelopmentImpactAttribution(interventions, villages),
    [interventions, villages]
  );

  const [backupStatusMsg, setBackupStatusMsg] = useState<string | null>(null);

  const handleDownloadDatabaseBackup = async () => {
    try {
      const res = await fetch('/api/admin/backup');
      if (res.ok) {
        const snapshot = await res.json();
        const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `graminsight_db_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setBackupStatusMsg(
          `Downloaded verified database backup (${snapshot.backupId} · SHA-256: ${String(snapshot.sha256Checksum).slice(0, 16)}...).`
        );
        return;
      }
    } catch {
      // Fallback
    }
    const fallbackSnapshot = {
      backupId: `BKP-LOCAL-${Date.now()}`,
      createdAt: new Date().toISOString(),
      recordCounts: {
        villages: villages.length,
        schemeDocuments: schemeDocuments.length,
        interventions: interventions.length,
      },
      data: { villages, schemeDocuments, interventions },
    };
    const blob = new Blob([JSON.stringify(fallbackSnapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `graminsight_db_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatusMsg('Downloaded local database backup snapshot.');
  };

  useEffect(() => {
    if (mode === 'admin') {
      fetch('/api/interventions')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.interventions?.length) {
            setInterventions(data.interventions);
          }
        })
        .catch(() => {});

      fetch('/api/security/audit')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.auditLog) {
            setSecurityAuditLogs(data.auditLog);
          }
        })
        .catch(() => {});
    }
  }, [mode]);

  const issueRbacSession = async (prof: OfficerProfile) => {
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prof),
      });
      if (res.ok) {
        const data = await res.json();
        setRbacTokenInfo({
          token: data.token,
          permissions: data.permissions || ['READ_ANALYTICS'],
        });
      }
    } catch {
      // Fallback silent
    }
  };

  const handleRunDatasetAutoAnalyst = async () => {
    setAutoAnalystLoading(true);
    try {
      const res = await fetch('/api/analytics/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          datasetName: datasetProfile.datasetName,
          rowCount: datasetProfile.rowCount,
          missingCellsPct: datasetProfile.missingCellPct,
          duplicateRowCount: datasetProfile.qualityAudit.duplicateRecords.length,
          keyFindings: datasetProfile.deterministicHighlights,
          topCorrelations: datasetProfile.topCorrelations,
          outliersCount: datasetProfile.outlierCount,
          language,
        }),
      });
      const data = await res.json();
      setAutoAnalystNarrative(
        data.explanation || datasetProfile.deterministicHighlights.join(' ')
      );
    } catch {
      setAutoAnalystNarrative(datasetProfile.deterministicHighlights.join(' '));
    } finally {
      setAutoAnalystLoading(false);
    }
  };

  const handleAddIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intTitle.trim()) return;
    const v = villages.find((x) => x.id === intVillageId) || villages[0];
    try {
      const res = await fetch('/api/interventions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          villageId: v.id,
          villageName: v.name,
          district: v.district,
          projectTitle: intTitle.trim(),
          schemeSource: intScheme.trim(),
          sector: intSector,
          beforeScore: intBeforeScore,
          afterScore: intAfterScore,
          startDate: '2024-04-10',
          completionDate: '2025-11-15',
          measurementDate: new Date().toISOString().slice(0, 10),
          budgetLakhs: intCostLakhs,
          householdsBenefitted: Math.round(v.households * 0.65),
          dataSource: intSource.trim(),
          status: 'Completed & Verified',
          verificationNotes: 'Field-verified before and after score improvement.',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setInterventions(data.interventions || interventions);
        setIntTitle('');
      }
    } catch {
      // Fallback local update
    }
  };

  const handleKannadaVoiceTest = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setKnVoiceTranscript(
        'ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ ಕುಡಿಯುವ ನೀರಿನ ಸಮಸ್ಯೆಗೆ ಯಾವ ಸರ್ಕಾರಿ ಯೋಜನೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ?'
      );
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'kn-IN';
      rec.interimResults = false;
      setKnListening(true);
      rec.onresult = (ev: any) => {
        const tText = ev.results?.[0]?.[0]?.transcript || '';
        if (tText) setKnVoiceTranscript(tText);
        setKnListening(false);
      };
      rec.onerror = () => {
        setKnListening(false);
        setKnVoiceTranscript(
          'ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ ಕುಡಿಯುವ ನೀರಿನ ಸಮಸ್ಯೆಗೆ ಯಾವ ಸರ್ಕಾರಿ ಯೋಜನೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ?'
        );
      };
      rec.onend = () => setKnListening(false);
      rec.start();
    } catch {
      setKnListening(false);
    }
  };

  const handleSpeakKannadaText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'kn-IN';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'graminsight_sample_villages_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCurrentCsv = () => {
    const header =
      'id,village_name,district,taluk,population,households,water,electricity,roads,healthcare,education,sanitation,development_score,priority_rank\n';
    const rows = rankings
      .map(
        (r) =>
          `"${r.village.id}","${r.village.name}","${r.village.district}","${r.village.taluk}",${r.village.population},${r.village.households},${r.village.water ?? ''},${r.village.electricity ?? ''},${r.village.roads ?? ''},${r.village.healthcare ?? ''},${r.village.education ?? ''},${r.village.sanitation ?? ''},${r.developmentScore},${r.rank}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'graminsight_karnataka_villages_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet, { defval: '' });

      if (rows.length === 0) {
        setUploadStatusMsg('Uploaded file contains 0 data rows.');
        return;
      }

      const cols = Object.keys(rows[0]);
      setDetectedColumns(cols);
      setRawUploadedRows(rows);

      // Auto-match column names case-insensitively
      const findMatch = (candidates: string[], fallback: string): string => {
        const found = cols.find((c) =>
          candidates.some((cand) => c.toLowerCase().includes(cand))
        );
        return found || cols[0] || fallback;
      };

      setColumnMap({
        name: findMatch(['village', 'name', 'grama'], 'village_name'),
        district: findMatch(['district', 'zilla'], 'district'),
        taluk: findMatch(['taluk', 'block', 'tehsil'], 'taluk'),
        population: findMatch(['pop'], 'population'),
        households: findMatch(['house', 'hh', 'family'], 'households'),
        water: findMatch(['water', 'jjm'], 'water'),
        electricity: findMatch(['elec', 'power'], 'electricity'),
        roads: findMatch(['road', 'connect'], 'roads'),
        healthcare: findMatch(['health', 'phc', 'medical'], 'healthcare'),
        education: findMatch(['edu', 'school'], 'education'),
        sanitation: findMatch(['sanit', 'toilet', 'waste'], 'sanitation'),
      });

      setUploadStatusMsg(
        `Parsed ${rows.length} rows and ${cols.length} columns from "${file.name}". Review column mapping below and click Import Dataset.`
      );
    } catch (err: any) {
      setUploadStatusMsg(`Error parsing file: ${err?.message || 'Invalid CSV/Excel format'}`);
    }
  };

  const handleLoadBuiltInSampleRows = () => {
    const workbook = XLSX.read(SAMPLE_CSV_TEMPLATE, { type: 'string' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet);
    const cols = Object.keys(rows[0]);
    setUploadedFileName('graminsight_sample_3_villages.csv');
    setDetectedColumns(cols);
    setRawUploadedRows(rows);
    setUploadStatusMsg(
      'Loaded 3 sample Karnataka village rows into preview. Click "Import Mapped Records" to add them to the active platform.'
    );
  };

  const handleConfirmImportMapped = async () => {
    if (rawUploadedRows.length === 0) return;
    const mapped: Partial<VillageRecord>[] = rawUploadedRows.map((row) => ({
      name: String(row[columnMap.name] || 'Uploaded Village'),
      district: String(row[columnMap.district] || 'Karnataka'),
      taluk: String(row[columnMap.taluk] || 'General'),
      population: Number(row[columnMap.population]) || 2000,
      households: Number(row[columnMap.households]) || 400,
      water: row[columnMap.water] === '' ? null : Number(row[columnMap.water]),
      electricity: row[columnMap.electricity] === '' ? null : Number(row[columnMap.electricity]),
      roads: row[columnMap.roads] === '' ? null : Number(row[columnMap.roads]),
      healthcare: row[columnMap.healthcare] === '' ? null : Number(row[columnMap.healthcare]),
      education: row[columnMap.education] === '' ? null : Number(row[columnMap.education]),
      sanitation: row[columnMap.sanitation] === '' ? null : Number(row[columnMap.sanitation]),
    }));

    await onBulkUploadVillages(mapped, replaceOnImport);
    setUploadStatusMsg(
      `Imported ${mapped.length} village records into GramInsight AI. All charts and priority rankings have updated.`
    );
    setRawUploadedRows([]);
  };

  // PAGE 1: OFFICER LOGIN
  if (mode === 'login') {
    const presetProfiles: OfficerProfile[] = [
      {
        name: 'Siddaramaiah K. Gowda',
        role: 'Panchayat Development Officer (PDO)',
        jurisdiction: 'Devadurga Taluk, Raichur District',
        email: 'pdo.devadurga@rdpr.kar.nic.in',
      },
      {
        name: 'Dr. Ananya Deshpande, IAS',
        role: 'Chief Planning Officer (Zilla Panchayat)',
        jurisdiction: 'Kalaburagi & Raichur Division',
        email: 'cpo.kalaburagi@karnataka.gov.in',
      },
      {
        name: 'Raghavendra Kulkarni',
        role: 'Rural Water & Sanitation Analyst',
        jurisdiction: 'GramSwaraj NGO Partner Network',
        email: 'rkulkarni@gramswaraj-ngo.org',
      },
    ];

    return (
      <div className="mx-auto max-w-3xl space-y-6 py-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="border-b border-slate-200 pb-4">
            <span className="text-xs font-bold text-green-800">
              GRAM PANCHAYAT DIGITAL INFRASTRUCTURE PORTAL
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {t.appName} — Officer Sign-In & Role Selection
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {t.tagline} · Select an official role profile or enter your credentials to access village analytics
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const updated = {
                  name: loginName.trim() || officer.name,
                  role: loginRole.trim() || officer.role,
                  jurisdiction: loginJurisdiction.trim() || officer.jurisdiction,
                  email: loginEmail.trim() || officer.email,
                };
                onUpdateOfficer(updated);
                await issueRbacSession(updated);
                onNavigate('dashboard');
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Officer Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Designation / Role *
                </label>
                <input
                  type="text"
                  required
                  value={loginRole}
                  onChange={(e) => setLoginRole(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Gram Panchayat / District Jurisdiction *
                </label>
                <input
                  type="text"
                  required
                  value={loginJurisdiction}
                  onChange={(e) => setLoginJurisdiction(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Official Email ID *
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-green-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-900"
              >
                {t.common.signIn} →
              </button>
            </form>

            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-800">
                One-Click Demo Role Profiles (RBAC Session Enabled):
              </div>
              {presetProfiles.map((prof, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={async () => {
                    setLoginName(prof.name);
                    setLoginRole(prof.role);
                    setLoginJurisdiction(prof.jurisdiction);
                    setLoginEmail(prof.email);
                    onUpdateOfficer(prof);
                    await issueRbacSession(prof);
                    onNavigate('dashboard');
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-left text-xs transition-colors hover:border-green-800 hover:bg-white"
                >
                  <div className="font-bold text-slate-900">{prof.name}</div>
                  <div className="text-green-800 font-medium">{prof.role}</div>
                  <div className="mt-0.5 text-slate-500">{prof.jurisdiction}</div>
                </button>
              ))}
              {rbacTokenInfo && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-2.5 text-[11px] text-green-900">
                  <div className="font-bold">Active RBAC Token Issued</div>
                  <div className="font-mono">{rbacTokenInfo.token}</div>
                  <div>Permissions: {rbacTokenInfo.permissions.join(', ')}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // PAGE 11: KANNADA LANGUAGE SETTINGS & VOICE ASSISTANT
  if (mode === 'kannada') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {t.nav.kannada} (ಕನ್ನಡ ಭಾಷಾ ಬೆಂಬಲ ಮತ್ತು ಧ್ವನಿ ಸಹಾಯಕ)
            </h1>
            <p className="text-xs text-slate-500">
              Switch interface language between English and Kannada (ಕನ್ನಡ), use Kannada Voice Input (STT) & Text-to-Speech (TTS), and test bilingual rural development queries
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                language === 'en'
                  ? 'bg-green-800 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              English (Active: {language === 'en' ? 'Yes' : 'No'})
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('kn')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                language === 'kn'
                  ? 'bg-green-800 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              ಕನ್ನಡ / Kannada (Active: {language === 'kn' ? 'ಹೌದು' : 'ಇಲ್ಲ'})
            </button>
          </div>
        </div>

        {/* Kannada Voice Assistant Quick Sandbox */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-green-800">
                KANNADA VOICE ASSISTANT (STT + TTS + FALLBACK TYPING)
              </span>
              <h2 className="text-base font-bold text-slate-900">
                ಕನ್ನಡ ಧ್ವನಿ ಸಹಾಯಕ — Speak or Type in Kannada / English
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleKannadaVoiceTest}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  knListening
                    ? 'border-red-600 bg-red-50 text-red-700'
                    : 'border-green-800 bg-green-50 text-green-900 hover:bg-green-100'
                }`}
              >
                {knListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {knListening ? 'Listening (kn-IN)...' : 'ಧ್ವನಿ ಇನ್‌ಪುಟ್ (Voice STT kn-IN)'}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSpeakKannadaText(
                    knVoiceTranscript ||
                      'ಗ್ರಾಮಇನ್ಸೈಟ್ ಎಐ ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ ವೇದಿಕೆಗೆ ಸ್ವಾಗತ. ಕುಡಿಯುವ ನೀರು, ಆರೋಗ್ಯ ಮತ್ತು ರಸ್ತೆ ಅಭಿವೃದ್ಧಿಗಾಗಿ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Volume2 className="h-3.5 w-3.5 text-green-800" /> ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ (Kannada TTS)
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="text"
              value={knVoiceTranscript}
              onChange={(e) => setKnVoiceTranscript(e.target.value)}
              placeholder="ಕನ್ನಡದಲ್ಲಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ ಬಳಸಿ..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
            <button
              type="button"
              onClick={() => {
                onChangeLanguage('kn');
                onNavigate('assistant');
              }}
              className="rounded-lg bg-green-800 px-4 py-2 text-xs font-semibold text-white hover:bg-green-900"
            >
              AI ಸಹಾಯಕದಲ್ಲಿ ತೆರೆಯಿರಿ (Open in AI Assistant) →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              ಕನ್ನಡದಲ್ಲಿ AI ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ (Kannada AI Queries)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Click any Kannada query below to hear TTS pronunciation or open the AI Assistant
            </p>
            <div className="mt-4 space-y-3">
              {KANNADA_SAMPLE_QUESTIONS.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs"
                >
                  <div className="font-bold text-slate-900 text-sm">{item.kn}</div>
                  <div className="mt-1 text-slate-600">{item.en}</div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleSpeakKannadaText(item.kn)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-green-800"
                    >
                      <Volume2 className="h-3 w-3" /> ಧ್ವನಿ ಕೇಳಿ (TTS)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeLanguage('kn');
                        onNavigate('assistant');
                      }}
                      className="font-semibold text-green-800 hover:underline"
                    >
                      ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರ ಪಡೆಯಿರಿ (Ask in Kannada) →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              Bilingual Rural Development Terminology Dictionary (English ↔ ಕನ್ನಡ)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Standardized RDPR Karnataka & Gram Panchayat terminology used across the platform
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2 px-3 font-semibold">English Indicator / Term</th>
                    <th className="py-2 px-3 font-semibold">ಕನ್ನಡ ಅನುವಾದ (Kannada Label)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {INDICATOR_KEYS.map((k) => (
                    <tr key={k}>
                      <td className="py-2.5 px-3 font-medium text-slate-800">
                        {TRANSLATIONS.en.indicators[k]}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-green-900">
                        {TRANSLATIONS.kn.indicators[k]}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-800">
                      Composite Development Score
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-green-900">
                      ಸಮಗ್ರ ಗ್ರಾಮ ಅಭಿವೃದ್ಧಿ ಅಂಕ
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-800">
                      Gram Panchayat Development Plan (GPDP)
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-green-900">
                      ಗ್ರಾಮ ಪಂಚಾಯತ್ ಅಭಿವೃದ್ಧಿ ಯೋಜನೆ (GPDP)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // PAGE 12: DATASET MANAGEMENT & DATA TRUST / PROVENANCE CENTRE
  if (mode === 'datasets') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t.nav.datasets}</h1>
            <p className="text-xs text-slate-500">
              Data Trust & Provenance Centre, Automatic Data Analyst profiler, CSV/Excel upload, column mapper, and data cleaning
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" /> Download Sample CSV Template
            </button>
            <button
              type="button"
              onClick={handleExportCurrentCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-900"
            >
              <Download className="h-3.5 w-3.5" /> {t.common.exportCsv}
            </button>
          </div>
        </div>

        {/* 1. DATA TRUST AND PROVENANCE CENTRE */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-green-800">
                DATA TRUST & PROVENANCE CENTRE · EPISTEMIC AUDIT
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Record Lineage, Value Origin Breakdown (Measured / Estimated / Simulated / User-Entered) & Source Coverage
              </h2>
            </div>
            <span className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
              Illustrative Demo Records Explicit Tagging Active
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Source Coverage</div>
              <div className="mt-1 font-mono text-lg font-bold text-green-900">
                {provenanceSummary.sourceCoveragePct}%
              </div>
              <div className="text-[11px] text-slate-500">
                {provenanceSummary.totalVillages} villages tracked
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Missing Data Rate</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-800">
                {provenanceSummary.missingDataPct}%
              </div>
              <div className="text-[11px] text-slate-500">
                {provenanceSummary.missingDataCells} of {provenanceSummary.totalDataCells} cells NULL
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Measured Cells</div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                {provenanceSummary.byOriginCounts.Measured}
              </div>
              <div className="text-[11px] text-slate-500">Field-recorded values</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Estimated Cells</div>
              <div className="mt-1 font-mono text-lg font-bold text-sky-900">
                {provenanceSummary.byOriginCounts.Estimated}
              </div>
              <div className="text-[11px] text-slate-500">Median-imputed / proxy</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Simulated Cells</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-900">
                {provenanceSummary.byOriginCounts.Simulated}
              </div>
              <div className="text-[11px] text-slate-500">Illustrative baseline</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">User-Entered Cells</div>
              <div className="mt-1 font-mono text-lg font-bold text-indigo-900">
                {provenanceSummary.byOriginCounts['User-Entered']}
              </div>
              <div className="text-[11px] text-slate-500">Uploaded / manual entry</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <div>
              <strong>Verification Breakdown:</strong>{' '}
              Verified Field Survey ({provenanceSummary.byVerificationCounts['Verified Field Survey']}) ·{' '}
              Departmental Provisional ({provenanceSummary.byVerificationCounts['Departmental Provisional']}) ·{' '}
              Unverified Upload ({provenanceSummary.byVerificationCounts['Unverified Upload']})
            </div>
            <button
              type="button"
              onClick={handleRunDatasetAutoAnalyst}
              disabled={autoAnalystLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-900 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {autoAnalystLoading
                ? 'Profiling Dataset...'
                : 'Auto-Profile Active Dataset with Gemini'}
            </button>
          </div>

          {autoAnalystNarrative && (
            <div className="rounded-lg border border-green-200 bg-green-50/70 p-3.5 text-xs leading-relaxed text-slate-800">
              <div className="font-bold text-green-900">
                Automatic Data Analyst Summary ({datasetProfile.datasetName}):
              </div>
              <p className="mt-1">{autoAnalystNarrative}</p>
            </div>
          )}

          <div className="text-[11px] text-slate-500">
            <strong>Epistemic Disclaimer:</strong> {provenanceSummary.epistemicWarning}
          </div>
        </div>

        {/* DATA QUALITY AND CONTINUOUS MONITORING CONSOLE */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-green-800">
                CONTINUOUS DATA QUALITY & RELIABILITY MONITORING
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Source Reliability Index, Freshness Distribution, Missing-Value Audit & Inconsistent Record Flags
              </h2>
            </div>
            <span className="rounded border border-green-300 bg-green-50 px-2.5 py-1 font-mono text-xs font-bold text-green-900">
              Reliability Score: {dataQualityReport.overallSourceReliabilityPct}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="text-slate-500">Source Reliability Index</div>
              <div className="mt-1 font-mono text-lg font-bold text-green-900">
                {dataQualityReport.overallSourceReliabilityPct}%
              </div>
              <div className="text-[11px] text-slate-500">Weighted by verification tier</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="text-slate-500">Data Freshness Score</div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                {dataQualityReport.overallFreshnessScorePct}%
              </div>
              <div className="text-[11px] text-slate-500">
                Fresh (&lt;60d): {dataQualityReport.freshnessBreakdown.currentUnder60Days} · Aging (60–180d):{' '}
                {dataQualityReport.freshnessBreakdown.aging60To180Days}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="text-slate-500">Stale Records (&gt;180 Days)</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-800">
                {dataQualityReport.freshnessBreakdown.staleOver180Days}
              </div>
              <div className="text-[11px] text-slate-500">Flagged for re-survey</div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs">
              <div className="text-amber-900 font-semibold">Inconsistent Record Flags</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-900">
                {dataQualityReport.inconsistentRecords.length}
              </div>
              <div className="text-[11px] text-amber-800">
                Automated cross-indicator rule checks
              </div>
            </div>
          </div>

          {/* Sector Missingness & Reliability Table + Inconsistent Flags */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="overflow-x-auto lg:col-span-5">
              <div className="mb-2 text-xs font-bold text-slate-800">
                Sector-Wise Missing Value & Reliability Breakdown
              </div>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2 px-2.5 font-semibold">Sector</th>
                    <th className="py-2 px-2.5 text-right font-semibold">Missing %</th>
                    <th className="py-2 px-2.5 text-right font-semibold">Reliability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {dataQualityReport.sectorMissingness.map((sm) => (
                    <tr key={sm.sector}>
                      <td className="py-1.5 px-2.5 font-sans font-medium text-slate-900">
                        {sm.label}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-amber-800">
                        {sm.missingPct}% ({sm.missingCount})
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-bold text-green-900">
                        {sm.sourceReliabilityPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto lg:col-span-7">
              <div className="mb-2 text-xs font-bold text-slate-800">
                Automated Inconsistent Record Flags ({dataQualityReport.inconsistentRecords.length})
              </div>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2 px-2.5 font-semibold">Village</th>
                    <th className="py-2 px-2.5 font-semibold">Rule / Severity</th>
                    <th className="py-2 px-2.5 font-semibold">Discrepancy & Suggested Fix</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {dataQualityReport.inconsistentRecords.map((inc, idx) => (
                    <tr key={`${inc.villageId}-${idx}`} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5 font-semibold text-slate-900">
                        {inc.villageName} ({inc.district})
                      </td>
                      <td className="py-2 px-2.5">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            inc.severity === 'High'
                              ? 'border-red-300 bg-red-50 text-red-900'
                              : 'border-amber-300 bg-amber-50 text-amber-900'
                          }`}
                        >
                          {inc.severity} · {inc.ruleCode}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-[11px] text-slate-700">
                        <div>{inc.explanation}</div>
                        <div className="mt-0.5 font-semibold text-green-900">
                          Fix: {inc.recommendedFix}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Step 1: Upload CSV / Excel or Load Built-in Sample Preview */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                1. Upload Village Infrastructure Dataset (CSV / Excel .xlsx / .xls)
              </h2>
              <p className="text-xs text-slate-500">
                Supports custom column headers with interactive indicator mapping, automatic data profiling, and provenance tagging
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadBuiltInSampleRows}
              className="rounded-lg border border-green-800 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50"
            >
              Load Sample 3-Village CSV into Preview
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700 hover:border-green-800 hover:bg-white">
              <Upload className="h-4 w-4 text-green-800" />
              <span>Choose CSV or Excel File (.csv, .xlsx)</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={replaceOnImport}
                onChange={(e) => setReplaceOnImport(e.target.checked)}
                className="rounded border-slate-300 accent-green-800"
              />
              Replace existing dataset on import (uncheck to append records)
            </label>
          </div>

          {uploadStatusMsg && (
            <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-xs font-medium text-green-900">
              {uploadStatusMsg}
            </div>
          )}

          {/* Column Mapper & Record Preview when a file or sample is staged */}
          {rawUploadedRows.length > 0 && (
            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Column Mapping & Schema Validation ({uploadedFileName})
                </h3>
                <button
                  type="button"
                  onClick={handleConfirmImportMapped}
                  className="rounded-lg bg-green-800 px-4 py-2 text-xs font-semibold text-white hover:bg-green-900"
                >
                  Import Mapped Records ({rawUploadedRows.length} Villages) →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {Object.keys(columnMap).map((appField) => (
                  <div key={appField} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                    <label className="block font-semibold text-slate-700 capitalize">
                      {appField}
                    </label>
                    <select
                      aria-label={`Map column for ${appField}`}
                      value={columnMap[appField]}
                      onChange={(e) =>
                        setColumnMap({
                          ...columnMap,
                          [appField]: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-[11px]"
                    >
                      {detectedColumns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold text-slate-800">
                  Staged Records Preview (First 5 Rows — Auto-Tagged as User-Entered Provenance):
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        {detectedColumns.map((col) => (
                          <th key={col} className="py-2 px-2.5 font-mono font-semibold text-slate-700">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      {rawUploadedRows.slice(0, 5).map((r, i) => (
                        <tr key={i}>
                          {detectedColumns.map((col) => (
                            <td key={col} className="py-1.5 px-2.5 text-slate-700">
                              {String(r[col] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Add Single Village Record Manually */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-slate-900">
            2. Add New Village Record Manually
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!manualName.trim()) return;
              await onAddSingleVillage({
                name: manualName.trim(),
                district: manualDistrict.trim(),
                taluk: manualTaluk.trim(),
                population: manualPop,
                households: manualHH,
                water: manualWater,
                healthcare: manualHealth,
                roads: manualRoads,
                electricity: manualPower,
                education: manualEdu,
                sanitation: manualSan,
              });
              setManualName('');
              setUploadStatusMsg(`Added village "${manualName}" to active dataset.`);
            }}
            className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 text-xs"
          >
            <div>
              <label className="block font-semibold text-slate-700">Village Name *</label>
              <input
                type="text"
                required
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="e.g., Sirwar Grama"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">District *</label>
              <input
                type="text"
                required
                value={manualDistrict}
                onChange={(e) => setManualDistrict(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Taluk *</label>
              <input
                type="text"
                required
                value={manualTaluk}
                onChange={(e) => setManualTaluk(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Population</label>
              <input
                type="number"
                value={manualPop}
                onChange={(e) => setManualPop(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Households</label>
              <input
                type="number"
                value={manualHH}
                onChange={(e) => setManualHH(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Water (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={manualWater}
                onChange={(e) => setManualWater(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Healthcare (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={manualHealth}
                onChange={(e) => setManualHealth(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Roads (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={manualRoads}
                onChange={(e) => setManualRoads(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Electricity (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={manualPower}
                onChange={(e) => setManualPower(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Education (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={manualEdu}
                onChange={(e) => setManualEdu(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Sanitation (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={manualSan}
                onChange={(e) => setManualSan(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-lg bg-green-800 px-3 py-1.5 font-semibold text-white hover:bg-green-900"
              >
                + Add Village
              </button>
            </div>
          </form>
        </div>

        {/* Step 3: Manage Active Village Records & Provenance Lineage Table */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              3. Active Village Records & Provenance Lineage ({villages.length} Total)
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onCleanDataset({
                    removeDuplicates: true,
                    imputeMissingWithDistrictMedian: true,
                  })
                }
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Clean & Impute Dataset
              </button>
              <button
                type="button"
                onClick={onResetDemoData}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Restore Baseline 30 Karnataka Villages
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Village Name</th>
                  <th className="py-2 px-2.5 font-semibold">District / Taluk</th>
                  <th className="py-2 px-2.5 font-semibold">Provenance Source & Origin</th>
                  <th className="py-2 px-2.5 font-semibold">Verification & Dates</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Water</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Health</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Roads</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Sanitation</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {villages.map((v) => {
                  const prov = getVillageProvenance(v);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5 font-sans font-semibold text-slate-900">
                        {v.name}
                      </td>
                      <td className="py-2 px-2.5 font-sans text-slate-600">
                        {v.district} · {v.taluk}
                      </td>
                      <td className="py-2 px-2.5 font-sans text-[11px] text-slate-700">
                        <div className="font-semibold text-slate-900">{prov.valueOrigin}</div>
                        <div className="text-slate-500">{prov.source}</div>
                      </td>
                      <td className="py-2 px-2.5 font-sans text-[11px] text-slate-600">
                        <div className="font-semibold text-green-900">{prov.verificationStatus}</div>
                        <div>Collected: {prov.collectionDate} · Updated: {v.lastUpdated}</div>
                      </td>
                      <td className="py-2 px-2.5 text-right">{v.water ?? 'NULL'}</td>
                      <td className="py-2 px-2.5 text-right">{v.healthcare ?? 'NULL'}</td>
                      <td className="py-2 px-2.5 text-right">{v.roads ?? 'NULL'}</td>
                      <td className="py-2 px-2.5 text-right">
                        {v.sanitation ?? <span className="text-amber-700">NULL</span>}
                      </td>
                      <td className="py-2 px-2.5 text-right font-sans">
                        <button
                          type="button"
                          aria-label={`Delete ${v.name}`}
                          onClick={() => onDeleteVillage(v.id)}
                          className="text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const topEffectiveSectorKey: IndicatorKey =
    impactSummary.sectorEffectiveness.slice().sort((a, b) => b.avgGainPts - a.avgGainPts)[0]
      ?.sector || 'water';

  // PAGE 13: ADMIN SETTINGS, DEVELOPMENT IMPACT TRACKING & SECURITY AUDIT
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.nav.admin}</h1>
          <p className="text-xs text-slate-500">
            Development Impact Tracking (before-and-after interventions), Data Provenance rules, RBAC Security Audit Log, and system maintenance
          </p>
        </div>
      </div>

      {/* DEVELOPMENT IMPACT TRACKING MODULE */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-green-800">
              DEVELOPMENT IMPACT TRACKING & PROJECT EFFECTIVENESS REPORTS
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Before-and-After Infrastructure Indicator Improvements & Completed Interventions
            </h2>
          </div>
          <span className="rounded bg-green-100 px-2.5 py-1 font-mono text-xs font-bold text-green-900">
            {impactSummary.completedCount} Verified Interventions Tracked
          </span>
        </div>

        {/* Impact KPI Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Avg Indicator Improvement</div>
            <div className="mt-1 font-mono text-lg font-bold text-green-900">
              +{impactSummary.avgIndicatorImprovementPts} pts
            </div>
            <div className="text-[11px] text-slate-500">Measured before vs. after</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Total Capital Deployed</div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900">
              ₹{impactSummary.totalInvestmentLakhs} L
            </div>
            <div className="text-[11px] text-slate-500">Across completed works</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Households Reached</div>
            <div className="mt-1 font-mono text-lg font-bold text-sky-900">
              {impactSummary.totalHouseholdsReached.toLocaleString()} HH
            </div>
            <div className="text-[11px] text-slate-500">
              ₹{impactSummary.costPerHouseholdInr.toLocaleString()} / HH
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Highest-Gain Sector</div>
            <div className="mt-1 text-base font-bold text-slate-900 capitalize">
              {INDICATOR_LABELS[topEffectiveSectorKey]}
            </div>
            <div className="text-[11px] text-slate-500">Top marginal impact</div>
          </div>
        </div>

        {/* Interventions Before-and-After Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2 px-2.5 font-semibold">Village & District</th>
                <th className="py-2 px-2.5 font-semibold">Completed Intervention & Scheme</th>
                <th className="py-2 px-2.5 font-semibold">Sector</th>
                <th className="py-2 px-2.5 text-right font-semibold">Before → After (Delta)</th>
                <th className="py-2 px-2.5 text-right font-semibold">Cost / HH Reached</th>
                <th className="py-2 px-2.5 font-semibold">Measurement Dates & Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {interventions.map((intItem) => {
                const delta = intItem.afterScore - intItem.beforeScore;
                return (
                  <tr key={intItem.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-2.5">
                      <div className="font-bold text-slate-900">{intItem.villageName}</div>
                      <div className="text-[11px] text-slate-500">{intItem.district} District</div>
                    </td>
                    <td className="py-2.5 px-2.5">
                      <div className="font-semibold text-slate-900">{intItem.projectTitle}</div>
                      <div className="text-[11px] text-green-800">{intItem.schemeSource}</div>
                    </td>
                    <td className="py-2.5 px-2.5 capitalize font-medium text-slate-700">
                      {intItem.sector}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono">
                      <span className="text-slate-600">{intItem.beforeScore}</span> →{' '}
                      <strong className="text-slate-900">{intItem.afterScore}</strong>{' '}
                      <span className="rounded bg-green-100 px-1.5 py-0.5 font-bold text-green-900">
                        +{delta}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono">
                      <div>₹{intItem.budgetLakhs} L</div>
                      <div className="text-[11px] text-slate-500">
                        {intItem.householdsBenefitted} HH
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 text-[11px] text-slate-600">
                      <div className="font-mono">
                        {intItem.startDate} → {intItem.measurementDate}
                      </div>
                      <div>
                        {intItem.dataSource} ({intItem.status})
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Form to Record New Before-and-After Completed Intervention */}
        <form
          onSubmit={handleAddIntervention}
          className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3 lg:grid-cols-7 text-xs"
        >
          <div>
            <label className="block font-semibold text-slate-700">Village</label>
            <select
              value={intVillageId}
              onChange={(e) => setIntVillageId(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5"
            >
              {villages.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700">Intervention Title *</label>
            <input
              type="text"
              required
              value={intTitle}
              onChange={(e) => setIntTitle(e.target.value)}
              placeholder="e.g., Solar OHT & FHTC Feeder"
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700">Sector</label>
            <select
              value={intSector}
              onChange={(e) => setIntSector(e.target.value as IndicatorKey)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5"
            >
              {INDICATOR_KEYS.map((k) => (
                <option key={k} value={k}>
                  {INDICATOR_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700">Before Score</label>
            <input
              type="number"
              min={0}
              max={100}
              value={intBeforeScore}
              onChange={(e) => setIntBeforeScore(Number(e.target.value))}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700">After Score</label>
            <input
              type="number"
              min={0}
              max={100}
              value={intAfterScore}
              onChange={(e) => setIntAfterScore(Number(e.target.value))}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700">Cost (₹ Lakhs)</label>
            <input
              type="number"
              step={0.5}
              value={intCostLakhs}
              onChange={(e) => setIntCostLakhs(Number(e.target.value))}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded bg-green-800 px-3 py-1.5 font-semibold text-white hover:bg-green-900"
            >
              + Log Project Impact
            </button>
          </div>
        </form>
      </div>

      {/* DEVELOPMENT IMPACT ATTRIBUTION (DIFFERENCE-IN-DIFFERENCES VS MATCHED COMPARISON VILLAGES) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-green-800">
              DEVELOPMENT IMPACT ATTRIBUTION · DIFFERENCE-IN-DIFFERENCES (DiD)
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Observed Before-vs-After Gains vs. Matched Comparison Village Counterfactual Trends
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-800">
              Observed Mean: +{attributionSummary.meanObservedGainPts} pts
            </span>
            <span className="rounded border border-green-300 bg-green-50 px-2.5 py-1 font-bold text-green-900">
              Net DiD Estimate: +{attributionSummary.meanNetDiDEstimatePts} pts
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2 px-2.5 font-semibold">Treated Village & Project</th>
                <th className="py-2 px-2.5 font-semibold">Sector</th>
                <th className="py-2 px-2.5 text-right font-semibold">Observed Gain (Before → After)</th>
                <th className="py-2 px-2.5 font-semibold">Matched Comparison Village</th>
                <th className="py-2 px-2.5 text-right font-semibold">Comparison Counterfactual</th>
                <th className="py-2 px-2.5 text-right font-semibold">Net DiD Estimate</th>
                <th className="py-2 px-2.5 font-semibold">Attribution Method & Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {attributionSummary.records.map((rec) => (
                <tr key={rec.intervention.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-2.5">
                    <div className="font-bold text-slate-900">
                      {rec.intervention.villageName} ({rec.intervention.district})
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {rec.intervention.projectTitle} · {rec.intervention.schemeSource}
                    </div>
                  </td>
                  <td className="py-2.5 px-2.5 capitalize font-medium text-slate-800">
                    {INDICATOR_LABELS[rec.intervention.sector]}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono">
                    {rec.intervention.beforeScore} → <strong>{rec.intervention.afterScore}</strong> (+{rec.observedImprovementPts})
                  </td>
                  <td className="py-2.5 px-2.5 font-medium text-slate-800">
                    {rec.comparisonVillageName} ({rec.comparisonDistrict})
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono text-slate-600">
                    {rec.comparisonBeforeScore} → {rec.comparisonAfterScore} (+
                    {rec.comparisonCounterfactualTrendPts})
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono font-bold text-green-900">
                    +{rec.netDifferenceInDifferencesPts} pts
                  </td>
                  <td className="py-2.5 px-2.5 text-[11px] text-slate-600">
                    <div className="font-semibold text-green-900">
                      {rec.attributionClassification}
                    </div>
                    <div>{rec.attributionExplanation}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
          <strong>Causal Inference & Attribution Guardrail: </strong>
          {attributionSummary.causalMethodologyDisclaimer}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Production Readiness, Database Backups & Deployment Architecture
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            Generate cryptographic SHA-256 JSON database snapshots of all Gram Panchayat records, RAG scheme chunks, recommendation feedback decisions, and audit trails for disaster recovery or PostgreSQL migration.
          </p>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
            <div className="font-bold text-slate-900">
              Deployment & Backup Runbook Summary:
            </div>
            <div>
              • <strong>Build & Start:</strong>{' '}
              <span className="font-mono">npm run build &amp;&amp; npm start</span> (Express + Vite SPA bundle on port 3000)
            </div>
            <div>
              • <strong>Automated Verification Suite:</strong>{' '}
              <span className="font-mono">npx tsx --test src/engine/engine.test.ts</span>
            </div>
            <div>
              • <strong>Backup Endpoint:</strong>{' '}
              <span className="font-mono">GET /api/admin/backup</span> (SHA-256 verified snapshot) &amp;{' '}
              <span className="font-mono">POST /api/admin/backup/restore</span> (RBAC-protected)
            </div>
            <div>
              • <strong>Environment Variables:</strong>{' '}
              <span className="font-mono">GEMINI_API_KEY</span> (server-only proxy),{' '}
              <span className="font-mono">DATABASE_URL</span> (optional PostgreSQL adapter)
            </div>
          </div>

          {backupStatusMsg && (
            <div className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-xs font-medium text-green-900">
              {backupStatusMsg}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadDatabaseBackup}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-green-900"
            >
              <Download className="h-3.5 w-3.5" /> Download Verified Database Backup (.JSON with SHA-256)
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Security, Production Readiness & RBAC Audit Log
          </h2>
          <div className="text-xs text-slate-600 space-y-1">
            <div>
              Active Officer: <strong className="text-slate-900">{officer.name}</strong> ({officer.role})
            </div>
            <div>
              Jurisdiction: <strong className="text-slate-900">{officer.jurisdiction}</strong>
            </div>
            <div>
              API Key Isolation: <strong className="text-green-800">Server-Side Proxy Enforced (/api/*) — Zero Client Secrets</strong>
            </div>
            <div>
              Upload Validation: <strong className="text-green-800">Strict Schema Bounds [0,100] & HTML Tag Stripping Active</strong>
            </div>
          </div>

          {securityAuditLogs.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px]">
              <div className="mb-1 font-bold text-slate-800">
                Recent Security & Mutating API Audit Events ({securityAuditLogs.length}):
              </div>
              {securityAuditLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="border-b border-slate-200 py-1 last:border-0">
                  <span className="font-mono font-semibold text-green-900">[{log.action}]</span>{' '}
                  <span className="text-slate-700">{log.details}</span>{' '}
                  <span className="text-slate-400">({log.actorRole})</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={handleExportCurrentCsv}
              className="rounded-lg bg-green-800 px-4 py-2 text-xs font-semibold text-white hover:bg-green-900"
            >
              Export Full Analytical Report (CSV)
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Reset Dataset to Baseline 30 Karnataka Villages
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
