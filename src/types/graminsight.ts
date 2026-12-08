export type Language = 'en' | 'kn';

export type IndicatorKey =
  | 'water'
  | 'healthcare'
  | 'roads'
  | 'electricity'
  | 'education'
  | 'sanitation';

export interface IndicatorWeights {
  water: number;
  healthcare: number;
  roads: number;
  electricity: number;
  education: number;
  sanitation: number;
}

export interface HistoricalTrendPoint {
  year: number;
  developmentScore: number;
  water: number;
  healthcare: number;
  roads: number;
  electricity: number;
  education: number;
  sanitation: number;
}

export interface RootCauseTelemetry {
  rainfallMm: number | null;
  groundwaterDepthM: number | null;
  waterStorageKl: number | null;
  pipeNetworkPct: number | null;
  historicalWaterShortageMonths: number | null;
  phcDistanceKm: number | null;
  doctorVacancyPct: number | null;
  allWeatherRoadPct: number | null;
  transformerFaultsPerYear: number | null;
  dailyPowerHours: number | null;
  classroomDeficitCount: number | null;
  studentTeacherRatio: number | null;
  householdToiletPct: number | null;
  coveredDrainagePct: number | null;
}

export type ValueOriginType = 'Measured' | 'Estimated' | 'Simulated' | 'User-Entered';

export type VerificationStatusType =
  | 'Verified Field Survey'
  | 'Departmental Provisional'
  | 'Unverified Upload';

export interface DataProvenanceMeta {
  source: string;
  originalSourceUrl?: string;
  publicationDate?: string;
  collectionDate: string;
  verificationStatus: VerificationStatusType;
  valueOrigin: ValueOriginType;
  indicatorOrigins?: Partial<Record<IndicatorKey, ValueOriginType>>;
}

export interface ProvenanceSummaryReport {
  totalVillages: number;
  totalDataCells: number;
  populatedDataCells: number;
  missingDataCells: number;
  missingDataPct: number;
  sourceCoveragePct: number;
  byOriginCounts: Record<ValueOriginType, number>;
  byVerificationCounts: Record<VerificationStatusType, number>;
  sourceBreakdown: { source: string; count: number; coveragePct: number }[];
  epistemicWarning: string;
}

export interface VillageRecord {
  id: string;
  name: string;
  nameKn: string;
  district: string;
  districtKn: string;
  taluk: string;
  talukKn: string;
  population: number;
  households: number;
  lat: number;
  lng: number;
  isDemo: boolean;
  lastUpdated: string;
  // Provenance and Data Trust Metadata
  provenance?: DataProvenanceMeta;
  // Core 6 infrastructure indicators (0 - 100 scale, null if missing data)
  water: number | null;
  electricity: number | null;
  roads: number | null;
  healthcare: number | null;
  education: number | null;
  sanitation: number | null;
  // Descriptive facility notes
  waterFacilityDesc: string;
  electricityFacilityDesc: string;
  roadFacilityDesc: string;
  healthcareFacilityDesc: string;
  educationFacilityDesc: string;
  sanitationFacilityDesc: string;
  // Historical development trend
  history: HistoricalTrendPoint[];
  // Telemetry for Root Cause Analysis
  telemetry: RootCauseTelemetry;
}

export interface IndicatorGapContribution {
  indicator: IndicatorKey;
  rawScore: number | null;
  normalizedWeight: number;
  gapValue: number; // 100 - rawScore
  weightedGapContribution: number; // percentage of total gap (0-100)
  isMissing: boolean;
  severity: 'Critical' | 'High' | 'Moderate' | 'Adequate' | 'Missing Data';
}

export interface VillagePriorityResult {
  village: VillageRecord;
  developmentScore: number; // 0-100 synergy-adjusted weighted composite
  linearScore: number; // 0-100 pure linear weighted average
  bottleneckPenalty: number; // penalty pts deducted for critical life-safety sector deprivation (<40)
  confidenceScore: number; // 0-100 reliability index from data completeness & trend stability
  priorityGapIndex: number; // 100 - developmentScore (higher = more urgent)
  rank: number;
  urgencyTier: 'Critical Priority' | 'High Priority' | 'Moderate Priority' | 'Stable';
  completenessPct: number;
  missingIndicators: IndicatorKey[];
  topDeficitIndicators: IndicatorKey[];
  contributions: IndicatorGapContribution[];
  explanation: string;
}

