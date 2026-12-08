import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_VILLAGES, INITIAL_SCHEME_CHUNKS } from '../data/demoVillages';
import {
  analyzeRootCauses,
  auditDatasetQuality,
  buildPanchayatDevelopmentReport,
  cleanVillageDataset,
  compareBudgetStrategies,
  computeCorrelationMatrix,
  computeDataQualityMonitoring,
  computeDescriptiveStats,
  computeDevelopmentImpactAttribution,
  computeImpactTrackingSummary,
  computeMLValidationMetrics,
  computeMultiVillageBenchmarking,
  computeProvenanceSummary,
  computeRecommendationEffectiveness,
  computeVillageMLInsights,
  DEFAULT_INTERVENTIONS,
  DEFAULT_RECOMMENDATION_FEEDBACKS,
  DEFAULT_WEIGHTS,
  evaluateVillagePriority,
  generatePanchayatPdfBytes,
  getVillageProvenance,
  optimizeBudgetAllocation,
  profileUploadedDataset,
  rankVillagesByPriority,
  simulateBudgetScenario,
} from './analyticsEngine';
import {
  chunkSchemeDocumentText,
  computeRagConfidenceAndCoverage,
  evaluateRagPipelineBenchmark,
  expandRagQuery,
  retrieveRelevantSchemeChunks,
} from './ragEngine';
import {
  buildReproducibleResearchReport,
  buildSourceVerificationRegistry,
  computeAdvancedMLValidation,
  computeAdvancedResearchWorkspace,
  DEFAULT_SOURCE_VERIFICATION_HISTORY,
  formatResearchReportMarkdown,
  generateResearchReportPdfBytes,
} from './researchLabEngine';
import {
  decryptBackupPayloadAES256GCM,
  encryptBackupPayloadAES256GCM,
  redactSensitiveRecordForRole,
  runProductionSecurityAuditSuite,
  sanitizeUntrustedInput,
  validateDatasetUploadPayload,
  validateSourceVerificationTransition,
} from './securityEngine';

test('Priority Engine: lower infrastructure scores produce higher priority gap index and higher urgency rank across 30 villages', () => {
  const rankings = rankVillagesByPriority(DEMO_VILLAGES, DEFAULT_WEIGHTS);
  assert.equal(rankings.length, 30);

  // Rank 1 must have the highest priorityGapIndex (lowest developmentScore)
  const rank1 = rankings[0];
  const rank30 = rankings[rankings.length - 1];
  assert.ok(
    rank1.developmentScore < rank30.developmentScore,
    `Expected Rank 1 development score (${rank1.developmentScore}) < Rank 30 (${rank30.developmentScore})`
  );
  assert.ok(rank1.priorityGapIndex > rank30.priorityGapIndex);
  assert.equal(rank1.rank, 1);
  assert.equal(rank1.urgencyTier, 'Critical Priority');
  assert.ok(rank1.bottleneckPenalty > 0, 'Rank 1 severely deprived village should incur bottleneck penalty');
  assert.ok(rank1.linearScore > rank1.developmentScore);
});

test('Priority Engine: distinguishes missing data (null) from poor infrastructure without fabricating scores', () => {
  // RonadaPura (kar-v14) has sanitation = null
  const ronada = DEMO_VILLAGES.find((v) => v.id === 'kar-v14');
  assert.ok(ronada);
  const evalResult = evaluateVillagePriority(ronada, DEFAULT_WEIGHTS);

  assert.ok(evalResult.missingIndicators.includes('sanitation'));
  assert.equal(evalResult.completenessPct, 83.3);
  assert.ok(evalResult.confidenceScore < 100);

  const sanContrib = evalResult.contributions.find((c) => c.indicator === 'sanitation');
  assert.ok(sanContrib);
  assert.equal(sanContrib.isMissing, true);
  assert.equal(sanContrib.rawScore, null);
  assert.equal(sanContrib.weightedGapContribution, 0);
});

