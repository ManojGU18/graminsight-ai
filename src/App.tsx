import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Bot,
  Calculator,
  Database,
  FlaskConical,
  Globe,
  LayoutDashboard,
  ListOrdered,
  LogIn,
  MapPin,
  Menu,
  Microscope,
  Settings,
  X,
} from 'lucide-react';
import {
  DEMO_VILLAGES,
  INITIAL_SCHEME_CHUNKS,
  INITIAL_SCHEME_DOCUMENTS,
} from './data/demoVillages';
import {
  cleanVillageDataset,
  DEFAULT_WEIGHTS,
  rankVillagesByPriority,
} from './engine/analyticsEngine';
import { chunkSchemeDocumentText } from './engine/ragEngine';
import { TRANSLATIONS } from './i18n/translations';
import {
  IndicatorKey,
  IndicatorWeights,
  Language,
  PageId,
  SchemeChunk,
  SchemeDocument,
  VillageRecord,
} from './types/graminsight';
import { DashboardModule } from './components/DashboardModule';
import { VillageIntelligenceModule } from './components/VillageIntelligenceModule';
import { AnalyticsAndPriorityModule } from './components/AnalyticsAndPriorityModule';
import { RagAndAssistantModule } from './components/RagAndAssistantModule';
import { ResearchLabModule } from './components/ResearchLabModule';
import {
  AdminAndSettingsModule,
  OfficerProfile,
} from './components/AdminAndSettingsModule';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [language, setLanguage] = useState<Language>('en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [villages, setVillages] = useState<VillageRecord[]>(DEMO_VILLAGES);
  const [schemeDocuments, setSchemeDocuments] = useState<SchemeDocument[]>(
    INITIAL_SCHEME_DOCUMENTS
  );
  const [schemeChunks, setSchemeChunks] = useState<SchemeChunk[]>(INITIAL_SCHEME_CHUNKS);
  const [weights, setWeights] = useState<IndicatorWeights>(DEFAULT_WEIGHTS);

  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [selectedTaluk, setSelectedTaluk] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedVillageId, setSelectedVillageId] = useState<string>(DEMO_VILLAGES[0].id);
  const [selectedSector, setSelectedSector] = useState<IndicatorKey>('water');

  const [officer, setOfficer] = useState<OfficerProfile>({
    name: 'Siddaramaiah K. Gowda',
    role: 'Panchayat Development Officer (PDO)',
    jurisdiction: 'Devadurga Taluk, Raichur District',
    email: 'pdo.devadurga@rdpr.kar.nic.in',
  });

  // Load initial state from backend API
  useEffect(() => {
    fetch('/api/bootstrap')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.villages) && data.villages.length > 0) {
          setVillages(data.villages);
          setSchemeDocuments(data.schemeDocuments || INITIAL_SCHEME_DOCUMENTS);
          setSchemeChunks(data.schemeChunks || INITIAL_SCHEME_CHUNKS);
          setWeights(data.weights || DEFAULT_WEIGHTS);
        }
      })
      .catch(() => {
        // Keep rich local DEMO_VILLAGES state if offline
      });
  }, []);

  const rankings = useMemo(
    () => rankVillagesByPriority(villages, weights),
    [villages, weights]
  );

  const t = TRANSLATIONS[language];

  const handleNavigate = (
    page: PageId,
    villageId?: string,
    sector?: IndicatorKey
  ) => {
    if (villageId) setSelectedVillageId(villageId);
    if (sector) setSelectedSector(sector);
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const handleUpdateWeights = async (newWeights: IndicatorWeights) => {
    setWeights(newWeights);
    try {
      await fetch('/api/weights', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWeights),
      });
    } catch {
      // state already updated locally
    }
  };

  const handleCleanDataset = async (options: {
    removeDuplicates: boolean;
    imputeMissingWithDistrictMedian: boolean;
  }) => {
    const localResult = cleanVillageDataset(villages, options);
    setVillages(localResult.cleaned);
    try {
      const res = await fetch('/api/villages/clean', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.villages)) setVillages(data.villages);
      }
    } catch {
      // local state already cleaned
    }
  };

  const handleBulkUploadVillages = async (
    records: Partial<VillageRecord>[],
    replaceExisting: boolean
  ) => {
    try {
      const res = await fetch('/api/villages/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records, replaceExisting }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.villages)) {
          setVillages(data.villages);
          return;
        }
      }
    } catch {
      // fallback
    }
  };

  const handleAddSingleVillage = async (record: Partial<VillageRecord>) => {
    try {
      const res = await fetch('/api/villages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.villages)) {
          setVillages(data.villages);
          return;
        }
      }
    } catch {
      // fallback
    }
  };

  const handleDeleteVillage = async (id: string) => {
    setVillages((prev) => prev.filter((v) => v.id !== id));
    try {
      await fetch(`/api/villages/${id}`, { method: 'DELETE' });
    } catch {
      // local state updated
    }
  };

  const handleResetDemoData = async () => {
    setVillages(DEMO_VILLAGES);
    setSchemeDocuments(INITIAL_SCHEME_DOCUMENTS);
    setSchemeChunks(INITIAL_SCHEME_CHUNKS);
    setWeights(DEFAULT_WEIGHTS);
    try {
      await fetch('/api/villages/reset-demo', { method: 'POST' });
    } catch {
      // local state reset
    }
  };

  const handleUploadSchemeDoc = async (payload: {
    title: string;
    ministry: string;
    category: IndicatorKey | 'general';
    fileName: string;
    content: string;
  }) => {
    try {
      const res = await fetch('/api/schemes/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setSchemeDocuments(data.schemeDocuments);
        setSchemeChunks(data.schemeChunks);
        return;
      }
    } catch {
      // local fallback
    }

    const docId = `doc-local-${Date.now()}`;
    const chunks = chunkSchemeDocumentText(
      {
        id: docId,
        title: payload.title,
        ministry: payload.ministry,
        category: payload.category,
      },
      payload.content
    );
    const newDoc: SchemeDocument = {
      id: docId,
      title: payload.title,
      ministry: payload.ministry,
      category: payload.category,
      fileName: payload.fileName,
      uploadedAt: new Date().toISOString().slice(0, 10),
      pageCount: Math.max(1, chunks.length * 2),
      chunkCount: chunks.length,
      indexingStatus: 'Indexed (Hybrid Vector)',
      summary: payload.content.slice(0, 200),
      eligibilityHighlights: ['Extracted from uploaded scheme document.'],
      requiredDocuments: ['Gram Sabha resolution and GPDP entry.'],
    };
    setSchemeDocuments((prev) => [newDoc, ...prev]);
    setSchemeChunks((prev) => [...chunks, ...prev]);
  };

  const navGroups: {
    groupLabel: string;
    items: { id: PageId; label: string; icon: React.ReactNode }[];
  }[] = [
    {
      groupLabel: 'Core Rural Intelligence',
      items: [
        { id: 'dashboard', label: t.nav.dashboard, icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'explorer', label: t.nav.explorer, icon: <MapPin className="h-4 w-4" /> },
        { id: 'comparison', label: t.nav.comparison, icon: <ArrowLeftRight className="h-4 w-4" /> },
        { id: 'analytics', label: t.nav.analytics, icon: <BarChart3 className="h-4 w-4" /> },
      ],
    },
    {
      groupLabel: 'AI & Decision Engines',
      items: [
        { id: 'priority', label: t.nav.priority, icon: <ListOrdered className="h-4 w-4" /> },
        { id: 'root-cause', label: t.nav['root-cause'], icon: <Microscope className="h-4 w-4" /> },
        { id: 'schemes', label: t.nav.schemes, icon: <BookOpen className="h-4 w-4" /> },
        { id: 'assistant', label: t.nav.assistant, icon: <Bot className="h-4 w-4" /> },
        { id: 'simulator', label: t.nav.simulator, icon: <Calculator className="h-4 w-4" /> },
        { id: 'research-lab', label: t.nav['research-lab'], icon: <FlaskConical className="h-4 w-4" /> },
      ],
    },
    {
      groupLabel: 'Data & Governance',
      items: [
        { id: 'datasets', label: t.nav.datasets, icon: <Database className="h-4 w-4" /> },
        { id: 'kannada', label: t.nav.kannada, icon: <Globe className="h-4 w-4" /> },
        { id: 'admin', label: t.nav.admin, icon: <Settings className="h-4 w-4" /> },
        { id: 'login', label: t.nav.login, icon: <LogIn className="h-4 w-4" /> },
      ],
    },
  ];

  const districtCount = useMemo(
    () => new Set(villages.map((v) => v.district)).size,
    [villages]
  );

  return (
    <div className="min-h-screen bg-[#f8faf9] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract: 1-line Brand Wordmark — 5 Clean Text Nav Links — 1 Primary Action */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white px-6 py-3.5">
        <a
          href="#dashboard"
          onClick={(e) => {
            e.preventDefault();
            handleNavigate('dashboard');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          GramInsight AI
        </a>

        <nav
          aria-label="Primary Top Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {[
            { id: 'dashboard' as PageId, label: 'Dashboard' },
            { id: 'explorer' as PageId, label: 'Villages' },
            { id: 'analytics' as PageId, label: 'Analytics' },
            { id: 'priority' as PageId, label: 'Priority Engine' },
            { id: 'research-lab' as PageId, label: 'Research Lab' },
          ].map((tab) => {
            const isActive = activePage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNavigate(tab.id)}
                className={`py-0.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'border-green-800 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('assistant')}
            className="rounded-lg bg-green-900 px-4 py-2 text-xs font-semibold text-white hover:bg-green-950 transition-colors whitespace-nowrap shrink-0"
          >
            {t.common.askAi}
          </button>
        </div>
      </header>

      {/* Main Workspace Layout: Sidebar + Content Viewport */}
      <div className="flex min-h-[calc(100vh-57px)]">
        {/* Responsive Sidebar Navigation (All 13 Original Modules + Research & Intelligence Lab) */}
        <aside
          aria-label="Module Navigation Sidebar"
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 block w-64 pt-16 shadow-xl' : 'hidden'
          } w-64 shrink-0 border-r border-slate-200 bg-white lg:block`}
        >
          <div className="flex h-full flex-col justify-between p-4">
            <div className="space-y-5">
              {navGroups.map((group) => (
                <div key={group.groupLabel} className="space-y-1">
                  <div className="px-3 pb-1 text-xs font-semibold text-slate-400">
                    {group.groupLabel}
                  </div>
                  {group.items.map((item) => {
                    const isActive = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-green-900 text-white font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className={isActive ? 'text-emerald-200' : 'text-slate-500'}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-slate-200 pt-4 px-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-green-800">
                  Active Officer
                </span>
                <button
                  type="button"
                  onClick={() => handleNavigate('login')}
                  className="text-xs font-medium text-slate-500 hover:text-green-900"
                >
                  Switch
                </button>
              </div>
              <div className="mt-1 font-semibold text-slate-900 truncate">{officer.name}</div>
              <div className="text-xs text-slate-600 truncate">{officer.role}</div>
              <div className="mt-0.5 text-xs text-slate-500 truncate">
                {officer.jurisdiction}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          {/* Workspace Context & Utility Toolbar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                aria-label="Toggle Navigation Sidebar"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 lg:hidden"
              >
                {mobileMenuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
                <span>Modules</span>
              </button>
              <span className="font-medium text-slate-700">{t.demoBanner}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-slate-500">
                <span>
                  Gram Panchayats:{' '}
                  <strong className="font-mono font-semibold tabular-nums text-slate-900">
                    {villages.length}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Districts:{' '}
                  <strong className="font-mono font-semibold tabular-nums text-slate-900">
                    {districtCount}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  RAG Manuals:{' '}
                  <strong className="font-mono font-semibold tabular-nums text-slate-900">
                    {schemeDocuments.length}
                  </strong>
                </span>
              </div>
              <span aria-hidden="true" className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => handleNavigate('datasets')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Database className="h-3.5 w-3.5 text-green-800" />
                Manage Data
              </button>
              <button
                type="button"
                onClick={() => setLanguage((l) => (l === 'en' ? 'kn' : 'en'))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {language === 'en' ? 'ಕನ್ನಡ / KN' : 'English / EN'}
              </button>
            </div>
          </div>

          {activePage === 'dashboard' && (
            <DashboardModule
              villages={villages}
              rankings={rankings}
              weights={weights}
              language={language}
              selectedDistrict={selectedDistrict}
              selectedTaluk={selectedTaluk}
              searchQuery={searchQuery}
              onChangeDistrict={setSelectedDistrict}
              onChangeTaluk={setSelectedTaluk}
              onChangeSearch={setSearchQuery}
              onNavigate={handleNavigate}
            />
          )}

          {(activePage === 'explorer' || activePage === 'comparison') && (
            <VillageIntelligenceModule
              mode={activePage}
              villages={villages}
              rankings={rankings}
              selectedVillageId={selectedVillageId}
              onSelectVillage={setSelectedVillageId}
              language={language}
              onNavigate={handleNavigate}
            />
          )}

          {(activePage === 'analytics' ||
            activePage === 'priority' ||
            activePage === 'root-cause') && (
            <AnalyticsAndPriorityModule
              mode={activePage}
              villages={villages}
              rankings={rankings}
              weights={weights}
              onUpdateWeights={handleUpdateWeights}
              onCleanDataset={handleCleanDataset}
              selectedVillageId={selectedVillageId}
              selectedSector={selectedSector}
              onSelectVillage={setSelectedVillageId}
              onSelectSector={setSelectedSector}
              language={language}
              onNavigate={handleNavigate}
            />
          )}

          {(activePage === 'schemes' ||
            activePage === 'assistant' ||
            activePage === 'simulator') && (
            <RagAndAssistantModule
              mode={activePage}
              villages={villages}
              rankings={rankings}
              weights={weights}
              schemeDocuments={schemeDocuments}
              schemeChunks={schemeChunks}
              onUploadSchemeDoc={handleUploadSchemeDoc}
              selectedVillageId={selectedVillageId}
              selectedSector={selectedSector}
              onSelectVillage={setSelectedVillageId}
              language={language}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'research-lab' && (
            <ResearchLabModule
              villages={villages}
              weights={weights}
              schemeChunks={schemeChunks}
              language={language}
              officerName={officer.name}
              officerRole={officer.role}
              onNavigate={handleNavigate}
            />
          )}

          {(activePage === 'login' ||
            activePage === 'kannada' ||
            activePage === 'datasets' ||
            activePage === 'admin') && (
            <AdminAndSettingsModule
              mode={activePage}
              officer={officer}
              onUpdateOfficer={setOfficer}
              language={language}
              onChangeLanguage={setLanguage}
              villages={villages}
              rankings={rankings}
              schemeDocuments={schemeDocuments}
              onBulkUploadVillages={handleBulkUploadVillages}
              onAddSingleVillage={handleAddSingleVillage}
              onDeleteVillage={handleDeleteVillage}
              onCleanDataset={handleCleanDataset}
              onResetDemoData={handleResetDemoData}
              onNavigate={handleNavigate}
            />
          )}
        </main>
      </div>
    </div>
  );
}