export interface VillageMLInsight {
  villageId: string;
  villageName: string;
  district: string;
  clusterId: number;
  clusterArchetype:
    | 'Cluster 1: Acute Dry-Belt Deficit'
    | 'Cluster 2: Connectivity & Power Bottleneck'
    | 'Cluster 3: Emerging Transitional Panchayat'
    | 'Cluster 4: High-Performing Model Panchayat';
  clusterPolicyPrescription: string;
  annualTrendSlope: number; // pts per year (OLS beta)
  trendR2: number; // OLS goodness of fit [0, 1]
  forecast2027: number;
  forecast2028: number;
  estimatedYearsTo75Benchmark: number | null;
  silhouetteCoeff?: number; // [-1, 1] cluster separation quality
  forecast2027CI?: [number, number]; // 95% confidence interval
  forecast2028CI?: [number, number]; // 95% confidence interval
  backtestActual2026?: number;
  backtestPredicted2026?: number;
  backtestAbsError?: number;
}

export interface MLValidationMetrics {
  overallSilhouetteScore: number;
  clusterStabilityPct: number;
  backtestMAE: number;
  backtestRMSE: number;
  backtestMAPE: number;
  clusterSeparations: {
    clusterId: number;
    archetype: string;
    memberCount: number;
    meanSilhouette: number;
    intraClusterDistance: number;
    nearestClusterDistance: number;
  }[];
  modelLimitations: string[];
}

export interface DescriptiveStat {
  indicator: IndicatorKey | 'population' | 'households' | 'developmentScore';
  label: string;
  count: number;
  missingCount: number;
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  iqr: number;
}

export interface CorrelationPair {
  varA: string;
  varB: string;
  r: number;
  interpretation: string;
}

export interface OutlierRecord {
  villageId: string;
  villageName: string;
  district: string;
  indicator: IndicatorKey;
  value: number;
  zScore: number;
  method: 'IQR & Z-Score' | 'IQR' | 'Z-Score';
  direction: 'Low Anomaly (Severe Deficit)' | 'High Anomaly';
}

export interface DataQualityAudit {
  totalRecords: number;
  completeRecords: number;
  recordsWithMissingValues: {
    villageId: string;
    villageName: string;
    missingFields: string[];
  }[];
  duplicateRecords: {
    key: string;
    count: number;
    villageIds: string[];
  }[];
  validationWarnings: string[];
}

export interface DatasetProfileReport {
  datasetName: string;
  profiledAt: string;
  rowCount: number;
  columnCount: number;
  missingCellPct: number;
  descriptiveStats: DescriptiveStat[];
  topCorrelations: CorrelationPair[];
  outlierCount: number;
  outliers: OutlierRecord[];
  qualityAudit: DataQualityAudit;
  deterministicHighlights: string[];
}

export interface DistrictSummary {
  district: string;
  villageCount: number;
  totalPopulation: number;
  totalHouseholds: number;
  avgDevelopmentScore: number;
  avgWater: number;
  avgHealthcare: number;
  avgRoads: number;
  avgElectricity: number;
  avgEducation: number;
  avgSanitation: number;
  criticalVillagesCount: number;
}

export interface RootCauseFactor {
  factorName: string;
  observedValue: string;
  districtBenchmark: string;
  correlationWithSectorR: number;
  relationshipType: 'Observed Statistical Association' | 'Direct Infrastructure Bottleneck';
  evidenceLevel: 'Strong Quantitative Evidence' | 'Moderate Correlational Evidence' | 'Contextual Indicator';
  explanation: string;
}