test('Priority Engine: adjusting indicator weights dynamically shifts composite score and gap contributions', () => {
  // Basavana Bagewadi Halli (kar-v05) has acute water deficit (29) but decent electricity (66)
  const village = DEMO_VILLAGES.find((v) => v.id === 'kar-v05')!;
  const waterHeavy = evaluateVillagePriority(village, {
    water: 70,
    healthcare: 5,
    roads: 5,
    electricity: 10,
    education: 5,
    sanitation: 5,
  });
  const powerHeavy = evaluateVillagePriority(village, {
    water: 5,
    healthcare: 5,
    roads: 5,
    electricity: 75,
    education: 5,
    sanitation: 5,
  });

  assert.ok(
    waterHeavy.developmentScore < powerHeavy.developmentScore,
    'Higher weight on low-scoring water indicator must lower the composite development score'
  );
  assert.equal(waterHeavy.topDeficitIndicators[0], 'water');
});

test('Data Analytics Engine & Automatic Data Analyst: descriptive statistics, correlations, quality audit, and auto-profiler work accurately', () => {
  const stats = computeDescriptiveStats(DEMO_VILLAGES);
  const waterStat = stats.find((s) => s.indicator === 'water');
  const sanStat = stats.find((s) => s.indicator === 'sanitation');

  assert.ok(waterStat);
  assert.equal(waterStat.count, 30);
  assert.equal(waterStat.missingCount, 0);
  assert.ok(waterStat.min <= waterStat.median && waterStat.median <= waterStat.max);

  assert.ok(sanStat);
  assert.equal(sanStat.count, 29);
  assert.equal(sanStat.missingCount, 1);

  const correlations = computeCorrelationMatrix(DEMO_VILLAGES);
  assert.equal(correlations.length, 15); // 6 choose 2
  assert.ok(correlations.every((c) => c.r >= -1 && c.r <= 1));

  const audit = auditDatasetQuality(DEMO_VILLAGES);
  assert.equal(audit.totalRecords, 30);
  assert.equal(audit.recordsWithMissingValues.length, 1);
  assert.equal(audit.recordsWithMissingValues[0].villageId, 'kar-v14');

  const profile = profileUploadedDataset(DEMO_VILLAGES, 'Unit Test Cohort');
  assert.equal(profile.rowCount, 30);
  assert.ok(profile.deterministicHighlights.length >= 3);
  assert.ok(profile.topCorrelations.length > 0);
});

test('Data Trust & Provenance Centre: tracks source, verification status, value origin, and missing data %', () => {
  const provSummary = computeProvenanceSummary(DEMO_VILLAGES);
  assert.equal(provSummary.totalVillages, 30);
  assert.equal(provSummary.totalDataCells, 180);
  assert.equal(provSummary.missingDataCells, 1);
  assert.ok(provSummary.sourceCoveragePct === 100);
  assert.ok(provSummary.epistemicWarning.includes('Never present illustrative'));

  const vProv = getVillageProvenance(DEMO_VILLAGES[0]);
  assert.equal(vProv.valueOrigin, 'Measured');
  assert.ok(vProv.collectionDate.length > 0);
});

test('Data Cleaning: removes duplicate records and imputes missing values when requested', () => {
  const withDup = [...DEMO_VILLAGES, { ...DEMO_VILLAGES[0], id: 'dup-1' }];
  const { cleaned, removedDuplicates, imputedFieldsCount } = cleanVillageDataset(withDup, {
    removeDuplicates: true,
    imputeMissingWithDistrictMedian: true,
  });

  assert.equal(removedDuplicates, 1);
  assert.equal(cleaned.length, 30);
  assert.equal(imputedFieldsCount, 1); // kar-v14 sanitation imputed
  const fixedRonada = cleaned.find((v) => v.id === 'kar-v14')!;
  assert.ok(fixedRonada.sanitation !== null && fixedRonada.sanitation > 0);
});

