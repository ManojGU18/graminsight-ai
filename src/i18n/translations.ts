import { IndicatorKey, Language, PageId } from '../types/graminsight';

export interface TranslationDictionary {
  appName: string;
  tagline: string;
  demoBanner: string;
  nav: Record<PageId, string>;
  indicators: Record<IndicatorKey, string>;
  common: {
    district: string;
    taluk: string;
    allDistricts: string;
    allTaluks: string;
    searchPlaceholder: string;
    population: string;
    households: string;
    developmentScore: string;
    priorityRank: string;
    criticalIssues: string;
    missingData: string;
    exportCsv: string;
    resetWeights: string;
    simulate: string;
    askAi: string;
    language: string;
    signOut: string;
    signIn: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    appName: 'GramInsight AI',
    tagline: 'Turning Rural Data into Development Decisions',
    demoBanner:
      'Karnataka RDPR Rural Intelligence Registry',
    nav: {
      login: 'Officer Login',
      dashboard: 'Main Dashboard',
      explorer: 'Village Explorer',
      comparison: 'Village Comparison',
      analytics: 'Data Analytics',
      priority: 'Priority Ranking',
      'root-cause': 'Root Cause Intelligence',
      schemes: 'Scheme Intelligence (RAG)',
      assistant: 'GramInsight AI Assistant',
      simulator: 'Budget What-If Simulator',
      'research-lab': 'Research & Intelligence Lab',
      kannada: 'Kannada Language Settings',
      datasets: 'Dataset Management',
      admin: 'Admin Settings',
    },
    indicators: {
      water: 'Drinking Water Availability',
      healthcare: 'Healthcare Accessibility',
      roads: 'Road Connectivity',
      electricity: 'Electricity Reliability',
      education: 'Education Infrastructure',
      sanitation: 'Sanitation & Waste Management',
    },
    common: {
      district: 'District',
      taluk: 'Taluk',
      allDistricts: 'All Districts',
      allTaluks: 'All Taluks',
      searchPlaceholder: 'Search village, taluk, or district...',
      population: 'Population',
      households: 'Households',
      developmentScore: 'Development Score',
      priorityRank: 'Priority Rank',
      criticalIssues: 'Critical Infrastructure Gaps',
      missingData: 'Missing Data (Unrecorded)',
      exportCsv: 'Export CSV Report',
      resetWeights: 'Reset Weights',
      simulate: 'Run Budget Simulation',
      askAi: 'Ask GramInsight AI',
      language: 'Language',
      signOut: 'Switch Officer Profile',
      signIn: 'Enter Platform',
    },
  },
  kn: {
    appName: 'ಗ್ರಾಮಇನ್‌ಸೈಟ್ AI (GramInsight AI)',
    tagline: 'ಗ್ರಾಮೀಣ ದತ್ತಾಂಶದಿಂದ ಅಭಿವೃದ್ಧಿ ನಿರ್ಧಾರಗಳತ್ತ',
    demoBanner:
      'ಕರ್ನಾಟಕ ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ ಮತ್ತು ಪಂಚಾಯತ್ ರಾಜ್ (RDPR) ದತ್ತಾಂಶ ಜಾಲ — 28 ಜಿಲ್ಲೆಗಳ 30 ಗ್ರಾಮ ಪಂಚಾಯತ್‌ಗಳ ಸಮಗ್ರ ವಿಶ್ಲೇಷಣೆ.',
    nav: {
      login: 'ಅಧಿಕಾರಿ ಲಾಗಿನ್',
      dashboard: 'ಮುಖ್ಯ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      explorer: 'ಗ್ರಾಮ ಅನ್ವೇಷಕ',
      comparison: 'ಗ್ರಾಮಗಳ ಹೋಲಿಕೆ',
      analytics: 'ದತ್ತಾಂಶ ವಿಶ್ಲೇಷಣೆ',
      priority: 'ಅಭಿವೃದ್ಧಿ ಆದ್ಯತಾ ಶ್ರೇಣಿ',
      'root-cause': 'ಮೂಲ ಕಾರಣ ವಿಶ್ಲೇಷಣೆ',
      schemes: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಮಾಹಿತಿ (RAG)',
      assistant: 'ಗ್ರಾಮಇನ್‌ಸೈಟ್ AI ಸಹಾಯಕ',
      simulator: 'ಬಜೆಟ್ ವಾಟ್-ಇಫ್ ಸಿಮ್ಯುಲೇಟರ್',
      'research-lab': 'ಸಂಶೋಧನೆ ಮತ್ತು ಬುದ್ಧಿಮತ್ತೆ ಪ್ರಯೋಗಾಲಯ',
      kannada: 'ಕನ್ನಡ ಭಾಷಾ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
      datasets: 'ದತ್ತಾಂಶ ನಿರ್ವಹಣೆ',
      admin: 'ಆಡಳಿತ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    },
    indicators: {
      water: 'ಕುಡಿಯುವ ನೀರಿನ ಲಭ್ಯತೆ',
      healthcare: 'ಆರೋಗ್ಯ ಸೇವೆಗಳ ಲಭ್ಯತೆ',
      roads: 'ರಸ್ತೆ ಸಂಪರ್ಕ',
      electricity: 'ವಿದ್ಯುತ್ ವಿಶ್ವಾಸಾರ್ಹತೆ',
      education: 'ಶಿಕ್ಷಣ ಮೂಲಸೌಕರ್ಯ',
      sanitation: 'ನೈರ್ಮಲ್ಯ ಮತ್ತು ಸ್ವಚ್ಛತೆ',
    },
    common: {
      district: 'ಜಿಲ್ಲೆ',
      taluk: 'ತಾಲ್ಲೂಕು',
      allDistricts: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು',
      allTaluks: 'ಎಲ್ಲಾ ತಾಲ್ಲೂಕುಗಳು',
      searchPlaceholder: 'ಗ್ರಾಮ, ತಾಲ್ಲೂಕು ಅಥವಾ ಜಿಲ್ಲೆ ಹುಡುಕಿ...',
      population: 'ಜನಸಂಖ್ಯೆ',
      households: 'ಕುಟುಂಬಗಳು',
      developmentScore: 'ಅಭಿವೃದ್ಧಿ ಅಂಕ',
      priorityRank: 'ಆದ್ಯತಾ ಶ್ರೇಣಿ',
      criticalIssues: 'ಪ್ರಮುಖ ಮೂಲಸೌಕರ್ಯ ಕೊರತೆಗಳು',
      missingData: 'ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ (ದಾಖಲಾಗಿಲ್ಲ)',
      exportCsv: 'CSV ವರದಿ ಡೌನ್‌ಲೋಡ್',
      resetWeights: 'ತೂಕ ಮರುಹೊಂದಿಸಿ',
      simulate: 'ಬಜೆಟ್ ಸಿಮ್ಯುಲೇಶನ್ ನಡೆಸಿ',
      askAi: 'AI ಸಹಾಯಕರನ್ನು ಕೇಳಿ',
      language: 'ಭಾಷೆ',
      signOut: 'ಅಧಿಕಾರಿ ಖಾತೆ ಬದಲಿಸಿ',
      signIn: 'ವೇದಿಕೆ ಪ್ರವೇಶಿಸಿ',
    },
  },
};

export const KANNADA_SAMPLE_QUESTIONS: { kn: string; en: string; category: string }[] = [
  {
    kn: 'ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ ಕುಡಿಯುವ ನೀರಿನ ಸಮಸ್ಯೆ ಎಲ್ಲಿದೆ ಮತ್ತು ಯಾವ ಗ್ರಾಮಗಳಿಗೆ ತುರ್ತು ಗಮನ ಬೇಕು?',
    en: 'Where is the drinking water problem most acute and which villages need immediate attention?',
    category: 'Drinking Water & Priority',
  },
  {
    kn: 'ಮಲ್ಲಾಪುರ ಮತ್ತು ತಲಕಾಡು ದೊಡ್ಡಿ ಗ್ರಾಮಗಳ ಆರೋಗ್ಯ ಮತ್ತು ರಸ್ತೆ ಸೌಲಭ್ಯಗಳನ್ನು ಹೋಲಿಸಿ.',
    en: 'Compare healthcare and road facilities between Mallapura and Talakadu Doddi.',
    category: 'Village Comparison',
  },
  {
    kn: 'ಕುಡಿಯುವ ನೀರಿನ ಸಮಸ್ಯೆ ಪರಿಹರಿಸಲು ಯಾವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು (JJM) ಮತ್ತು ದಾಖಲೆಗಳು ಬೇಕು?',
    en: 'Which government schemes (JJM) and required documents help resolve drinking water shortages?',
    category: 'Government Scheme RAG',
  },
  {
    kn: 'ರಾಯಚೂರು ಮತ್ತು ಕಲಬುರಗಿ ಜಿಲ್ಲೆಗಳ ಅಭಿವೃದ್ಧಿ ಪ್ರವೃತ್ತಿಯನ್ನು ವಿವರಿಸಿ.',
    en: 'Explain the development trends and infrastructure gaps of Raichur and Kalaburagi districts.',
    category: 'District Analytics',
  },
  {
    kn: 'ಗ್ರಾಮ ಪಂಚಾಯತ್ ಕುಡಿಯುವ ನೀರಿಗೆ ₹20 ಲಕ್ಷ ಹೆಚ್ಚುವರಿ ಅನುದಾನ ನೀಡಿದರೆ ಏನಾಗುತ್ತದೆ?',
    en: 'What happens if the Gram Panchayat allocates an additional ₹20 Lakhs to drinking water?',
    category: 'Budget Simulation',
  },
];