export interface RootCauseEvidenceNode {
  id: string;
  label: string;
  nodeType: 'Primary Problem' | 'Telemetry Driver' | 'Cross-Sector Indicator' | 'Field Hypothesis';
  observedValue: string;
  status: 'Critical' | 'Warning' | 'Normal' | 'Missing';
  evidenceStrength: 'Strong' | 'Moderate' | 'Exploratory';
}

export interface RootCauseEvidenceEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relationCategory: 'Measured Relationship' | 'Statistical Association' | 'Hypothesis';
  evidenceStrength: 'Strong' | 'Moderate' | 'Exploratory';
  pearsonR?: number;
  description: string;
}

export interface RootCauseReport {
  villageId: string;
  villageName: string;
  district: string;
  sector: IndicatorKey;
  sectorScore: number | null;
  problemStatement: string;
  severityStatus: 'Critical Deficit' | 'High Deficit' | 'Moderate Deficit' | 'Nominal' | 'Insufficient Data';
  supportingIndicators: {
    label: string;
    value: string;
    status: 'Deficit' | 'Warning' | 'Normal' | 'Missing';
  }[];
  contributingFactors: RootCauseFactor[];
  evidenceGraphNodes?: RootCauseEvidenceNode[];
  evidenceGraphEdges?: RootCauseEvidenceEdge[];
  correlationVsCausationNote: string;
  missingInformation: string[];
  suggestedInvestigations: string[];
  recommendedSchemeCategories: IndicatorKey[];
}

export interface DevelopmentIntervention {
  id: string;
  villageId: string;
  villageName: string;
  district: string;
  sector: IndicatorKey;
  projectTitle: string;
  schemeSource: string;
  budgetLakhs: number;
  startDate: string;
  completionDate: string;
  measurementDate: string;
  dataSource: string;
  beforeScore: number;
  afterScore: number;
  householdsBenefitted: number;
  status: 'Completed & Verified' | 'Post-Commissioning Audit' | 'In Progress';
  verificationNotes: string;
}

export interface ImpactTrackingSummary {
  totalInterventions: number;
  completedCount: number;
  totalInvestmentLakhs: number;
  totalHouseholdsReached: number;
  avgIndicatorImprovementPts: number;
  costPerPointGainLakhs: number;
  costPerHouseholdInr: number;
  sectorEffectiveness: {
    sector: IndicatorKey;
    projectsCount: number;
    avgBeforeScore: number;
    avgAfterScore: number;
    avgGainPts: number;
    totalSpendLakhs: number;
  }[];
}

export interface SchemeChunk {
  id: string;
  documentId: string;
  documentTitle: string;
  ministry: string;
  category: IndicatorKey | 'general';
  pageReference: string;
  sectionTitle: string;
  content: string;
  embedding?: number[];
}

export interface SchemeDocument {
  id: string;
  title: string;
  ministry: string;
  category: IndicatorKey | 'general';
  fileName: string;
  uploadedAt: string;
  pageCount: number;
  chunkCount: number;
  indexingStatus: 'Indexed (Gemini Embeddings + Hybrid Vector)' | 'Indexed (Hybrid Vector)' | 'Processing';
  summary: string;
  eligibilityHighlights: string[];
  requiredDocuments: string[];
}

export interface RagRetrievedCitation {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  ministry: string;
  category: string;
  pageReference: string;
  sectionTitle: string;
  excerpt: string;
  relevanceScore: number;
  rerankReason?: string;
}

export interface RagQueryResponse {
  query: string;
  answer: string;
  citations: RagRetrievedCitation[];
  eligibilityNotice: string;
  usedGeminiModel: string;
  expandedQueryTerms?: string[];
  retrievalConfidencePct?: number;
  evidenceCoverage?: 'High Coverage' | 'Partial Coverage' | 'Low Coverage';
  followUpQuestions?: string[];
  metadataFiltersApplied?: string;
}

export type QuestionTypeCategory =
  | 'answerable-single-doc'
  | 'answerable-multi-doc'
  | 'unanswerable-out-of-scope';