test('Machine Learning Module & Validation: K-Means silhouette evaluation, stability check, backtesting, and 95% confidence intervals', () => {
  const insights = computeVillageMLInsights(DEMO_VILLAGES, DEFAULT_WEIGHTS);
  assert.equal(insights.length, 30);

  const shorapur = insights.find((m) => m.villageId === 'kar-v16')!;
  assert.equal(shorapur.clusterId, 1);
  assert.equal(shorapur.clusterArchetype, 'Cluster 1: Acute Dry-Belt Deficit');
  assert.ok(shorapur.forecast2028 >= shorapur.forecast2027);
  assert.ok(shorapur.trendR2 >= 0 && shorapur.trendR2 <= 1);
  assert.ok(Array.isArray(shorapur.forecast2027CI) && shorapur.forecast2027CI.length === 2);
  assert.ok(typeof shorapur.silhouetteCoeff === 'number');

  const puttur = insights.find((m) => m.villageId === 'kar-v24')!;
  assert.equal(puttur.clusterId, 4);
  assert.equal(puttur.clusterArchetype, 'Cluster 4: High-Performing Model Panchayat');
  assert.equal(puttur.estimatedYearsTo75Benchmark, 0);

  const mlVal = computeMLValidationMetrics(DEMO_VILLAGES, DEFAULT_WEIGHTS);
  assert.ok(mlVal.overallSilhouetteScore > 0);
  assert.ok(mlVal.clusterStabilityPct >= 70 && mlVal.clusterStabilityPct <= 100);
  assert.ok(mlVal.backtestMAE >= 0);
  assert.ok(mlVal.backtestRMSE >= 0);
  assert.ok(mlVal.modelLimitations.length >= 3);
});

test('Root Cause Evidence Graph: distinguishes Measured Relationships, Statistical Associations, and Hypotheses', () => {
  const mallapura = DEMO_VILLAGES.find((v) => v.id === 'kar-v01')!;
  const report = analyzeRootCauses(mallapura, 'water', DEMO_VILLAGES);

  assert.equal(report.severityStatus, 'Critical Deficit');
  assert.ok(report.contributingFactors.length >= 2);
  assert.ok(report.correlationVsCausationNote.includes('Correlation vs. Causation'));
  assert.ok(report.missingInformation.length > 0);
  assert.ok(report.suggestedInvestigations.length > 0);
  assert.ok(report.evidenceGraphNodes && report.evidenceGraphNodes.length >= 3);
  assert.ok(report.evidenceGraphEdges && report.evidenceGraphEdges.length >= 2);
  const relTypes = new Set(report.evidenceGraphEdges!.map((e) => e.relationCategory));
  assert.ok(
    relTypes.has('Measured Relationship') &&
      relTypes.has('Statistical Association') &&
      relTypes.has('Hypothesis')
  );
});

test('Development Impact Tracking & DiD Impact Attribution: calculates before-and-after improvements, parallel trends validation, and sensitivity analysis', () => {
  const impact = computeImpactTrackingSummary(DEFAULT_INTERVENTIONS);
  assert.ok(impact.completedCount >= 5);
  assert.ok(impact.avgIndicatorImprovementPts > 10);
  assert.ok(impact.totalHouseholdsReached > 1000);

  const attribution = computeDevelopmentImpactAttribution(DEFAULT_INTERVENTIONS, DEMO_VILLAGES);
  assert.equal(attribution.records.length, DEFAULT_INTERVENTIONS.length);
  assert.ok(attribution.meanObservedGainPts >= attribution.meanNetDiDEstimatePts);
  assert.ok(
    attribution.causalMethodologyDisclaimer.includes('do not replace randomized controlled trials')
  );
  assert.ok((attribution.treatmentGroupCount ?? 0) >= 6);
  assert.ok((attribution.comparisonGroupPoolCount ?? 0) >= 15);
  assert.ok((attribution.parallelTrendsPassRatePct ?? 0) >= 75);
  assert.equal(attribution.sensitivityScenarios?.length, 4);

  const firstRec = attribution.records[0];
  assert.equal(
    firstRec.netDifferenceInDifferencesPts,
    Number((firstRec.observedImprovementPts - firstRec.comparisonCounterfactualTrendPts).toFixed(1))
  );
  assert.equal(typeof firstRec.parallelTrendsPass, 'boolean');
  assert.ok(typeof firstRec.parallelTrendsPValue === 'number');
  assert.ok(typeof firstRec.rosenbaumGammaThreshold === 'number');
  assert.ok(typeof firstRec.sensitivityRobustness === 'string');
});

