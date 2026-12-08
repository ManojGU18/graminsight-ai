import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeftRight,
  Award,
  Building2,
  Download,
  Droplets,
  FileText,
  GraduationCap,
  HeartPulse,
  MapPin,
  Route,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  IndicatorKey,
  Language,
  PageId,
  VillagePriorityResult,
  VillageRecord,
} from '../types/graminsight';
import {
  buildPanchayatDevelopmentReport,
  computeMultiVillageBenchmarking,
  DEFAULT_INTERVENTIONS,
  DEFAULT_WEIGHTS,
  generatePanchayatPdfBytes,
  getVillageProvenance,
  INDICATOR_KEYS,
  INDICATOR_LABELS,
} from '../engine/analyticsEngine';
import { INITIAL_SCHEME_CHUNKS } from '../data/demoVillages';
import { TRANSLATIONS } from '../i18n/translations';

interface VillageIntelligenceModuleProps {
  mode: 'explorer' | 'comparison';
  villages: VillageRecord[];
  rankings: VillagePriorityResult[];
  selectedVillageId: string;
  onSelectVillage: (id: string) => void;
  language: Language;
  onNavigate: (page: PageId, villageId?: string, sector?: IndicatorKey) => void;
}

export const VillageIntelligenceModule: React.FC<VillageIntelligenceModuleProps> = ({
  mode,
  villages,
  rankings,
  selectedVillageId,
  onSelectVillage,
  language,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];

  const [searchText, setSearchText] = useState('');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [talukFilter, setTalukFilter] = useState('ALL');
  const [showGpdpPreview, setShowGpdpPreview] = useState(true);
  const [benchmarkSector, setBenchmarkSector] = useState<IndicatorKey | 'composite'>('composite');
  const [benchmarkDistrict, setBenchmarkDistrict] = useState<string>('ALL');
  const [benchmarkTaluk, setBenchmarkTaluk] = useState<string>('ALL');

  // For Comparison Mode: allow comparing 2 to 4 villages
  const [comparedIds, setComparedIds] = useState<string[]>(() =>
    villages.slice(0, 3).map((v) => v.id)
  );

  const districts = useMemo(
    () => Array.from(new Set(villages.map((v) => v.district))).sort(),
    [villages]
  );

  const taluks = useMemo(() => {
    const base =
      districtFilter === 'ALL'
        ? villages
        : villages.filter((v) => v.district === districtFilter);
    return Array.from(new Set(base.map((v) => v.taluk))).sort();
  }, [villages, districtFilter]);

  const filteredList = useMemo(() => {
    return rankings.filter((r) => {
      const v = r.village;
      if (districtFilter !== 'ALL' && v.district !== districtFilter) return false;
      if (talukFilter !== 'ALL' && v.taluk !== talukFilter) return false;
      if (searchText.trim() !== '') {
        const q = searchText.toLowerCase();
        const match =
          v.name.toLowerCase().includes(q) ||
          v.district.toLowerCase().includes(q) ||
          v.taluk.toLowerCase().includes(q) ||
          (v.nameKn && v.nameKn.includes(searchText));
        if (!match) return false;
      }
      return true;
    });
  }, [rankings, districtFilter, talukFilter, searchText]);

  const activePriorityItem = useMemo(() => {
    return (
      rankings.find((r) => r.village.id === selectedVillageId) ||
      filteredList[0] ||
      rankings[0]
    );
  }, [rankings, selectedVillageId, filteredList]);

  const toggleComparedVillage = (id: string) => {
    setComparedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // Keep at least 2 villages for comparison
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const comparedItems = useMemo(
    () => rankings.filter((r) => comparedIds.includes(r.village.id)),
    [rankings, comparedIds]
  );

  const radarData = useMemo(() => {
    return INDICATOR_KEYS.map((key) => {
      const row: Record<string, string | number> = {
        indicator: t.indicators[key],
      };
      comparedItems.forEach((item) => {
        row[item.village.name.replace(' (Demo)', '')] = item.village[key] ?? 0;
      });
      return row;
    });
  }, [comparedItems, t.indicators]);

  const barComparisonData = useMemo(() => {
    return comparedItems.map((item) => ({
      name: item.village.name.replace(' (Demo)', ''),
      DevScore: item.developmentScore,
      Water: item.village.water ?? 0,
      Healthcare: item.village.healthcare ?? 0,
      Roads: item.village.roads ?? 0,
      Electricity: item.village.electricity ?? 0,
      Education: item.village.education ?? 0,
      Sanitation: item.village.sanitation ?? 0,
    }));
  }, [comparedItems]);

  if (mode === 'comparison') {
    const palette = ['#15803d', '#0284c7', '#d97706', '#9333ea'];
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t.nav.comparison}</h1>
            <p className="text-xs text-slate-500">
              Select 2 to 4 villages below to compare infrastructure indicators, demographics, and priority scores side by side
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Back to Single Village Explorer
          </button>
        </div>

        {/* Village Selector Buttons */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2.5 text-xs font-semibold text-slate-700">
            Click Villages to Include in Comparison ({comparedIds.length} of 4 max selected, minimum 2):
          </div>
          <div className="flex flex-wrap gap-2">
            {rankings.map((r) => {
              const active = comparedIds.includes(r.village.id);
              return (
                <button
                  key={r.village.id}
                  type="button"
                  onClick={() => toggleComparedVillage(r.village.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-green-800 bg-green-800 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {r.village.name.replace(' (Demo)', '')} ({r.village.district}) ·{' '}
                  <span className="font-mono">{r.developmentScore}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Comparison Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-1 text-base font-bold text-slate-900">
              Multi-Indicator Radar Overlay
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Comparing 6 core infrastructure scores across selected villages
            </p>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="indicator" tick={{ fontSize: 11, fill: '#334155' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  {comparedItems.map((item, idx) => {
                    const key = item.village.name.replace(' (Demo)', '');
                    return (
                      <Radar
                        key={item.village.id}
                        name={key}
                        dataKey={key}
                        stroke={palette[idx % palette.length]}
                        fill={palette[idx % palette.length]}
                        fillOpacity={0.2}
                      />
                    );
                  })}
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-1 text-base font-bold text-slate-900">
              Side-by-Side Sector Bar Comparison
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Direct comparison of Composite Score, Water, Healthcare, and Roads
            </p>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barComparisonData} margin={{ top: 10, right: 12, left: -10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#334155' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="DevScore" name="Composite Score" fill="#15803d" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Water" name="Water" fill="#0284c7" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Healthcare" name="Healthcare" fill="#e11d48" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Roads" name="Roads" fill="#d97706" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Full 12-Parameter Side-by-Side Comparison Matrix */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-base font-bold text-slate-900">
            Complete 12-Attribute Village Profile Comparison Matrix
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="py-3 px-4 font-semibold">Profile Parameter</th>
                  {comparedItems.map((item) => (
                    <th key={item.village.id} className="py-3 px-4 font-bold text-slate-900">
                      {item.village.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">1. Village Name (Kannada)</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4 font-medium text-slate-900">
                      {i.village.name} · {i.village.nameKn}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">2. District</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4 text-slate-800">
                      {i.village.district} ({i.village.districtKn})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">3. Taluk</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4 text-slate-800">
                      {i.village.taluk} ({i.village.talukKn})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">4. Population</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4 font-mono tabular-nums text-slate-900">
                      {i.village.population.toLocaleString()}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">5. Number of Households</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4 font-mono tabular-nums text-slate-900">
                      {i.village.households.toLocaleString()}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">6. Drinking Water Availability</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4">
                      <div className="font-mono font-bold text-slate-900">
                        {i.village.water ?? 'Missing Data'}/100
                      </div>
                      <div className="mt-0.5 text-slate-500">{i.village.waterFacilityDesc}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">7. Electricity Availability</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4">
                      <div className="font-mono font-bold text-slate-900">
                        {i.village.electricity ?? 'Missing Data'}/100
                      </div>
                      <div className="mt-0.5 text-slate-500">{i.village.electricityFacilityDesc}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">8. Road Connectivity</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4">
                      <div className="font-mono font-bold text-slate-900">
                        {i.village.roads ?? 'Missing Data'}/100
                      </div>
                      <div className="mt-0.5 text-slate-500">{i.village.roadFacilityDesc}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">9. Healthcare Facilities</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4">
                      <div className="font-mono font-bold text-slate-900">
                        {i.village.healthcare ?? 'Missing Data'}/100
                      </div>
                      <div className="mt-0.5 text-slate-500">{i.village.healthcareFacilityDesc}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">10. Education Facilities</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4">
                      <div className="font-mono font-bold text-slate-900">
                        {i.village.education ?? 'Missing Data'}/100
                      </div>
                      <div className="mt-0.5 text-slate-500">{i.village.educationFacilityDesc}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">11. Sanitation Facilities</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-2.5 px-4">
                      <div className="font-mono font-bold text-slate-900">
                        {i.village.sanitation !== null ? `${i.village.sanitation}/100` : 'Missing Data (Unrecorded)'}
                      </div>
                      <div className="mt-0.5 text-slate-500">{i.village.sanitationFacilityDesc}</div>
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">12. Composite Development Score & Rank</td>
                  {comparedItems.map((i) => (
                    <td key={i.village.id} className="py-3 px-4 font-mono font-bold text-green-900">
                      {i.developmentScore}/100 · Priority Rank #{i.rank} ({i.urgencyTier})
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Multi-Village Benchmarking Engine (District, Taluk & Sectoral Quartile Benchmarking) */}
        {(() => {
          const benchmarkTalukList = Array.from(
            new Set(
              (benchmarkDistrict === 'ALL'
                ? villages
                : villages.filter((v) => v.district === benchmarkDistrict)
              ).map((v) => v.taluk)
            )
          ).sort();

          const benchmarkReport = computeMultiVillageBenchmarking(villages, DEFAULT_WEIGHTS, {
            metric: benchmarkSector,
            districtFilter: benchmarkDistrict,
            talukFilter: benchmarkTaluk,
          });

          return (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Award className="h-4 w-4 text-green-800" />
                    Multi-Village Benchmarking Engine — Cross-District, Taluk & Sector Quartile Analysis
                  </h2>
                  <p className="text-xs text-slate-500">
                    Benchmarks Gram Panchayats by composite or individual sector score, 5-year trajectory (2022–2026), and nearest high-performing peer
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    aria-label="Benchmark Sector Selector"
                    value={benchmarkSector}
                    onChange={(e) =>
                      setBenchmarkSector(e.target.value as IndicatorKey | 'composite')
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900"
                  >
                    <option value="composite">Composite Development Score</option>
                    {INDICATOR_KEYS.map((k) => (
                      <option key={k} value={k}>
                        Sector: {INDICATOR_LABELS[k]}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Benchmark District Filter"
                    value={benchmarkDistrict}
                    onChange={(e) => {
                      setBenchmarkDistrict(e.target.value);
                      setBenchmarkTaluk('ALL');
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="ALL">All Districts</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d} District
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Benchmark Taluk Filter"
                    value={benchmarkTaluk}
                    onChange={(e) => setBenchmarkTaluk(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="ALL">All Taluks</option>
                    {benchmarkTalukList.map((tk) => (
                      <option key={tk} value={tk}>
                        {tk} Taluk
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cohort Summary KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="text-slate-500">Benchmark Metric ({benchmarkReport.metricLabel})</div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                    Mean: {benchmarkReport.cohortMean}/100
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Cohort N = {benchmarkReport.allEntries.length} Panchayats
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="text-slate-500">Cohort Median (P50)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                    {benchmarkReport.cohortMedian}/100
                  </div>
                  <div className="text-[11px] text-slate-500">Non-parametric central tendency</div>
                </div>
                <div className="rounded-lg border border-green-200 bg-green-50/70 p-3 text-xs">
                  <div className="text-green-900 font-semibold">Top-Quartile Leader Threshold (Q3)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-green-900">
                    ≥ {benchmarkReport.topQuartileThreshold}/100
                  </div>
                  <div className="text-[11px] text-green-800">
                    {benchmarkReport.highPerformers.length} High-Performing Leaders
                  </div>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs">
                  <div className="text-red-900 font-semibold">Bottom-Quartile Catch-Up Threshold (Q1)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-red-800">
                    ≤ {benchmarkReport.bottomQuartileThreshold}/100
                  </div>
                  <div className="text-[11px] text-red-800">
                    {benchmarkReport.underPerformers.length} Underperforming Priority Panchayats
                  </div>
                </div>
              </div>

              {/* High-Performing vs Underperforming Highlight Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-green-200 bg-green-50/40 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-green-900">
                    <TrendingUp className="h-3.5 w-3.5" />
                    High-Performing Benchmark Leaders (Top Quartile)
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {benchmarkReport.highPerformers.slice(0, 4).map((p) => (
                      <div
                        key={p.villageId}
                        className="flex items-center justify-between rounded border border-green-200/80 bg-white px-2.5 py-1.5"
                      >
                        <span className="font-semibold text-slate-900">
                          #{p.cohortRank} {p.villageName} ({p.district} · {p.taluk})
                        </span>
                        <span className="font-mono font-bold text-green-900">
                          {p.metricScore}/100 (+{p.fiveYearTrendPts} pts 5yr)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-red-200 bg-red-50/40 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-red-900">
                    <TrendingDown className="h-3.5 w-3.5" />
                    Underperforming Priority Catch-Up Panchayats (Bottom Quartile)
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {benchmarkReport.underPerformers.slice(0, 4).map((p) => (
                      <div
                        key={p.villageId}
                        className="flex items-center justify-between rounded border border-red-200/80 bg-white px-2.5 py-1.5"
                      >
                        <span className="font-semibold text-slate-900">
                          #{p.cohortRank} {p.villageName} ({p.district} · {p.taluk})
                        </span>
                        <span className="font-mono font-bold text-red-700">
                          {p.metricScore}/100 (Peer: {p.nearestHighPerformingPeer})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Full Explainable Benchmarking Table */}
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2.5 px-3 font-semibold">Rank</th>
                      <th className="py-2.5 px-3 font-semibold">Gram Panchayat (District · Taluk)</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Score</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Percentile</th>
                      <th className="py-2.5 px-3 text-right font-semibold">5-Yr Trend</th>
                      <th className="py-2.5 px-3 text-right font-semibold">vs. District Mean</th>
                      <th className="py-2.5 px-3 font-semibold">Tier</th>
                      <th className="py-2.5 px-3 font-semibold">Explainable Comparison & Model Peer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {benchmarkReport.allEntries.map((pe) => (
                      <tr key={pe.villageId} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          #{pe.cohortRank}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{pe.villageName}</div>
                          <div className="text-[11px] text-slate-500">
                            {pe.district} · {pe.taluk}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {pe.metricScore}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                          P{pe.percentileRank}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-green-800">
                          {pe.fiveYearTrendPts >= 0 ? `+${pe.fiveYearTrendPts}` : pe.fiveYearTrendPts} pts
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-semibold ${
                            pe.gapToDistrictMean >= 0 ? 'text-green-800' : 'text-red-700'
                          }`}
                        >
                          {pe.gapToDistrictMean >= 0
                            ? `+${pe.gapToDistrictMean}`
                            : pe.gapToDistrictMean}{' '}
                          pts
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                              pe.performanceTier === 'Top-Quartile Benchmark Leader'
                                ? 'border-green-300 bg-green-50 text-green-900'
                                : pe.performanceTier === 'Bottom-Quartile Priority Catch-Up'
                                  ? 'border-red-300 bg-red-50 text-red-900'
                                  : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            {pe.performanceTier}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{pe.explainableComparison}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // Explorer Mode
  const activeVillage = activePriorityItem.village;
  const gpdpReport = buildPanchayatDevelopmentReport(
    activeVillage.id,
    villages,
    DEFAULT_WEIGHTS,
    INITIAL_SCHEME_CHUNKS
  );

  const handleDownloadPanchayatPdf = () => {
    const pdfBytes = generatePanchayatPdfBytes(gpdpReport);
    const safeBuffer = new Uint8Array(pdfBytes).buffer;
    const blob = new Blob([safeBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GramInsight_GPDP_Report_${activeVillage.name.replace(/\s+/g, '_')}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Search Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.nav.explorer}</h1>
          <p className="text-xs text-slate-500">
            Search, filter by district and taluk, and inspect complete 12-point village infrastructure profiles
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              aria-label="Search villages in explorer"
              className="w-64 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-green-800 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Explorer District Filter"
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setTalukFilter('ALL');
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            <option value="ALL">{t.common.allDistricts}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Explorer Taluk Filter"
            value={talukFilter}
            onChange={(e) => setTalukFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            <option value="ALL">{t.common.allTaluks}</option>
            {taluks.map((tk) => (
              <option key={tk} value={tk}>
                {tk}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Compare Villages
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Directory List */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-slate-800">
              Village Directory ({filteredList.length})
            </span>
            <span className="text-xs text-slate-500">Sorted by Priority Rank</span>
          </div>

          {filteredList.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No villages match your filter criteria.
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSearchText('');
                    setDistrictFilter('ALL');
                    setTalukFilter('ALL');
                  }}
                  className="font-semibold text-green-800 underline"
                >
                  Clear filters
                </button>
              </div>
            </div>
          ) : (
            <div className="max-h-[660px] space-y-2 overflow-y-auto pr-1">
              {filteredList.map((item) => {
                const isSelected = item.village.id === activeVillage.id;
                return (
                  <button
                    key={item.village.id}
                    type="button"
                    onClick={() => onSelectVillage(item.village.id)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-green-800 bg-green-50/60'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">
                        {language === 'kn' ? item.village.nameKn : item.village.name}
                      </span>
                      <span className="font-mono text-xs font-bold text-green-900">
                        Rank #{item.rank}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {item.village.district} District · {item.village.taluk} Taluk
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-xs text-slate-600">
                      <span>
                        Dev Score:{' '}
                        <strong className="font-mono text-slate-900">
                          {item.developmentScore}/100
                        </strong>
                      </span>
                      <span>
                        HH: <strong className="font-mono">{item.village.households}</strong>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Full 12-Field Detailed Profile — Single-Elevation Architecture */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-green-800">
                  Gram Panchayat Infrastructure Profile · Priority Rank #{activePriorityItem.rank} (
                  {activePriorityItem.urgencyTier})
                </div>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  1. {activeVillage.name}{' '}
                  <span className="text-lg font-normal text-slate-500">
                    ({activeVillage.nameKn})
                  </span>
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span>
                    <strong>2. District:</strong> {activeVillage.district} (
                    {activeVillage.districtKn})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong>3. Taluk:</strong> {activeVillage.taluk} ({activeVillage.talukKn})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong>4. Population:</strong>{' '}
                    <span className="font-mono tabular-nums">
                      {activeVillage.population.toLocaleString()}
                    </span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong>5. Households:</strong>{' '}
                    <span className="font-mono tabular-nums">
                      {activeVillage.households.toLocaleString()}
                    </span>
                  </span>
                </div>
              </div>

              <div className="shrink-0 sm:text-right">
                <div className="text-xs text-slate-500">12. Development Score</div>
                <div className="font-mono text-3xl font-bold tabular-nums text-green-900">
                  {activePriorityItem.developmentScore}{' '}
                  <span className="text-xs font-normal text-slate-500">/ 100</span>
                </div>
                <div className="text-xs text-slate-500">
                  Data Completeness: {activePriorityItem.completenessPct}%
                </div>
              </div>
            </div>

            {/* Explainable Summary Line */}
            <div className="mt-4 text-xs leading-relaxed text-slate-700">
              <strong className="text-slate-900">Priority Analysis Summary: </strong>
              {activePriorityItem.explanation}
            </div>

            {/* Action Bar & Data Provenance Metadata */}
            {(() => {
              const prov = getVillageProvenance(activeVillage);
              const villageInterventions = DEFAULT_INTERVENTIONS.filter(
                (x) => x.villageId === activeVillage.id
              );
              return (
                <>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
                    <div>
                      <strong>Provenance Source:</strong> {prov.source} ·{' '}
                      <strong>Value Origin:</strong>{' '}
                      <span className="font-mono font-semibold text-green-900">
                        {prov.valueOrigin}
                      </span>
                    </div>
                    <div>
                      <strong>Verification:</strong> {prov.verificationStatus} ·{' '}
                      <strong>Collected:</strong> {prov.collectionDate}
                    </div>
                  </div>

                  {villageInterventions.length > 0 && (
                    <div className="mt-3 rounded-lg border border-green-200 bg-green-50/70 p-3 text-xs">
                      <div className="font-bold text-green-900">
                        Verified Development Impact Tracking (Before → After Interventions):
                      </div>
                      <div className="mt-1.5 space-y-1">
                        {villageInterventions.map((vi) => (
                          <div key={vi.id} className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              <strong>{vi.projectTitle}</strong> ({vi.schemeSource})
                            </span>
                            <span className="font-mono">
                              {INDICATOR_LABELS[vi.sector]}: {vi.beforeScore} →{' '}
                              <strong>{vi.afterScore}</strong> (+{vi.afterScore - vi.beforeScore} pts · ₹
                              {vi.budgetLakhs}L)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <div className="text-xs text-slate-500">
                Coordinates:{' '}
                <span className="font-mono tabular-nums">
                  {activeVillage.lat.toFixed(3)}°N, {activeVillage.lng.toFixed(3)}°E
                </span>{' '}
                · Last Updated: {activeVillage.lastUpdated}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPanchayatPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-green-800 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-900 hover:bg-green-100 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" /> Download Official Panchayat PDF Report (.PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setShowGpdpPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {showGpdpPreview ? 'Hide GPDP Report Preview' : 'Preview GPDP Report'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      'root-cause',
                      activeVillage.id,
                      activePriorityItem.topDeficitIndicators[0] || 'water'
                    )
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Open Root Cause Report
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('simulator', activeVillage.id)}
                  className="rounded-lg bg-green-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-900 whitespace-nowrap shrink-0"
                >
                  Simulate GPDP Budget for {activeVillage.name}
                </button>
              </div>
            </div>
          </div>

          {/* AI-Generated Panchayat Development Report (GPDP) Structured Preview & PDF Dossier */}
          {showGpdpPreview && (
            <div className="rounded-xl border border-green-800/30 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-green-800">
                    AI-GENERATED PANCHAYAT DEVELOPMENT REPORT (GPDP DOSSIER · {gpdpReport.reportId})
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {gpdpReport.village.name} ({gpdpReport.village.nameKn}) — Comprehensive Infrastructure, Root-Cause & Scheme Brief
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadPanchayatPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-900"
                >
                  <Download className="h-3.5 w-3.5" /> Export Multi-Page PDF (.PDF)
                </button>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-800">
                <strong className="text-slate-900">Executive GPDP Synthesis: </strong>
                {gpdpReport.executiveNarrative}
              </div>

              {/* Sector Gap Table (Village vs District vs State) */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2 px-2.5 font-semibold">Infrastructure Sector</th>
                      <th className="py-2 px-2.5 text-right font-semibold">Village Score</th>
                      <th className="py-2 px-2.5 text-right font-semibold">District Mean</th>
                      <th className="py-2 px-2.5 text-right font-semibold">State Mean</th>
                      <th className="py-2 px-2.5 text-right font-semibold">Gap vs. District</th>
                      <th className="py-2 px-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    {gpdpReport.districtBenchmarks.map((row) => {
                      const status =
                        row.villageScore === null
                          ? 'Missing Data'
                          : row.villageScore < 45
                            ? 'Critical Deficit'
                            : row.villageScore < 65
                              ? 'Moderate Gap'
                              : 'Adequate';
                      return (
                        <tr key={row.indicator} className="hover:bg-slate-50">
                          <td className="py-2 px-2.5 font-sans font-semibold text-slate-900">
                            {row.label}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-slate-900">
                            {row.villageScore !== null ? `${row.villageScore}/100` : 'Missing'}
                          </td>
                          <td className="py-2 px-2.5 text-right text-slate-600">
                            {row.districtAvg}
                          </td>
                          <td className="py-2 px-2.5 text-right text-slate-600">{row.stateAvg}</td>
                          <td
                            className={`py-2 px-2.5 text-right font-semibold ${
                              (row.gapVsDistrict ?? 0) >= 0 ? 'text-green-800' : 'text-red-700'
                            }`}
                          >
                            {row.gapVsDistrict !== null
                              ? row.gapVsDistrict >= 0
                                ? `+${row.gapVsDistrict}`
                                : row.gapVsDistrict
                              : 'N/A'}
                          </td>
                          <td className="py-2 px-2.5 font-sans">
                            <span
                              className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                                status === 'Critical Deficit'
                                  ? 'border-red-300 bg-red-50 text-red-900'
                                  : status === 'Moderate Gap'
                                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                                    : 'border-green-300 bg-green-50 text-green-900'
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Priority Sector Root Cause + Scheme Citations */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {gpdpReport.prioritySectors.map((ps) => {
                  const firstScheme = ps.recommendedSchemes[0];
                  return (
                    <div
                      key={ps.sector}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{ps.label}</span>
                        <span className="font-mono font-bold text-red-700">{ps.score}/100</span>
                      </div>
                      <p className="text-[11px] text-slate-700">{ps.rootCauseSummary}</p>
                      <div className="text-[11px] text-green-900">
                        <strong>Recommended Action:</strong>{' '}
                        {firstScheme?.actionRecommendation || 'GPDP Sector Convergence'}
                      </div>
                      <div className="border-t border-slate-200 pt-1.5 text-[10px] font-mono text-slate-600">
                        Citation: {firstScheme?.documentTitle} ({firstScheme?.pageReference})
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-950">
                <strong>Epistemic & Provenance Notice:</strong> {gpdpReport.epistemicDisclaimer}
              </div>
            </div>
          )}

          {/* Fields 6 to 11: Infrastructure Indicators & Qualitative Facility Notes — Direct Single-Elevation Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              {
                num: 6,
                key: 'water' as IndicatorKey,
                title: 'Drinking Water Availability',
                val: activeVillage.water,
                desc: activeVillage.waterFacilityDesc,
                icon: <Droplets className="h-4 w-4 text-sky-700" />,
              },
              {
                num: 7,
                key: 'electricity' as IndicatorKey,
                title: 'Electricity Availability',
                val: activeVillage.electricity,
                desc: activeVillage.electricityFacilityDesc,
                icon: <Zap className="h-4 w-4 text-amber-600" />,
              },
              {
                num: 8,
                key: 'roads' as IndicatorKey,
                title: 'Road Connectivity',
                val: activeVillage.roads,
                desc: activeVillage.roadFacilityDesc,
                icon: <Route className="h-4 w-4 text-orange-700" />,
              },
              {
                num: 9,
                key: 'healthcare' as IndicatorKey,
                title: 'Healthcare Facilities',
                val: activeVillage.healthcare,
                desc: activeVillage.healthcareFacilityDesc,
                icon: <HeartPulse className="h-4 w-4 text-rose-700" />,
              },
              {
                num: 10,
                key: 'education' as IndicatorKey,
                title: 'Education Facilities',
                val: activeVillage.education,
                desc: activeVillage.educationFacilityDesc,
                icon: <GraduationCap className="h-4 w-4 text-indigo-700" />,
              },
              {
                num: 11,
                key: 'sanitation' as IndicatorKey,
                title: 'Sanitation Facilities',
                val: activeVillage.sanitation,
                desc: activeVillage.sanitationFacilityDesc,
                icon: <Trash2 className="h-4 w-4 text-emerald-700" />,
              },
            ].map((sec) => {
              const isMissing = sec.val === null || sec.val === undefined;
              return (
                <div
                  key={sec.key}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        {sec.num}. {sec.title}
                      </span>
                      {sec.icon}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      {isMissing ? (
                        <span className="font-mono text-sm font-semibold text-amber-700">
                          Missing Data (Unrecorded)
                        </span>
                      ) : (
                        <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                          {sec.val}/100
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onNavigate('root-cause', activeVillage.id, sec.key)}
                        className="text-xs font-medium text-green-800 hover:underline whitespace-nowrap shrink-0"
                      >
                        Investigate Root Cause →
                      </button>
                    </div>
                    {!isMissing && (
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-xs bg-slate-100">
                        <div
                          className={`h-full ${
                            Number(sec.val) < 45
                              ? 'bg-red-600'
                              : Number(sec.val) < 65
                                ? 'bg-amber-600'
                                : 'bg-green-700'
                          }`}
                          style={{ width: `${sec.val}%` }}
                        />
                      </div>
                    )}
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{sec.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Historical Development Trends for Selected Village */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-base font-bold text-slate-900">
              Historical Infrastructure Trajectory — {activeVillage.name} (2022–2026)
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Year-over-year progress across Composite Score, Water, Healthcare, and Roads
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeVillage.history} margin={{ top: 8, right: 16, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                  <YAxis domain={[15, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="developmentScore"
                    name="Composite Score"
                    stroke="#15803d"
                    strokeWidth={3}
                  />
                  <Line
                    type="monotone"
                    dataKey="water"
                    name="Drinking Water"
                    stroke="#0284c7"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="healthcare"
                    name="Healthcare"
                    stroke="#e11d48"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="roads"
                    name="Roads"
                    stroke="#d97706"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