export interface RagEvalCaseResult {
  id: string;
  query: string;
  language: 'en' | 'kn';
  questionType?: QuestionTypeCategory;
  expectedCategory: IndicatorKey | 'out-of-scope' | 'multi-sector';
  expectedDocumentId: string;
  expectedSecondaryDocumentId?: string;
  topRetrievedDocumentId: string;
  retrievedDocumentIds: string[];
  precisionAt3: number;
  recallAt3?: number;
  reciprocalRank: number;
  retrievalConfidencePct: number;
  citationCorrectnessPct?: number;
  answerFaithfulnessPct?: number;
  hallucinationResistantPass?: boolean;
  latencyMs?: number;
  groundedCitationPass: boolean;
  isFailedCase?: boolean;
  failureAnalysis?: string;
}

export interface RagLanguagePerformance {
  languageLabel: string;
  casesCount: number;
  meanPrecisionAt3: number;
  meanRecallAt3: number;
  meanReciprocalRank: number;
  meanCitationCorrectnessPct: number;
  meanFaithfulnessPct: number;
  hallucinationResistancePct?: number;
  avgConfidencePct: number;
  avgLatencyMs: number;
}

export interface RagBenchmarkSummary {
  evaluatedAt: string;
  totalTestCases: number;
  totalBenchmarkQuestions?: number;
  answerableSingleDocCount?: number;
  answerableMultiDocCount?: number;
  unanswerableCount?: number;
  meanReciprocalRank: number;
  meanPrecisionAt3: number;
  meanRecallAt3?: number;
  meanCitationCorrectnessPct?: number;
  meanFaithfulnessPct?: number;
  hallucinationResistancePct?: number;
  multiDocSynthesisPassPct?: number;
  avgLatencyMs?: number;
  bilingualParityPct: number;
  groundedPassRatePct: number;
  englishPerformance?: RagLanguagePerformance;
  kannadaPerformance?: RagLanguagePerformance;
  failedCases?: RagEvalCaseResult[];
  cases: RagEvalCaseResult[];
}

export interface PanchayatDevelopmentReport {
  reportId: string;
  generatedAt: string;
  village: VillageRecord;
  priority: VillagePriorityResult;
  provenance: DataProvenanceMeta;
  districtBenchmarks: {
    indicator: IndicatorKey;
    label: string;
    villageScore: number | null;
    districtAvg: number;
    stateAvg: number;
    gapVsDistrict: number | null;
  }[];
  historicalTrends: HistoricalTrendPoint[];
  prioritySectors: {
    sector: IndicatorKey;
    label: string;
    score: number | null;
    gapIndex: number;
    rootCauseSummary: string;
    evidenceRelationType: string;
    recommendedSchemes: {
      documentTitle: string;
      ministry: string;
      pageReference: string;
      actionRecommendation: string;
    }[];
  }[];
  budgetRecommendation: {
    referenceBudgetLakhs: number;
    optimalAllocation: BudgetAllocation;
    projectedScore: number;
    projectedGain: number;
    estimatedHouseholdsBenefitted: number;
    costPerHouseholdInr: number;
  };
  executiveNarrative: string;
  epistemicDisclaimer: string;
}

export interface BenchmarkPeerEntry {
  villageId: string;
  villageName: string;
  district: string;
  taluk: string;
  population: number;
  households: number;
  metricScore: number;
  compositeScore: number;
  fiveYearTrendPts: number;
  annualSlopePts: number;
  cohortRank: number;
  percentileRank: number;
  performanceTier:
    | 'Top-Quartile Benchmark Leader'
    | 'Above-Median Performer'
    | 'Below-Median Developing'
    | 'Bottom-Quartile Priority Catch-Up';
  gapToDistrictMean: number;
  gapToTopLeader: number;
  nearestHighPerformingPeer: string;
  explainableComparison: string;
}

export interface MultiVillageBenchmarkReport {
  metric: IndicatorKey | 'composite';
  metricLabel: string;
  districtFilter: string;
  talukFilter: string;
  cohortSize: number;
  cohortMean: number;
  cohortMedian: number;
  topQuartileThreshold: number;
  bottomQuartileThreshold: number;
  highPerformers: BenchmarkPeerEntry[];
  underPerformers: BenchmarkPeerEntry[];
  allEntries: BenchmarkPeerEntry[];
}