test('Advanced Budget Optimisation: marginal-utility solver, cost per household, sensitivity analysis, and strategy comparison', () => {
  const mallapura = DEMO_VILLAGES.find((v) => v.id === 'kar-v01')!;
  const optimalAlloc = optimizeBudgetAllocation(mallapura, 45, DEMO_VILLAGES, DEFAULT_WEIGHTS);
  const optimalSim = simulateBudgetScenario(
    mallapura,
    45,
    optimalAlloc,
    DEMO_VILLAGES,
    DEFAULT_WEIGHTS
  );
  const uniformSim = simulateBudgetScenario(
    mallapura,
    45,
    {
      water: 7.5,
      healthcare: 7.5,
      roads: 7.5,
      electricity: 7.5,
      education: 7.5,
      sanitation: 7.5,
    },
    DEMO_VILLAGES,
    DEFAULT_WEIGHTS
  );

  assert.equal(optimalSim.totalBudgetLakhs, 45);
  assert.equal(optimalSim.allocatedTotalLakhs, 45);
  assert.ok(
    optimalSim.simulatedDevelopmentScore >= uniformSim.simulatedDevelopmentScore,
    `Expected auto-optimized score (${optimalSim.simulatedDevelopmentScore}) >= uniform allocation (${uniformSim.simulatedDevelopmentScore})`
  );
  assert.ok(optimalSim.methodologyDisclaimer.includes('HYPOTHETICAL PROJECTION DISCLAIMER'));
  assert.ok((optimalSim.costPerHouseholdInr || 0) > 0);
  assert.equal(optimalSim.sensitivityAnalysis?.length, 3);

  const strategyComp = compareBudgetStrategies(mallapura, 45, DEMO_VILLAGES, DEFAULT_WEIGHTS);
  assert.equal(strategyComp.strategies.length, 3);
  const optStrat = strategyComp.strategies.find((s) => s.strategyKey === 'optimised')!;
  const balStrat = strategyComp.strategies.find((s) => s.strategyKey === 'balanced')!;
  assert.ok(optStrat.result.simulatedDevelopmentScore >= balStrat.result.simulatedDevelopmentScore);
});

test('Advanced RAG Pipeline & 105-Question Bilingual Evaluation Benchmark: single-doc, multi-doc, unanswerable hallucination resistance, English vs Kannada, and MRR', () => {
  const expanded = expandRagQuery(
    'ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ ಕುಡಿಯುವ ನೀರಿನ ಸಮಸ್ಯೆಗೆ ಯಾವ ಸರ್ಕಾರಿ ಯೋಜನೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ?',
    'kn'
  );
  assert.ok(expanded.expandedTerms.length > 0);
  assert.ok(expanded.followUpQuestions.length >= 2);

  const enResults = retrieveRelevantSchemeChunks(
    'Which government schemes help improve drinking water availability and what documents are required?',
    INITIAL_SCHEME_CHUNKS,
    { topK: 4, categoryFilter: 'water' }
  );
  assert.ok(enResults.length > 0);
  assert.equal(enResults[0].category, 'water');
  assert.ok(enResults[0].documentTitle.includes('Jal Jeevan Mission'));
  assert.ok(enResults[0].rerankReason && enResults[0].rerankReason.length > 0);

  const conf = computeRagConfidenceAndCoverage(enResults);
  assert.ok(conf.retrievalConfidencePct > 50);

  const benchmark = evaluateRagPipelineBenchmark(INITIAL_SCHEME_CHUNKS);
  assert.equal(benchmark.totalTestCases, 105);
  assert.equal(benchmark.totalBenchmarkQuestions, 105);
  assert.equal(benchmark.answerableSingleDocCount, 60);
  assert.equal(benchmark.answerableMultiDocCount, 25);
  assert.equal(benchmark.unanswerableCount, 20);
  assert.equal(benchmark.cases.length, 105);
  assert.ok(benchmark.meanReciprocalRank >= 0.85);
  assert.ok((benchmark.meanRecallAt3 ?? 0) >= 0.85);
  assert.ok((benchmark.hallucinationResistancePct ?? 0) >= 95);
  assert.ok((benchmark.multiDocSynthesisPassPct ?? 0) >= 90);
  assert.ok(benchmark.groundedPassRatePct >= 95);
  assert.ok(benchmark.englishPerformance && benchmark.englishPerformance.casesCount === 55);
  assert.ok(benchmark.kannadaPerformance && benchmark.kannadaPerformance.casesCount === 50);
  assert.ok(Array.isArray(benchmark.failedCases));

  const chunks = chunkSchemeDocumentText(
    {
      id: 'doc-test',
      title: 'Test Rural Scheme',
      ministry: 'RDPR',
      category: 'water',
    },
    'Section 1: Eligibility for drinking water grants in drought blocks.\n\nSection 2: Required documents include Gram Sabha resolution and VWSC bank passbook.'
  );
  assert.ok(chunks.length >= 1);
  assert.ok(chunks[0].pageReference.includes('Page 1'));
});

