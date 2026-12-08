import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Droplets,
  GraduationCap,
  HeartPulse,
  MapPin,
  Route,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import {
  IndicatorKey,
  IndicatorWeights,
  Language,
  PageId,
  VillagePriorityResult,
  VillageRecord,
} from '../types/graminsight';
import {
  computeDistrictSummaries,
  INDICATOR_KEYS,
  INDICATOR_LABELS,
  round1,
} from '../engine/analyticsEngine';
import { TRANSLATIONS } from '../i18n/translations';
import { VillageLeafletMap } from './VillageLeafletMap';

interface DashboardModuleProps {
  villages: VillageRecord[];
  rankings: VillagePriorityResult[];
  weights: IndicatorWeights;
  language: Language;
  selectedDistrict: string;
  selectedTaluk: string;
  searchQuery: string;
  onChangeDistrict: (d: string) => void;
  onChangeTaluk: (t: string) => void;
  onChangeSearch: (q: string) => void;
  onNavigate: (page: PageId, villageId?: string, sector?: IndicatorKey) => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  villages,
  rankings,
  weights,
  language,
  selectedDistrict,
  selectedTaluk,
  searchQuery,
  onChangeDistrict,
  onChangeTaluk,
  onChangeSearch,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];

  const districts = useMemo(
    () => Array.from(new Set(villages.map((v) => v.district))).sort(),
    [villages]
  );

  const taluks = useMemo(() => {
    const base =
      selectedDistrict === 'ALL'
        ? villages
        : villages.filter((v) => v.district === selectedDistrict);
    return Array.from(new Set(base.map((v) => v.taluk))).sort();
  }, [villages, selectedDistrict]);

  const filteredRankings = useMemo(() => {
    return rankings.filter((r) => {
      const v = r.village;
      if (selectedDistrict !== 'ALL' && v.district !== selectedDistrict) return false;
      if (selectedTaluk !== 'ALL' && v.taluk !== selectedTaluk) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const match =
          v.name.toLowerCase().includes(q) ||
          v.district.toLowerCase().includes(q) ||
          v.taluk.toLowerCase().includes(q) ||
          (v.nameKn && v.nameKn.includes(searchQuery));
        if (!match) return false;
      }
      return true;
    });
  }, [rankings, selectedDistrict, selectedTaluk, searchQuery]);

  const filteredVillages = useMemo(
    () => filteredRankings.map((r) => r.village),
    [filteredRankings]
  );

  const summaryKpis = useMemo(() => {
    const count = filteredRankings.length;
    const totalHouseholds = filteredVillages.reduce((acc, v) => acc + v.households, 0);
    const totalPopulation = filteredVillages.reduce((acc, v) => acc + v.population, 0);
    const avgScore =
      count > 0
        ? round1(filteredRankings.reduce((acc, r) => acc + r.developmentScore, 0) / count)
        : 0;

    // Count critical infrastructure issues (any village indicator < 45)
    let criticalIssueCount = 0;
    filteredVillages.forEach((v) => {
      INDICATOR_KEYS.forEach((k) => {
        const val = v[k];
        if (val !== null && val !== undefined && val < 45) {
          criticalIssueCount++;
        }
      });
    });

    const avgIndicator = (key: IndicatorKey): number => {
      const valid = filteredVillages
        .map((v) => v[key])
        .filter((x): x is number => x !== null && x !== undefined);
      if (valid.length === 0) return 0;
      return round1(valid.reduce((a, b) => a + b, 0) / valid.length);
    };

    return {
      count,
      totalHouseholds,
      totalPopulation,
      avgScore,
      criticalIssueCount,
      water: avgIndicator('water'),
      healthcare: avgIndicator('healthcare'),
      roads: avgIndicator('roads'),
      electricity: avgIndicator('electricity'),
      education: avgIndicator('education'),
      sanitation: avgIndicator('sanitation'),
    };
  }, [filteredRankings, filteredVillages]);

  const districtChartData = useMemo(() => {
    return computeDistrictSummaries(
      filteredVillages.length > 0 ? filteredVillages : villages,
      weights
    ).map((d) => ({
      district: d.district,
      Score: d.avgDevelopmentScore,
      Water: d.avgWater,
      Healthcare: d.avgHealthcare,
      Roads: d.avgRoads,
      Gap: round1(100 - d.avgDevelopmentScore),
    }));
  }, [filteredVillages, villages, weights]);

  const villageChartData = useMemo(() => {
    return filteredRankings.slice(0, 10).map((r) => ({
      name: r.village.name.replace(' (Demo)', ''),
      DevScore: r.developmentScore,
      GapIndex: r.priorityGapIndex,
      Water: r.village.water ?? 0,
      Healthcare: r.village.healthcare ?? 0,
      Roads: r.village.roads ?? 0,
    }));
  }, [filteredRankings]);

  const trendChartData = useMemo(() => {
    const years = [2022, 2023, 2024, 2025, 2026];
    const source = filteredVillages.length > 0 ? filteredVillages : villages;
    return years.map((yr) => {
      let scoreSum = 0;
      let waterSum = 0;
      let healthSum = 0;
      let roadSum = 0;
      let n = 0;
      source.forEach((v) => {
        const pt = v.history.find((h) => h.year === yr);
        if (pt) {
          scoreSum += pt.developmentScore;
          waterSum += pt.water;
          healthSum += pt.healthcare;
          roadSum += pt.roads;
          n++;
        }
      });
      const denom = Math.max(1, n);
      return {
        year: String(yr),
        Composite: round1(scoreSum / denom),
        Water: round1(waterSum / denom),
        Healthcare: round1(healthSum / denom),
        Roads: round1(roadSum / denom),
      };
    });
  }, [filteredVillages, villages]);

  const indicatorCards: {
    key: IndicatorKey;
    label: string;
    score: number;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'water',
      label: t.indicators.water,
      score: summaryKpis.water,
      icon: <Droplets className="h-4 w-4 text-sky-700" />,
    },
    {
      key: 'healthcare',
      label: t.indicators.healthcare,
      score: summaryKpis.healthcare,
      icon: <HeartPulse className="h-4 w-4 text-rose-700" />,
    },
    {
      key: 'roads',
      label: t.indicators.roads,
      score: summaryKpis.roads,
      icon: <Route className="h-4 w-4 text-amber-700" />,
    },
    {
      key: 'electricity',
      label: t.indicators.electricity,
      score: summaryKpis.electricity,
      icon: <Zap className="h-4 w-4 text-yellow-700" />,
    },
    {
      key: 'education',
      label: t.indicators.education,
      score: summaryKpis.education,
      icon: <GraduationCap className="h-4 w-4 text-indigo-700" />,
    },
    {
      key: 'sanitation',
      label: t.indicators.sanitation,
      score: summaryKpis.sanitation,
      icon: <Trash2 className="h-4 w-4 text-emerald-700" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Command Header & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <div className="text-xs font-semibold text-green-800">
            Gram Panchayat Decision Support Console
          </div>
          <h1 className="mt-0.5 text-xl font-extrabold text-slate-900">{t.nav.dashboard}</h1>
          <p className="text-xs text-slate-500">
            {t.tagline} · {summaryKpis.count} Gram Panchayats in active view
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-slate-600">
            <span className="sr-only">{t.common.searchPlaceholder}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              aria-label="Search villages on dashboard"
              className="w-56 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-green-800 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <span>{t.common.district}:</span>
            <select
              aria-label="Filter by District"
              value={selectedDistrict}
              onChange={(e) => {
                onChangeDistrict(e.target.value);
                onChangeTaluk('ALL');
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-green-800 focus:outline-none"
            >
              <option value="ALL">{t.common.allDistricts}</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <span>{t.common.taluk}:</span>
            <select
              aria-label="Filter by Taluk"
              value={selectedTaluk}
              onChange={(e) => onChangeTaluk(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-green-800 focus:outline-none"
            >
              <option value="ALL">{t.common.allTaluks}</option>
              {taluks.map((tk) => (
                <option key={tk} value={tk}>
                  {tk}
                </option>
              ))}
            </select>
          </label>

          {(selectedDistrict !== 'ALL' || selectedTaluk !== 'ALL' || searchQuery !== '') && (
            <button
              type="button"
              onClick={() => {
                onChangeDistrict('ALL');
                onChangeTaluk('ALL');
                onChangeSearch('');
              }}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Primary 4 Executive Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Villages Monitored</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-50 text-green-800">
              <MapPin className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {summaryKpis.count}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Across {districts.length} Karnataka Districts
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Rural Households</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {summaryKpis.totalHouseholds.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Population: <span className="font-mono font-semibold text-slate-700">{summaryKpis.totalPopulation.toLocaleString()}</span> residents
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.common.developmentScore}</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-green-800">
              <Building2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {summaryKpis.avgScore} <span className="text-sm font-normal text-slate-500">/ 100</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Synergy-adjusted · Mean Gap Index: <span className="font-mono font-semibold text-slate-700">{round1(100 - summaryKpis.avgScore)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.common.criticalIssues}</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-red-700">
            {summaryKpis.criticalIssueCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Sector indicators scoring below 45/100 threshold
          </div>
        </div>
      </div>

      {/* 6 Core Infrastructure Sector Indicators — Single-Elevation Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Six-Pillar Rural Infrastructure Indicators (0–100 Index)
            </h2>
            <p className="text-xs text-slate-500">
              Click any sector card to launch Root Cause Intelligence for the highest-priority village
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('priority')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-800 hover:underline whitespace-nowrap shrink-0"
          >
            Configure Indicator Weights <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {indicatorCards.map((item) => {
            const gap = round1(100 - item.score);
            const barColor =
              item.score < 50
                ? 'bg-red-600'
                : item.score < 68
                  ? 'bg-amber-600'
                  : 'bg-green-700';
            const statusText =
              item.score < 50 ? 'Critical Deficit' : item.score < 68 ? 'Moderate Gap' : 'Adequate';
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  onNavigate('root-cause', filteredRankings[0]?.village.id, item.key)
                }
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-green-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {item.label}
                  </span>
                  {item.icon}
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                    {item.score}
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    {statusText} · Gap: {gap}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-xs bg-slate-100">
                  <div
                    className={`h-full ${barColor}`}
                    style={{ width: `${Math.min(100, Math.max(5, item.score))}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Charts Row 1: Village-Wise Priority & Infrastructure Gaps + District Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Village-Wise Development Score vs. Priority Gap Index
              </h2>
              <p className="text-xs text-slate-500">
                Ordered by development urgency (lower development score = larger infrastructure gap)
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={villageChartData} margin={{ top: 8, right: 12, left: -12, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  angle={-25}
                  textAnchor="end"
                  height={50}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="DevScore" name="Development Score" fill="#15803d" radius={[4, 4, 0, 0]} />
                <Bar dataKey="GapIndex" name="Development Gap" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                District-Wise Infrastructure Benchmarks (Water, Health, Roads)
              </h2>
              <p className="text-xs text-slate-500">
                Cross-district comparison of key physical infrastructure indicators
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtChartData} margin={{ top: 8, right: 12, left: -12, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="district"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  angle={-25}
                  textAnchor="end"
                  height={50}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Water" name="Drinking Water" fill="#0284c7" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Healthcare" name="Healthcare" fill="#e11d48" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Roads" name="Road Connectivity" fill="#d97706" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Geographic Map + Multi-Year Historical Trend */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Geographic Village Intelligence Map (Karnataka)
              </h2>
              <p className="text-xs text-slate-500">
                Click any village marker to inspect household statistics and priority gaps
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="text-xs font-semibold text-green-800 hover:underline"
            >
              Open Village Explorer →
            </button>
          </div>
          <VillageLeafletMap
            rankings={filteredRankings}
            onSelectVillage={(id) => onNavigate('explorer', id)}
            heightClass="h-[340px]"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="mb-3">
            <h2 className="text-base font-bold text-slate-900">
              Historical Rural Development Trends (2022–2026)
            </h2>
            <p className="text-xs text-slate-500">
              5-year multi-sector infrastructure trajectory across monitored Gram Panchayats
            </p>
          </div>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendChartData} margin={{ top: 10, right: 12, left: -12, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[20, 95]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="Composite"
                  name="Composite Dev Score"
                  stroke="#15803d"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="Water"
                  name="Drinking Water"
                  stroke="#0284c7"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="Healthcare"
                  name="Healthcare"
                  stroke="#e11d48"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="Roads"
                  name="Roads"
                  stroke="#d97706"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Critical Issue Summary Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              High-Priority Villages & Critical Infrastructure Gap Summary
            </h2>
            <p className="text-xs text-slate-500">
              Ranked by composite infrastructure deficit · Direct links to Root Cause Investigation and Budget Simulator
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-900"
            >
              <Sparkles className="h-3.5 w-3.5" /> {t.common.askAi}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Rank</th>
                <th className="py-2.5 px-3 font-semibold">Gram Panchayat / Village</th>
                <th className="py-2.5 px-3 font-semibold">District / Taluk</th>
                <th className="py-2.5 px-3 text-right font-semibold">Households</th>
                <th className="py-2.5 px-3 text-right font-semibold">Dev Score</th>
                <th className="py-2.5 px-3 text-right font-semibold">Water</th>
                <th className="py-2.5 px-3 text-right font-semibold">Health</th>
                <th className="py-2.5 px-3 text-right font-semibold">Roads</th>
                <th className="py-2.5 px-3 text-right font-semibold">Sanitation</th>
                <th className="py-2.5 px-3 font-semibold">Primary Deficit Drivers</th>
                <th className="py-2.5 px-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRankings.slice(0, 8).map((item) => {
                const { village, rank, developmentScore, topDeficitIndicators, urgencyTier } = item;
                const statusColor =
                  urgencyTier === 'Critical Priority'
                    ? 'text-red-700 font-semibold'
                    : urgencyTier === 'High Priority'
                      ? 'text-amber-700 font-semibold'
                      : 'text-slate-700';

                return (
                  <tr key={village.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">#{rank}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      <button
                        type="button"
                        onClick={() => onNavigate('explorer', village.id)}
                        className="text-left font-semibold text-green-900 hover:underline"
                      >
                        {language === 'kn' ? village.nameKn : village.name}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {village.district} · {village.taluk}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {village.households}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${statusColor}`}>
                      {developmentScore}/100
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {village.water ?? 'Missing'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {village.healthcare ?? 'Missing'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {village.roads ?? 'Missing'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {village.sanitation !== null ? (
                        village.sanitation
                      ) : (
                        <span className="text-amber-700">Missing Data</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {topDeficitIndicators.map((k) => INDICATOR_LABELS[k]).join(' · ')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate('root-cause', village.id, topDeficitIndicators[0] || 'water')
                          }
                          className="text-xs font-medium text-green-800 hover:underline"
                        >
                          Root Cause
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() => onNavigate('simulator', village.id)}
                          className="text-xs font-medium text-sky-800 hover:underline"
                        >
                          Simulate
                        </button>
                      </div>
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
};