export type RecommendationFeedbackAction = 'Accepted' | 'Rejected' | 'Modified' | 'Completed';

export interface RecommendationFeedbackEntry {
  id: string;
  recommendationId: string;
  villageId: string;
  villageName: string;
  district: string;
  sector: IndicatorKey;
  originalRecommendation: string;
  schemeReferenced: string;
  decision: RecommendationFeedbackAction;
  modifiedRecommendation?: string;
  feedbackReason: string;
  officerName: string;
  officerRole: string;
  recordedAt: string;
  interventionCompleted: boolean;
  completionDate?: string;
  preOutcomeScore: number;
  postOutcomeScore?: number;
  observedOutcomeDelta?: number;
}

export interface RecommendationEffectivenessSummary {
  totalReviewed: number;
  acceptedCount: number;
  modifiedCount: number;
  rejectedCount: number;
  completedInterventionsCount: number;
  acceptanceRatePct: number;
  modificationRatePct: number;
  rejectionRatePct: number;
  avgObservedOutcomeGainPts: number;
  sectorBreakdown: {
    sector: IndicatorKey;
    label: string;
    reviewedCount: number;
    acceptedOrModifiedCount: number;
    completedCount: number;
    avgOutcomeGainPts: number;
  }[];
  governanceGuardrailNote: string;
}

export interface ImpactAttributionRecord {
  intervention: DevelopmentIntervention;
  observedImprovementPts: number;
  comparisonVillageId: string;
  comparisonVillageName: string;
  comparisonDistrict: string;
  comparisonBeforeScore: number;
  comparisonAfterScore: number;
  comparisonCounterfactualTrendPts: number;
  netDifferenceInDifferencesPts: number;
  implementationDurationDays: number;
  attributionClassification:
    | 'Quasi-Experimental DiD Estimate (Positive Net Divergence)'
    | 'Observational Gain (Parallel Cohort Trend)'
    | 'Pending Post-Commissioning Follow-Up';
  attributionExplanation: string;
  // Enhanced DiD Validation & Parallel Trends Diagnostics
  preTrendTreatedSlopePtsPerYr?: number;
  preTrendComparisonSlopePtsPerYr?: number;
  parallelTrendsSlopeDiff?: number;
  parallelTrendsPValue?: number;
  parallelTrendsPass?: boolean;
  treatmentGroupSize?: number;
  comparisonPoolSize?: number;
  rosenbaumGammaThreshold?: number;
  sensitivityRobustness?: 'Robust (Gamma >= 1.5)' | 'Moderately Sensitive (1.2 <= Gamma < 1.5)' | 'Sensitive to Confounding (Gamma < 1.2)';
}

export interface DiDSensitivityScenario {
  confounderBiasPts: number;
  gammaMultiplier: number;
  adjustedNetDiDPts: number;
  retainsPositiveDirection: boolean;
  interpretation: string;
}

export interface ImpactAttributionSummary {
  records: ImpactAttributionRecord[];
  meanObservedGainPts: number;
  meanCounterfactualTrendPts: number;
  meanNetDiDEstimatePts: number;
  treatmentGroupCount?: number;
  comparisonGroupPoolCount?: number;
  parallelTrendsPassRatePct?: number;
  meanPreTrendDiscrepancyPts?: number;
  sensitivityScenarios?: DiDSensitivityScenario[];
  causalMethodologyDisclaimer: string;
}

export interface InconsistentRecordFlag {
  villageId: string;
  villageName: string;
  district: string;
  ruleCode:
    | 'DEMOGRAPHIC_HH_POP_RATIO'
    | 'TELEMETRY_INDICATOR_DIVERGENCE'
    | 'MISSING_FIELD_SURVEY'
    | 'STALE_COLLECTION_TIMESTAMP';
  severity: 'High' | 'Medium' | 'Low';
  field: string;
  observedValue: string;
  explanation: string;
  recommendedFix: string;
}