test('AI-Generated Panchayat Development Report & PDF Generator: produces valid PDF 1.4 binary and comprehensive GPDP report', () => {
  const report = buildPanchayatDevelopmentReport(
    'kar-v01',
    DEMO_VILLAGES,
    DEFAULT_WEIGHTS,
    INITIAL_SCHEME_CHUNKS
  );
  assert.equal(report.village.id, 'kar-v01');
  assert.equal(report.districtBenchmarks.length, 6);
  assert.ok(report.prioritySectors.length >= 2);
  assert.ok(report.executiveNarrative.includes(report.village.name));
  assert.ok(report.epistemicDisclaimer.includes('OFFICIAL GPDP DECISION-SUPPORT REPORT NOTICE'));

  const pdfBytes = generatePanchayatPdfBytes(report);
  assert.ok(pdfBytes instanceof Uint8Array);
  assert.ok(pdfBytes.byteLength > 1500);
  const headerStr = new TextDecoder().decode(pdfBytes.slice(0, 8));
  assert.equal(headerStr, '%PDF-1.4');
});

test('Multi-Village Benchmarking Engine: benchmarks across districts, taluks, and sectors with explainable comparisons', () => {
  const compositeBench = computeMultiVillageBenchmarking(DEMO_VILLAGES, DEFAULT_WEIGHTS, {
    metric: 'composite',
  });
  assert.equal(compositeBench.allEntries.length, 30);
  assert.ok(compositeBench.highPerformers.length > 0);
  assert.ok(compositeBench.underPerformers.length > 0);
  assert.ok(
    compositeBench.allEntries[0].metricScore >=
      compositeBench.allEntries[29].metricScore
  );

  const waterBench = computeMultiVillageBenchmarking(DEMO_VILLAGES, DEFAULT_WEIGHTS, {
    metric: 'water',
    districtFilter: 'Raichur',
  });
  assert.ok(waterBench.allEntries.length > 0);
  assert.ok(waterBench.allEntries.every((p) => p.district === 'Raichur'));
});

test('AI Recommendation Feedback Loop & Data Quality Monitoring: computes effectiveness metrics, guardrails, and inconsistency flags', () => {
  const eff = computeRecommendationEffectiveness(DEFAULT_RECOMMENDATION_FEEDBACKS);
  assert.equal(eff.totalReviewed, DEFAULT_RECOMMENDATION_FEEDBACKS.length);
  assert.ok(eff.acceptanceRatePct > 0);
  assert.ok(eff.avgObservedOutcomeGainPts > 10);
  assert.ok(eff.governanceGuardrailNote.includes('never automatically retrains'));

  const quality = computeDataQualityMonitoring(DEMO_VILLAGES);
  assert.equal(quality.sectorMissingness.length, 6);
  assert.ok(quality.overallSourceReliabilityPct > 50);
  assert.ok(quality.inconsistentRecords.length >= 1);
  assert.ok(quality.inconsistentRecords.some((f) => f.villageId === 'kar-v14'));
});

test('Research & Intelligence Lab — Advanced Research Workspace: Gini, Theil GE(1), ANOVA decomposition, 6x6 correlation matrix with p-values, and village trajectories', () => {
  const workspace = computeAdvancedResearchWorkspace(DEMO_VILLAGES, DEFAULT_WEIGHTS);
  assert.ok(workspace.inequality.giniCoefficient >= 0 && workspace.inequality.giniCoefficient <= 1);
  assert.ok(workspace.inequality.theilEntropyIndex >= 0);
  assert.ok(workspace.inequality.coefficientOfVariation >= 0);
  assert.ok(workspace.inequality.p90P10DecileRatio > 1);
  assert.ok(workspace.inequality.palmaRatio > 0);
  assert.equal(
    Number(
      (
        workspace.inequality.betweenDistrictVariancePct +
        workspace.inequality.withinDistrictVariancePct
      ).toFixed(1)
    ),
    100
  );
  assert.ok(workspace.inequality.districtInequalityTable.length >= 6);
  assert.equal(workspace.correlationMatrix.length, 36); // 6x6 full grid
  assert.equal(workspace.historicalCohortComparison.length, 5); // 2022..2026
  assert.equal(workspace.sectorPerformanceAnalysis.length, 6);
  assert.equal(workspace.trajectories.length, 30);
  assert.ok(workspace.inequality.lorenzCurvePoints.length >= 10);
  assert.ok(workspace.automatedAnalyticalSummaries.length >= 3);
});