export interface DataQualityMonitoringReport {
  evaluatedAt: string;
  overallSourceReliabilityPct: number;
  overallFreshnessScorePct: number;
  freshnessBreakdown: {
    currentUnder60Days: number;
    aging60To180Days: number;
    staleOver180Days: number;
  };
  sectorMissingness: {
    sector: IndicatorKey;
    label: string;
    missingCount: number;
    missingPct: number;
    sourceReliabilityPct: number;
  }[];
  inconsistentRecords: InconsistentRecordFlag[];
}

export interface BudgetAllocation {
  water: number; // in INR Lakhs
  healthcare: number;
  roads: number;
  electricity: number;
  education: number;
  sanitation: number;
}

export interface SectorCostAssumptions {
  water: number; // Lakhs per +1 score pt at 500 HH
  healthcare: number;
  roads: number;
  electricity: number;
  education: number;
  sanitation: number;
}

export interface SectorSimulationDelta {
  indicator: IndicatorKey;
  allocatedLakhs: number;
  sharePct: number;
  currentScore: number;
  simulatedScore: number;
  scoreGain: number;
  estimatedHouseholdsBenefitted: number;
  costPerHouseholdInr?: number;
  unitCostAssumption: string;
}

export interface SensitivityScenarioPoint {
  scenarioLabel: string;
  costMultiplier: number;
  simulatedDevelopmentScore: number;
  overallScoreGain: number;
  costPerHouseholdInr: number;
}

export interface BudgetSimulationResult {
  scenarioName: string;
  villageId: string;
  villageName: string;
  totalBudgetLakhs: number;
  allocatedTotalLakhs: number;
  unallocatedLakhs: number;
  currentDevelopmentScore: number;
  simulatedDevelopmentScore: number;
  overallScoreGain: number;
  currentPriorityRank: number;
  simulatedPriorityRank: number;
  totalHouseholdsBenefitted?: number;
  costPerHouseholdInr?: number;
  sectorDeltas: SectorSimulationDelta[];
  sensitivityAnalysis?: SensitivityScenarioPoint[];
  methodologyDisclaimer: string;
}

export interface BudgetStrategyComparison {
  villageId: string;
  villageName: string;
  totalBudgetLakhs: number;
  strategies: {
    strategyKey: 'balanced' | 'sectorPriority' | 'optimised';
    strategyName: string;
    allocation: BudgetAllocation;
    result: BudgetSimulationResult;
  }[];
  recommendedStrategy: string;
}

export interface HealthcareFacilityPoint {
  id: string;
  name: string;
  type: 'CHC (Community Health Centre)' | '24x7 PHC (Primary Health Centre)' | 'Sub-Centre HWC';
  district: string;
  taluk: string;
  lat: number;
  lng: number;
  doctorsAvailable: number;
  emergencyBeds: number;
  verifiedSource: string;
}

export interface SecurityAuditEntry {
  id: string;
  timestamp: string;
  actorRole: string;
  action: string;
  resource: string;
  status: 'ALLOWED' | 'BLOCKED' | 'VALIDATED';
  details: string;
}

// ============================================================================
// RESEARCH & INTELLIGENCE LAB TYPES
// ============================================================================

export interface DistrictInequalityMetrics {
  giniCoefficient: number; // [0, 1] inequality across villages
  theilEntropyIndex: number; // Generalized Entropy GE(1)
  coefficientOfVariation: number; // sigma / mu
  p90P10DecileRatio: number; // Top decile vs bottom decile ratio
  palmaRatio: number; // Top 10% share vs bottom 40% share
  betweenDistrictVariancePct: number; // ANOVA between-district share of total variance
  withinDistrictVariancePct: number; // Within-district share of total variance
  districtInequalityTable: {
    district: string;
    villageCount: number;
    meanScore: number;
    minScore: number;
    maxScore: number;
    intraDistrictGapPts: number;
    deficitSeverityTier: 'Severe Regional Disparity' | 'Moderate Disparity' | 'Balanced Cohort';
  }[];
  lorenzCurvePoints: {
    cumulativePopulationPct: number;
    cumulativeDevelopmentSharePct: number;
    equalityLinePct: number;
  }[];
}