test('Research & Intelligence Lab — Advanced ML Validation: 5-fold unseen-village CV, K-Means K=2..6, 5-seed stability ARI, OLS vs 3 naive baselines, and residual diagnostics', () => {
  const mlLab = computeAdvancedMLValidation(DEMO_VILLAGES, DEFAULT_WEIGHTS);
  assert.equal(mlLab.unseenVillageCV.foldsCount, 5);
  assert.equal(mlLab.unseenVillageCV.foldBreakdown.length, 5);
  assert.ok(mlLab.unseenVillageCV.outOfFoldPriorityPredictionMaePts >= 0);
  assert.ok(mlLab.unseenVillageCV.outOfFoldCentroidAssignmentAccuracyPct >= 75);

  assert.equal(mlLab.kMeansConfigComparisons.length, 5); // K = 2, 3, 4, 5, 6
  assert.equal(mlLab.optimalKSelected, 4);
  const k4 = mlLab.kMeansConfigComparisons.find((c) => c.k === 4)!;
  assert.ok(k4.meanSilhouetteScore > 0);
  assert.ok(k4.daviesBouldinIndex > 0);

  assert.equal(mlLab.seedStabilityTrials.length, 5);
  assert.ok(mlLab.meanSeedConcordancePct >= 80);

  assert.equal(mlLab.forecastBaselines.length, 4);
  const olsModel = mlLab.forecastBaselines.find((b) => b.modelName.includes('OLS'))!;
  const naiveModel = mlLab.forecastBaselines.find((b) => b.modelName.includes('Persistence'))!;
  assert.ok(
    olsModel.mae <= naiveModel.mae,
    `Expected OLS holdout MAE (${olsModel.mae}) <= Naive Persistence MAE (${naiveModel.mae})`
  );

  assert.ok(mlLab.residualDiagnostics.durbinWatsonStat > 0);
  assert.equal(mlLab.residualDiagnostics.villageResiduals.length, 30);
  assert.ok(mlLab.modelLimitations.length >= 4);
});

test('Research & Intelligence Lab — Data Source Verification Registry: tracks URLs, publication dates, freshness tiers, history, and blocks unverified sample promotion', () => {
  const registry = buildSourceVerificationRegistry(
    DEMO_VILLAGES,
    DEFAULT_SOURCE_VERIFICATION_HISTORY
  );
  assert.equal(registry.totalRecords, 30);
  assert.equal(
    registry.freshCount + registry.agingCount + registry.staleCount,
    30
  );
  assert.ok(
    registry.records.every(
      (r) =>
        r.originalSourceUrl.startsWith('https://') ||
        r.originalSourceUrl.startsWith('internal://')
    )
  );
  assert.ok(registry.governancePolicyNote.length > 30);

  // Epistemic guardrail test: Simulated/Sample record cannot be promoted to 'Verified Field Survey' without official .gov.in URL
  const blockedTransition = validateSourceVerificationTransition({
    isDemoSample: true,
    newStatus: 'Verified Field Survey',
    originalSourceUrl: 'https://example.org/unverified-sample',
    publicationDate: '2026-03-10',
  });
  assert.equal(blockedTransition.valid, false);

  const validTransition = validateSourceVerificationTransition({
    isDemoSample: false,
    newStatus: 'Verified Field Survey',
    originalSourceUrl: 'https://rdpr.karnataka.gov.in/panchatantra/gp-audit-2026',
    publicationDate: '2026-03-10',
  });
  assert.equal(validTransition.valid, true);
});

test('Research & Intelligence Lab — Reproducible Research Report Generator: builds 9-section academic report, Markdown, and valid PDF 1.4 binary', () => {
  const report = buildReproducibleResearchReport(
    DEMO_VILLAGES,
    DEFAULT_WEIGHTS,
    INITIAL_SCHEME_CHUNKS,
    DEFAULT_INTERVENTIONS,
    DEFAULT_SOURCE_VERIFICATION_HISTORY
  );
  assert.ok(report.reportId.startsWith('RES-'));
  assert.ok(report.executiveSummary.length > 100);
  assert.ok(report.researchQuestion.length > 50);
  assert.equal(report.datasetDescription.cohortSize, 30);
  assert.ok(report.statisticalMethodology.length >= 4);
  assert.ok(report.keyFindingsAndCharts.inequalityFindings.length > 30);
  assert.ok(report.modelEvaluationResults.rag105BenchmarkSummary.length > 30);
  assert.ok(report.limitations.length >= 4);
  assert.ok(report.policyRecommendations.length >= 4);
  assert.ok(report.referencesAndProvenance.length >= 4);

  const md = formatResearchReportMarkdown(report);
  assert.ok(md.includes('## 1. Executive Summary'));
  assert.ok(md.includes('## 9. References & Data Provenance'));

  const pdfBytes = generateResearchReportPdfBytes(report);
  assert.ok(pdfBytes instanceof Uint8Array);
  assert.ok(pdfBytes.byteLength > 2500);
  const header = new TextDecoder().decode(pdfBytes.slice(0, 8));
  assert.equal(header, '%PDF-1.4');
});

test('Production Security Audit & Regression Suite: AES-256-GCM encryption & tamper rejection, upload validation, input sanitization, RBAC redaction, and 8/8 audit checks', () => {
  const secret = 'unit-test-aes-256-gcm-secret-key-2026';
  const payload = JSON.stringify({ villagesCount: 30, checksum: 'graminsight-v3' });
  const envelope = encryptBackupPayloadAES256GCM(payload, secret);

  assert.equal(envelope.algorithm, 'AES-256-GCM');
  const decrypted = decryptBackupPayloadAES256GCM(envelope, secret);
  assert.equal(decrypted, payload);

  // Tamper with authTagHex and verify decryption throws
  const tamperedTag =
    (envelope.authTagHex[0] === 'a' ? 'b' : 'a') + envelope.authTagHex.slice(1);
  assert.throws(() => {
    decryptBackupPayloadAES256GCM({ ...envelope, authTagHex: tamperedTag }, secret);
  }, /authentication tag mismatch|Unsupported state or unable to authenticate data/i);

  // File upload path traversal and executable blocking
  const traversalCheck = validateDatasetUploadPayload({
    fileName: '../../etc/passwd.csv',
    records: [{ id: '1' }],
  });
  assert.equal(traversalCheck.valid, false);

  const exeCheck = validateDatasetUploadPayload({
    fileName: 'payload.exe',
    records: [{ id: '1' }],
  });
  assert.equal(exeCheck.valid, false);

  const validCsvCheck = validateDatasetUploadPayload({
    fileName: 'raichur_villages_2026.csv',
    records: [{ id: 'kar-v01' }],
  });
  assert.equal(validCsvCheck.valid, true);

  // Input sanitization & PII redaction
  const sanitized = sanitizeUntrustedInput('<script>alert(1)</script>javascript:evil()');
  assert.ok(!sanitized.includes('<script>'));
  assert.ok(!sanitized.toLowerCase().includes('javascript:'));

  const redactedForObserver = redactSensitiveRecordForRole(
    { officerEmail: 'pdo.mallapura@karnataka.gov.in' },
    'Academic Research Observer (Read-Only)'
  );
  assert.ok(!redactedForObserver.officerEmail?.includes('pdo.mallapura'));
  assert.ok(redactedForObserver.officerEmail?.includes('***'));

  // Full 8-check automated security regression suite
  const auditSuite = runProductionSecurityAuditSuite(secret);
  assert.equal(auditSuite.totalChecks, 8);
  assert.equal(auditSuite.passedChecks, 8);
  assert.equal(auditSuite.failedChecks, 0);
  assert.equal(auditSuite.overallPassRatePct, 100);
});