export interface InfrastructureCorrelationCell {
  rowSector: IndicatorKey;
  colSector: IndicatorKey;
  pearsonR: number;
  tStatistic: number;
  pValueApprox: number;
  sampleSizeN: number;
  isSignificant95: boolean;
  relationshipStrength: 'Strong Positive' | 'Moderate Positive' | 'Weak / Noise' | 'Inverse';
}

export interface VillageTrajectoryClassification {
  villageId: string;
  villageName: string;
  district: string;
  score2022: number;
  score2026: number;
  fiveYearGainPts: number;
  annualizedSlopePts: number;
  rSquared: number;
  trajectoryRegime:
    | 'Rapid Convergence (+3.0+ pts/yr)'
    | 'Steady Progression (+1.8 to +2.9 pts/yr)'
    | 'Stagnant / Chronic Bottleneck (<+1.8 pts/yr)';
  primaryBottleneckSector: IndicatorKey;
}

export interface AdvancedResearchWorkspaceReport {
  generatedAt: string;
  inequality: DistrictInequalityMetrics;
  correlationMatrix: InfrastructureCorrelationCell[];
  historicalCohortComparison: {
    year: number;
    meanComposite: number;
    topQuartileMean: number;
    bottomQuartileMean: number;
    interQuartileSpreadPts: number;
    waterMean: number;
    healthcareMean: number;
    roadsMean: number;
  }[];
  sectorPerformanceAnalysis: {
    sector: IndicatorKey;
    label: string;
    meanScore: number;
    medianScore: number;
    stdDev: number;
    skewness: number;
    kurtosis: number;
    deficitVillagesUnder50: number;
    fiveYearMeanGainPts: number;
  }[];
  trajectories: VillageTrajectoryClassification[];
  automatedAnalyticalSummaries: string[];
}

export interface KMeansConfigurationComparison {
  k: number;
  withinClusterSumOfSquaresWcss: number;
  betweenClusterVariancePct: number;
  meanSilhouetteScore: number;
  daviesBouldinIndex: number;
  minClusterSize: number;
  maxClusterSize: number;
  selectionNote: string;
}

export interface SeedStabilityTrial {
  seed: number;
  silhouetteScore: number;
  wcss: number;
  pairwiseConcordanceWithCanonicalPct: number;
  adjustedRandIndexApprox: number;
}

export interface BaselineForecastComparison {
  modelName:
    | 'OLS Linear Trend Model (2022–2025 -> 2026 Holdout)'
    | 'Naive Persistence Baseline (y_hat_2026 = y_2025)'
    | 'Historical Cohort Mean Drift Baseline'
    | 'Two-Year Moving Average Baseline';
  mae: number;
  rmse: number;
  mapePct: number;
  r2OutOfSample: number;
  relativeSkillVsNaivePct: number;
}

export interface ResidualDiagnosticReport {
  meanResidual: number;
  residualStdError: number;
  durbinWatsonStat: number;
  jarqueBeraNormalityStat: number;
  normalityPass: boolean;
  breuschPaganHeteroscedasticityStat: number;
  homoscedasticityPass: boolean;
  outlierResidualsCount: number;
  villageResiduals: {
    villageId: string;
    villageName: string;
    actual2026: number;
    olsPredicted2026: number;
    naivePredicted2026: number;
    residualPts: number;
    standardizedResidual: number;
  }[];
}

export interface UnseenVillageCrossValidation {
  foldsCount: number;
  evaluatedVillagesN: number;
  outOfFoldCentroidAssignmentAccuracyPct: number;
  outOfFoldMeanSilhouette: number;
  outOfFoldPriorityPredictionMaePts: number;
  outOfFoldRankSpearmanRho: number;
  foldBreakdown: {
    foldId: number;
    heldOutVillagesCount: number;
    heldOutVillageNames: string[];
    centroidStabilityPct: number;
    priorityPredictionMaePts: number;
  }[];
}

export interface AdvancedMLValidationReport {
  evaluatedAt: string;
  unseenVillageCV: UnseenVillageCrossValidation;
  kMeansConfigComparisons: KMeansConfigurationComparison[];
  optimalKSelected: number;
  seedStabilityTrials: SeedStabilityTrial[];
  meanSeedConcordancePct: number;
  forecastBaselines: BaselineForecastComparison[];
  residualDiagnostics: ResidualDiagnosticReport;
  modelLimitations: string[];
}

export interface SourceVerificationHistoryEntry {
  verificationId: string;
  villageId: string;
  villageName: string;
  previousStatus: VerificationStatusType;
  newStatus: VerificationStatusType;
  originalSourceUrl: string;
  publicationDate: string;
  verifiedByOfficer: string;
  verifiedByRole: string;
  verifiedAt: string;
  auditNotes: string;
}

export interface SourceVerificationRecord {
  villageId: string;
  villageName: string;
  district: string;
  isDemoSample: boolean;
  sourceTitle: string;
  originalSourceUrl: string;
  publicationDate: string;
  collectionDate: string;
  lastUpdated: string;
  ageDays: number;
  freshnessBadge: 'Fresh (<60d)' | 'Aging (60–180d)' | 'Stale (>180d)';
  verificationStatus: VerificationStatusType;
  valueOrigin: ValueOriginType;
  officialClassificationAllowed: boolean;
  epistemicClassificationTag:
    | 'Calibrated Illustrative Sample (Non-Official)'
    | 'Provisional Departmental Upload'
    | 'Field-Verified Gram Panchayat Survey';
}

export interface SourceVerificationRegistryReport {
  evaluatedAt: string;
  totalRecords: number;
  verifiedFieldSurveyCount: number;
  departmentalProvisionalCount: number;
  unverifiedSampleCount: number;
  freshCount: number;
  agingCount: number;
  staleCount: number;
  records: SourceVerificationRecord[];
  verificationHistory: SourceVerificationHistoryEntry[];
  governancePolicyNote: string;
}

export interface ResearchReportDocument {
  reportId: string;
  title: string;
  generatedAt: string;
  authoringUnit: string;
  executiveSummary: string;
  researchQuestion: string;
  datasetDescription: {
    cohortSize: number;
    districtsCovered: number;
    totalPopulation: number;
    totalHouseholds: number;
    timeHorizon: string;
    missingCellPct: number;
    valueOriginBreakdown: string;
  };
  statisticalMethodology: string[];
  keyFindingsAndCharts: {
    inequalityFindings: string;
    correlationFindings: string;
    trajectoryFindings: string;
    didCausalFindings: string;
  };
  modelEvaluationResults: {
    unseenVillageCvSummary: string;
    kMeansSelectionSummary: string;
    olsVsNaiveSummary: string;
    rag105BenchmarkSummary: string;
  };
  limitations: string[];
  policyRecommendations: string[];
  referencesAndProvenance: {
    citationId: string;
    sourceTitle: string;
    sourceUrl: string;
    publicationDate: string;
    epistemicStatus: string;
  }[];
}

export interface SecurityCheckResult {
  checkId: string;
  category:
    | 'RBAC Access Control'
    | 'AES-256-GCM Backup Encryption'
    | 'Backup Tamper Resistance'
    | 'File Upload Validation'
    | 'API Input Sanitization'
    | 'Sensitive Data Redaction';
  testName: string;
  passed: boolean;
  expectedBehavior: string;
  observedResult: string;
  verifiedAt: string;
}

export interface ProductionSecurityAuditReport {
  auditId: string;
  executedAt: string;
  overallPassRatePct: number;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  encryptionAlgorithm: string;
  checks: SecurityCheckResult[];
}

export type PageId =
  | 'login'
  | 'dashboard'
  | 'explorer'
  | 'comparison'
  | 'analytics'
  | 'priority'
  | 'root-cause'
  | 'schemes'
  | 'assistant'
  | 'simulator'
  | 'research-lab'
  | 'kannada'
  | 'datasets'
  | 'admin';



