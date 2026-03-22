/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Baby, Scale, Droplets, Clock, Activity, Copy, X, Info, Calculator, BookOpen, History, Settings, ChevronLeft, ChevronRight, Calendar, Info as InfoIcon, ArrowLeft } from 'lucide-react';
import { format, addDays, subMonths, addYears, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subDays, startOfWeek, endOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import { BottomNav, Header } from './components/layout/AppChrome';
import { getBackTarget, getHeaderSubtitle, getHeaderTitle, type View } from './navigation';
import {
  DEFAULT_APP_PREFERENCES,
  loadAppPreferences,
  saveAppPreferences,
  trackRecentView,
  type AutoSaveModules,
  type ReminderPreferences,
} from './storage/appPreferences';
import { clearCalculatorState, loadCalculatorState, saveCalculatorState } from './storage/calculatorState';
import {
  calculateAlvaradoScore,
  calculateApgarScore,
  assessShockIndex,
  calculateAnionGapCorrected,
  calculateBicarbonateDeficit,
  calculateBishopScore,
  calculateBmi,
  calculateCapurroScore,
  calculateCockcroftGault,
  calculateCurb65Score,
  calculateDysnatremiaResult,
  calculateChildPughScore,
  calculateEgfr,
  calculateFineScore,
  calculateHollidaySegar,
  calculateMeld,
  calculatePsofaScore,
  calculateQsofaScore,
  calculateRansonResult,
  calculateSilvermanScore,
  calculateWellsScore,
  getAlvaradoRisk,
  getApgarInterpretation,
  getBishopInterpretation,
  getCapurroInterpretation,
  getCurb65Interpretation,
  getChildPughInterpretation,
  getEgfrStage,
  getFineClass,
  getPsofaInterpretation,
  getQsofaInterpretation,
  getSilvermanInterpretation,
  getWellsProbability,
} from './calculators/clinicalMath';
import {
  cancelDailyReminder,
  configureDailyReminder,
  configureStatusBar,
  isDailyReminderScheduled,
  scheduleTestNotification,
  shareCurrentModule,
  triggerImpactHaptic,
  triggerSelectionHaptic,
} from './native/mobileFeatures';

const LazyVademecumView = React.lazy(() =>
  import('./views/VademecumView').then((module) => ({ default: module.VademecumView })),
);
const LazyEKGView = React.lazy(() =>
  import('./views/EKGView').then((module) => ({ default: module.EKGView })),
);
const LazyDashboardView = React.lazy(() =>
  import('./views/DashboardView').then((module) => ({ default: module.DashboardView })),
);
const LazyCalculatorsHomeView = React.lazy(() =>
  import('./views/CalculatorsHomeView').then((module) => ({ default: module.CalculatorsHomeView })),
);
const LazyHistoryView = React.lazy(() =>
  import('./views/HistoryView').then((module) => ({ default: module.HistoryView })),
);
const LazySettingsView = React.lazy(() =>
  import('./views/SettingsView').then((module) => ({ default: module.SettingsView })),
);
const LazyNephrologyView = React.lazy(() =>
  import('./views/NephrologyView').then((module) => ({ default: module.NephrologyView })),
);

function ViewLoadingFallback() {
  return (
    <div className="flex-1 px-6 py-8">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-500">
        Cargando módulo...
      </div>
    </div>
  );
}

// --- Types ---

const DEFAULT_BMI_DATA = { weight: '', height: '' };
const DEFAULT_CRCL_DATA = { age: '', weight: '', serumCreatinine: '', gender: 'male' as 'male' | 'female' };
const DEFAULT_TFG_DATA = { age: '', serumCreatinine: '', gender: 'male' as 'male' | 'female', race: 'other' as 'other' | 'black', formula: 'CKD-EPI' as 'CKD-EPI' | 'MDRD' };
const DEFAULT_QSOFA_DATA = { alteredMental: false, respiratoryRate: false, systolicBP: false };
const DEFAULT_ALVARADO_CRITERIA = {
  migratoryPain: false,
  anorexia: false,
  nauseaVomiting: false,
  rlqTenderness: false,
  reboundPain: false,
  elevatedTemp: false,
  leukocytosis: false,
  leftShift: false,
};
const DEFAULT_BISHOP_CRITERIA = {
  dilation: 0,
  effacement: 0,
  station: 0,
  consistency: 0,
  position: 0,
};
const DEFAULT_MALLAMPATI_CLASS = 1;
const DEFAULT_APGAR_CRITERIA = {
  appearance: 2,
  pulse: 2,
  grimace: 2,
  activity: 1,
  respiration: 2,
  timing: '1',
};
const DEFAULT_CURB65_CRITERIA = {
  confusion: false,
  urea: false,
  respiratoryRate: false,
  bloodPressure: false,
  age65: false,
};
const DEFAULT_BRADEN_CRITERIA = {
  sensoryPerception: 4,
  moisture: 4,
  activity: 4,
  mobility: 4,
  nutrition: 4,
  frictionShear: 3,
};
const DEFAULT_RCRI_DATA = {
  highRiskSurgery: false,
  ischemicHeartDisease: false,
  congestiveHeartFailure: false,
  cerebrovascularDisease: false,
  diabetesInsulin: false,
  creatinineAbove2: false,
};
const DEFAULT_RCRI_PATIENT_INFO = {
  patientId: '#992834',
  procedure: 'Vascular Surgery',
};
const DEFAULT_ASA_STATUS_DATA = {
  class: 1,
  isEmergency: false,
};
const DEFAULT_CAPRINI_DATA = {
  age: 0,
  surgeryType: 0,
  recentSurgery: false,
  immobilization: false,
  historyVTE: false,
  familyHistoryVTE: false,
  malignancy: false,
  hypercoagulability: false,
};
const DEFAULT_WELLS_CRITERIA = {
  activeCancer: false,
  paralysis: false,
  bedridden: false,
  localizedTenderness: false,
  entireLegSwollen: false,
  calfSwelling: false,
  pittingEdema: false,
  collateralVeins: false,
  previousDVT: false,
  alternativeDiagnosis: false,
};
const DEFAULT_CAPURRO_CRITERIA = {
  earShape: 0,
  mammaryGland: 0,
  nippleFormation: 0,
  skinTexture: 0,
  plantarCreases: 0,
};
const DEFAULT_SILVERMAN_CRITERIA = {
  chestRetraction: 0,
  intercostalRetraction: 0,
  xiphoidRetraction: 0,
  nasalFlaring: 0,
  expiratoryGrunt: 0,
};
const DEFAULT_CHILD_PUGH_CRITERIA = {
  bilirubin: 1,
  albumin: 1,
  inr: 1,
  ascites: 1,
  encephalopathy: 1,
};
const DEFAULT_PEDIATRIC_GLASGOW_CRITERIA = {
  ocular: 4,
  verbal: 5,
  motor: 6,
};
const DEFAULT_GLASGOW_CRITERIA = {
  ocular: 4,
  verbal: 5,
  motor: 6,
};
const DEFAULT_NIHSS_CRITERIA = {
  loc: 0,
  locQuestions: 0,
  locCommands: 0,
  gaze: 0,
  visual: 0,
  facial: 0,
  motorArmL: 0,
  motorArmR: 0,
  motorLegL: 0,
  motorLegR: 0,
  ataxia: 0,
  sensory: 0,
  language: 0,
  dysarthria: 0,
  extinction: 0,
};
const DEFAULT_HAS_BLED_DATA = {
  hypertension: false,
  renal: false,
  liver: false,
  stroke: false,
  bleeding: false,
  labileInr: false,
  elderly: false,
  drugs: false,
  alcohol: false,
};
const DEFAULT_CHA2DS2_CRITERIA = {
  chf: false,
  htn: false,
  age75: false,
  dm: false,
  stroke: false,
  vascular: false,
  age65: false,
  female: false,
};
const DEFAULT_FENA_DATA = { sNa: '', sCr: '', uNa: '', uCr: '' };
const DEFAULT_FWD_DATA = { sNa: '', targetNa: '140', weight: '', factor: '0.6' };
const DEFAULT_AG_DATA = { na: '', cl: '', hco3: '', albumin: '' };
const DEFAULT_CALCIUM_DATA = { calcium: '', albumin: '' };
const DEFAULT_METABOLIC_ACIDOSIS_DATA = { ph: '', pco2: '', hco3: '' };
const DEFAULT_BILIRUBIN_DATA = {
  ageHours: '',
  totalBilirubin: '',
  gestationalAgeUnder38: false,
  hemolyticDisease: false,
  sepsis: false,
};
const DEFAULT_SHOCK_INDEX_DATA = { fc: '', pas: '' };
const DEFAULT_QTC_DATA = { qt: '', hr: '', gender: 'male' as 'male' | 'female' };
const DEFAULT_MAP_DATA = { sbp: '' as string | number, dbp: '' as string | number };
const DEFAULT_WATER_BALANCE_DATA = {
  intake: { oral: 0, iv: 0, blood: 0, others: 0 },
  output: { urine: 0, stool: 0, drains: 0, insensible: 0 },
};
const DEFAULT_NSQIP_DATA = {
  procedure: 'Laparoscopic Cholecystectomy',
  functionalStatus: 'Independent',
  asaClass: 2,
  diabetes: false,
  hypertension: true,
  smoker: false,
  dyspnea: false,
  steroids: false,
  bleedingDisorder: false,
};
const DEFAULT_PSOFA_CRITERIA = {
  respiratory: 0,
  coagulation: 0,
  hepatic: 0,
  cardiovascular: 0,
  neurologic: 0,
  renal: 0,
};
const DEFAULT_SCARF_SCORE = 1;
const DEFAULT_JONES_CRITERIA = {
  major: { carditis: false, polyarthritis: false, chorea: false, erythema: false, nodules: false },
  minor: { arthralgia: false, fever: false, esr: false, crp: false, pr: false },
  strep: { aslo: false, culture: false, scarlet: false },
};
const DEFAULT_BALLARD_TAB: 'neuromuscular' | 'physical' = 'neuromuscular';
const DEFAULT_BALLARD_SCORES: Record<string, number> = {
  posture: 0,
  squareWindow: 0,
  armRecoil: 0,
  poplitealAngle: 0,
  scarfSign: 0,
  heelToEar: 0,
  skin: 0,
  lanugo: 0,
  plantarSurface: 0,
  breast: 0,
  eyeEar: 0,
  genitals: 0,
};
const DEFAULT_TOTAL_BODY_WATER_DATA = {
  gender: 'male' as 'male' | 'female',
  age: '',
  weight: '',
  height: '',
};
const DEFAULT_CARDIAC_OUTPUT_DATA = {
  vo2: '',
  cao2: '',
  cvo2: '',
  bsa: '1.85',
};
const DEFAULT_ICH_DATA = {
  gcs: 0,
  volume: 0,
  age: 0,
  infratentorial: 0,
  ivh: 0,
};
const DEFAULT_NEONATAL_FLUID_DATA = {
  weight: 3.45,
  birthWeight: 3.2,
  age: 1,
  tfiGoal: 70,
  classification: 'Term' as 'Term' | 'Preterm' | 'Macrosomic',
  conditions: [] as string[],
  girGoal: 6.0,
  naGoal: 3.0,
  kGoal: 2.0,
  caGoal: 200,
  mgGoal: 40,
};
const DEFAULT_URINE_OUTPUT_DATA = { volume: '', weight: '', hours: '' };
const DEFAULT_BURN_CALC_DATA = {
  weight: 70,
  zones: {
    head: false,
    torsoFront: false,
    torsoBack: false,
    leftArm: false,
    rightArm: false,
    perineum: false,
    leftLeg: false,
    rightLeg: false,
  },
};
const DEFAULT_PEDIATRIC_BURN_CALC_DATA = {
  weight: 10,
  parklandConstant: 4,
  zones: {
    head: false,
    trunk: false,
    arms: false,
    legs: false,
  },
};
const DEFAULT_RANSON_DATA = {
  admission: {
    age: false,
    wbc: false,
    glucose: false,
    ast: false,
    ldh: false,
  },
  hours48: {
    hctDrop: false,
    bunIncrease: false,
    calcium: false,
    pao2: false,
    baseDeficit: false,
    fluidSequestration: false,
  },
};
const DEFAULT_BSA_DATA = { weight: '', height: '' };
const DEFAULT_PEDIATRIC_DOSAGE_DATA = { weight: '', desiredDose: '', concentration: '' };
const DEFAULT_PERCENTILES_DATA = { gender: 'male', age: '', weight: '', height: '' };
const DEFAULT_WOOD_DOWNES_CRITERIA = {
  wheezing: 0,
  retractions: 0,
  airEntry: 0,
  respiratoryRate: 0,
  heartRate: 0,
  cyanosis: 0,
};
const DEFAULT_DYSNATREMIA_DATA = {
  gender: 'male',
  weight: 70,
  ageGroup: '<65',
  currentNa: 125,
  targetNa: 135,
  infusionNa: 154,
};
const DEFAULT_BICARBONATE_DEFICIT_DATA = { weight: '', currentHCO3: '', targetHCO3: '24' };
const DEFAULT_MELD_DATA = {
  bilirubin: '',
  inr: '',
  creatinine: '',
  sodium: '',
  dialysis: false,
};
const DEFAULT_HOLLIDAY_WEIGHT: number | '' = '';
const DEFAULT_FINE_CRITERIA = {
  age: 0,
  isFemale: false,
  isNursingHome: false,
  neoplasia: false,
  liverDisease: false,
  chf: false,
  cvd: false,
  renalDisease: false,
  alteredMentalStatus: false,
  respiratoryRate: false,
  systolicBP: false,
  temperature: false,
  pulse: false,
  ph: false,
  bun: false,
  sodium: false,
  glucose: false,
  hematocrit: false,
  po2: false,
  pleuralEffusion: false,
};
const MODULE_PREFERENCE_ITEMS: Array<{ key: keyof AutoSaveModules; label: string; description: string }> = [
  { key: 'coreVitals', label: 'Signos vitales y balance', description: 'IMC, PAM, índice de choque, diuresis y balance hídrico.' },
  { key: 'renalMetabolic', label: 'Renal y metabólico', description: 'CrCl, TFG, FENa, agua libre, anion gap, calcio y acidosis.' },
  { key: 'cardiovascularScores', label: 'Cardiovascular y trombosis', description: 'HAS-BLED, CHA2DS2-VASc, RCRI, NSQIP, Caprini y Wells.' },
  { key: 'neuroScores', label: 'Neurológico', description: 'Glasgow, NIHSS e ICH.' },
  { key: 'surgeryTrauma', label: 'Cirugía y trauma', description: 'Alvarado, Bishop, Mallampati, Braden, Ranson y quemaduras.' },
  { key: 'pediatricsNeonatal', label: 'Pediatría y neonatología', description: 'APGAR, Capurro, Silverman, pSOFA, Ballard y líquidos neonatales.' },
  { key: 'respiratoryInfectious', label: 'Respiratorio e infeccioso', description: 'CURB-65, FINE y criterios de Jones.' },
  { key: 'obstetricsGynecology', label: 'Obstetricia y ginecología', description: 'Edad gestacional y regla de Naegele.' },
  { key: 'gastroHepatic', label: 'Gastro-hepático', description: 'Child-Pugh, MELD y bilirrubina neonatal.' },
];
const createDefaultGestationalDate = () => new Date(2023, 9, 1);

// --- AI Feature Components ---

// --- Main App ---

export default function App() {
  const [view, setView] = useState<View>('dashboard');
  const [recentViews, setRecentViews] = useState<View[]>([]);
  const [autoResumeLastView, setAutoResumeLastView] = useState(true);
  const [autoSaveModules, setAutoSaveModules] = useState<AutoSaveModules>(DEFAULT_APP_PREFERENCES.autoSaveModules);
  const [reminders, setReminders] = useState<ReminderPreferences>(DEFAULT_APP_PREFERENCES.reminders);
  const [reminderScheduled, setReminderScheduled] = useState<boolean | null>(null);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [calculatorStateLoaded, setCalculatorStateLoaded] = useState(false);
  const [alvaradoCriteria, setAlvaradoCriteria] = useState(DEFAULT_ALVARADO_CRITERIA);

  const [bishopCriteria, setBishopCriteria] = useState(DEFAULT_BISHOP_CRITERIA);

  const [mallampatiClass, setMallampatiClass] = useState<number>(DEFAULT_MALLAMPATI_CLASS);

  const [apgarCriteria, setApgarCriteria] = useState(DEFAULT_APGAR_CRITERIA);

  const [curb65Criteria, setCurb65Criteria] = useState(DEFAULT_CURB65_CRITERIA);

  const [rcriData, setRcriData] = useState(DEFAULT_RCRI_DATA);

  const [rcriPatientInfo, setRcriPatientInfo] = useState(DEFAULT_RCRI_PATIENT_INFO);

  const [bradenCriteria, setBradenCriteria] = useState(DEFAULT_BRADEN_CRITERIA);

  const [asaStatusData, setAsaStatusData] = useState(DEFAULT_ASA_STATUS_DATA);

  const [nsqipData, setNsqipData] = useState(DEFAULT_NSQIP_DATA);

  const [capriniData, setCapriniData] = useState(DEFAULT_CAPRINI_DATA);

  const [wellsCriteria, setWellsCriteria] = useState(DEFAULT_WELLS_CRITERIA);

  const [capurroCriteria, setCapurroCriteria] = useState(DEFAULT_CAPURRO_CRITERIA);

  const [silvermanCriteria, setSilvermanCriteria] = useState(DEFAULT_SILVERMAN_CRITERIA);

  const [childPughCriteria, setChildPughCriteria] = useState(DEFAULT_CHILD_PUGH_CRITERIA);

  const childPughScore = useMemo(() => {
    return calculateChildPughScore(childPughCriteria);
  }, [childPughCriteria]);

  const childPughInterpretation = useMemo(() => {
    const interpretation = getChildPughInterpretation(childPughScore);
    if (interpretation.class === 'Clase A') {
      return { class: 'Clase A', state: 'Buen estado', survival1: '100%', survival2: '85%', color: 'bg-emerald-500' };
    }
    if (interpretation.class === 'Clase B') {
      return { class: 'Clase B', state: 'Compromiso moderado', survival1: '80%', survival2: '60%', color: 'bg-amber-500' };
    }
    return { class: 'Clase C', state: 'Descompensación grave', survival1: '45%', survival2: '35%', color: 'bg-rose-500' };
  }, [childPughScore]);

  const resetChildPugh = () => setChildPughCriteria(DEFAULT_CHILD_PUGH_CRITERIA);

  const [pediatricGlasgowCriteria, setPediatricGlasgowCriteria] = useState(DEFAULT_PEDIATRIC_GLASGOW_CRITERIA);

  const pediatricGlasgowScore = useMemo(() => {
    return pediatricGlasgowCriteria.ocular + pediatricGlasgowCriteria.verbal + pediatricGlasgowCriteria.motor;
  }, [pediatricGlasgowCriteria]);

  const pediatricGlasgowInterpretation = useMemo(() => {
    if (pediatricGlasgowScore >= 13) return { label: 'Traumatismo Leve', color: 'bg-primary' };
    if (pediatricGlasgowScore >= 9) return { label: 'Traumatismo Moderado', color: 'bg-amber-500' };
    return { label: 'Traumatismo Grave', color: 'bg-rose-600' };
  }, [pediatricGlasgowScore]);

  const resetPediatricGlasgow = () => setPediatricGlasgowCriteria(DEFAULT_PEDIATRIC_GLASGOW_CRITERIA);

  const [glasgowCriteria, setGlasgowCriteria] = useState(DEFAULT_GLASGOW_CRITERIA);

  const glasgowScore = useMemo(() => {
    return glasgowCriteria.ocular + glasgowCriteria.verbal + glasgowCriteria.motor;
  }, [glasgowCriteria]);

  const glasgowInterpretation = useMemo(() => {
    if (glasgowScore >= 13) return { label: 'Traumatismo Leve', color: 'bg-primary' };
    if (glasgowScore >= 9) return { label: 'Traumatismo Moderado', color: 'bg-amber-500' };
    return { label: 'Traumatismo Grave', color: 'bg-rose-600' };
  }, [glasgowScore]);

  const resetGlasgow = () => setGlasgowCriteria(DEFAULT_GLASGOW_CRITERIA);
  const [nihssCriteria, setNihssCriteria] = useState(DEFAULT_NIHSS_CRITERIA);

  const [cha2ds2Criteria, setCha2ds2Criteria] = useState(DEFAULT_CHA2DS2_CRITERIA);

  const cha2ds2Score = useMemo(() => {
    let score = 0;
    if (cha2ds2Criteria.chf) score += 1;
    if (cha2ds2Criteria.htn) score += 1;
    if (cha2ds2Criteria.age75) score += 2;
    if (cha2ds2Criteria.dm) score += 1;
    if (cha2ds2Criteria.stroke) score += 2;
    if (cha2ds2Criteria.vascular) score += 1;
    if (cha2ds2Criteria.age65) score += 1;
    if (cha2ds2Criteria.female) score += 1;
    return score;
  }, [cha2ds2Criteria]);

  const cha2ds2Risk = useMemo(() => {
    const risks: { [key: number]: string } = {
      0: '0%',
      1: '1.3%',
      2: '2.2%',
      3: '3.2%',
      4: '4.0%',
      5: '6.7%',
      6: '9.8%',
      7: '9.6%',
      8: '6.7%',
      9: '15.2%'
    };
    return risks[cha2ds2Score] || '15.2%';
  }, [cha2ds2Score]);

  const cha2ds2Interpretation = useMemo(() => {
    const score = cha2ds2Score;
    const isFemale = cha2ds2Criteria.female;
    
    if ((!isFemale && score === 0) || (isFemale && score === 1)) {
      return "Puntuación 0 (Varones) o 1 (Mujeres): Bajo riesgo. No se recomienda tratamiento antitrombótico o ácido acetilsalicílico.";
    } else if ((!isFemale && score === 1) || (isFemale && score === 2)) {
      return "Puntuación 1 (Varones) o 2 (Mujeres): Riesgo intermedio. Se debe considerar la anticoagulación oral (preferiblemente ACOD).";
    } else {
      return "Puntuación ≥ 2 (Varones) o ≥ 3 (Mujeres): Alto riesgo. Se recomienda anticoagulación oral (preferiblemente ACOD).";
    }
  }, [cha2ds2Score, cha2ds2Criteria.female]);

  const resetCha2ds2 = () => setCha2ds2Criteria(DEFAULT_CHA2DS2_CRITERIA);

  const nihssScore = useMemo(() => {
    return Object.values(nihssCriteria).reduce((acc: number, val) => acc + (val as number), 0);
  }, [nihssCriteria]);

  const nihssInterpretation = useMemo(() => {
    if (nihssScore === 0) return { label: 'Sin síntomas de ictus', color: 'bg-emerald-500' };
    if (nihssScore <= 4) return { label: 'Ictus Leve', color: 'bg-blue-500' };
    if (nihssScore <= 15) return { label: 'Ictus Moderado', color: 'bg-amber-500' };
    if (nihssScore <= 20) return { label: 'Ictus Moderado-Grave', color: 'bg-orange-500' };
    return { label: 'Ictus Grave', color: 'bg-rose-600' };
  }, [nihssScore]);

  const resetNihss = () => setNihssCriteria(DEFAULT_NIHSS_CRITERIA);

  const [bmiData, setBmiData] = useState(DEFAULT_BMI_DATA);
  const bmiResult = useMemo(() => {
    const w = parseFloat(bmiData.weight);
    const h = parseFloat(bmiData.height);
    const result = calculateBmi(w, h);
    return result ?? 0;
  }, [bmiData]);

  const bmiInterpretation = useMemo(() => {
    if (bmiResult === 0) return { label: 'Ingrese datos', color: 'text-slate-400', bg: 'bg-slate-100', category: '' };
    if (bmiResult < 18.5) return { label: 'Bajo peso', color: 'text-blue-600', bg: 'bg-blue-100', category: 'Bajo' };
    if (bmiResult < 25) return { label: 'Peso Normal', color: 'text-green-600', bg: 'bg-green-100', category: 'Normal' };
    if (bmiResult < 30) return { label: 'Sobrepeso', color: 'text-yellow-600', bg: 'bg-yellow-100', category: 'Sobrepeso' };
    return { label: 'Obesidad', color: 'text-rose-600', bg: 'bg-rose-100', category: 'Obeso' };
  }, [bmiResult]);

  const resetBmi = () => setBmiData(DEFAULT_BMI_DATA);

  const [crClData, setCrClData] = useState(DEFAULT_CRCL_DATA);
  const crClResult = useMemo(() => {
    const age = parseFloat(crClData.age);
    const weight = parseFloat(crClData.weight);
    const crS = parseFloat(crClData.serumCreatinine);
    const result = calculateCockcroftGault(age, weight, crS, crClData.gender);
    return result ?? 0;
  }, [crClData]);

  const crClInterpretation = useMemo(() => {
    if (crClResult === 0) return { label: 'Ingrese datos', color: 'bg-slate-100', text: 'text-slate-500' };
    if (crClResult >= 90) return { label: 'Función Renal Normal', color: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', dot: 'bg-green-500' };
    if (crClResult >= 60) return { label: 'Levemente disminuida', color: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-400', dot: 'bg-blue-500' };
    if (crClResult >= 30) return { label: 'Moderadamente disminuida', color: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-400', dot: 'bg-amber-500' };
    if (crClResult >= 15) return { label: 'Gravemente disminuida', color: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400', dot: 'bg-orange-500' };
    return { label: 'Fallo renal', color: 'bg-rose-100 dark:bg-rose-900/30', text: 'text-rose-700 dark:text-rose-400', dot: 'bg-rose-500' };
  }, [crClResult]);

  const resetCrCl = () => setCrClData(DEFAULT_CRCL_DATA);

  // FeNa State and Logic
  const [fenaData, setFenaData] = useState(DEFAULT_FENA_DATA);
  const fenaResult = useMemo(() => {
    const { sNa, sCr, uNa, uCr } = fenaData;
    const sna = parseFloat(sNa);
    const scr = parseFloat(sCr);
    const una = parseFloat(uNa);
    const ucr = parseFloat(uCr);
    if (isNaN(sna) || isNaN(scr) || isNaN(una) || isNaN(ucr) || sna <= 0 || ucr <= 0) return 0;
    return ((una * scr) / (sna * ucr)) * 100;
  }, [fenaData]);

  const fenaInterpretation = useMemo(() => {
    if (fenaResult === 0) return null;
    if (fenaResult < 1) {
      return {
        label: 'Prerrenal',
        desc: 'Sugiere hipovolemia, insuficiencia cardíaca o cirrosis (el riñón conserva sodio).',
        color: 'border-emerald-200 bg-emerald-50 text-emerald-800'
      };
    } else if (fenaResult >= 1 && fenaResult <= 2) {
      return {
        label: 'Indeterminado',
        desc: 'Zona gris. Requiere correlación clínica y otros parámetros.',
        color: 'border-amber-200 bg-amber-50 text-amber-800'
      };
    } else {
      return {
        label: 'Intrínseco (NTA)',
        desc: 'Sugiere Necrosis Tubular Aguda o daño renal directo (el riñón pierde sodio).',
        color: 'border-red-200 bg-red-50 text-red-800'
      };
    }
  }, [fenaResult]);

  const resetFena = () => setFenaData(DEFAULT_FENA_DATA);

  // Free Water Deficit State and Logic
  const [fwdData, setFwdData] = useState(DEFAULT_FWD_DATA);
  const fwdResult = useMemo(() => {
    const sNa = parseFloat(fwdData.sNa);
    const targetNa = parseFloat(fwdData.targetNa);
    const weight = parseFloat(fwdData.weight);
    const factor = parseFloat(fwdData.factor);

    if (isNaN(sNa) || isNaN(targetNa) || isNaN(weight) || isNaN(factor) || targetNa <= 0) return 0;
    
    const act = weight * factor;
    const deficit = act * ((sNa / targetNa) - 1);
    return deficit > 0 ? deficit : 0;
  }, [fwdData]);

  const resetFwd = () => setFwdData(DEFAULT_FWD_DATA);

  // pSOFA State and Logic
  const [psofaCriteria, setPsofaCriteria] = useState(DEFAULT_PSOFA_CRITERIA);

  const psofaScore = useMemo(() => calculatePsofaScore(psofaCriteria), [psofaCriteria]);

  const psofaInterpretation = useMemo(() => {
    const base = getPsofaInterpretation(psofaScore);
    if (base.label === 'Sin disfunción') return { ...base, color: 'bg-emerald-500' };
    if (base.label === 'Riesgo Bajo') return { ...base, color: 'bg-blue-500' };
    if (base.label === 'Riesgo Moderado') return { ...base, color: 'bg-amber-500' };
    return { ...base, color: 'bg-rose-600' };
  }, [psofaScore]);

  const resetPsofa = () => setPsofaCriteria(DEFAULT_PSOFA_CRITERIA);

  // Scarf Sign State and Logic
  const [scarfScore, setScarfScore] = useState<number>(DEFAULT_SCARF_SCORE);
  const resetScarf = () => setScarfScore(DEFAULT_SCARF_SCORE);

  // Jones Criteria State and Logic
  const [jonesCriteria, setJonesCriteria] = useState(DEFAULT_JONES_CRITERIA);

  const jonesResult = useMemo(() => {
    const majorCount = Object.values(jonesCriteria.major).filter(Boolean).length;
    const minorCount = Object.values(jonesCriteria.minor).filter(Boolean).length;
    const hasStrep = Object.values(jonesCriteria.strep).some(Boolean);

    if (!hasStrep) return { diagnosis: 'Probabilidad Baja', detail: 'Se requiere evidencia de infección estreptocócica previa.', color: 'bg-blue-600' };
    
    if (majorCount >= 2 || (majorCount === 1 && minorCount >= 2)) {
      return { diagnosis: 'Probabilidad Alta', detail: 'Cumple criterios para Fiebre Reumática inicial.', color: 'bg-emerald-600' };
    }

    return { diagnosis: 'Probabilidad Baja', detail: 'No cumple criterios suficientes (2 mayores ó 1 mayor y 2 menores).', color: 'bg-blue-600' };
  }, [jonesCriteria]);

  const resetJones = () => setJonesCriteria(DEFAULT_JONES_CRITERIA);

  // Ballard Test State and Logic
  const [ballardTab, setBallardTab] = useState<'neuromuscular' | 'physical'>(DEFAULT_BALLARD_TAB);
  const [ballardScores, setBallardScores] = useState<Record<string, number>>(DEFAULT_BALLARD_SCORES);

  const ballardTotal = useMemo(() => {
    return Object.values(ballardScores).reduce((acc: number, curr: number) => acc + curr, 0);
  }, [ballardScores]);

  const ballardWeeks = useMemo(() => {
    // Formula: Weeks = (Score * 0.4) + 24
    return Math.round((ballardTotal * 0.4 + 24) * 10) / 10;
  }, [ballardTotal]);

  const resetBallard = () => setBallardScores(DEFAULT_BALLARD_SCORES);

  // HAS-BLED State and Logic
  const [hasBledData, setHasBledData] = useState(DEFAULT_HAS_BLED_DATA);

  const hasBledScore = useMemo(() => {
    return Object.values(hasBledData).filter(Boolean).length;
  }, [hasBledData]);

  const hasBledResult = useMemo(() => {
    const riskMap: Record<number, string> = {
      0: '1.13%',
      1: '1.02%',
      2: '1.88%',
      3: '3.74%',
      4: '8.70%',
      5: '12.50%',
      6: 'No data',
      7: 'No data',
      8: 'No data',
      9: 'No data'
    };
    
    const risk = riskMap[hasBledScore] || 'Riesgo Elevado';
    
    if (hasBledScore >= 3) {
      return {
        label: 'Riesgo Alto',
        desc: 'Puntaje ≥ 3. Se recomienda precaución extrema y revisiones regulares.',
        color: 'text-red-600 dark:text-red-400',
        risk: risk,
        bg: 'bg-red-50 dark:bg-red-900/20'
      };
    } else {
      return {
        label: 'Riesgo Bajo / Moderado',
        desc: 'Puntaje 0-2. Se recomienda seguimiento estándar.',
        color: 'text-emerald-600 dark:text-emerald-400',
        risk: risk,
        bg: 'bg-emerald-50 dark:bg-emerald-900/20'
      };
    }
  }, [hasBledScore]);

  const resetHasBled = () => setHasBledData(DEFAULT_HAS_BLED_DATA);

  // Anion Gap State and Logic
  const [agData, setAgData] = useState(DEFAULT_AG_DATA);
  const agResult = useMemo(() => {
    const { na, cl, hco3, albumin } = agData;
    const n = parseFloat(na);
    const c = parseFloat(cl);
    const h = parseFloat(hco3);
    const alb = parseFloat(albumin);
    const result = calculateAnionGapCorrected(n, c, h, Number.isNaN(alb) ? undefined : alb);
    return result ?? 0;
  }, [agData]);

  const agInterpretation = useMemo(() => {
    if (agResult === 0) return null;
    if (agResult > 12) {
      return {
        label: 'Elevado',
        desc: 'Acidosis con brecha aniónica elevada (MUDPILES: Metanol, Uremia, DKA, etc.).',
        color: 'border-red-200 bg-red-50 text-red-800'
      };
    } else if (agResult < 8) {
      return {
        label: 'Bajo',
        desc: 'Poco común. Puede deberse a hipoalbuminemia, mieloma múltiple o intoxicación por litio.',
        color: 'border-amber-200 bg-amber-50 text-amber-800'
      };
    } else {
      return {
        label: 'Normal',
        desc: 'Acidosis hiperclorémica o brecha aniónica normal (pérdidas GI, RTA).',
        color: 'border-emerald-200 bg-emerald-50 text-emerald-800'
      };
    }
  }, [agResult]);

  const resetAg = () => setAgData(DEFAULT_AG_DATA);

  const [tfgData, setTfgData] = useState(DEFAULT_TFG_DATA);
  const tfgResult = useMemo(() => {
    const age = parseFloat(tfgData.age);
    const crS = parseFloat(tfgData.serumCreatinine);
    const result = calculateEgfr(age, crS, tfgData.gender, tfgData.race, tfgData.formula);
    return result ?? 0;
  }, [tfgData]);

  const tfgInterpretation = useMemo(() => {
    const stage = getEgfrStage(tfgResult);
    if (!stage) return null;
    if (stage.stage === 'G1' || stage.stage === 'G2') {
      return { ...stage, color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' };
    }
    if (stage.stage === 'G3a') {
      return { ...stage, color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400' };
    }
    if (stage.stage === 'G3b') {
      return { ...stage, color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' };
    }
    if (stage.stage === 'G4') {
      return { ...stage, color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' };
    }
    return { ...stage, color: 'bg-red-200 text-red-800 dark:bg-red-900/60 dark:text-red-300' };
  }, [tfgResult]);

  const resetTfg = () => setTfgData(DEFAULT_TFG_DATA);

  const [calciumData, setCalciumData] = useState(DEFAULT_CALCIUM_DATA);

  const calciumResult = useMemo(() => {
    const ca = parseFloat(calciumData.calcium);
    const alb = parseFloat(calciumData.albumin);
    if (isNaN(ca) || isNaN(alb)) return 0;
    return ca + (0.8 * (4.0 - alb));
  }, [calciumData]);

  const resetCalcium = () => setCalciumData(DEFAULT_CALCIUM_DATA);
  
  const [metabolicAcidosisData, setMetabolicAcidosisData] = useState(DEFAULT_METABOLIC_ACIDOSIS_DATA);

  const metabolicAcidosisResult = useMemo(() => {
    const ph = parseFloat(metabolicAcidosisData.ph);
    const pco2 = parseFloat(metabolicAcidosisData.pco2);
    const hco3 = parseFloat(metabolicAcidosisData.hco3);

    if (isNaN(ph) || isNaN(pco2) || isNaN(hco3)) return null;

    // Winter's Formula: Expected pCO2 = (1.5 * HCO3) + 8 ± 2
    const expectedPco2Base = (1.5 * hco3) + 8;
    const expectedPco2Min = expectedPco2Base - 2;
    const expectedPco2Max = expectedPco2Base + 2;

    let interpretation = "";
    if (pco2 > expectedPco2Max) {
      interpretation = "Acidosis Respiratoria Concomitante";
    } else if (pco2 < expectedPco2Min) {
      interpretation = "Alcalosis Respiratoria Concomitante";
    } else {
      interpretation = "Compensación Respiratoria Adecuada";
    }

    return {
      expectedPco2Min,
      expectedPco2Max,
      interpretation
    };
  }, [metabolicAcidosisData]);

  const resetMetabolicAcidosis = () => setMetabolicAcidosisData(DEFAULT_METABOLIC_ACIDOSIS_DATA);

  const [bilirubinData, setBilirubinData] = useState(DEFAULT_BILIRUBIN_DATA);

  const bilirubinResult = useMemo(() => {
    const age = parseFloat(bilirubinData.ageHours);
    const bili = parseFloat(bilirubinData.totalBilirubin);
    if (isNaN(age) || isNaN(bili)) return null;

    const hasRiskFactors = bilirubinData.gestationalAgeUnder38 || bilirubinData.hemolyticDisease || bilirubinData.sepsis;

    // Simplified AAP 2022 thresholds for Phototherapy (mg/dL)
    // These are approximations for the purpose of the UI
    let photoThreshold = 0;
    let exangThreshold = 0;

    if (age < 24) {
      photoThreshold = hasRiskFactors ? 5 : 7;
      exangThreshold = photoThreshold + 5;
    } else if (age < 48) {
      photoThreshold = hasRiskFactors ? 9 : 11;
      exangThreshold = photoThreshold + 5;
    } else if (age < 72) {
      photoThreshold = hasRiskFactors ? 12 : 14;
      exangThreshold = photoThreshold + 5;
    } else {
      photoThreshold = hasRiskFactors ? 14 : 17;
      exangThreshold = photoThreshold + 5;
    }

    let recommendation = "";
    let status = "normal"; // normal, photo, exang
    if (bili >= exangThreshold) {
      recommendation = "Se recomienda EXANGUINOTRANSFUSIÓN inmediata y fototerapia intensiva.";
      status = "exang";
    } else if (bili >= photoThreshold) {
      recommendation = "Se recomienda FOTOTERAPIA intensiva.";
      status = "photo";
    } else {
      recommendation = "Niveles por debajo del umbral de tratamiento. Continuar observación.";
      status = "normal";
    }

    return {
      photoThreshold,
      exangThreshold,
      recommendation,
      status,
      percent: Math.min(100, (bili / 25) * 100) // for the visual chart
    };
  }, [bilirubinData]);

  const resetBilirubin = () => setBilirubinData(DEFAULT_BILIRUBIN_DATA);

  const [shockIndexData, setShockIndexData] = useState(DEFAULT_SHOCK_INDEX_DATA);

  const shockIndexResult = useMemo(() => {
    const fc = parseFloat(shockIndexData.fc);
    const pas = parseFloat(shockIndexData.pas);
    const assessed = assessShockIndex(fc, pas);
    if (!assessed) return null;

    const si = assessed.si;
    const interpretation =
      assessed.band === 'normal' ? 'Normal' :
      assessed.band === 'occult_shock' ? 'Shock Oculto'
      : 'Shock Grave';
    const color =
      assessed.band === 'normal' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
      assessed.band === 'occult_shock' ? 'bg-amber-50 text-amber-700 border-amber-100'
      : 'bg-red-50 text-red-700 border-red-100';
    const icon =
      assessed.band === 'normal' ? 'check_circle' :
      assessed.band === 'occult_shock' ? 'visibility'
      : 'priority_high';

    return {
      si: si.toFixed(2),
      interpretation,
      color,
      icon,
      percent: Math.min(100, (si / 1.2) * 100)
    };
  }, [shockIndexData]);

  const resetShockIndex = () => setShockIndexData(DEFAULT_SHOCK_INDEX_DATA);

  // qSOFA Score State
  const [qsofaData, setQsofaData] = useState(DEFAULT_QSOFA_DATA);

  const qsofaScore = useMemo(() => calculateQsofaScore(qsofaData), [qsofaData]);

  const resetQsofa = () => {
    setQsofaData(DEFAULT_QSOFA_DATA);
  };

  // Total Body Water State
  const [totalBodyWaterData, setTotalBodyWaterData] = useState(DEFAULT_TOTAL_BODY_WATER_DATA);

  const totalBodyWaterResult = useMemo(() => {
    const age = parseFloat(totalBodyWaterData.age);
    const weight = parseFloat(totalBodyWaterData.weight);
    const height = parseFloat(totalBodyWaterData.height);

    if (isNaN(age) || isNaN(weight) || isNaN(height)) return null;

    let act = 0;
    if (totalBodyWaterData.gender === 'male') {
      act = 2.447 - (0.09156 * age) + (0.1074 * height) + (0.3362 * weight);
    } else {
      act = -2.097 + (0.1069 * height) + (0.2466 * weight);
    }

    const percentage = (act / weight) * 100;

    return {
      liters: act.toFixed(1),
      percentage: percentage.toFixed(0),
      isNormal: percentage >= 50 && percentage <= 60 // General range for adults
    };
  }, [totalBodyWaterData]);

  const resetTotalBodyWater = () => {
    setTotalBodyWaterData(DEFAULT_TOTAL_BODY_WATER_DATA);
  };

  // Cardiac Output State
  const [cardiacOutputData, setCardiacOutputData] = useState(DEFAULT_CARDIAC_OUTPUT_DATA);

  const cardiacOutputResult = useMemo(() => {
    const vo2 = parseFloat(cardiacOutputData.vo2);
    const cao2 = parseFloat(cardiacOutputData.cao2);
    const cvo2 = parseFloat(cardiacOutputData.cvo2);
    const bsa = parseFloat(cardiacOutputData.bsa);

    if (isNaN(vo2) || isNaN(cao2) || isNaN(cvo2) || cao2 <= cvo2) return null;

    const co = vo2 / ((cao2 - cvo2) * 10);
    const ci = isNaN(bsa) || bsa === 0 ? null : co / bsa;

    return {
      co: co.toFixed(1),
      ci: ci ? ci.toFixed(1) : null,
      isNormal: co >= 4.0 && co <= 8.0,
      isCiNormal: ci ? ci >= 2.5 && ci <= 4.0 : null
    };
  }, [cardiacOutputData]);

  const resetCardiacOutput = () => {
    setCardiacOutputData(DEFAULT_CARDIAC_OUTPUT_DATA);
  };

  // QTc Calculator State
  const [qtcData, setQtcData] = useState(DEFAULT_QTC_DATA);

  const qtcResults = useMemo(() => {
    const qt = parseFloat(qtcData.qt);
    const hr = parseFloat(qtcData.hr);

    if (isNaN(qt) || isNaN(hr) || hr <= 0) return null;

    const rr = 60 / hr; // RR interval in seconds
    const qtSec = qt / 1000; // QT in seconds

    const bazett = (qtSec / Math.sqrt(rr)) * 1000;
    const fridericia = (qtSec / Math.pow(rr, 1/3)) * 1000;
    const framingham = (qtSec + 0.154 * (1 - rr)) * 1000;

    const isBazettNormal = qtcData.gender === 'male' ? bazett <= 450 : bazett <= 470;
    const isFridericiaNormal = qtcData.gender === 'male' ? fridericia <= 450 : fridericia <= 470;
    const isFraminghamNormal = qtcData.gender === 'male' ? framingham <= 450 : framingham <= 470;

    return {
      bazett: Math.round(bazett),
      fridericia: Math.round(fridericia),
      framingham: Math.round(framingham),
      isBazettNormal,
      isFridericiaNormal,
      isFraminghamNormal,
      isHighRisk: bazett > 500
    };
  }, [qtcData]);

  const resetQtc = () => {
    setQtcData(DEFAULT_QTC_DATA);
  };

  // ICH Score State
  const [ichData, setIchData] = useState(DEFAULT_ICH_DATA);

  const ichResults = useMemo(() => {
    const score = ichData.gcs + ichData.volume + ichData.age + ichData.infratentorial + ichData.ivh;
    
    const mortalityMap: Record<number, string> = {
      0: '0%',
      1: '13%',
      2: '26%',
      3: '72%',
      4: '97%',
      5: '100%',
      6: '100%'
    };

    let risk = 'Riesgo Bajo';
    let riskColor = 'bg-emerald-500';
    if (score >= 4) {
      risk = 'Riesgo Alto';
      riskColor = 'bg-red-600';
    } else if (score >= 2) {
      risk = 'Riesgo Intermedio';
      riskColor = 'bg-amber-500';
    }

    return {
      score,
      mortality: mortalityMap[score],
      risk,
      riskColor
    };
  }, [ichData]);

  const resetIch = () => {
    setIchData(DEFAULT_ICH_DATA);
  };

  const qsofaInterpretation = useMemo(() => {
    if (getQsofaInterpretation(qsofaScore).risk === 'ALTO RIESGO') {
      return {
        risk: 'ALTO RIESGO',
        color: 'text-red-600 bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800',
        recommendation: 'El puntaje ≥ 2 indica un alto riesgo de malos resultados. Evaluar disfunción orgánica.'
      };
    }
    return {
      risk: 'BAJO RIESGO',
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800',
      recommendation: 'El puntaje < 2 indica un riesgo menor, pero se debe mantener la vigilancia clínica.'
    };
  }, [qsofaScore]);

  const [gestationalCalendarDate, setGestationalCalendarDate] = useState(createDefaultGestationalDate);
  const [gestationalFUR, setGestationalFUR] = useState<Date | null>(createDefaultGestationalDate);

  const gestationalAgeResult = useMemo(() => {
    if (!gestationalFUR) return null;
    const fur = gestationalFUR;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const diffDays = differenceInDays(today, fur);
    if (diffDays < 0) return null;

    const weeks = Math.floor(diffDays / 7);
    const days = diffDays % 7;
    
    const fpp = addDays(fur, 280);
    
    let trimester = '';
    if (weeks < 14) trimester = 'Primer';
    else if (weeks < 27) trimester = 'Segundo';
    else trimester = 'Tercer';

    return { weeks, days, totalDays: diffDays, fpp, trimester };
  }, [gestationalFUR]);

  const resetGestationalAge = () => {
    setGestationalFUR(null);
    setGestationalCalendarDate(new Date());
  };

  const [neonatalFluidData, setNeonatalFluidData] = useState(DEFAULT_NEONATAL_FLUID_DATA);

  const neonatalFluidResult = useMemo(() => {
    const { weight, tfiGoal, age, girGoal } = neonatalFluidData;
    let { naGoal, kGoal, caGoal, mgGoal } = neonatalFluidData;

    // Apply postnatal age restrictions
    if (age < 3) naGoal = 0;
    if (age < 4) kGoal = 0;
    if (age < 2) mgGoal = 0;

    const totalFluid = weight * tfiGoal;
    const hourlyRate = totalFluid / 24;
    
    // Standard concentrations (mEq/mL or mg/mL)
    const naConc = 0.154; // NaCl 0.9% (15.4 mEq / 100 mL)
    const kConc = 2.0;   // KCl (20 mEq / 10 mL)
    const caConc = 100;   // Ca Gluconate 10% (100 mg / 1 mL)
    const mgConc = 100;   // Mg Sulfate 10% (100 mg / 1 mL)
    
    const naVol = (naGoal * weight) / naConc;
    const kVol = (kGoal * weight) / kConc;
    const caVol = (caGoal * weight) / caConc;
    const mgVol = (mgGoal * weight) / mgConc;
    
    const additivesVol = naVol + kVol + caVol + mgVol;
    const dextroseVolTotal = Math.max(0, totalFluid - additivesVol);

    // Calculate total glucose grams
    // Formula: GIR (mg/kg/min) * weight (kg) * 1440 (min) / 1000 (mg/g)
    // Simplified: GIR * weight * 1.44
    const totalGlucoseGrams = girGoal * weight * 1.44;
    
    // Mixture logic for D5, D10, D50
    // targetConcentration (%) = totalGlucoseGrams / dextroseVolTotal * 100
    const targetConc = dextroseVolTotal > 0 ? (totalGlucoseGrams / dextroseVolTotal) * 100 : 0;
    
    let v5 = 0;
    let v10 = 0;
    let v50 = 0;
    let warning = "";

    if (targetConc <= 5) {
      v5 = dextroseVolTotal;
      if (targetConc < 5 && dextroseVolTotal > 0) {
        warning = "GIR muy bajo para mezcla. Usando solo D5%.";
      }
    } else if (targetConc <= 10) {
      // Mix D5 and D10
      // V10 * 0.10 + (total - V10) * 0.05 = grams
      // V10 * 0.05 + total * 0.05 = grams
      // V10 = (grams - total * 0.05) / 0.05
      v10 = (totalGlucoseGrams - dextroseVolTotal * 0.05) / 0.05;
      v5 = dextroseVolTotal - v10;
    } else if (targetConc <= 50) {
      // Mix D10 and D50
      // V50 * 0.50 + (total - V50) * 0.10 = grams
      // V50 * 0.40 + total * 0.10 = grams
      // V50 = (grams - total * 0.10) / 0.40
      v50 = (totalGlucoseGrams - dextroseVolTotal * 0.10) / 0.40;
      v10 = dextroseVolTotal - v50;
    } else {
      v50 = dextroseVolTotal;
      warning = "GIR muy alto para mezcla. Usando solo D50%.";
    }

    // Actual GIR achieved
    const actualGlucoseGrams = (v5 * 0.05 + v10 * 0.10 + v50 * 0.50);
    const actualGir = (actualGlucoseGrams * 1000) / (1440 * weight);
    // Effective concentration (%)
    const glucosePercentage = dextroseVolTotal > 0 ? (actualGlucoseGrams / dextroseVolTotal) * 100 : 0;

    return {
      totalFluid,
      hourlyRate,
      gir: actualGir,
      totalGlucoseGrams,
      naVol,
      kVol,
      caVol,
      mgVol,
      dextroseVolTotal,
      v5,
      v10,
      v50,
      glucosePercentage,
      warning
    };
  }, [neonatalFluidData]);

  const [urineOutputData, setUrineOutputData] = useState(DEFAULT_URINE_OUTPUT_DATA);

  const urineOutputResult = useMemo(() => {
    const volume = typeof urineOutputData.volume === 'string' ? parseFloat(urineOutputData.volume) : urineOutputData.volume;
    const weight = typeof urineOutputData.weight === 'string' ? parseFloat(urineOutputData.weight) : urineOutputData.weight;
    const hours = typeof urineOutputData.hours === 'string' ? parseFloat(urineOutputData.hours) : urineOutputData.hours;

    if (!volume || !weight || !hours || weight <= 0 || hours <= 0) return { rate: 0, status: 'Esperando datos...', color: 'text-slate-400', bgColor: 'bg-slate-50 border-slate-100' };
    const rate = volume / (weight * hours);
    
    let status = 'Normal';
    let color = 'text-emerald-500';
    let bgColor = 'bg-emerald-50 border-emerald-100';
    
    if (rate < 0.5) {
      status = 'Oliguria';
      color = 'text-red-500';
      bgColor = 'bg-red-50 border-red-100';
    } else if (rate > 3.0) {
      status = 'Poliuria';
      color = 'text-blue-500';
      bgColor = 'bg-blue-50 border-blue-100';
    }
    
    return { rate, status, color, bgColor };
  }, [urineOutputData]);

  const [mapData, setMapData] = useState(DEFAULT_MAP_DATA);

  const mapResult = useMemo(() => {
    const sbp = typeof mapData.sbp === 'string' ? parseFloat(mapData.sbp) : mapData.sbp;
    const dbp = typeof mapData.dbp === 'string' ? parseFloat(mapData.dbp) : mapData.dbp;

    if (!sbp || !dbp || sbp <= 0 || dbp <= 0) return { map: 0, status: 'Esperando datos...', color: 'text-slate-400', bgColor: 'bg-slate-50 border-slate-100', barPos: '0%' };
    
    const map = (sbp + 2 * dbp) / 3;
    let status = 'Normal';
    let color = 'text-emerald-500';
    let bgColor = 'bg-emerald-50 border-emerald-100';
    let barPos = '50%';

    if (map < 65) {
      status = 'Hipotensión';
      color = 'text-red-500';
      bgColor = 'bg-red-50 border-red-100';
      barPos = `${Math.max(5, (map / 65) * 40)}%`;
    } else if (map > 100) {
      status = 'Hipertensión';
      color = 'text-orange-500';
      bgColor = 'bg-orange-50 border-orange-100';
      barPos = `${Math.min(95, 70 + ((map - 100) / 50) * 30)}%`;
    } else {
      barPos = `${40 + ((map - 65) / 35) * 30}%`;
    }

    return { map, status, color, bgColor, barPos };
  }, [mapData]);

  const [waterBalanceData, setWaterBalanceData] = useState(DEFAULT_WATER_BALANCE_DATA);

  const waterBalanceTotals = useMemo(() => {
    const intakeValues = Object.values(waterBalanceData.intake) as number[];
    const outputValues = Object.values(waterBalanceData.output) as number[];
    const totalIntake = intakeValues.reduce((acc, val) => acc + (Number(val) || 0), 0);
    const totalOutput = outputValues.reduce((acc, val) => acc + (Number(val) || 0), 0);
    const balance = totalIntake - totalOutput;
    return { totalIntake, totalOutput, balance };
  }, [waterBalanceData]);

  const [burnCalcData, setBurnCalcData] = useState(DEFAULT_BURN_CALC_DATA);

  const burnCalcResult = useMemo(() => {
    let tbsa = 0;
    if (burnCalcData.zones.head) tbsa += 9;
    if (burnCalcData.zones.torsoFront) tbsa += 18;
    if (burnCalcData.zones.torsoBack) tbsa += 18;
    if (burnCalcData.zones.leftArm) tbsa += 9;
    if (burnCalcData.zones.rightArm) tbsa += 9;
    if (burnCalcData.zones.perineum) tbsa += 1;
    if (burnCalcData.zones.leftLeg) tbsa += 18;
    if (burnCalcData.zones.rightLeg) tbsa += 18;

    const totalFluid = 4 * burnCalcData.weight * tbsa;
    const first8h = totalFluid / 2;
    const next16h = totalFluid / 2;
    const hourly8h = first8h / 8;
    const hourly16h = next16h / 16;

    return { tbsa, totalFluid, first8h, next16h, hourly8h, hourly16h };
  }, [burnCalcData]);

  const [pediatricBurnCalcData, setPediatricBurnCalcData] = useState(DEFAULT_PEDIATRIC_BURN_CALC_DATA);

  const pediatricBurnCalcResult = useMemo(() => {
    let tbsa = 0;
    // Simplified pediatric percentages for the mockup
    if (pediatricBurnCalcData.zones.head) tbsa += 18;
    if (pediatricBurnCalcData.zones.trunk) tbsa += 36;
    if (pediatricBurnCalcData.zones.arms) tbsa += 18;
    if (pediatricBurnCalcData.zones.legs) tbsa += 28;

    // Resuscitation (Parkland)
    const resuscitationTotal = pediatricBurnCalcData.parklandConstant * pediatricBurnCalcData.weight * tbsa;

    // Maintenance (Holliday-Segar)
    let maintenanceTotal = 0;
    const w = pediatricBurnCalcData.weight;
    if (w <= 10) {
      maintenanceTotal = w * 100;
    } else if (w <= 20) {
      maintenanceTotal = 1000 + (w - 10) * 50;
    } else {
      maintenanceTotal = 1500 + (w - 20) * 20;
    }

    const total24h = resuscitationTotal + maintenanceTotal;
    
    // Distribution
    // Phase 1: 50% Resuscitation + 8h Maintenance
    const phase1Total = (resuscitationTotal / 2) + (maintenanceTotal / 3); // 8h is 1/3 of 24h
    const phase1Hourly = phase1Total / 8;

    // Phase 2: 50% Resuscitation + 16h Maintenance
    const phase2Total = (resuscitationTotal / 2) + (maintenanceTotal * 2 / 3); // 16h is 2/3 of 24h
    const phase2Hourly = phase2Total / 16;

    return { 
      tbsa, 
      resuscitationTotal, 
      maintenanceTotal, 
      total24h, 
      phase1Total, 
      phase1Hourly, 
      phase2Total, 
      phase2Hourly 
    };
  }, [pediatricBurnCalcData]);

  const [ransonData, setRansonData] = useState(DEFAULT_RANSON_DATA);

  const ransonResult = useMemo(() => calculateRansonResult(ransonData), [ransonData]);

  const resetNeonatalFluid = () => setNeonatalFluidData(DEFAULT_NEONATAL_FLUID_DATA);

  const [bsaData, setBsaData] = useState(DEFAULT_BSA_DATA);

  const bsaResult = useMemo(() => {
    const w = parseFloat(bsaData.weight);
    const h = parseFloat(bsaData.height);
    if (isNaN(w) || isNaN(h) || w <= 0 || h <= 0) return 0;
    // Mosteller formula: sqrt((weight * height) / 3600)
    return Math.sqrt((w * h) / 3600);
  }, [bsaData]);

  const resetBsa = () => setBsaData(DEFAULT_BSA_DATA);

  const [pediatricDosageData, setPediatricDosageData] = useState(DEFAULT_PEDIATRIC_DOSAGE_DATA);

  const pediatricDosageResult = useMemo(() => {
    const w = parseFloat(pediatricDosageData.weight);
    const d = parseFloat(pediatricDosageData.desiredDose);
    const c = parseFloat(pediatricDosageData.concentration);

    if (isNaN(w) || isNaN(d) || isNaN(c) || c === 0) return { totalDose: 0, volume: 0 };

    const totalDose = w * d;
    const volume = totalDose / c;

    return { totalDose, volume };
  }, [pediatricDosageData]);

  const resetPediatricDosage = () => setPediatricDosageData(DEFAULT_PEDIATRIC_DOSAGE_DATA);

  const [naegeleCalendarDate, setNaegeleCalendarDate] = useState(new Date());
  const [naegeleSelectedDate, setNaegeleSelectedDate] = useState<string | null>(null);

  const naegeleResult = useMemo(() => {
    if (!naegeleSelectedDate) return null;
    const fur = new Date(naegeleSelectedDate + 'T12:00:00');
    const fpp = new Date(fur);
    fpp.setDate(fpp.getDate() + 7);
    fpp.setMonth(fpp.getMonth() - 3);
    fpp.setFullYear(fpp.getFullYear() + 1);
    return fpp;
  }, [naegeleSelectedDate]);

  const naegeleDaysRemaining = useMemo(() => {
    if (!naegeleResult) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const resultDate = new Date(naegeleResult);
    resultDate.setHours(0, 0, 0, 0);
    const diffTime = resultDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }, [naegeleResult]);

  const naegeleCalendarDays = useMemo(() => {
    const year = naegeleCalendarDate.getFullYear();
    const month = naegeleCalendarDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push({ day: null, currentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ day: i, currentMonth: true });
    }
    return days;
  }, [naegeleCalendarDate]);

  const resetNaegele = () => {
    setNaegeleSelectedDate(null);
    setNaegeleCalendarDate(new Date());
  };

  const [percentilesData, setPercentilesData] = useState(DEFAULT_PERCENTILES_DATA);
  const [percentilesResult, setPercentilesResult] = useState<null | {
    weightForAge: number;
    heightForAge: number;
    bmiForAge: number;
    interpretation: string;
  }>(null);

  const calculatePercentiles = () => {
    const w = parseFloat(percentilesData.weight);
    const h = parseFloat(percentilesData.height);
    const a = parseFloat(percentilesData.age);
    if (isNaN(w) || isNaN(h) || isNaN(a)) return;

    // Mock percentile calculation for demonstration
    // In a real app, this would use WHO growth charts data
    setPercentilesResult({
      weightForAge: 50,
      heightForAge: 75,
      bmiForAge: 42,
      interpretation: 'El paciente presenta un desarrollo acorde a los estándares internacionales de la OMS. Los valores se encuentran dentro de los rangos de normalidad (P15 - P85).',
    });
  };

  const resetPercentiles = () => {
    setPercentilesData(DEFAULT_PERCENTILES_DATA);
    setPercentilesResult(null);
  };

  const [woodDownesCriteria, setWoodDownesCriteria] = useState(DEFAULT_WOOD_DOWNES_CRITERIA);

  const [dysnatremiaData, setDysnatremiaData] = useState(DEFAULT_DYSNATREMIA_DATA);

  const dysnatremiaResult = useMemo(() => {
    const gender = dysnatremiaData.gender === 'female' ? 'female' : 'male';
    const ageGroup = dysnatremiaData.ageGroup === '>=65' ? '>=65' : '<65';
    return calculateDysnatremiaResult({
      gender,
      ageGroup,
      weight: Number(dysnatremiaData.weight) || 0,
      currentNa: Number(dysnatremiaData.currentNa) || 0,
      targetNa: Number(dysnatremiaData.targetNa) || 0,
      infusionNa: Number(dysnatremiaData.infusionNa) || 0,
    });
  }, [dysnatremiaData]);

  const resetDysnatremia = () => setDysnatremiaData(DEFAULT_DYSNATREMIA_DATA);

  const [bicarbonateDeficitData, setBicarbonateDeficitData] = useState(DEFAULT_BICARBONATE_DEFICIT_DATA);

  const bicarbonateDeficitResult = useMemo(() => {
    const w = parseFloat(bicarbonateDeficitData.weight);
    const current = parseFloat(bicarbonateDeficitData.currentHCO3);
    const target = parseFloat(bicarbonateDeficitData.targetHCO3);
    return calculateBicarbonateDeficit(w, current, target);
  }, [bicarbonateDeficitData]);

  const resetBicarbonateDeficit = () => setBicarbonateDeficitData(DEFAULT_BICARBONATE_DEFICIT_DATA);

  const woodDownesScore = useMemo(() => {
    return woodDownesCriteria.wheezing + 
           woodDownesCriteria.retractions + 
           woodDownesCriteria.airEntry + 
           woodDownesCriteria.respiratoryRate + 
           woodDownesCriteria.heartRate + 
           woodDownesCriteria.cyanosis;
  }, [woodDownesCriteria]);

  const woodDownesInterpretation = useMemo(() => {
    if (woodDownesScore <= 3) return { label: 'Leve', color: 'bg-emerald-500', range: '1 - 3 puntos' };
    if (woodDownesScore <= 7) return { label: 'Moderada', color: 'bg-amber-500', range: '4 - 7 puntos' };
    return { label: 'Grave', color: 'bg-rose-600', range: '8 - 14 puntos' };
  }, [woodDownesScore]);

  const resetWoodDownes = () => setWoodDownesCriteria(DEFAULT_WOOD_DOWNES_CRITERIA);

  const capurroScore = useMemo(() => calculateCapurroScore(capurroCriteria), [capurroCriteria]);

  const capurroWeeks = useMemo(() => {
    return (capurroScore + 204) / 7;
  }, [capurroScore]);

  const resetCapurro = () => {
    setCapurroCriteria({
      earShape: 0,
      mammaryGland: 0,
      nippleFormation: 0,
      skinTexture: 0,
      plantarCreases: 0
    });
  };

  const silvermanScore = useMemo(() => calculateSilvermanScore(silvermanCriteria), [silvermanCriteria]);

  const silvermanInterpretation = useMemo(() => {
    const base = getSilvermanInterpretation(silvermanScore);
    if (base.label === 'Sin dificultad') return { ...base, color: 'bg-blue-600' };
    if (base.label === 'Leve') return { ...base, color: 'bg-yellow-500' };
    if (base.label === 'Moderada') return { ...base, color: 'bg-orange-500' };
    return { ...base, color: 'bg-red-600' };
  }, [silvermanScore]);

  const resetSilverman = () => setSilvermanCriteria({
    chestRetraction: 0,
    intercostalRetraction: 0,
    xiphoidRetraction: 0,
    nasalFlaring: 0,
    expiratoryGrunt: 0,
  });

  const [meldData, setMeldData] = useState(DEFAULT_MELD_DATA);

  const meldResult = useMemo(() => {
    const bili = parseFloat(meldData.bilirubin);
    const inr = parseFloat(meldData.inr);
    const creat = parseFloat(meldData.creatinine);
    const na = parseFloat(meldData.sodium);
    return calculateMeld(bili, inr, creat, Number.isNaN(na) ? null : na, meldData.dialysis);
  }, [meldData]);

  const resetMeld = () => setMeldData(DEFAULT_MELD_DATA);

  const [hollidayWeight, setHollidayWeight] = useState<number | ''>(DEFAULT_HOLLIDAY_WEIGHT);

  const hollidayResults = useMemo(() => calculateHollidaySegar(hollidayWeight), [hollidayWeight]);

  const resetHolliday = () => setHollidayWeight(DEFAULT_HOLLIDAY_WEIGHT);

  const [fineCriteria, setFineCriteria] = useState(DEFAULT_FINE_CRITERIA);

  const wellsScore = useMemo(() => {
    return calculateWellsScore(wellsCriteria);
  }, [wellsCriteria]);

  const wellsProb = useMemo(() => {
    const base = getWellsProbability(wellsScore);
    if (base.label === 'Baja') return { ...base, color: 'text-emerald-600', bg: 'bg-emerald-500' };
    if (base.label === 'Moderada') return { ...base, color: 'text-amber-600', bg: 'bg-amber-500' };
    return { ...base, color: 'text-rose-600', bg: 'bg-rose-500' };
  }, [wellsScore]);

  const resetWells = () => {
    setWellsCriteria({
      activeCancer: false,
      paralysis: false,
      bedridden: false,
      localizedTenderness: false,
      entireLegSwollen: false,
      calfSwelling: false,
      pittingEdema: false,
      collateralVeins: false,
      previousDVT: false,
      alternativeDiagnosis: false
    });
  };

  const fineScore = useMemo(() => {
    return calculateFineScore(fineCriteria);
  }, [fineCriteria]);

  const fineClass = useMemo(() => {
    const base = getFineClass(fineScore);
    if (base.class === 'I/II' || base.class === 'III') {
      return { ...base, risk: 'Bajo', color: 'text-emerald-600', bg: 'bg-emerald-500' };
    }
    if (base.class === 'IV') {
      return { ...base, risk: 'Moderado', color: 'text-amber-600', bg: 'bg-amber-500' };
    }
    return { ...base, risk: 'Alto', color: 'text-rose-600', bg: 'bg-rose-500' };
  }, [fineScore]);

  const resetFine = () => {
    setFineCriteria(DEFAULT_FINE_CRITERIA);
  };

  const curb65Score = useMemo(
    () => calculateCurb65Score(curb65Criteria),
    [curb65Criteria],
  );

  const curb65Interpretation = useMemo(() => {
    const base = getCurb65Interpretation(curb65Score);
    if (base.label === 'Bajo riesgo') {
      return { ...base, color: 'bg-emerald-500', textColor: 'text-emerald-600' };
    }
    if (base.label === 'Riesgo moderado') {
      return { ...base, color: 'bg-amber-500', textColor: 'text-amber-600' };
    }
    return { ...base, color: 'bg-rose-500', textColor: 'text-rose-600' };
  }, [curb65Score]);

  const resetCurb65 = () => {
    setCurb65Criteria({
      confusion: false,
      urea: false,
      respiratoryRate: false,
      bloodPressure: false,
      age65: false,
    });
  };

  const apgarScore = useMemo(
    () => calculateApgarScore(apgarCriteria),
    [apgarCriteria],
  );

  const apgarInterpretation = useMemo(() => {
    const base = getApgarInterpretation(apgarScore);
    if (base.label === 'Recién nacido normal') {
      return { ...base, color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' };
    }
    if (base.label === 'Dificultad moderada') {
      return { ...base, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' };
    }
    return { ...base, color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
  }, [apgarScore]);

  const resetApgar = () => {
    setApgarCriteria({
      appearance: 2,
      pulse: 2,
      grimace: 2,
      activity: 1,
      respiration: 2,
      timing: '1'
    });
  };

  const alvaradoScore = useMemo(
    () => calculateAlvaradoScore(alvaradoCriteria),
    [alvaradoCriteria],
  );

  const alvaradoRisk = useMemo(() => {
    const base = getAlvaradoRisk(alvaradoScore);
    if (base.label === 'Bajo Riesgo') {
      return { ...base, color: 'bg-emerald-500', textColor: 'text-emerald-600' };
    }
    if (base.label === 'Probable (Riesgo Medio)') {
      return { ...base, color: 'bg-amber-500', textColor: 'text-amber-600' };
    }
    return { ...base, color: 'bg-rose-500', textColor: 'text-rose-600' };
  }, [alvaradoScore]);

  const toggleAlvaradoCriterion = (criterion: keyof typeof alvaradoCriteria) => {
    setAlvaradoCriteria(prev => ({ ...prev, [criterion]: !prev[criterion] }));
  };

  const resetAlvarado = () => {
    setAlvaradoCriteria({
      migratoryPain: false,
      anorexia: false,
      nauseaVomiting: false,
      rlqTenderness: false,
      reboundPain: false,
      elevatedTemp: false,
      leukocytosis: false,
      leftShift: false,
    });
  };

  const bishopScore = useMemo(
    () => calculateBishopScore(bishopCriteria),
    [bishopCriteria],
  );

  const bishopInterpretation = useMemo(() => {
    const base = getBishopInterpretation(bishopScore);
    if (base.label === 'Favorable') {
      return { ...base, color: 'bg-blue-600', textColor: 'text-blue-600' };
    }
    if (base.label === 'Intermedio') {
      return { ...base, color: 'bg-amber-500', textColor: 'text-amber-600' };
    }
    return { ...base, color: 'bg-slate-500', textColor: 'text-slate-500' };
  }, [bishopScore]);

  const resetBishop = () => {
    setBishopCriteria({
      dilation: 0,
      effacement: 0,
      station: 0,
      consistency: 0,
      position: 0,
    });
  };

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      const prefs = await loadAppPreferences();
      if (!isMounted) {
        return;
      }

      setAutoResumeLastView(prefs.autoResumeLastView);
      setAutoSaveModules(prefs.autoSaveModules);
      setReminders(prefs.reminders);
      setRecentViews(prefs.recentViews);
      if (prefs.autoResumeLastView && prefs.lastView !== 'dashboard') {
        setView(prefs.lastView);
      }
      setPreferencesLoaded(true);
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) {
      return;
    }
    setRecentViews((previous) => trackRecentView(previous, view));
  }, [preferencesLoaded, view]);

  useEffect(() => {
    if (!preferencesLoaded) {
      return;
    }

    void saveAppPreferences({
      autoResumeLastView,
      lastView: view,
      recentViews,
      autoSaveModules,
      reminders,
    });
  }, [autoResumeLastView, autoSaveModules, preferencesLoaded, recentViews, reminders, view]);

  useEffect(() => {
    if (!preferencesLoaded) return;
    void (async () => {
      await configureDailyReminder(reminders.enabled, reminders.dailyTime);
      const scheduled = await isDailyReminderScheduled();
      setReminderScheduled(scheduled);
    })();
  }, [preferencesLoaded, reminders.enabled, reminders.dailyTime]);

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      const saved = await loadCalculatorState();
      if (!isMounted) {
        return;
      }

      if (saved.bmiData && typeof saved.bmiData.weight === 'string' && typeof saved.bmiData.height === 'string') {
        setBmiData(saved.bmiData);
      }

      if (
        saved.crClData &&
        typeof saved.crClData.age === 'string' &&
        typeof saved.crClData.weight === 'string' &&
        typeof saved.crClData.serumCreatinine === 'string' &&
        (saved.crClData.gender === 'male' || saved.crClData.gender === 'female')
      ) {
        setCrClData(saved.crClData);
      }

      if (
        saved.tfgData &&
        typeof saved.tfgData.age === 'string' &&
        typeof saved.tfgData.serumCreatinine === 'string' &&
        (saved.tfgData.gender === 'male' || saved.tfgData.gender === 'female') &&
        (saved.tfgData.race === 'other' || saved.tfgData.race === 'black') &&
        (saved.tfgData.formula === 'CKD-EPI' || saved.tfgData.formula === 'MDRD')
      ) {
        setTfgData(saved.tfgData);
      }

      if (
        saved.qsofaData &&
        typeof saved.qsofaData.alteredMental === 'boolean' &&
        typeof saved.qsofaData.respiratoryRate === 'boolean' &&
        typeof saved.qsofaData.systolicBP === 'boolean'
      ) {
        setQsofaData(saved.qsofaData);
      }

      if (
        saved.hasBledData &&
        typeof saved.hasBledData.hypertension === 'boolean' &&
        typeof saved.hasBledData.renal === 'boolean' &&
        typeof saved.hasBledData.liver === 'boolean' &&
        typeof saved.hasBledData.stroke === 'boolean' &&
        typeof saved.hasBledData.bleeding === 'boolean' &&
        typeof saved.hasBledData.labileInr === 'boolean' &&
        typeof saved.hasBledData.elderly === 'boolean' &&
        typeof saved.hasBledData.drugs === 'boolean' &&
        typeof saved.hasBledData.alcohol === 'boolean'
      ) {
        setHasBledData(saved.hasBledData);
      }

      if (
        saved.cha2ds2Criteria &&
        typeof saved.cha2ds2Criteria.chf === 'boolean' &&
        typeof saved.cha2ds2Criteria.htn === 'boolean' &&
        typeof saved.cha2ds2Criteria.age75 === 'boolean' &&
        typeof saved.cha2ds2Criteria.dm === 'boolean' &&
        typeof saved.cha2ds2Criteria.stroke === 'boolean' &&
        typeof saved.cha2ds2Criteria.vascular === 'boolean' &&
        typeof saved.cha2ds2Criteria.age65 === 'boolean' &&
        typeof saved.cha2ds2Criteria.female === 'boolean'
      ) {
        setCha2ds2Criteria(saved.cha2ds2Criteria);
      }

      if (
        saved.fenaData &&
        typeof saved.fenaData.sNa === 'string' &&
        typeof saved.fenaData.sCr === 'string' &&
        typeof saved.fenaData.uNa === 'string' &&
        typeof saved.fenaData.uCr === 'string'
      ) {
        setFenaData(saved.fenaData);
      }

      if (
        saved.fwdData &&
        typeof saved.fwdData.sNa === 'string' &&
        typeof saved.fwdData.targetNa === 'string' &&
        typeof saved.fwdData.weight === 'string' &&
        typeof saved.fwdData.factor === 'string'
      ) {
        setFwdData(saved.fwdData);
      }

      if (
        saved.alvaradoCriteria &&
        typeof saved.alvaradoCriteria.migratoryPain === 'boolean' &&
        typeof saved.alvaradoCriteria.anorexia === 'boolean' &&
        typeof saved.alvaradoCriteria.nauseaVomiting === 'boolean' &&
        typeof saved.alvaradoCriteria.rlqTenderness === 'boolean' &&
        typeof saved.alvaradoCriteria.reboundPain === 'boolean' &&
        typeof saved.alvaradoCriteria.elevatedTemp === 'boolean' &&
        typeof saved.alvaradoCriteria.leukocytosis === 'boolean' &&
        typeof saved.alvaradoCriteria.leftShift === 'boolean'
      ) {
        setAlvaradoCriteria(saved.alvaradoCriteria);
      }

      if (
        saved.bishopCriteria &&
        typeof saved.bishopCriteria.dilation === 'number' &&
        typeof saved.bishopCriteria.effacement === 'number' &&
        typeof saved.bishopCriteria.station === 'number' &&
        typeof saved.bishopCriteria.consistency === 'number' &&
        typeof saved.bishopCriteria.position === 'number'
      ) {
        setBishopCriteria(saved.bishopCriteria);
      }

      if (typeof saved.mallampatiClass === 'number') {
        setMallampatiClass(saved.mallampatiClass);
      }

      if (
        saved.apgarCriteria &&
        typeof saved.apgarCriteria.appearance === 'number' &&
        typeof saved.apgarCriteria.pulse === 'number' &&
        typeof saved.apgarCriteria.grimace === 'number' &&
        typeof saved.apgarCriteria.activity === 'number' &&
        typeof saved.apgarCriteria.respiration === 'number' &&
        typeof saved.apgarCriteria.timing === 'string'
      ) {
        setApgarCriteria(saved.apgarCriteria);
      }

      if (
        saved.curb65Criteria &&
        typeof saved.curb65Criteria.confusion === 'boolean' &&
        typeof saved.curb65Criteria.urea === 'boolean' &&
        typeof saved.curb65Criteria.respiratoryRate === 'boolean' &&
        typeof saved.curb65Criteria.bloodPressure === 'boolean' &&
        typeof saved.curb65Criteria.age65 === 'boolean'
      ) {
        setCurb65Criteria(saved.curb65Criteria);
      }

      if (
        saved.bradenCriteria &&
        typeof saved.bradenCriteria.sensoryPerception === 'number' &&
        typeof saved.bradenCriteria.moisture === 'number' &&
        typeof saved.bradenCriteria.activity === 'number' &&
        typeof saved.bradenCriteria.mobility === 'number' &&
        typeof saved.bradenCriteria.nutrition === 'number' &&
        typeof saved.bradenCriteria.frictionShear === 'number'
      ) {
        setBradenCriteria(saved.bradenCriteria);
      }

      if (
        saved.agData &&
        typeof saved.agData.na === 'string' &&
        typeof saved.agData.cl === 'string' &&
        typeof saved.agData.hco3 === 'string' &&
        typeof saved.agData.albumin === 'string'
      ) {
        setAgData(saved.agData);
      }

      if (
        saved.calciumData &&
        typeof saved.calciumData.calcium === 'string' &&
        typeof saved.calciumData.albumin === 'string'
      ) {
        setCalciumData(saved.calciumData);
      }

      if (
        saved.shockIndexData &&
        typeof saved.shockIndexData.fc === 'string' &&
        typeof saved.shockIndexData.pas === 'string'
      ) {
        setShockIndexData(saved.shockIndexData);
      }

      if (
        saved.waterBalanceData &&
        typeof saved.waterBalanceData.intake?.oral === 'number' &&
        typeof saved.waterBalanceData.intake?.iv === 'number' &&
        typeof saved.waterBalanceData.intake?.blood === 'number' &&
        typeof saved.waterBalanceData.intake?.others === 'number' &&
        typeof saved.waterBalanceData.output?.urine === 'number' &&
        typeof saved.waterBalanceData.output?.stool === 'number' &&
        typeof saved.waterBalanceData.output?.drains === 'number' &&
        typeof saved.waterBalanceData.output?.insensible === 'number'
      ) {
        setWaterBalanceData(saved.waterBalanceData);
      }

      if (
        saved.neonatalFluidData &&
        typeof saved.neonatalFluidData.weight === 'number' &&
        typeof saved.neonatalFluidData.birthWeight === 'number' &&
        typeof saved.neonatalFluidData.age === 'number' &&
        typeof saved.neonatalFluidData.tfiGoal === 'number' &&
        (saved.neonatalFluidData.classification === 'Term' ||
          saved.neonatalFluidData.classification === 'Preterm' ||
          saved.neonatalFluidData.classification === 'Macrosomic') &&
        Array.isArray(saved.neonatalFluidData.conditions) &&
        typeof saved.neonatalFluidData.girGoal === 'number' &&
        typeof saved.neonatalFluidData.naGoal === 'number' &&
        typeof saved.neonatalFluidData.kGoal === 'number' &&
        typeof saved.neonatalFluidData.caGoal === 'number' &&
        typeof saved.neonatalFluidData.mgGoal === 'number'
      ) {
        setNeonatalFluidData(saved.neonatalFluidData);
      }

      if (
        saved.urineOutputData &&
        typeof saved.urineOutputData.volume === 'string' &&
        typeof saved.urineOutputData.weight === 'string' &&
        typeof saved.urineOutputData.hours === 'string'
      ) {
        setUrineOutputData(saved.urineOutputData);
      }

      if (
        saved.rcriData &&
        typeof saved.rcriData.highRiskSurgery === 'boolean' &&
        typeof saved.rcriData.ischemicHeartDisease === 'boolean' &&
        typeof saved.rcriData.congestiveHeartFailure === 'boolean' &&
        typeof saved.rcriData.cerebrovascularDisease === 'boolean' &&
        typeof saved.rcriData.diabetesInsulin === 'boolean' &&
        typeof saved.rcriData.creatinineAbove2 === 'boolean'
      ) {
        setRcriData(saved.rcriData);
      }

      if (
        saved.rcriPatientInfo &&
        typeof saved.rcriPatientInfo.patientId === 'string' &&
        typeof saved.rcriPatientInfo.procedure === 'string'
      ) {
        setRcriPatientInfo(saved.rcriPatientInfo);
      }

      if (
        saved.asaStatusData &&
        typeof saved.asaStatusData.class === 'number' &&
        typeof saved.asaStatusData.isEmergency === 'boolean'
      ) {
        setAsaStatusData(saved.asaStatusData);
      }

      if (
        saved.capriniData &&
        typeof saved.capriniData.age === 'number' &&
        typeof saved.capriniData.surgeryType === 'number' &&
        typeof saved.capriniData.recentSurgery === 'boolean' &&
        typeof saved.capriniData.immobilization === 'boolean' &&
        typeof saved.capriniData.historyVTE === 'boolean' &&
        typeof saved.capriniData.familyHistoryVTE === 'boolean' &&
        typeof saved.capriniData.malignancy === 'boolean' &&
        typeof saved.capriniData.hypercoagulability === 'boolean'
      ) {
        setCapriniData(saved.capriniData);
      }

      if (
        saved.wellsCriteria &&
        typeof saved.wellsCriteria.activeCancer === 'boolean' &&
        typeof saved.wellsCriteria.paralysis === 'boolean' &&
        typeof saved.wellsCriteria.bedridden === 'boolean' &&
        typeof saved.wellsCriteria.localizedTenderness === 'boolean' &&
        typeof saved.wellsCriteria.entireLegSwollen === 'boolean' &&
        typeof saved.wellsCriteria.calfSwelling === 'boolean' &&
        typeof saved.wellsCriteria.pittingEdema === 'boolean' &&
        typeof saved.wellsCriteria.collateralVeins === 'boolean' &&
        typeof saved.wellsCriteria.previousDVT === 'boolean' &&
        typeof saved.wellsCriteria.alternativeDiagnosis === 'boolean'
      ) {
        setWellsCriteria(saved.wellsCriteria);
      }

      if (
        saved.capurroCriteria &&
        typeof saved.capurroCriteria.earShape === 'number' &&
        typeof saved.capurroCriteria.mammaryGland === 'number' &&
        typeof saved.capurroCriteria.nippleFormation === 'number' &&
        typeof saved.capurroCriteria.skinTexture === 'number' &&
        typeof saved.capurroCriteria.plantarCreases === 'number'
      ) {
        setCapurroCriteria(saved.capurroCriteria);
      }

      if (
        saved.silvermanCriteria &&
        typeof saved.silvermanCriteria.chestRetraction === 'number' &&
        typeof saved.silvermanCriteria.intercostalRetraction === 'number' &&
        typeof saved.silvermanCriteria.xiphoidRetraction === 'number' &&
        typeof saved.silvermanCriteria.nasalFlaring === 'number' &&
        typeof saved.silvermanCriteria.expiratoryGrunt === 'number'
      ) {
        setSilvermanCriteria(saved.silvermanCriteria);
      }

      if (
        saved.childPughCriteria &&
        typeof saved.childPughCriteria.bilirubin === 'number' &&
        typeof saved.childPughCriteria.albumin === 'number' &&
        typeof saved.childPughCriteria.inr === 'number' &&
        typeof saved.childPughCriteria.ascites === 'number' &&
        typeof saved.childPughCriteria.encephalopathy === 'number'
      ) {
        setChildPughCriteria(saved.childPughCriteria);
      }

      if (
        saved.pediatricGlasgowCriteria &&
        typeof saved.pediatricGlasgowCriteria.ocular === 'number' &&
        typeof saved.pediatricGlasgowCriteria.verbal === 'number' &&
        typeof saved.pediatricGlasgowCriteria.motor === 'number'
      ) {
        setPediatricGlasgowCriteria(saved.pediatricGlasgowCriteria);
      }

      if (
        saved.glasgowCriteria &&
        typeof saved.glasgowCriteria.ocular === 'number' &&
        typeof saved.glasgowCriteria.verbal === 'number' &&
        typeof saved.glasgowCriteria.motor === 'number'
      ) {
        setGlasgowCriteria(saved.glasgowCriteria);
      }

      if (
        saved.nihssCriteria &&
        typeof saved.nihssCriteria.loc === 'number' &&
        typeof saved.nihssCriteria.locQuestions === 'number' &&
        typeof saved.nihssCriteria.locCommands === 'number' &&
        typeof saved.nihssCriteria.gaze === 'number' &&
        typeof saved.nihssCriteria.visual === 'number' &&
        typeof saved.nihssCriteria.facial === 'number' &&
        typeof saved.nihssCriteria.motorArmL === 'number' &&
        typeof saved.nihssCriteria.motorArmR === 'number' &&
        typeof saved.nihssCriteria.motorLegL === 'number' &&
        typeof saved.nihssCriteria.motorLegR === 'number' &&
        typeof saved.nihssCriteria.ataxia === 'number' &&
        typeof saved.nihssCriteria.sensory === 'number' &&
        typeof saved.nihssCriteria.language === 'number' &&
        typeof saved.nihssCriteria.dysarthria === 'number' &&
        typeof saved.nihssCriteria.extinction === 'number'
      ) {
        setNihssCriteria(saved.nihssCriteria);
      }

      if (
        saved.metabolicAcidosisData &&
        typeof saved.metabolicAcidosisData.ph === 'string' &&
        typeof saved.metabolicAcidosisData.pco2 === 'string' &&
        typeof saved.metabolicAcidosisData.hco3 === 'string'
      ) {
        setMetabolicAcidosisData(saved.metabolicAcidosisData);
      }

      if (
        saved.bilirubinData &&
        typeof saved.bilirubinData.ageHours === 'string' &&
        typeof saved.bilirubinData.totalBilirubin === 'string' &&
        typeof saved.bilirubinData.gestationalAgeUnder38 === 'boolean' &&
        typeof saved.bilirubinData.hemolyticDisease === 'boolean' &&
        typeof saved.bilirubinData.sepsis === 'boolean'
      ) {
        setBilirubinData(saved.bilirubinData);
      }

      if (
        saved.mapData &&
        (typeof saved.mapData.sbp === 'string' || typeof saved.mapData.sbp === 'number') &&
        (typeof saved.mapData.dbp === 'string' || typeof saved.mapData.dbp === 'number')
      ) {
        setMapData(saved.mapData);
      }

      if (
        saved.qtcData &&
        typeof saved.qtcData.qt === 'string' &&
        typeof saved.qtcData.hr === 'string' &&
        (saved.qtcData.gender === 'male' || saved.qtcData.gender === 'female')
      ) {
        setQtcData(saved.qtcData);
      }

      if (
        saved.nsqipData &&
        typeof saved.nsqipData.procedure === 'string' &&
        typeof saved.nsqipData.functionalStatus === 'string' &&
        typeof saved.nsqipData.asaClass === 'number' &&
        typeof saved.nsqipData.diabetes === 'boolean' &&
        typeof saved.nsqipData.hypertension === 'boolean' &&
        typeof saved.nsqipData.smoker === 'boolean' &&
        typeof saved.nsqipData.dyspnea === 'boolean' &&
        typeof saved.nsqipData.steroids === 'boolean' &&
        typeof saved.nsqipData.bleedingDisorder === 'boolean'
      ) {
        setNsqipData(saved.nsqipData);
      }

      if (
        saved.psofaCriteria &&
        typeof saved.psofaCriteria.respiratory === 'number' &&
        typeof saved.psofaCriteria.coagulation === 'number' &&
        typeof saved.psofaCriteria.hepatic === 'number' &&
        typeof saved.psofaCriteria.cardiovascular === 'number' &&
        typeof saved.psofaCriteria.neurologic === 'number' &&
        typeof saved.psofaCriteria.renal === 'number'
      ) {
        setPsofaCriteria(saved.psofaCriteria);
      }

      if (typeof saved.scarfScore === 'number') {
        setScarfScore(saved.scarfScore);
      }

      if (
        saved.jonesCriteria &&
        typeof saved.jonesCriteria.major?.carditis === 'boolean' &&
        typeof saved.jonesCriteria.major?.polyarthritis === 'boolean' &&
        typeof saved.jonesCriteria.major?.chorea === 'boolean' &&
        typeof saved.jonesCriteria.major?.erythema === 'boolean' &&
        typeof saved.jonesCriteria.major?.nodules === 'boolean' &&
        typeof saved.jonesCriteria.minor?.arthralgia === 'boolean' &&
        typeof saved.jonesCriteria.minor?.fever === 'boolean' &&
        typeof saved.jonesCriteria.minor?.esr === 'boolean' &&
        typeof saved.jonesCriteria.minor?.crp === 'boolean' &&
        typeof saved.jonesCriteria.minor?.pr === 'boolean' &&
        typeof saved.jonesCriteria.strep?.aslo === 'boolean' &&
        typeof saved.jonesCriteria.strep?.culture === 'boolean' &&
        typeof saved.jonesCriteria.strep?.scarlet === 'boolean'
      ) {
        setJonesCriteria(saved.jonesCriteria);
      }

      if (saved.ballardTab === 'neuromuscular' || saved.ballardTab === 'physical') {
        setBallardTab(saved.ballardTab);
      }

      if (
        saved.ballardScores &&
        Object.keys(DEFAULT_BALLARD_SCORES).every(
          (key) => typeof saved.ballardScores?.[key] === 'number',
        )
      ) {
        setBallardScores(saved.ballardScores);
      }

      if (
        saved.totalBodyWaterData &&
        (saved.totalBodyWaterData.gender === 'male' || saved.totalBodyWaterData.gender === 'female') &&
        typeof saved.totalBodyWaterData.age === 'string' &&
        typeof saved.totalBodyWaterData.weight === 'string' &&
        typeof saved.totalBodyWaterData.height === 'string'
      ) {
        setTotalBodyWaterData(saved.totalBodyWaterData);
      }

      if (
        saved.cardiacOutputData &&
        typeof saved.cardiacOutputData.vo2 === 'string' &&
        typeof saved.cardiacOutputData.cao2 === 'string' &&
        typeof saved.cardiacOutputData.cvo2 === 'string' &&
        typeof saved.cardiacOutputData.bsa === 'string'
      ) {
        setCardiacOutputData(saved.cardiacOutputData);
      }

      if (
        saved.ichData &&
        typeof saved.ichData.gcs === 'number' &&
        typeof saved.ichData.volume === 'number' &&
        typeof saved.ichData.age === 'number' &&
        typeof saved.ichData.infratentorial === 'number' &&
        typeof saved.ichData.ivh === 'number'
      ) {
        setIchData(saved.ichData);
      }

      if (
        saved.burnCalcData &&
        typeof saved.burnCalcData.weight === 'number' &&
        typeof saved.burnCalcData.zones?.head === 'boolean' &&
        typeof saved.burnCalcData.zones?.torsoFront === 'boolean' &&
        typeof saved.burnCalcData.zones?.torsoBack === 'boolean' &&
        typeof saved.burnCalcData.zones?.leftArm === 'boolean' &&
        typeof saved.burnCalcData.zones?.rightArm === 'boolean' &&
        typeof saved.burnCalcData.zones?.perineum === 'boolean' &&
        typeof saved.burnCalcData.zones?.leftLeg === 'boolean' &&
        typeof saved.burnCalcData.zones?.rightLeg === 'boolean'
      ) {
        setBurnCalcData(saved.burnCalcData);
      }

      if (
        saved.pediatricBurnCalcData &&
        typeof saved.pediatricBurnCalcData.weight === 'number' &&
        typeof saved.pediatricBurnCalcData.parklandConstant === 'number' &&
        typeof saved.pediatricBurnCalcData.zones?.head === 'boolean' &&
        typeof saved.pediatricBurnCalcData.zones?.trunk === 'boolean' &&
        typeof saved.pediatricBurnCalcData.zones?.arms === 'boolean' &&
        typeof saved.pediatricBurnCalcData.zones?.legs === 'boolean'
      ) {
        setPediatricBurnCalcData(saved.pediatricBurnCalcData);
      }

      if (
        saved.ransonData &&
        typeof saved.ransonData.admission?.age === 'boolean' &&
        typeof saved.ransonData.admission?.wbc === 'boolean' &&
        typeof saved.ransonData.admission?.glucose === 'boolean' &&
        typeof saved.ransonData.admission?.ast === 'boolean' &&
        typeof saved.ransonData.admission?.ldh === 'boolean' &&
        typeof saved.ransonData.hours48?.hctDrop === 'boolean' &&
        typeof saved.ransonData.hours48?.bunIncrease === 'boolean' &&
        typeof saved.ransonData.hours48?.calcium === 'boolean' &&
        typeof saved.ransonData.hours48?.pao2 === 'boolean' &&
        typeof saved.ransonData.hours48?.baseDeficit === 'boolean' &&
        typeof saved.ransonData.hours48?.fluidSequestration === 'boolean'
      ) {
        setRansonData(saved.ransonData);
      }

      if (
        saved.bsaData &&
        typeof saved.bsaData.weight === 'string' &&
        typeof saved.bsaData.height === 'string'
      ) {
        setBsaData(saved.bsaData);
      }

      if (
        saved.pediatricDosageData &&
        typeof saved.pediatricDosageData.weight === 'string' &&
        typeof saved.pediatricDosageData.desiredDose === 'string' &&
        typeof saved.pediatricDosageData.concentration === 'string'
      ) {
        setPediatricDosageData(saved.pediatricDosageData);
      }

      if (saved.naegeleSelectedDate === null || typeof saved.naegeleSelectedDate === 'string') {
        setNaegeleSelectedDate(saved.naegeleSelectedDate);
      }

      if (
        saved.percentilesData &&
        typeof saved.percentilesData.gender === 'string' &&
        typeof saved.percentilesData.age === 'string' &&
        typeof saved.percentilesData.weight === 'string' &&
        typeof saved.percentilesData.height === 'string'
      ) {
        setPercentilesData(saved.percentilesData);
      }

      if (
        saved.woodDownesCriteria &&
        typeof saved.woodDownesCriteria.wheezing === 'number' &&
        typeof saved.woodDownesCriteria.retractions === 'number' &&
        typeof saved.woodDownesCriteria.airEntry === 'number' &&
        typeof saved.woodDownesCriteria.respiratoryRate === 'number' &&
        typeof saved.woodDownesCriteria.heartRate === 'number' &&
        typeof saved.woodDownesCriteria.cyanosis === 'number'
      ) {
        setWoodDownesCriteria(saved.woodDownesCriteria);
      }

      if (
        saved.dysnatremiaData &&
        typeof saved.dysnatremiaData.gender === 'string' &&
        typeof saved.dysnatremiaData.weight === 'number' &&
        typeof saved.dysnatremiaData.ageGroup === 'string' &&
        typeof saved.dysnatremiaData.currentNa === 'number' &&
        typeof saved.dysnatremiaData.targetNa === 'number' &&
        typeof saved.dysnatremiaData.infusionNa === 'number'
      ) {
        setDysnatremiaData(saved.dysnatremiaData);
      }

      if (
        saved.bicarbonateDeficitData &&
        typeof saved.bicarbonateDeficitData.weight === 'string' &&
        typeof saved.bicarbonateDeficitData.currentHCO3 === 'string' &&
        typeof saved.bicarbonateDeficitData.targetHCO3 === 'string'
      ) {
        setBicarbonateDeficitData(saved.bicarbonateDeficitData);
      }

      if (
        saved.meldData &&
        typeof saved.meldData.bilirubin === 'string' &&
        typeof saved.meldData.inr === 'string' &&
        typeof saved.meldData.creatinine === 'string' &&
        typeof saved.meldData.sodium === 'string' &&
        typeof saved.meldData.dialysis === 'boolean'
      ) {
        setMeldData(saved.meldData);
      }

      if (saved.hollidayWeight === '' || typeof saved.hollidayWeight === 'number') {
        setHollidayWeight(saved.hollidayWeight);
      }

      if (
        saved.fineCriteria &&
        typeof saved.fineCriteria.age === 'number' &&
        typeof saved.fineCriteria.isFemale === 'boolean' &&
        typeof saved.fineCriteria.isNursingHome === 'boolean' &&
        typeof saved.fineCriteria.neoplasia === 'boolean' &&
        typeof saved.fineCriteria.liverDisease === 'boolean' &&
        typeof saved.fineCriteria.chf === 'boolean' &&
        typeof saved.fineCriteria.cvd === 'boolean' &&
        typeof saved.fineCriteria.renalDisease === 'boolean' &&
        typeof saved.fineCriteria.alteredMentalStatus === 'boolean' &&
        typeof saved.fineCriteria.respiratoryRate === 'boolean' &&
        typeof saved.fineCriteria.systolicBP === 'boolean' &&
        typeof saved.fineCriteria.temperature === 'boolean' &&
        typeof saved.fineCriteria.pulse === 'boolean' &&
        typeof saved.fineCriteria.ph === 'boolean' &&
        typeof saved.fineCriteria.bun === 'boolean' &&
        typeof saved.fineCriteria.sodium === 'boolean' &&
        typeof saved.fineCriteria.glucose === 'boolean' &&
        typeof saved.fineCriteria.hematocrit === 'boolean' &&
        typeof saved.fineCriteria.po2 === 'boolean' &&
        typeof saved.fineCriteria.pleuralEffusion === 'boolean'
      ) {
        setFineCriteria(saved.fineCriteria);
      }

      if (saved.gestational && 'furIso' in saved.gestational) {
        if (saved.gestational.furIso === null) {
          setGestationalFUR(null);
          setGestationalCalendarDate(new Date());
        } else if (typeof saved.gestational.furIso === 'string') {
          const parsed = new Date(saved.gestational.furIso);
          if (!Number.isNaN(parsed.getTime())) {
            setGestationalFUR(parsed);
            setGestationalCalendarDate(parsed);
          }
        }
      }

      setCalculatorStateLoaded(true);
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!calculatorStateLoaded) {
      return;
    }

    void saveCalculatorState({
      bmiData: autoSaveModules.coreVitals ? bmiData : DEFAULT_BMI_DATA,
      crClData: autoSaveModules.renalMetabolic ? crClData : DEFAULT_CRCL_DATA,
      tfgData: autoSaveModules.renalMetabolic ? tfgData : DEFAULT_TFG_DATA,
      qsofaData: autoSaveModules.respiratoryInfectious ? qsofaData : DEFAULT_QSOFA_DATA,
      hasBledData: autoSaveModules.cardiovascularScores ? hasBledData : DEFAULT_HAS_BLED_DATA,
      cha2ds2Criteria: autoSaveModules.cardiovascularScores ? cha2ds2Criteria : DEFAULT_CHA2DS2_CRITERIA,
      fenaData: autoSaveModules.renalMetabolic ? fenaData : DEFAULT_FENA_DATA,
      fwdData: autoSaveModules.renalMetabolic ? fwdData : DEFAULT_FWD_DATA,
      alvaradoCriteria: autoSaveModules.surgeryTrauma ? alvaradoCriteria : DEFAULT_ALVARADO_CRITERIA,
      bishopCriteria: autoSaveModules.surgeryTrauma ? bishopCriteria : DEFAULT_BISHOP_CRITERIA,
      mallampatiClass: autoSaveModules.surgeryTrauma ? mallampatiClass : DEFAULT_MALLAMPATI_CLASS,
      apgarCriteria: autoSaveModules.pediatricsNeonatal ? apgarCriteria : DEFAULT_APGAR_CRITERIA,
      curb65Criteria: autoSaveModules.respiratoryInfectious ? curb65Criteria : DEFAULT_CURB65_CRITERIA,
      bradenCriteria: autoSaveModules.surgeryTrauma ? bradenCriteria : DEFAULT_BRADEN_CRITERIA,
      agData: autoSaveModules.renalMetabolic ? agData : DEFAULT_AG_DATA,
      calciumData: autoSaveModules.renalMetabolic ? calciumData : DEFAULT_CALCIUM_DATA,
      shockIndexData: autoSaveModules.coreVitals ? shockIndexData : DEFAULT_SHOCK_INDEX_DATA,
      waterBalanceData: autoSaveModules.coreVitals ? waterBalanceData : DEFAULT_WATER_BALANCE_DATA,
      neonatalFluidData: autoSaveModules.pediatricsNeonatal ? neonatalFluidData : DEFAULT_NEONATAL_FLUID_DATA,
      urineOutputData: autoSaveModules.coreVitals ? urineOutputData : DEFAULT_URINE_OUTPUT_DATA,
      rcriData: autoSaveModules.cardiovascularScores ? rcriData : DEFAULT_RCRI_DATA,
      rcriPatientInfo: autoSaveModules.cardiovascularScores ? rcriPatientInfo : DEFAULT_RCRI_PATIENT_INFO,
      asaStatusData: autoSaveModules.surgeryTrauma ? asaStatusData : DEFAULT_ASA_STATUS_DATA,
      nsqipData: autoSaveModules.surgeryTrauma ? nsqipData : DEFAULT_NSQIP_DATA,
      capriniData: autoSaveModules.cardiovascularScores ? capriniData : DEFAULT_CAPRINI_DATA,
      wellsCriteria: autoSaveModules.cardiovascularScores ? wellsCriteria : DEFAULT_WELLS_CRITERIA,
      capurroCriteria: autoSaveModules.pediatricsNeonatal ? capurroCriteria : DEFAULT_CAPURRO_CRITERIA,
      silvermanCriteria: autoSaveModules.pediatricsNeonatal ? silvermanCriteria : DEFAULT_SILVERMAN_CRITERIA,
      childPughCriteria: autoSaveModules.gastroHepatic ? childPughCriteria : DEFAULT_CHILD_PUGH_CRITERIA,
      pediatricGlasgowCriteria: autoSaveModules.neuroScores ? pediatricGlasgowCriteria : DEFAULT_PEDIATRIC_GLASGOW_CRITERIA,
      glasgowCriteria: autoSaveModules.neuroScores ? glasgowCriteria : DEFAULT_GLASGOW_CRITERIA,
      nihssCriteria: autoSaveModules.neuroScores ? nihssCriteria : DEFAULT_NIHSS_CRITERIA,
      psofaCriteria: autoSaveModules.pediatricsNeonatal ? psofaCriteria : DEFAULT_PSOFA_CRITERIA,
      scarfScore: autoSaveModules.pediatricsNeonatal ? scarfScore : DEFAULT_SCARF_SCORE,
      jonesCriteria: autoSaveModules.respiratoryInfectious ? jonesCriteria : DEFAULT_JONES_CRITERIA,
      ballardTab: autoSaveModules.pediatricsNeonatal ? ballardTab : DEFAULT_BALLARD_TAB,
      ballardScores: autoSaveModules.pediatricsNeonatal ? ballardScores : DEFAULT_BALLARD_SCORES,
      totalBodyWaterData: autoSaveModules.coreVitals ? totalBodyWaterData : DEFAULT_TOTAL_BODY_WATER_DATA,
      cardiacOutputData: autoSaveModules.coreVitals ? cardiacOutputData : DEFAULT_CARDIAC_OUTPUT_DATA,
      ichData: autoSaveModules.neuroScores ? ichData : DEFAULT_ICH_DATA,
      burnCalcData: autoSaveModules.surgeryTrauma ? burnCalcData : DEFAULT_BURN_CALC_DATA,
      pediatricBurnCalcData: autoSaveModules.surgeryTrauma ? pediatricBurnCalcData : DEFAULT_PEDIATRIC_BURN_CALC_DATA,
      ransonData: autoSaveModules.surgeryTrauma ? ransonData : DEFAULT_RANSON_DATA,
      bsaData: autoSaveModules.coreVitals ? bsaData : DEFAULT_BSA_DATA,
      pediatricDosageData: autoSaveModules.pediatricsNeonatal ? pediatricDosageData : DEFAULT_PEDIATRIC_DOSAGE_DATA,
      naegeleSelectedDate: autoSaveModules.obstetricsGynecology ? naegeleSelectedDate : null,
      percentilesData: autoSaveModules.pediatricsNeonatal ? percentilesData : DEFAULT_PERCENTILES_DATA,
      woodDownesCriteria: autoSaveModules.pediatricsNeonatal ? woodDownesCriteria : DEFAULT_WOOD_DOWNES_CRITERIA,
      dysnatremiaData: autoSaveModules.renalMetabolic ? dysnatremiaData : DEFAULT_DYSNATREMIA_DATA,
      bicarbonateDeficitData: autoSaveModules.renalMetabolic ? bicarbonateDeficitData : DEFAULT_BICARBONATE_DEFICIT_DATA,
      meldData: autoSaveModules.gastroHepatic ? meldData : DEFAULT_MELD_DATA,
      hollidayWeight: autoSaveModules.pediatricsNeonatal ? hollidayWeight : DEFAULT_HOLLIDAY_WEIGHT,
      fineCriteria: autoSaveModules.respiratoryInfectious ? fineCriteria : DEFAULT_FINE_CRITERIA,
      metabolicAcidosisData: autoSaveModules.renalMetabolic ? metabolicAcidosisData : DEFAULT_METABOLIC_ACIDOSIS_DATA,
      bilirubinData: autoSaveModules.gastroHepatic ? bilirubinData : DEFAULT_BILIRUBIN_DATA,
      mapData: autoSaveModules.coreVitals ? mapData : DEFAULT_MAP_DATA,
      qtcData: autoSaveModules.cardiovascularScores ? qtcData : DEFAULT_QTC_DATA,
      gestational: {
        furIso: autoSaveModules.obstetricsGynecology && gestationalFUR ? gestationalFUR.toISOString() : null,
      },
    });
  }, [
    agData,
    bmiData,
    calculatorStateLoaded,
    calciumData,
    crClData,
    gestationalFUR,
    hasBledData,
    cha2ds2Criteria,
    fenaData,
    fwdData,
    alvaradoCriteria,
    bishopCriteria,
    mallampatiClass,
    apgarCriteria,
    curb65Criteria,
    bradenCriteria,
    glasgowCriteria,
    nihssCriteria,
    neonatalFluidData,
    qsofaData,
    rcriData,
    rcriPatientInfo,
    asaStatusData,
    nsqipData,
    capriniData,
    wellsCriteria,
    capurroCriteria,
    silvermanCriteria,
    childPughCriteria,
    pediatricGlasgowCriteria,
    psofaCriteria,
    scarfScore,
    jonesCriteria,
    ballardTab,
    ballardScores,
    totalBodyWaterData,
    cardiacOutputData,
    ichData,
    burnCalcData,
    pediatricBurnCalcData,
    ransonData,
    bsaData,
    pediatricDosageData,
    naegeleSelectedDate,
    percentilesData,
    woodDownesCriteria,
    dysnatremiaData,
    bicarbonateDeficitData,
    meldData,
    hollidayWeight,
    fineCriteria,
    shockIndexData,
    metabolicAcidosisData,
    bilirubinData,
    mapData,
    qtcData,
    tfgData,
    urineOutputData,
    waterBalanceData,
    autoSaveModules,
  ]);

  const resetPersistedCalculatorData = useCallback(() => {
    setBmiData(DEFAULT_BMI_DATA);
    setCrClData(DEFAULT_CRCL_DATA);
    setTfgData(DEFAULT_TFG_DATA);
    setQsofaData(DEFAULT_QSOFA_DATA);
    setHasBledData(DEFAULT_HAS_BLED_DATA);
    setCha2ds2Criteria(DEFAULT_CHA2DS2_CRITERIA);
    setFenaData(DEFAULT_FENA_DATA);
    setFwdData(DEFAULT_FWD_DATA);
    setAlvaradoCriteria(DEFAULT_ALVARADO_CRITERIA);
    setBishopCriteria(DEFAULT_BISHOP_CRITERIA);
    setMallampatiClass(DEFAULT_MALLAMPATI_CLASS);
    setApgarCriteria(DEFAULT_APGAR_CRITERIA);
    setCurb65Criteria(DEFAULT_CURB65_CRITERIA);
    setBradenCriteria(DEFAULT_BRADEN_CRITERIA);
    setAgData(DEFAULT_AG_DATA);
    setCalciumData(DEFAULT_CALCIUM_DATA);
    setShockIndexData(DEFAULT_SHOCK_INDEX_DATA);
    setWaterBalanceData(DEFAULT_WATER_BALANCE_DATA);
    setNeonatalFluidData(DEFAULT_NEONATAL_FLUID_DATA);
    setUrineOutputData(DEFAULT_URINE_OUTPUT_DATA);
    setRcriData(DEFAULT_RCRI_DATA);
    setRcriPatientInfo(DEFAULT_RCRI_PATIENT_INFO);
    setAsaStatusData(DEFAULT_ASA_STATUS_DATA);
    setNsqipData(DEFAULT_NSQIP_DATA);
    setCapriniData(DEFAULT_CAPRINI_DATA);
    setWellsCriteria(DEFAULT_WELLS_CRITERIA);
    setCapurroCriteria(DEFAULT_CAPURRO_CRITERIA);
    setSilvermanCriteria(DEFAULT_SILVERMAN_CRITERIA);
    setChildPughCriteria(DEFAULT_CHILD_PUGH_CRITERIA);
    setPediatricGlasgowCriteria(DEFAULT_PEDIATRIC_GLASGOW_CRITERIA);
    setGlasgowCriteria(DEFAULT_GLASGOW_CRITERIA);
    setNihssCriteria(DEFAULT_NIHSS_CRITERIA);
    setPsofaCriteria(DEFAULT_PSOFA_CRITERIA);
    setScarfScore(DEFAULT_SCARF_SCORE);
    setJonesCriteria(DEFAULT_JONES_CRITERIA);
    setBallardTab(DEFAULT_BALLARD_TAB);
    setBallardScores(DEFAULT_BALLARD_SCORES);
    setTotalBodyWaterData(DEFAULT_TOTAL_BODY_WATER_DATA);
    setCardiacOutputData(DEFAULT_CARDIAC_OUTPUT_DATA);
    setIchData(DEFAULT_ICH_DATA);
    setBurnCalcData(DEFAULT_BURN_CALC_DATA);
    setPediatricBurnCalcData(DEFAULT_PEDIATRIC_BURN_CALC_DATA);
    setRansonData(DEFAULT_RANSON_DATA);
    setBsaData(DEFAULT_BSA_DATA);
    setPediatricDosageData(DEFAULT_PEDIATRIC_DOSAGE_DATA);
    setNaegeleSelectedDate(null);
    setPercentilesData(DEFAULT_PERCENTILES_DATA);
    setPercentilesResult(null);
    setWoodDownesCriteria(DEFAULT_WOOD_DOWNES_CRITERIA);
    setDysnatremiaData(DEFAULT_DYSNATREMIA_DATA);
    setBicarbonateDeficitData(DEFAULT_BICARBONATE_DEFICIT_DATA);
    setMeldData(DEFAULT_MELD_DATA);
    setHollidayWeight(DEFAULT_HOLLIDAY_WEIGHT);
    setFineCriteria(DEFAULT_FINE_CRITERIA);
    setMetabolicAcidosisData(DEFAULT_METABOLIC_ACIDOSIS_DATA);
    setBilirubinData(DEFAULT_BILIRUBIN_DATA);
    setMapData(DEFAULT_MAP_DATA);
    setQtcData(DEFAULT_QTC_DATA);
    setGestationalFUR(null);
    setGestationalCalendarDate(new Date());
    void clearCalculatorState();
  }, []);

  const toggleAutoSaveModule = useCallback((key: keyof AutoSaveModules) => {
    setAutoSaveModules((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  }, []);

  const handleShareCurrentView = useCallback(async () => {
    const title = `MedSeal+ · ${getHeaderTitle(view)}`;
    const text = `Consulta clínica rápida desde MedSeal+ (${getHeaderTitle(view)}).`;
    await triggerImpactHaptic();
    await shareCurrentModule(title, text);
  }, [view]);

  const handleBackNavigation = useCallback(() => {
    const target = getBackTarget(view);
    if (!target) return;
    void triggerSelectionHaptic();
    setView(target);
  }, [view]);

  const handleBottomNavNavigation = useCallback(() => {
    void triggerSelectionHaptic();
  }, []);

  const handleTestNotification = useCallback(async () => {
    await triggerImpactHaptic();
    await scheduleTestNotification();
  }, []);

  const toggleDailyReminder = useCallback(() => {
    setReminders((previous) => ({ ...previous, enabled: !previous.enabled }));
  }, []);

  const onReminderTimeChange = useCallback((value: string) => {
    setReminders((previous) => ({ ...previous, dailyTime: value }));
  }, []);

  const handleCancelReminder = useCallback(async () => {
    await cancelDailyReminder();
    setReminders((previous) => ({ ...previous, enabled: false }));
    setReminderScheduled(false);
  }, []);

  useEffect(() => {
    void configureStatusBar();
  }, []);

  const setAllAutoSaveModules = useCallback((enabled: boolean) => {
    setAutoSaveModules((previous) => {
      const next = { ...previous };
      (Object.keys(next) as Array<keyof AutoSaveModules>).forEach((key) => {
        next[key] = enabled;
      });
      return next;
    });
  }, []);

  const allAutoSaveEnabled = useMemo(
    () => MODULE_PREFERENCE_ITEMS.every((item) => autoSaveModules[item.key]),
    [autoSaveModules],
  );
  const allAutoSaveDisabled = useMemo(
    () => MODULE_PREFERENCE_ITEMS.every((item) => !autoSaveModules[item.key]),
    [autoSaveModules],
  );

  const renderContent = () => {
    switch (view) {
      case 'dashboard':
        return (
          <Suspense fallback={<ViewLoadingFallback />}>
            <LazyDashboardView onSelectView={setView} />
          </Suspense>
        );
      case 'calculators':
        return (
          <Suspense fallback={<ViewLoadingFallback />}>
            <LazyCalculatorsHomeView onSelectView={setView} />
          </Suspense>
        );
      case 'vademecum':
        return (
          <Suspense fallback={<ViewLoadingFallback />}>
            <LazyVademecumView />
          </Suspense>
        );
      case 'history':
        return (
          <Suspense fallback={<ViewLoadingFallback />}>
            <LazyHistoryView recentViews={recentViews} onClear={() => setRecentViews([])} onSelectView={setView} />
          </Suspense>
        );
      case 'settings':
        return (
          <Suspense fallback={<ViewLoadingFallback />}>
            <LazySettingsView
              autoResumeLastView={autoResumeLastView}
              onToggleAutoResume={() => setAutoResumeLastView((prev) => !prev)}
              modulePreferenceItems={MODULE_PREFERENCE_ITEMS}
              autoSaveModules={autoSaveModules}
              allAutoSaveEnabled={allAutoSaveEnabled}
              allAutoSaveDisabled={allAutoSaveDisabled}
              onSetAllAutoSave={setAllAutoSaveModules}
              onToggleAutoSaveModule={toggleAutoSaveModule}
              currentViewTitle={getHeaderTitle(view)}
              onResetPersistedData={resetPersistedCalculatorData}
              onTestHaptic={() => {
                void triggerImpactHaptic();
              }}
              onTestNotification={() => {
                void handleTestNotification();
              }}
              reminders={reminders}
              onToggleDailyReminder={toggleDailyReminder}
              onReminderTimeChange={onReminderTimeChange}
              reminderScheduled={reminderScheduled}
              onCancelReminder={() => {
                void handleCancelReminder();
              }}
            />
          </Suspense>
        );
      case 'ekg':
        return (
          <Suspense fallback={<ViewLoadingFallback />}>
            <LazyEKGView showInternalHeader={false} />
          </Suspense>
        );
      case 'nephrology':
        return (
          <Suspense fallback={<ViewLoadingFallback />}>
            <LazyNephrologyView onSelectView={setView} />
          </Suspense>
        );
        case 'neurology':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
              {/* Header Info */}
              <div className="p-4">
                <div className="bg-purple-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-2xl font-bold mb-2">Neurología Clínica</h2>
                    <p className="text-purple-100 text-sm opacity-90 leading-relaxed max-w-[240px]">
                      Herramientas para la evaluación neurológica, escalas de coma y manejo de patología cerebrovascular.
                    </p>
                  </div>
                  <div className="absolute -right-6 -bottom-6 opacity-10">
                    <span className="material-symbols-outlined text-[140px]">psychology</span>
                  </div>
                </div>
              </div>

              {/* Calculators List */}
              <div className="px-4 space-y-4">
                <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold px-1">Escalas y Scores</h3>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { id: 'glasgow_scale', name: 'Escala de Glasgow', desc: 'Evaluación del nivel de conciencia en pacientes con trauma.', icon: 'psychology', color: 'text-purple-600 bg-purple-50' },
                    { id: 'nihss_score', name: 'Escala NIHSS', desc: 'Evaluación cuantitativa de los déficits neurológicos por ACV.', icon: 'emergency', color: 'text-purple-600 bg-purple-50' },
                    { id: 'ich_score', name: 'ICH Score', desc: 'Predicción de mortalidad en hemorragia intracerebral.', icon: 'neurology', color: 'text-purple-600 bg-purple-50' },
                    { id: 'fisher_scale', name: 'Escala de Fisher', desc: 'Riesgo de vasoespasmo cerebral tras HSA.', icon: 'neurology', color: 'text-purple-600 bg-purple-50' },
                    { id: 'hunt_hess_scale', name: 'Escala de Hunt y Hess', desc: 'Clasificación de la severidad clínica de la HSA.', icon: 'neurology', color: 'text-purple-600 bg-purple-50' }
                  ].map((item) => (
                    <div 
                      key={item.name} 
                      onClick={() => setView(item.id as View)}
                      className="flex items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-transparent hover:border-purple-600/20 transition-all cursor-pointer group shadow-sm"
                    >
                      <div className={`flex items-center justify-center rounded-lg ${item.color} shrink-0 size-12 group-hover:bg-purple-600 group-hover:text-white transition-colors`}>
                        <span className="material-symbols-outlined text-2xl">{item.icon}</span>
                      </div>
                      <div className="flex flex-col flex-1">
                        <h4 className="text-slate-900 dark:text-slate-100 text-base font-bold leading-tight mb-1">{item.name}</h4>
                        <p className="text-slate-500 dark:text-slate-400 text-xs font-medium leading-snug line-clamp-2">{item.desc}</p>
                      </div>
                      <div className="shrink-0 text-slate-300 group-hover:text-purple-600 transition-colors">
                        <span className="material-symbols-outlined">chevron_right</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );

      case 'cardiology':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            {/* Search Bar */}
            <div className="px-4 py-4">
              <div className="flex w-full items-center rounded-xl bg-white dark:bg-slate-900 h-12 px-4 shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 focus-within:ring-2 focus-within:ring-blue-600/20 transition-all">
                <span className="material-symbols-outlined text-slate-400">search</span>
                <input 
                  className="w-full border-none bg-transparent focus:ring-0 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 text-sm font-medium px-3 outline-none" 
                  placeholder="Buscar temas de cardiología" 
                  type="text"
                />
              </div>
            </div>

            {/* Quick Filters */}
            <div className="px-4 mb-4 flex gap-2 overflow-x-auto no-scrollbar">
              <span className="px-4 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-full whitespace-nowrap shadow-sm">Todos</span>
              <span className="px-4 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold rounded-full whitespace-nowrap hover:border-blue-600 transition-colors">Urgencias</span>
              <span className="px-4 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold rounded-full whitespace-nowrap hover:border-blue-600 transition-colors">Guías 2024</span>
              <span className="px-4 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold rounded-full whitespace-nowrap hover:border-blue-600 transition-colors">Fármacos</span>
            </div>

            {/* List Items */}
            <div className="px-4 space-y-3">
              {[
                { id: 'heart_failure', name: 'Insuficiencia Cardíaca', desc: 'El corazón no bombea sangre de manera eficaz para satisfacer las necesidades metabólicas.', icon: 'heart_broken' },
                { id: 'hta', name: 'Hipertensión Arterial', desc: 'Elevación persistente de la presión arterial sistólica ≥ 140 mmHg o diastólica ≥ 90 mmHg.', icon: 'show_chart' },
                { id: 'fa', name: 'Fibrilación Auricular', desc: 'Arritmia supraventricular caracterizada por una activación auricular descoordinada.', icon: 'ecg' },
                { id: 'iam', name: 'Infarto de Miocardio', desc: 'Necrosis del músculo cardíaco secundaria a una isquemia prolongada por obstrucción.', icon: 'emergency' },
                { id: 'valv', name: 'Valvulopatías', desc: 'Disfunción de una o más válvulas cardíacas (estenosis o insuficiencia).', icon: 'valve' }
              ].map((item) => (
                <div 
                  key={item.name} 
                  onClick={() => {
                    if (item.id === 'heart_failure') setView('heart_failure');
                  }}
                  className="flex items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-transparent hover:border-blue-600/20 transition-all cursor-pointer group shadow-sm"
                >
                  <div className="flex items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 shrink-0 size-12 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <span className="material-symbols-outlined text-2xl">{item.icon}</span>
                  </div>
                  <div className="flex flex-col flex-1">
                    <h4 className="text-slate-900 dark:text-slate-100 text-base font-bold leading-tight mb-1">{item.name}</h4>
                    <p className="text-slate-500 dark:text-slate-400 text-xs font-medium leading-snug line-clamp-2">{item.desc}</p>
                  </div>
                  <div className="shrink-0 text-slate-300 group-hover:text-blue-600 transition-colors">
                    <span className="material-symbols-outlined">chevron_right</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Calculators Section */}
            <div className="px-4 mt-8 mb-4">
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">Calculadoras de Cardiología</h3>
              <div className="grid grid-cols-1 gap-3">
                {[
                  { id: 'cha2ds2_vasc', name: 'CHA2DS2-VASc', icon: 'heart_check', color: 'text-red-600 bg-red-50' },
                  { id: 'has_bled', name: 'HAS-BLED', icon: 'warning', color: 'text-red-600 bg-red-50' },
                  { id: 'cardiac_output', name: 'Gasto Cardíaco (Fick)', icon: 'monitor_heart', color: 'text-red-600 bg-red-50' },
                  { id: 'lee_index', name: 'Índice de Lee (RCRI)', icon: 'calculate', color: 'text-red-600 bg-red-50' },
                  { id: 'qtc_calculator', name: 'Intervalo QTc', icon: 'ecg', color: 'text-red-600 bg-red-50' },
                  { id: 'jones_criteria', name: 'Criterios de Jones', icon: 'stethoscope', color: 'text-red-600 bg-red-50' }
                ].map((calc) => (
                  <div 
                    key={calc.id}
                    onClick={() => setView(calc.id as View)}
                    className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm cursor-pointer hover:border-blue-600/20 transition-all"
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${calc.color} dark:bg-red-900/20`}>
                      <span className="material-symbols-outlined text-xl">{calc.icon}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{calc.name}</span>
                    <span className="material-symbols-outlined text-slate-300 ml-auto text-sm">chevron_right</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'heart_failure':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            {/* Disease Summary Card */}
            <div className="p-4">
              <div className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-blue-600/5 flex gap-4 items-center">
                <div className="bg-blue-600/10 rounded-lg size-20 flex items-center justify-center shrink-0 overflow-hidden">
                  <img 
                    alt="Anatomía del corazón" 
                    className="object-cover size-full" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBYyVji-F22xeDIQB5kNte12EUKrrWwDbL6sKcSUb7rUnb9PcefHxxXmfjuU4WRW5LsIcOfb2Rs9AGFlxWTMz3jeVd50kMtBN0NdVq0qPghJN4ZRTY1ko9qg2LDUYuzAZkxRjz2nu5iNqXbj30mg_e0JYWJwjfq1Q-Nw1PMv4VwfkPCDrBYfv0Ez8ga92GRlm3VfZm5psoCv0GHkCfmck1baEVh7fKf0_dO0szscJU9_e5KMeJtnOtuBN8Y2r0RCeg71nH7JVOz86k"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex flex-col">
                  <p className="text-slate-900 dark:text-slate-100 text-xl font-bold leading-tight">IC Crónica</p>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Síndrome clínico complejo caracterizado por la incapacidad del corazón para bombear sangre.</p>
                  <div className="flex gap-2 mt-2">
                    <span className="bg-blue-600/10 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Cardiología</span>
                    <span className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Crónico</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
              <div className="flex px-4 gap-6 overflow-x-auto no-scrollbar">
                {['Clínica', 'Diagnóstico', 'Tratamiento', 'Seguimiento'].map((tab, idx) => (
                  <button 
                    key={tab} 
                    className={`flex flex-col items-center justify-center border-b-[3px] pb-3 pt-4 shrink-0 transition-colors ${idx === 0 ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 dark:text-slate-400'}`}
                  >
                    <p className="text-sm font-bold tracking-tight">{tab}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Content Sections */}
            <div className="flex flex-col gap-6 p-4">
              {/* Pathophysiology */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600 text-xl">account_tree</span>
                  <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold">Fisiopatología</h3>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-blue-600/5 shadow-sm">
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                    Disfunción ventricular que activa sistemas neurohumorales (SRAA, Simpático), resultando en remodelado cardíaco, retención de sodio y agua, y aumento de presiones de llenado.
                  </p>
                </div>
              </section>

              {/* Diagnostic Criteria */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-xl">fact_check</span>
                    <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold">Criterios de Framingham</h3>
                  </div>
                  <span className="text-[10px] bg-slate-200 dark:bg-slate-800 px-2 py-1 rounded font-bold uppercase text-slate-600 dark:text-slate-400">2 Mayores o 1 May + 2 Men</span>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <div className="bg-blue-50 dark:bg-blue-900/10 rounded-xl p-4 border border-blue-600/10">
                    <p className="text-blue-600 font-bold text-xs uppercase mb-3 tracking-wider">Criterios Mayores</p>
                    <ul className="space-y-3">
                      {['DPN o Ortopnea', 'Ingurgitación Yugular', 'Estertores Crepitantes', 'Tercer ruido (R3)'].map(item => (
                        <li key={item} className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                          <span className="material-symbols-outlined text-blue-600 text-lg fill-[1]">check_box</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <p className="text-slate-500 font-bold text-xs uppercase mb-3 tracking-wider">Criterios Menores</p>
                    <ul className="space-y-3">
                      {['Edema de Miembros', 'Tos Nocturna', 'Disnea de Esfuerzo', 'Hepatomegalia'].map(item => (
                        <li key={item} className="flex items-center gap-3 text-sm font-medium text-slate-500 dark:text-slate-400">
                          <span className="material-symbols-outlined text-slate-300 text-lg">check_box_outline_blank</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Treatment */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600 text-xl">medication</span>
                  <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold">Tratamiento Farmacológico</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex flex-col gap-1 p-4 bg-white dark:bg-slate-900 rounded-xl border-l-4 border-l-blue-600 shadow-sm">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-slate-900 dark:text-slate-100">Pilar I: Moduladores Neurohumorales</h4>
                      <span className="text-[10px] font-bold text-blue-600">NIVEL 1A</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Indicado en todos los pacientes con FEVI reducida.</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="px-2 py-1 bg-blue-600/10 text-blue-600 text-[11px] font-bold rounded">IECA / ARA-II / ARNI</span>
                      <span className="px-2 py-1 bg-blue-600/10 text-blue-600 text-[11px] font-bold rounded">Beta-bloqueadores</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 p-4 bg-white dark:bg-slate-900 rounded-xl border-l-4 border-l-blue-300 dark:border-l-blue-900 shadow-sm">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-slate-900 dark:text-slate-100">Pilar II: Adyuvancia</h4>
                      <span className="text-[10px] font-bold text-slate-500">NIVEL 1A</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Adición según evolución clínica y comorbilidades.</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[11px] font-bold rounded">Antag. Mineralocorticoide</span>
                      <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[11px] font-bold rounded">iSGLT2</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Alarm Signs */}
              <section className="pb-8">
                <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold mb-3">Signos de Alarma</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col items-center p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/20">
                    <span className="material-symbols-outlined text-red-500 text-3xl mb-2">airwave</span>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Disnea</p>
                    <p className="text-[10px] text-slate-500 text-center">Aumento de frecuencia respiratoria</p>
                  </div>
                  <div className="flex flex-col items-center p-4 bg-orange-50 dark:bg-orange-900/10 rounded-xl border border-orange-100 dark:border-orange-900/20">
                    <span className="material-symbols-outlined text-orange-500 text-3xl mb-2">fluid_balance</span>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Edema</p>
                    <p className="text-[10px] text-slate-500 text-center">Fóvea positiva en miembros</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        );
      case 'bishop_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
            <main className="flex-1 overflow-y-auto">
              {/* Result Panel */}
              <div className={`m-4 p-6 rounded-xl text-white shadow-lg shadow-blue-600/20 transition-all duration-500 ${bishopInterpretation.color}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-white/80 text-xs font-bold uppercase tracking-wider">Puntuación Total</p>
                    <h2 className="text-5xl font-black">{bishopScore}</h2>
                  </div>
                  <div className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium">
                    {bishopInterpretation.label}
                  </div>
                </div>
                <div className="space-y-1 border-t border-white/20 pt-4">
                  <p className="text-sm text-white/90">Probabilidad de éxito en la inducción:</p>
                  <p className="text-2xl font-bold">{bishopInterpretation.sub}</p>
                </div>
              </div>

              {/* Param 1: Dilatación */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">aspect_ratio</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Dilatación Cervical (cm)</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Cerrado', val: 0 },
                    { label: '1-2', val: 1 },
                    { label: '3-4', val: 2 },
                    { label: '≥5', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setBishopCriteria(prev => ({ ...prev, dilation: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${bishopCriteria.dilation === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 2: Borramiento */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">compress</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Borramiento (%)</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: '0-30', val: 0 },
                    { label: '40-50', val: 1 },
                    { label: '60-70', val: 2 },
                    { label: '≥80', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setBishopCriteria(prev => ({ ...prev, effacement: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${bishopCriteria.effacement === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 3: Estación */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">expand</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Estación (De Lee)</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: '-3', val: 0 },
                    { label: '-2', val: 1 },
                    { label: '-1, 0', val: 2 },
                    { label: '+1, +2', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setBishopCriteria(prev => ({ ...prev, station: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${bishopCriteria.station === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 4: Consistencia */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">texture</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Consistencia</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Firme', val: 0 },
                    { label: 'Media', val: 1 },
                    { label: 'Blanda', val: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setBishopCriteria(prev => ({ ...prev, consistency: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${bishopCriteria.consistency === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 5: Posición */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">location_on</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Posición Cervical</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Posterior', val: 0 },
                    { label: 'Media', val: 1 },
                    { label: 'Anterior', val: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setBishopCriteria(prev => ({ ...prev, position: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${bishopCriteria.position === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>
              
              <div className="p-4">
                <button 
                  onClick={resetBishop}
                  className="w-full py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest text-xs hover:bg-slate-50 transition-colors"
                >
                  Reiniciar Valores
                </button>
              </div>
            </main>
          </div>
        );
      case 'alvarado_score':
        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">medical_information</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Score de Alvarado</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Sistema de puntuación clínica utilizado para el diagnóstico de apendicitis aguda.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden transition-all duration-500 ${alvaradoRisk.color}`}>
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Puntuación Total</span>
                    <div className="text-7xl font-black tracking-tighter mb-4">{alvaradoScore}</div>
                    <div className="px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest border border-white/30 bg-white/10 backdrop-blur-md">
                      {alvaradoRisk.label}
                    </div>
                    <p className="mt-6 text-center text-xs text-white/80 leading-relaxed font-medium">
                      {alvaradoRisk.sub}
                    </p>
                    <div className="mt-6 pt-6 border-t border-white/10 w-full">
                      <p className="text-[10px] text-white/60 uppercase tracking-widest mb-2 text-center">Interpretación</p>
                      <p className="text-xs text-center leading-relaxed">
                        {alvaradoScore <= 4 ? 'Baja probabilidad. Se recomienda observación clínica.' : 
                         alvaradoScore <= 7 ? 'Probabilidad intermedia. Considerar estudios de imagen.' : 
                         'Alta probabilidad. Valoración quirúrgica inmediata.'}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Criterios Clínicos</h3>
                    <button 
                      onClick={resetAlvarado}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Reiniciar
                    </button>
                  </div>
                  <div className="p-8 space-y-4">
                    {[
                      { id: 'migratoryPain', label: 'Dolor migratorio (FID)', pts: 1 },
                      { id: 'anorexia', label: 'Anorexia o cetonuria', pts: 1 },
                      { id: 'nauseaVomiting', label: 'Náuseas / Vómitos', pts: 1 },
                      { id: 'rlqTenderness', label: 'Dolor en FID', pts: 2 },
                      { id: 'reboundPain', label: 'Rebote (Blumberg)', pts: 1 },
                      { id: 'elevatedTemp', label: 'Temperatura ≥ 37.3°C', pts: 1 },
                      { id: 'leukocytosis', label: 'Leucocitosis (> 10,000)', pts: 2 },
                      { id: 'leftShift', label: 'Neutrofilia (> 75%)', pts: 1 },
                    ].map((item) => (
                      <div 
                        key={item.id}
                        onClick={() => toggleAlvaradoCriterion(item.id as keyof typeof alvaradoCriteria)}
                        className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                          alvaradoCriteria[item.id as keyof typeof alvaradoCriteria] 
                            ? 'bg-blue-50/50 border-blue-600 dark:bg-blue-900/20 dark:border-blue-800' 
                            : 'bg-slate-50/50 border-slate-100 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`size-5 rounded flex items-center justify-center border ${
                            alvaradoCriteria[item.id as keyof typeof alvaradoCriteria] 
                              ? 'bg-blue-600 border-blue-600 text-white' 
                              : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                          }`}>
                            {alvaradoCriteria[item.id as keyof typeof alvaradoCriteria] && <span className="material-symbols-outlined text-[14px] font-bold">check</span>}
                          </div>
                          <span className={`text-sm font-bold ${alvaradoCriteria[item.id as keyof typeof alvaradoCriteria] ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>
                            {item.label}
                          </span>
                        </div>
                        <span className={`text-xs font-bold ${alvaradoCriteria[item.id as keyof typeof alvaradoCriteria] ? 'text-blue-600' : 'text-slate-400'}`}>
                          +{item.pts} pt{item.pts > 1 ? 's' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      case 'mallampati_scale':
        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">airway</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Escala de Mallampati</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Predicción de la facilidad de intubación endotraqueal basada en la visibilidad de las estructuras faríngeas.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden transition-all duration-500 ${mallampatiClass >= 3 ? 'bg-gradient-to-br from-red-600 to-red-700' : 'bg-gradient-to-br from-emerald-600 to-emerald-700'}`}>
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Clase Seleccionada</span>
                    <div className="text-7xl font-black tracking-tighter mb-4">
                      {mallampatiClass === 1 ? 'I' : mallampatiClass === 2 ? 'II' : mallampatiClass === 3 ? 'III' : 'IV'}
                    </div>
                    <div className="px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest border border-white/30 bg-white/10 backdrop-blur-md">
                      {mallampatiClass <= 2 ? 'Vía Aérea Fácil' : 'Vía Aérea Difícil'}
                    </div>
                    <div className="mt-6 pt-6 border-t border-white/10 w-full text-center">
                      <p className="text-[10px] text-white/60 uppercase tracking-widest mb-2">Relevancia Clínica</p>
                      <p className="text-xs leading-relaxed">
                        {mallampatiClass >= 3 
                          ? 'Alta probabilidad de intubación difícil. Preparar equipo de rescate.' 
                          : 'Baja probabilidad de intubación difícil según este parámetro.'}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Clasificación Visual</h3>
                  </div>
                  <div className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {[
                      { 
                        id: 1, 
                        label: 'Clase I', 
                        title: 'Visibilidad Total', 
                        desc: 'Paladar blando, úvula, fauces y pilares visibles.',
                        img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB1VmpqhUaYeFpK7qrn-d9-sbRc9I6tGcwPKKMsKmayB-HbbgAIc3tSRid8dAzESCFrYbsHfDG5XGCEOdbjndZT-fe8N7Jn2pc1bcnhsAC5q998LHkngTkOW0VFMSky-Qi6GxxaEZUxlTmsAVFrz3aJejEBdsX2cwrCp3SxIRbyKmSDNqQM3TkQWHQVu8nv2X4_h-YmvnEGu8goex4B8UbHl11DVmtO9O8qYidg9WiOGdDLoToQTfNwKWVG98zeGazI2W3adVCjif0'
                      },
                      { 
                        id: 2, 
                        label: 'Clase II', 
                        title: 'Visibilidad Parcial', 
                        desc: 'Paladar blando, úvula y fauces visibles.',
                        img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAIrrobvGPuN4hkm9aPD4yDjHeK6uawhuO8sAE1QlPKIBMmAc-BHJu_etDzavToeS6wKRLI_yWar8szcVwkV1aSoA2SukY6qNxfWxqxhScBDmdrffftT_D1mkfaYPd0lGXErIluekRILqUrHhyWoWIDYxMdwg85mAC-Vfy0b2ErPqsdHVaZrSp78L1fxDMxfD9ebG0FH-sg9CPmZOPtQZhhAZ2h7QiuASdkVP0Ge6zh65PVpxK5hJLxrP410FCtZ64ScdzlYgagcu4'
                      },
                      { 
                        id: 3, 
                        label: 'Clase III', 
                        title: 'Base de Úvula', 
                        desc: 'Paladar blando y base de la úvula visibles.',
                        img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBtMMinDLGyjlC1toDEqN3npIIPjpBYpFxQ_DpMLktRQw_vC27_bC4ue9PdNLcE1EVkwbVFb1KIAtnDwQJtJcbT5-lu5ETKlEoEG4QSwlcjNrq_5Mo2SzCG1pu2KzopNbxMxVTklBpDLQI3FPMsL6S8bgdSz9Ota9IZCYablEhA980DVGix0mpy8ibcn0t_5aRuTdmEDX160KYAZkD06GMZgrz3jqjWRSrgBs94cQQHhupIKu7X_tFFzZBENkWRsKFhX6mtVSxD_S0'
                      },
                      { 
                        id: 4, 
                        label: 'Clase IV', 
                        title: 'Sólo Paladar', 
                        desc: 'Sólo el paladar duro es visible.',
                        img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAN1aA5BlTUANWKoqQ4mGTOoKpJjNSURNCAei5gKMyidJphc65i_a-rLsTTIme3wrloogwLnFFwuib7cfEPLah3UlGRwuZpzPXfiiR6JY1hXPlcvNt-ULRFZ5oSmfJrTggjPLk0wbd7nEEaEwym3TErUZIYGr1vs_RX4YgMtlepesAS17VxFkrxfhws76lJjAlXSflh6mi2hbCaygTQhGOj2trpHn9Q3y03E2tgtN2ymcmdQyNTPmatM9kUGuFMuMg_5DPVk8GxsAY'
                      }
                    ].map((cls) => (
                      <div 
                        key={cls.id}
                        onClick={() => setMallampatiClass(cls.id)}
                        className={`group relative flex flex-col bg-white dark:bg-slate-900 rounded-2xl p-4 border-2 transition-all cursor-pointer shadow-sm hover:shadow-md ${
                          mallampatiClass === cls.id 
                            ? 'border-blue-600 ring-4 ring-blue-600/10' 
                            : 'border-slate-100 dark:border-slate-800 hover:border-blue-200'
                        }`}
                      >
                        <div className="aspect-video rounded-xl mb-4 bg-slate-50 dark:bg-slate-800 overflow-hidden border border-slate-100 dark:border-slate-700">
                          <img 
                            className="w-full h-full object-contain p-2" 
                            src={cls.img} 
                            alt={cls.label}
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">{cls.label}</span>
                          {mallampatiClass === cls.id && (
                            <span className="material-symbols-outlined text-blue-600 text-lg font-bold">check_circle</span>
                          )}
                        </div>
                        <h3 className="font-bold text-slate-900 dark:text-white mb-1">{cls.title}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{cls.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      case 'capurro_test':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <div className="px-4 pt-6 pb-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Test de Capurro</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Evaluación de la edad gestacional por parámetros somáticos.</p>
            </div>

            {/* Live Scoring Panel */}
            <div className="p-4">
              <div className="rounded-xl p-5 bg-blue-600 text-white shadow-lg shadow-blue-600/20">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-blue-100 text-sm font-medium opacity-90">Edad Gestacional</p>
                    <p className="text-4xl font-bold mt-1">{capurroWeeks.toFixed(1)} <span className="text-xl font-normal opacity-70">sem</span></p>
                  </div>
                  <div className="text-right">
                    <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{getCapurroInterpretation(capurroWeeks)}</span>
                    <p className="text-xs mt-2 opacity-80">Puntaje: {capurroScore} pts</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 space-y-8 mt-4">
              {[
                { 
                  id: 'earShape', 
                  label: 'Forma de la oreja (Pabellón)', 
                  num: 1,
                  options: [
                    { label: 'Aplanada, sin incurvación', pts: 0 },
                    { label: 'Borde sup. parcialmente incurvado', pts: 8 },
                    { label: 'Borde sup. totalmente incurvado', pts: 16 },
                    { label: 'Pabellón totalmente incurvado', pts: 24 }
                  ]
                },
                { 
                  id: 'mammaryGland', 
                  label: 'Tamaño de la glándula mamaria', 
                  num: 2,
                  options: [
                    { label: 'No palpable', pts: 0 },
                    { label: 'Palpable < 5mm', pts: 5 },
                    { label: '5 - 10 mm', pts: 10 },
                    { label: '> 10 mm', pts: 15 }
                  ]
                },
                { 
                  id: 'nippleFormation', 
                  label: 'Formación del pezón', 
                  num: 3,
                  options: [
                    { label: 'Apenas visible, sin areola', pts: 0 },
                    { label: 'Diámetro < 7.5mm, areola lisa', pts: 5 },
                    { label: 'Diámetro > 7.5mm, areola punteada', pts: 10 },
                    { label: 'Diámetro > 7.5mm, areola levantada', pts: 15 }
                  ]
                },
                { 
                  id: 'skinTexture', 
                  label: 'Textura de la piel', 
                  num: 4,
                  options: [
                    { label: 'Muy fina, gelatinosa', pts: 0 },
                    { label: 'Fina, lisa', pts: 5 },
                    { label: 'Más gruesa, discreta descamación', pts: 10 },
                    { label: 'Gruesa, grietas superficiales', pts: 15 },
                    { label: 'Pergaminada, grietas profundas', pts: 20 }
                  ]
                },
                { 
                  id: 'plantarCreases', 
                  label: 'Pliegues plantares', 
                  num: 5,
                  options: [
                    { label: 'Sin pliegues', pts: 0 },
                    { label: 'Marcas mal definidas', pts: 5 },
                    { label: 'Marcas bien definidas', pts: 10 },
                    { label: 'Surcos en mitad anterior', pts: 15 },
                    { label: 'Surcos en más de la mitad anterior', pts: 20 }
                  ]
                }
              ].map((criterion) => (
                <div key={criterion.id} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600/10 text-blue-600 text-xs font-bold">{criterion.num}</span>
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200">{criterion.label}</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {criterion.options.map((opt) => (
                      <button
                        key={opt.pts}
                        onClick={() => setCapurroCriteria(prev => ({ ...prev, [criterion.id]: opt.pts }))}
                        className={`relative flex items-center p-3 rounded-lg border-2 transition-all ${
                          capurroCriteria[criterion.id as keyof typeof capurroCriteria] === opt.pts
                            ? 'border-blue-600 bg-blue-600/5 dark:bg-blue-600/10'
                            : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <span className="text-sm font-medium flex-1 text-left">{opt.label}</span>
                        <span className={`text-xs font-bold ${
                          capurroCriteria[criterion.id as keyof typeof capurroCriteria] === opt.pts
                            ? 'text-blue-600'
                            : 'text-slate-400'
                        }`}>{opt.pts} pts</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex gap-3 mt-4">
                <button 
                  onClick={resetCapurro}
                  className="flex-1 py-4 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reiniciar
                </button>
                <button 
                  className="flex-[2] bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/30 active:scale-[0.98] transition-transform"
                >
                  Guardar Evaluación
                </button>
              </div>
            </div>
          </div>
        );
      case 'wells_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <div className="p-4 space-y-6 max-w-lg mx-auto w-full">
              <section>
                <h2 className="text-xl font-bold text-blue-600 dark:text-blue-400">Evaluación de Riesgo</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Seleccione los hallazgos clínicos presentes</p>
              </section>

              <section className="space-y-1 bg-white dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                {[
                  { id: 'activeCancer', label: 'Cáncer activo', sub: 'Tratamiento en los últimos 6 meses o paliativo', pts: '+1' },
                  { id: 'paralysis', label: 'Parálisis o inmovilización reciente', sub: 'Paresia o escayola en miembros inferiores', pts: '+1' },
                  { id: 'bedridden', label: 'Encamamiento > 3 días o cirugía mayor', sub: 'En las últimas 12 semanas (con anestesia)', pts: '+1' },
                  { id: 'localizedTenderness', label: 'Dolor localizado', sub: 'A lo largo del sistema venoso profundo', pts: '+1' },
                  { id: 'entireLegSwollen', label: 'Tumefacción en toda la extremidad', pts: '+1' },
                  { id: 'calfSwelling', label: 'Aumento del perímetro de la pantorrilla', sub: '> 3 cm respecto a la extremidad asintomática', pts: '+1' },
                  { id: 'pittingEdema', label: 'Edema con fóvea', sub: 'Limitado a la pierna sintomática', pts: '+1' },
                  { id: 'collateralVeins', label: 'Venas colaterales superficiales', sub: 'No varicosas', pts: '+1' },
                  { id: 'previousDVT', label: 'Antecedentes de TVP documentada', pts: '+1' },
                  { id: 'alternativeDiagnosis', label: 'Diagnóstico alternativo probable', sub: 'Tan o más probable que la TVP', pts: '-2', isNegative: true }
                ].map((item) => (
                  <label 
                    key={item.id}
                    className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-800 last:border-0"
                  >
                    <div className="flex-1 pr-4">
                      <p className="text-base font-medium text-slate-900 dark:text-slate-100">{item.label}</p>
                      {item.sub && <p className="text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${item.isNegative ? 'text-red-500 bg-red-500/10' : 'text-blue-600 bg-blue-600/10'}`}>
                        {item.pts}
                      </span>
                      <input 
                        type="checkbox"
                        checked={wellsCriteria[item.id as keyof typeof wellsCriteria]}
                        onChange={(e) => setWellsCriteria(prev => ({ ...prev, [item.id]: e.target.checked }))}
                        className="h-6 w-6 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600 bg-transparent"
                      />
                    </div>
                  </label>
                ))}
              </section>

              <section className="bg-blue-600 text-white p-6 rounded-xl shadow-lg shadow-blue-600/20">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm font-medium uppercase tracking-wider opacity-90">Puntuación Total</span>
                  <span className="text-3xl font-black">{wellsScore}</span>
                </div>
                <div className="p-4 bg-white/10 rounded-lg backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="material-symbols-outlined text-xl">info</span>
                    <span className="text-lg font-bold">Probabilidad: {wellsProb.label}</span>
                  </div>
                  <p className="text-sm opacity-90">Riesgo estimado de TVP: {wellsProb.risk} ({wellsScore <= 0 ? '≤ 0' : wellsScore <= 2 ? '1 - 2' : '≥ 3'} puntos)</p>
                </div>
              </section>

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                <h3 className="font-bold flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">menu_book</span>
                  Interpretación de Resultados
                </h3>
                <div className="space-y-3">
                  <div className={`flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 ${wellsScore <= 0 ? 'text-emerald-600 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                    <span className="text-sm">Baja probabilidad</span>
                    <span className={`text-sm font-bold px-2 py-1 rounded ${wellsScore <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>≤ 0 pts</span>
                  </div>
                  <div className={`flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 ${wellsScore >= 1 && wellsScore <= 2 ? 'text-amber-600 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                    <span className="text-sm">Moderada probabilidad</span>
                    <span className={`text-sm font-bold px-2 py-1 rounded ${wellsScore >= 1 && wellsScore <= 2 ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>1 - 2 pts</span>
                  </div>
                  <div className={`flex items-center justify-between ${wellsScore >= 3 ? 'text-rose-600 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                    <span className="text-sm">Alta probabilidad</span>
                    <span className={`text-sm font-bold px-2 py-1 rounded ${wellsScore >= 3 ? 'bg-red-100 text-red-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>≥ 3 pts</span>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed italic">
                    Nota: Esta herramienta es solo orientativa y no sustituye el juicio clínico. En pacientes con probabilidad baja y dímero D negativo, la TVP puede descartarse razonablemente.
                  </p>
                </div>
                <button 
                  onClick={resetWells}
                  className="w-full mt-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-xl hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reiniciar
                </button>
              </section>
            </div>
          </div>
        );
      case 'fine_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <div className="p-4 space-y-6 max-w-lg mx-auto w-full">
              <section>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Escala de FINE (PSI)</h2>
                <p className="mt-2 text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  Pneumonia Severity Index (PSI). Utilidad: Estratificación del riesgo y mortalidad en neumonía adquirida en la comunidad.
                </p>
              </section>

              {/* Result Panel */}
              <section className="bg-blue-600/5 dark:bg-blue-600/10 rounded-2xl p-6 border border-blue-600/20">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">Puntuación Total:</span>
                  <span className="text-4xl font-black text-blue-600">{fineScore} pts</span>
                </div>
                
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-2 text-blue-600">
                    <span className="material-symbols-outlined">analytics</span>
                    <span className="font-bold">Clase de Riesgo: {fineClass.class}</span>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Riesgo:</span>
                      <span className={`font-bold ${fineClass.color}`}>{fineClass.risk}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Mortalidad:</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">{fineClass.mortality}</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Demographics */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">1. Datos Demográficos</h3>
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Edad (años)</label>
                    <input 
                      type="number" 
                      value={fineCriteria.age || ''} 
                      onChange={(e) => setFineCriteria(prev => ({ ...prev, age: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-lg py-3 px-4 focus:ring-2 focus:ring-blue-600"
                      placeholder="Ej. 65"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setFineCriteria(prev => ({ ...prev, isFemale: !prev.isFemale }))}
                      className={`flex-1 py-3 rounded-lg text-sm font-bold border transition-all ${fineCriteria.isFemale ? 'bg-pink-50 border-pink-200 text-pink-600' : 'bg-slate-50 dark:bg-slate-800 border-transparent text-slate-500'}`}
                    >
                      Mujer (-10)
                    </button>
                    <button 
                      onClick={() => setFineCriteria(prev => ({ ...prev, isNursingHome: !prev.isNursingHome }))}
                      className={`flex-1 py-3 rounded-lg text-sm font-bold border transition-all ${fineCriteria.isNursingHome ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-transparent text-slate-500'}`}
                    >
                      Residente (+10)
                    </button>
                  </div>
                </div>
              </section>

              {/* Comorbidities */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">2. Comorbilidades</h3>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'neoplasia', label: 'Neoplasia', pts: '+30' },
                    { id: 'liverDisease', label: 'Enfermedad Hepática', pts: '+20' },
                    { id: 'chf', label: 'Insuficiencia Cardíaca', pts: '+10' },
                    { id: 'cvd', label: 'Enfermedad Cerebrovascular', pts: '+10' },
                    { id: 'renalDisease', label: 'Enfermedad Renal', pts: '+10' },
                  ].map((item) => (
                    <label 
                      key={item.id}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${fineCriteria[item.id as keyof typeof fineCriteria] ? 'bg-blue-50 border-blue-200' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}
                    >
                      <div className="flex items-center gap-3">
                        <input 
                          type="checkbox"
                          checked={!!fineCriteria[item.id as keyof typeof fineCriteria]}
                          onChange={(e) => setFineCriteria(prev => ({ ...prev, [item.id]: e.target.checked }))}
                          className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                        />
                        <span className={`text-sm font-medium ${fineCriteria[item.id as keyof typeof fineCriteria] ? 'text-blue-700' : 'text-slate-700 dark:text-slate-300'}`}>{item.label}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-400">{item.pts}</span>
                    </label>
                  ))}
                </div>
              </section>

              {/* Physical Exam */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">3. Exploración Física</h3>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'alteredMentalStatus', label: 'Estado Mental Alterado', pts: '+20' },
                    { id: 'respiratoryRate', label: 'Frec. Resp. ≥ 30 rpm', pts: '+20' },
                    { id: 'systolicBP', label: 'TAS < 90 mmHg', pts: '+20' },
                    { id: 'temperature', label: 'Temp. < 35°C o ≥ 40°C', pts: '+15' },
                    { id: 'pulse', label: 'Pulso ≥ 125 lpm', pts: '+10' },
                  ].map((item) => (
                    <label 
                      key={item.id}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${fineCriteria[item.id as keyof typeof fineCriteria] ? 'bg-blue-50 border-blue-200' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}
                    >
                      <div className="flex items-center gap-3">
                        <input 
                          type="checkbox"
                          checked={!!fineCriteria[item.id as keyof typeof fineCriteria]}
                          onChange={(e) => setFineCriteria(prev => ({ ...prev, [item.id]: e.target.checked }))}
                          className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                        />
                        <span className={`text-sm font-medium ${fineCriteria[item.id as keyof typeof fineCriteria] ? 'text-blue-700' : 'text-slate-700 dark:text-slate-300'}`}>{item.label}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-400">{item.pts}</span>
                    </label>
                  ))}
                </div>
              </section>

              {/* Lab / Radiology */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">4. Laboratorio y Rx</h3>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'ph', label: 'pH < 7.35', pts: '+30' },
                    { id: 'bun', label: 'BUN ≥ 30 mg/dL', pts: '+20' },
                    { id: 'sodium', label: 'Sodio < 130 mmol/L', pts: '+20' },
                    { id: 'glucose', label: 'Glucosa ≥ 250 mg/dL', pts: '+10' },
                    { id: 'hematocrit', label: 'Hematocrito < 30%', pts: '+10' },
                    { id: 'po2', label: 'pO2 < 60 mmHg', pts: '+10' },
                    { id: 'pleuralEffusion', label: 'Derrame Pleural', pts: '+10' },
                  ].map((item) => (
                    <label 
                      key={item.id}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${fineCriteria[item.id as keyof typeof fineCriteria] ? 'bg-blue-50 border-blue-200' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}
                    >
                      <div className="flex items-center gap-3">
                        <input 
                          type="checkbox"
                          checked={!!fineCriteria[item.id as keyof typeof fineCriteria]}
                          onChange={(e) => setFineCriteria(prev => ({ ...prev, [item.id]: e.target.checked }))}
                          className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                        />
                        <span className={`text-sm font-medium ${fineCriteria[item.id as keyof typeof fineCriteria] ? 'text-blue-700' : 'text-slate-700 dark:text-slate-300'}`}>{item.label}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-400">{item.pts}</span>
                    </label>
                  ))}
                </div>
              </section>

              <button 
                onClick={resetFine}
                className="w-full py-4 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-lg">restart_alt</span>
                Reiniciar Escala
              </button>
            </div>
          </div>
        );
      case 'curb65_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <div className="p-4 space-y-6 max-w-lg mx-auto w-full">
              <section>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Escala CURB-65</h2>
                <p className="mt-2 text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  Utilidad clínica: Estimación de la mortalidad y severidad en neumonía adquirida en la comunidad para decidir el lugar de tratamiento.
                </p>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">Criterios Clínicos</h3>
                <div className="space-y-2">
                  {[
                    { id: 'confusion', label: 'Confusión', sub: 'Abreviada Mental Test ≤ 8 o desorientación' },
                    { id: 'urea', label: 'Urea > 19 mg/dL', sub: '(7 mmol/L)' },
                    { id: 'respiratoryRate', label: 'Frecuencia Respiratoria ≥ 30 rpm' },
                    { id: 'bloodPressure', label: 'Presión Arterial', sub: 'Sistólica < 90 mmHg o Diastólica ≤ 60 mmHg' },
                    { id: 'age65', label: 'Edad ≥ 65 años' }
                  ].map((item) => (
                    <label 
                      key={item.id}
                      className="flex items-start gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-blue-600/50 transition-colors"
                    >
                      <input 
                        type="checkbox"
                        checked={curb65Criteria[item.id as keyof typeof curb65Criteria]}
                        onChange={(e) => setCurb65Criteria(prev => ({ ...prev, [item.id]: e.target.checked }))}
                        className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{item.label}</p>
                        {item.sub && <p className="text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>}
                      </div>
                      <span className="text-blue-600 font-bold text-sm">+1</span>
                    </label>
                  ))}
                </div>
              </section>

              <section className="bg-blue-600/5 dark:bg-blue-600/10 rounded-2xl p-6 border border-blue-600/20">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">Puntuación Total:</span>
                  <span className="text-4xl font-black text-blue-600">{curb65Score} / 5</span>
                </div>
                
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-2 text-blue-600">
                    <span className="material-symbols-outlined">info</span>
                    <span className="font-bold">Interpretación</span>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className={`flex gap-2 items-start transition-opacity ${curb65Score <= 1 ? 'opacity-100' : 'opacity-40'}`}>
                      <span className="font-bold shrink-0 text-emerald-600">0-1 pts:</span>
                      <p className="text-slate-600 dark:text-slate-400">Bajo riesgo, considerar tratamiento ambulatorio.</p>
                    </div>
                    <div className={`flex gap-2 items-start transition-opacity ${curb65Score === 2 ? 'opacity-100' : 'opacity-40'}`}>
                      <span className="font-bold shrink-0 text-amber-600">2 pts:</span>
                      <p className="text-slate-600 dark:text-slate-400">Riesgo moderado, considerar ingreso hospitalario.</p>
                    </div>
                    <div className={`flex gap-2 items-start transition-opacity ${curb65Score >= 3 ? 'opacity-100' : 'opacity-40'}`}>
                      <span className="font-bold shrink-0 text-rose-600">3-5 pts:</span>
                      <p className="text-slate-600 dark:text-slate-400">Riesgo alto, ingreso hospitalario urgente, valorar UCI.</p>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={resetCurb65}
                  className="w-full mt-6 py-3 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reiniciar Escala
                </button>
              </section>
            </div>
          </div>
        );
      case 'apgar_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
            <main className="flex-1 overflow-y-auto">
              {/* Result Panel */}
              <div className={`m-4 p-6 rounded-xl text-white shadow-lg shadow-blue-600/20 transition-all duration-500 ${apgarInterpretation.color}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-white/80 text-xs font-bold uppercase tracking-wider">Puntuación Total</p>
                    <h2 className="text-5xl font-black">{apgarScore}</h2>
                  </div>
                  <div className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium">
                    {apgarInterpretation.label}
                  </div>
                </div>
                <div className="space-y-1 border-t border-white/20 pt-4">
                  <p className="text-sm text-white/90">Interpretación:</p>
                  <p className="text-lg font-bold">{apgarInterpretation.label}</p>
                </div>
              </div>

              {/* Timing Selector */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">schedule</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Tiempo de Evaluación</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Al minuto', val: '1' },
                    { label: 'A los 5 min', val: '5' },
                    { label: 'A los 10 min', val: '10' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      onClick={() => setApgarCriteria(prev => ({ ...prev, timing: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${apgarCriteria.timing === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 1: Apariencia (Color) */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">palette</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Apariencia (Color de piel)</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Cianosis/Pálido', val: 0 },
                    { label: 'Acrocianosis', val: 1 },
                    { label: 'Rosado', val: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setApgarCriteria(prev => ({ ...prev, appearance: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${apgarCriteria.appearance === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 2: Pulso (Frecuencia Cardíaca) */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">favorite</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Pulso (Frecuencia Cardíaca)</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Ausente', val: 0 },
                    { label: '< 100 lpm', val: 1 },
                    { label: '> 100 lpm', val: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setApgarCriteria(prev => ({ ...prev, pulse: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${apgarCriteria.pulse === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 3: Gesto (Reflejos) */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">mood</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Gesto (Reflejos)</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Sin respuesta', val: 0 },
                    { label: 'Mueca', val: 1 },
                    { label: 'Llanto/Tos', val: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setApgarCriteria(prev => ({ ...prev, grimace: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${apgarCriteria.grimace === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 4: Actividad (Tono Muscular) */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">fitness_center</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Actividad (Tono Muscular)</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Flácido', val: 0 },
                    { label: 'Flexión leve', val: 1 },
                    { label: 'Activo', val: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setApgarCriteria(prev => ({ ...prev, activity: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${apgarCriteria.activity === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Param 5: Respiración */}
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-blue-600">air</span>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Respiración</h3>
                </div>
                <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {[
                    { label: 'Ausente', val: 0 },
                    { label: 'Lenta/Irreg.', val: 1 },
                    { label: 'Llanto fuerte', val: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setApgarCriteria(prev => ({ ...prev, respiration: opt.val }))}
                      className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-semibold transition-all ${apgarCriteria.respiration === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>
              
              <div className="p-4">
                <button 
                  onClick={resetApgar}
                  className="w-full py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest text-xs hover:bg-slate-50 transition-colors"
                >
                  Reiniciar Valores
                </button>
              </div>
            </main>
          </div>
        );
      case 'radiology':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            {/* Category Tabs */}
            <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar">
              <div className="flex px-4 gap-8">
                {['Tórax', 'Abdomen', 'Musculoesquelético', 'Neurología'].map((tab, i) => (
                  <button 
                    key={tab} 
                    className={`flex flex-col items-center justify-center border-b-[3px] pb-3 pt-2 shrink-0 transition-colors ${i === 0 ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-blue-600'}`}
                  >
                    <span className="text-sm font-bold">{tab}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Section */}
            <div className="p-4">
              <div className="relative overflow-hidden rounded-xl bg-blue-600 px-6 py-8 text-white shadow-lg">
                <div className="relative z-10 max-w-md">
                  <h2 className="text-2xl font-bold mb-2">Casos Clínicos de Tórax</h2>
                  <p className="text-blue-100 text-sm opacity-90 leading-relaxed">
                    Explora los hallazgos radiológicos más frecuentes en patología torácica, desde procesos infecciosos hasta neoplasias.
                  </p>
                </div>
                <div className="absolute -right-8 -bottom-8 opacity-10">
                  <span className="material-symbols-outlined text-[160px]">radiology</span>
                </div>
              </div>
            </div>

            {/* Content Section */}
            <div className="px-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-slate-900 dark:text-slate-100 text-xl font-bold">Patologías Comunes</h3>
                <button className="text-blue-600 text-sm font-semibold">Ver todo</button>
              </div>
              
              <div className="space-y-6">
                {/* Case Card 1 */}
                <div className="flex flex-col rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden group">
                  <div className="w-full bg-slate-100 dark:bg-slate-800 aspect-video overflow-hidden">
                    <img 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuDryHH66jNy-Zxo0CJi6cI5s0AHZMr-S1GRo-MuVAQeFsyYUdFjSd7xAHRfXYVAhRP2g4WMP8BkD8B1UF-k-e6hgOhPsdwOjIgC2eGRJ75b_0uIViKfOi8xny2Q5QHiKQTvRgOWq_U324XqimFN-jPJrKTelqIt0GBfSAH2RVO6-rBjI9hiHqTeu51mCOhEDfb7ycc5M_TPI9Hinf-p6VO9KLWhtAxwrjhDwrfi27bxYCweTjMFLzZE1phjWvCyS2K7J96M_znl_PY" 
                      alt="Radiografía de tórax neumonía"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="inline-block px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-[10px] font-bold uppercase tracking-wider mb-2">Infeccioso</span>
                        <h4 className="text-slate-900 dark:text-slate-100 text-lg font-bold">Neumonía Lobar</h4>
                      </div>
                      <span className="text-slate-400 material-symbols-outlined cursor-pointer hover:text-blue-600">bookmark</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                      <strong className="text-slate-800 dark:text-slate-200">Hallazgos:</strong> Opacidad homogénea bien definida con presencia de broncograma aéreo en el lóbulo superior derecho.
                    </p>
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <span className="material-symbols-outlined text-sm">visibility</span>
                      <span>Estudio: Rayos X de Tórax (PA)</span>
                    </div>
                    <button className="w-full px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                      <span>Analizar Caso</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </button>
                  </div>
                </div>

                {/* Case Card 2 */}
                <div className="flex flex-col rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden group">
                  <div className="w-full bg-slate-100 dark:bg-slate-800 aspect-video overflow-hidden">
                    <img 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuBClNtkde7m3J29lMdcsYrmHNS0m83Mwf8nbZh5CbTd_i_CFwRuQFyitkrHQ4kpp8YB58FNI9ehsV0G6MGoCCqC9rgptUWsZx3evQT4fyQW2aQmtskjPY-ihHIPCBhWHsnAzbl8osyUPjUEvgrueuZsym5AlzqMVuTV8FiJhKCocAo9VRFsiF-tY5Nv5_3C-Xp6E1dqg3jch3kYsG9pC01AZ5QClao7axBLoj7F5HWiN8fxUtWaMDcXjgaE1vwHyp6BhEa2nFwoyhY" 
                      alt="TAC de derrame pleural"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="inline-block px-2 py-1 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase tracking-wider mb-2">Derrame</span>
                        <h4 className="text-slate-900 dark:text-slate-100 text-lg font-bold">Derrame Pleural Masivo</h4>
                      </div>
                      <span className="text-slate-400 material-symbols-outlined cursor-pointer hover:text-blue-600">bookmark</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                      <strong className="text-slate-800 dark:text-slate-200">Hallazgos:</strong> Borramiento del ángulo costofrénico, signo del menisco y desplazamiento mediastínico contralateral.
                    </p>
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <span className="material-symbols-outlined text-sm">visibility</span>
                      <span>Estudio: TAC de Tórax con contraste</span>
                    </div>
                    <button className="w-full px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                      <span>Analizar Caso</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Diagnostic Tools */}
            <div className="p-4 mt-4">
              <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold mb-4">Herramientas de Diagnóstico</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors shadow-sm">
                  <span className="material-symbols-outlined text-blue-600">rule</span>
                  <span className="text-sm font-semibold">Criterios de Ottawa</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors shadow-sm">
                  <span className="material-symbols-outlined text-blue-600">straighten</span>
                  <span className="text-sm font-semibold">Cálculo de ICT</span>
                </div>
              </div>
            </div>
          </div>
        );
      case 'silverman_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <div className="px-4 pt-6 pb-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Valoración de Dificultad Respiratoria</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Seleccione un nivel para cada criterio evaluado.</p>
            </div>

            {/* Live Scoring Panel */}
            <div className="p-4">
              <div className={`rounded-xl p-5 ${silvermanInterpretation.color} text-white shadow-lg shadow-blue-600/20`}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-blue-100 text-sm font-medium opacity-90">Puntaje Total</p>
                    <p className="text-4xl font-bold mt-1">{silvermanScore} <span className="text-xl font-normal opacity-70">/ 10</span></p>
                  </div>
                  <div className="text-right">
                    <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{silvermanInterpretation.label}</span>
                    <p className="text-xs mt-2 opacity-80">Riesgo: {silvermanInterpretation.risk}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Assessment Criteria */}
            <div className="px-4 space-y-6 mt-4">
              {[
                { id: 'chestRetraction', label: 'Disociación toraco-abdominal', options: ['Sincronizado', 'Retraso en inspiración', 'Bamboleo'], num: 1 },
                { id: 'intercostalRetraction', label: 'Tiraje intercostal', options: ['Ausente', 'Leve', 'Marcado'], num: 2 },
                { id: 'xiphoidRetraction', label: 'Retracción xifoidea', options: ['Ausente', 'Leve', 'Marcada'], num: 3 },
                { id: 'nasalFlaring', label: 'Aleteo nasal', options: ['Ausente', 'Leve', 'Marcado'], num: 4 },
                { id: 'expiratoryGrunt', label: 'Quejido espiratorio', options: ['Ausente', 'Audible con estetoscopio', 'Audible a distancia'], num: 5 }
              ].map((criterion) => (
                <div key={criterion.id} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600/10 text-blue-600 text-xs font-bold">{criterion.num}</span>
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200">{criterion.label}</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {criterion.options.map((opt, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSilvermanCriteria(prev => ({ ...prev, [criterion.id]: idx }))}
                        className={`relative flex items-center p-3 rounded-lg border-2 transition-all ${
                          silvermanCriteria[criterion.id as keyof typeof silvermanCriteria] === idx
                            ? 'border-blue-600 bg-blue-600/5 dark:bg-blue-600/10'
                            : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <span className="text-sm font-medium flex-1 text-left">{opt}</span>
                        <span className={`text-xs font-bold ${
                          silvermanCriteria[criterion.id as keyof typeof silvermanCriteria] === idx
                            ? 'text-blue-600'
                            : 'text-slate-400'
                        }`}>{idx} {idx === 1 ? 'pt' : 'pts'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Clinical Interpretation Reference */}
              <div className="mt-8 bg-slate-100 dark:bg-slate-800 rounded-xl p-4">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Interpretación Clínica</h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span className="font-medium">0 puntos</span>
                    <span className="text-green-600 dark:text-green-400 font-semibold">Sin dificultad respiratoria</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span className="font-medium">1 - 3 puntos</span>
                    <span className="text-yellow-600 dark:text-yellow-400 font-semibold">Dificultad respiratoria leve</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span className="font-medium">4 - 6 puntos</span>
                    <span className="text-orange-600 dark:text-orange-400 font-semibold">Dificultad respiratoria moderada</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium">7 - 10 puntos</span>
                    <span className="text-red-600 dark:text-red-400 font-semibold">Dificultad respiratoria severa</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button 
                  onClick={resetSilverman}
                  className="flex-1 py-4 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reiniciar
                </button>
                <button 
                  className="flex-[2] bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/30 active:scale-[0.98] transition-transform"
                >
                  Guardar Evaluación
                </button>
              </div>
            </div>
          </div>
        );
      case 'naegele_rule':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <main className="flex-1 overflow-y-auto">
              {/* Calendar Section */}
              <div className="p-4">
                <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold leading-tight tracking-tight pb-4 pt-2">Fecha de la Última Regla (FUR)</h3>
                <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <button 
                      onClick={() => setNaegeleCalendarDate(new Date(naegeleCalendarDate.setMonth(naegeleCalendarDate.getMonth() - 1)))}
                      className="text-blue-600 hover:bg-blue-600/10 p-2 rounded-full transition-colors"
                    >
                      <span className="material-symbols-outlined">chevron_left</span>
                    </button>
                    <p className="text-slate-900 dark:text-slate-100 text-base font-bold">
                      {naegeleCalendarDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase())}
                    </p>
                    <button 
                      onClick={() => setNaegeleCalendarDate(new Date(naegeleCalendarDate.setMonth(naegeleCalendarDate.getMonth() + 1)))}
                      className="text-blue-600 hover:bg-blue-600/10 p-2 rounded-full transition-colors"
                    >
                      <span className="material-symbols-outlined">chevron_right</span>
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => (
                      <p key={d} className="text-slate-400 text-[11px] font-bold uppercase py-2">{d}</p>
                    ))}
                    
                    {naegeleCalendarDays.map((d, i) => {
                      if (!d.day) return <div key={`empty-${i}`} className="h-10" />;
                      
                      const dateStr = `${naegeleCalendarDate.getFullYear()}-${String(naegeleCalendarDate.getMonth() + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
                      const isSelected = naegeleSelectedDate === dateStr;
                      
                      return (
                        <button
                          key={dateStr}
                          onClick={() => setNaegeleSelectedDate(dateStr)}
                          className={`h-10 w-10 mx-auto flex items-center justify-center rounded-full text-sm transition-all ${
                            isSelected 
                              ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30' 
                              : 'text-slate-900 dark:text-slate-100 font-medium hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {d.day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Calculation Action */}
              <div className="px-4 py-4">
                <button 
                  className="w-full flex cursor-pointer items-center justify-center rounded-xl h-14 bg-blue-600 text-white text-base font-bold transition-all hover:bg-blue-700 active:scale-[0.98] shadow-lg shadow-blue-600/20"
                >
                  <span className="material-symbols-outlined mr-2">calculate</span>
                  Calcular FPP
                </button>
              </div>

              {/* Result Card */}
              {naegeleResult && (
                <div className="px-4 py-2">
                  <div className="bg-blue-600/10 dark:bg-blue-600/20 border-2 border-blue-600/20 rounded-xl p-6 relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 opacity-10">
                      <span className="material-symbols-outlined text-[120px] text-blue-600">child_care</span>
                    </div>
                    <p className="text-blue-600 text-sm font-bold uppercase tracking-widest mb-2">Fecha Probable de Parto (FPP)</p>
                    <div className="flex flex-col">
                      <h4 className="text-slate-900 dark:text-slate-100 text-3xl font-black leading-tight">
                        {naegeleResult.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </h4>
                      <p className="text-slate-600 dark:text-slate-400 text-sm mt-1 font-medium">
                        Faltan aproximadamente {naegeleDaysRemaining} días
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Information Section */}
              <div className="p-4 mt-2">
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-blue-600">info</span>
                    <h4 className="text-slate-900 dark:text-slate-100 font-bold">Información Clínica</h4>
                  </div>
                  <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    <p>La <span className="font-semibold text-slate-800 dark:text-slate-200">Regla de Naegele</span> es un método estándar para calcular la fecha probable de parto (FPP).</p>
                    <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border-l-4 border-blue-600 italic">
                      FPP = FUR + 7 días - 3 meses + 1 año
                    </div>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Asume un ciclo menstrual regular de <span className="font-bold text-blue-600">28 días</span>.</li>
                      <li>La ovulación ocurre el día 14 del ciclo.</li>
                      <li>No considera variaciones en la duración de la fase lútea.</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-8">
                <button 
                  onClick={resetNaegele}
                  className="w-full py-4 text-slate-500 font-bold text-xs uppercase tracking-widest border border-dashed border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Reiniciar Valores
                </button>
              </div>
            </main>
          </div>
        );
      case 'bsa_calculator':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <main className="flex-1 overflow-y-auto">
              <div className="px-6 pt-8 pb-4">
                <h2 className="text-slate-900 dark:text-slate-100 text-2xl font-bold tracking-tight">Fórmula de Mosteller</h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Superficie Corporal (BSA)</p>
              </div>

              <section className="px-6 py-4 space-y-6">
                <div className="space-y-4">
                  <label className="block">
                    <span className="text-slate-700 dark:text-slate-300 text-sm font-semibold mb-2 block px-1">Peso del Paciente</span>
                    <div className="relative">
                      <input 
                        className="block w-full rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4 pr-12 focus:border-blue-600 focus:ring-blue-600 text-lg font-medium outline-none shadow-sm" 
                        placeholder="Ej: 70" 
                        type="number"
                        value={bsaData.weight}
                        onChange={(e) => setBsaData({...bsaData, weight: e.target.value})}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">kg</span>
                    </div>
                  </label>
                  <label className="block">
                    <span className="text-slate-700 dark:text-slate-300 text-sm font-semibold mb-2 block px-1">Talla / Estatura</span>
                    <div className="relative">
                      <input 
                        className="block w-full rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4 pr-12 focus:border-blue-600 focus:ring-blue-600 text-lg font-medium outline-none shadow-sm" 
                        placeholder="Ej: 170" 
                        type="number"
                        value={bsaData.height}
                        onChange={(e) => setBsaData({...bsaData, height: e.target.value})}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">cm</span>
                    </div>
                  </label>
                </div>
                <button className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all active:scale-[0.98]">
                  Calcular Superficie
                </button>
              </section>

              <section className="px-6 py-6">
                <div className="bg-blue-600/5 dark:bg-blue-600/10 border border-blue-600/20 rounded-2xl p-6 text-center">
                  <span className="text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-widest">Resultado Estimado</span>
                  <div className="mt-2 flex items-baseline justify-center gap-1">
                    <span className="text-blue-600 dark:text-blue-400 text-5xl font-extrabold">{bsaResult.toFixed(2)}</span>
                    <span className="text-blue-600 dark:text-blue-400 text-xl font-bold">m²</span>
                  </div>
                </div>
              </section>

              <section className="px-6 py-4 mb-8">
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-blue-600 text-lg">clinical_notes</span>
                    <h3 className="text-slate-900 dark:text-slate-100 font-bold">Utilidad en Pediatría</h3>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                    En pediatría, la superficie corporal (BSA) es un indicador más preciso que el peso para el cálculo de dosis farmacológicas, requerimientos de líquidos y ajuste de parámetros fisiológicos, ya que refleja mejor el gasto metabólico y el desarrollo orgánico del niño.
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Fórmula utilizada</p>
                    <p className="text-xs font-mono text-slate-500 italic mt-1">√([Peso(kg) × Talla(cm)] / 3600)</p>
                  </div>
                </div>
              </section>

              <div className="px-6 pb-12">
                <button 
                  onClick={resetBsa}
                  className="w-full py-4 text-slate-500 font-bold text-xs uppercase tracking-widest border border-dashed border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Reiniciar Valores
                </button>
              </div>
            </main>
          </div>
        );
      case 'gestational_age':
        return (
          <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark pb-24">
            <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
              <div className="flex items-center p-4">
                <button 
                  onClick={() => setView('calculators')}
                  className="text-primary p-2 -ml-2 rounded-full hover:bg-primary/10 transition-colors"
                >
                  <ArrowLeft className="size-6" />
                </button>
                <h1 className="text-lg font-bold ml-2">Edad Gestacional</h1>
              </div>
              <div className="flex border-b border-slate-200 dark:border-slate-800">
                <button className="flex-1 py-3 text-sm font-bold border-b-2 border-primary text-primary bg-primary/5">
                  Por FUR
                </button>
                <button className="flex-1 py-3 text-sm font-bold border-b-2 border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                  Por Ecografía
                </button>
              </div>
            </header>

            <main className="flex-1 p-4 space-y-6 overflow-y-auto">
              <section className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">Fecha de Última Menstruación (FUR)</h2>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <button 
                      onClick={() => setGestationalCalendarDate(addMonths(gestationalCalendarDate, -1))}
                      className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ChevronLeft className="size-5" />
                    </button>
                    <span className="font-bold text-slate-800 dark:text-slate-200 capitalize">
                      {format(gestationalCalendarDate, 'MMMM yyyy', { locale: es })}
                    </span>
                    <button 
                      onClick={() => setGestationalCalendarDate(addMonths(gestationalCalendarDate, 1))}
                      className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 text-center gap-1">
                    {['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'].map(day => (
                      <div key={day} className="text-[10px] font-bold text-slate-400 py-2">{day}</div>
                    ))}
                    {(() => {
                      const start = startOfWeek(startOfMonth(gestationalCalendarDate));
                      const end = endOfWeek(endOfMonth(gestationalCalendarDate));
                      const days = eachDayOfInterval({ start, end });
                      
                      return days.map(day => {
                        const isCurrentMonth = isSameMonth(day, gestationalCalendarDate);
                        const isSelected = gestationalFUR && isSameDay(day, gestationalFUR);
                        
                        return (
                          <button
                            key={day.toString()}
                            onClick={() => setGestationalFUR(day)}
                            className={`aspect-square flex items-center justify-center rounded-full text-sm transition-all ${
                              !isCurrentMonth ? 'text-slate-300 dark:text-slate-700' : 
                              isSelected ? 'bg-primary text-white font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {format(day, 'd')}
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              </section>

              <button className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 hover:bg-primary/90 transition-all active:scale-[0.98]">
                <Calculator className="size-5" />
                Calcular Edad Gestacional
              </button>

              <section className="bg-primary/5 dark:bg-primary/10 p-5 rounded-2xl border border-primary/20 space-y-4">
                <h2 className="text-sm font-bold text-primary uppercase tracking-widest">Resultados</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-primary/10">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase mb-1">Edad Gestacional</p>
                    <p className="text-2xl font-black text-slate-800 dark:text-slate-100">
                      {gestationalAgeResult ? `${gestationalAgeResult.weeks}.${gestationalAgeResult.days}` : '--'} <span className="text-sm font-medium">sem.</span>
                    </p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-primary/10">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase mb-1">Trimestre</p>
                    <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
                      {gestationalAgeResult ? gestationalAgeResult.trimester : '--'}
                    </p>
                  </div>
                  <div className="col-span-2 bg-white dark:bg-slate-800 p-4 rounded-xl border border-primary/10 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase mb-1">Fecha Probable de Parto (FPP)</p>
                      <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
                        {gestationalAgeResult ? format(gestationalAgeResult.fpp, "d 'de' MMMM, yyyy", { locale: es }) : '--'}
                      </p>
                    </div>
                    <Calendar className="text-primary size-8 opacity-50" />
                  </div>
                </div>
              </section>

              <section className="flex gap-3 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800">
                <InfoIcon className="text-blue-500 size-5 shrink-0" />
                <p className="text-xs leading-relaxed text-blue-700 dark:text-blue-300">
                  <strong>Nota clínica:</strong> El cálculo por ecografía es significativamente más preciso cuando se realiza durante el <strong>primer trimestre</strong> (longitud coronilla-rabadilla).
                </p>
              </section>
              <div className="h-10"></div>
            </main>
          </div>
        );
      case 'pediatric_percentiles':
        return (
          <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark pb-24">
            {/* Header */}
            <header className="bg-white dark:bg-slate-900 p-4 border-b border-slate-100 dark:border-slate-800 sticky top-0 z-10 flex items-center">
              <button 
                onClick={() => setView('calculators')}
                className="text-primary p-2 hover:bg-primary/10 rounded-full transition-colors"
              >
                <ArrowLeft className="size-6" />
              </button>
              <h2 className="text-slate-900 dark:text-slate-100 text-lg font-bold flex-1 text-center pr-10">Percentiles OMS</h2>
            </header>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto pb-24">
              {/* Gender Selector */}
              <div className="px-4 py-4">
                <p className="text-slate-900 dark:text-slate-100 text-sm font-semibold mb-3">Género del Paciente</p>
                <div className="flex h-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  <button 
                    onClick={() => setPercentilesData(prev => ({ ...prev, gender: 'male' }))}
                    className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-medium transition-all ${percentilesData.gender === 'male' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    Masculino
                  </button>
                  <button 
                    onClick={() => setPercentilesData(prev => ({ ...prev, gender: 'female' }))}
                    className={`flex h-full grow items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-medium transition-all ${percentilesData.gender === 'female' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    Femenino
                  </button>
                </div>
              </div>

              {/* Input Form */}
              <div className="px-4 space-y-4">
                <div className="flex flex-col">
                  <label className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 ml-1">Edad</label>
                  <div className="relative">
                    <input 
                      className="w-full h-14 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary/20 focus:border-primary px-4 outline-none transition-all" 
                      placeholder="Ej. 24 meses o 2 años" 
                      type="text"
                      value={percentilesData.age}
                      onChange={(e) => setPercentilesData(prev => ({ ...prev, age: e.target.value }))}
                    />
                    <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 size-5" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 ml-1">Peso (kg)</label>
                    <input 
                      className="w-full h-14 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary/20 focus:border-primary px-4 outline-none transition-all" 
                      placeholder="0.0" 
                      type="number"
                      value={percentilesData.weight}
                      onChange={(e) => setPercentilesData(prev => ({ ...prev, weight: e.target.value }))}
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 ml-1">Talla (cm)</label>
                    <input 
                      className="w-full h-14 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary/20 focus:border-primary px-4 outline-none transition-all" 
                      placeholder="0.0" 
                      type="number"
                      value={percentilesData.height}
                      onChange={(e) => setPercentilesData(prev => ({ ...prev, height: e.target.value }))}
                    />
                  </div>
                </div>
                <button 
                  onClick={calculatePercentiles}
                  className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 mt-4"
                >
                  <Calculator className="size-5" />
                  Calcular Percentiles
                </button>
              </div>

              {/* Results Section */}
              {percentilesResult && (
                <div className="mt-8 px-4 pb-8">
                  <div className="bg-primary/5 dark:bg-primary/10 rounded-2xl p-6 border border-primary/10">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-primary font-bold text-lg">Resultados del Análisis</h3>
                      <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Crecimiento Normal</span>
                    </div>
                    <div className="space-y-6">
                      {/* Weight/Age */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600 dark:text-slate-400 font-medium">Peso para la edad</span>
                          <span className="text-slate-900 dark:text-slate-100 font-bold">P{percentilesResult.weightForAge}</span>
                        </div>
                        <div className="relative h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-r from-red-400 via-green-400 to-red-400 opacity-30"></div>
                          <div className="absolute h-full w-1 bg-primary left-1/2 -translate-x-1/2 z-10"></div>
                          <div className="absolute h-full bg-primary/40 left-0 w-1/2"></div>
                        </div>
                      </div>
                      {/* Height/Age */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600 dark:text-slate-400 font-medium">Talla para la edad</span>
                          <span className="text-slate-900 dark:text-slate-100 font-bold">P{percentilesResult.heightForAge}</span>
                        </div>
                        <div className="relative h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-r from-red-400 via-green-400 to-red-400 opacity-30"></div>
                          <div className="absolute h-full w-1 bg-primary left-3/4 -translate-x-1/2 z-10"></div>
                          <div className="absolute h-full bg-primary/40 left-0 w-3/4"></div>
                        </div>
                      </div>
                      {/* BMI/Age */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600 dark:text-slate-400 font-medium">IMC para la edad</span>
                          <span className="text-slate-900 dark:text-slate-100 font-bold">P{percentilesResult.bmiForAge}</span>
                        </div>
                        <div className="relative h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-r from-red-400 via-green-400 to-red-400 opacity-30"></div>
                          <div className="absolute h-full w-1 bg-primary left-[42%] -translate-x-1/2 z-10"></div>
                          <div className="absolute h-full bg-primary/40 left-0 w-[42%]"></div>
                        </div>
                      </div>
                    </div>
                    {/* Clinical Interpretation */}
                    <div className="mt-8 flex gap-3 p-4 bg-white dark:bg-slate-800 rounded-xl border border-primary/5">
                      <InfoIcon className="text-primary size-5 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Interpretación Clínica</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                          {percentilesResult.interpretation}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
        case 'bmi_calculator':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-3">
                <button 
                  onClick={() => setView('calculators')}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                  <ArrowLeft className="size-6" />
                </button>
                <h1 className="text-lg font-bold tracking-tight">Índice de Masa Corporal</h1>
              </header>
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Input Section */}
                <section className="space-y-4">
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white">Ingrese sus datos</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col space-y-2">
                      <label className="text-sm font-semibold text-slate-600 dark:text-slate-400 px-1">Peso (kg)</label>
                      <div className="relative group">
                        <input 
                          className="w-full h-14 bg-white dark:bg-slate-800 border border-blue-600/20 rounded-xl px-4 pt-1 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all text-slate-900 dark:text-white" 
                          placeholder="70.0" 
                          step="0.1" 
                          type="number"
                          value={bmiData.weight}
                          onChange={(e) => setBmiData({ ...bmiData, weight: e.target.value })}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">kg</span>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-2">
                      <label className="text-sm font-semibold text-slate-600 dark:text-slate-400 px-1">Altura (cm)</label>
                      <div className="relative group">
                        <input 
                          className="w-full h-14 bg-white dark:bg-slate-800 border border-blue-600/20 rounded-xl px-4 pt-1 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all text-slate-900 dark:text-white" 
                          placeholder="175" 
                          type="number"
                          value={bmiData.height}
                          onChange={(e) => setBmiData({ ...bmiData, height: e.target.value })}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">cm</span>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={resetBmi}
                    className="w-full h-14 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-300 dark:hover:bg-slate-700 transition-all"
                  >
                    Reiniciar Datos
                  </button>
                </section>

                {/* Result Section */}
                <section className={`p-8 rounded-3xl border border-blue-600/10 dark:border-blue-600/20 shadow-xl shadow-blue-600/5 ${bmiInterpretation.bg} transition-all duration-500`}>
                  <div className="text-center space-y-3">
                    <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">Su Resultado de IMC</p>
                    <div className="flex items-baseline justify-center gap-2">
                      <span className={`text-6xl font-black tracking-tighter ${bmiInterpretation.color}`}>
                        {bmiResult === 0 ? '--.-' : bmiResult.toFixed(1)}
                      </span>
                      <span className="text-xl font-bold text-slate-400">kg/m²</span>
                    </div>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 rounded-full shadow-sm border border-blue-600/5">
                      <div className={`w-2.5 h-2.5 rounded-full ${bmiResult === 0 ? 'bg-slate-300' : bmiInterpretation.color.replace('text', 'bg')}`}></div>
                      <span className={`text-sm font-bold ${bmiInterpretation.color}`}>{bmiInterpretation.label}</span>
                    </div>
                  </div>
                </section>

                {/* Scale Section */}
                <section className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Interpretación OMS</h3>
                  <div className="space-y-4">
                    <div className="relative h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                      <div className="h-full bg-blue-400" style={{ width: '18.5%' }}></div>
                      <div className="h-full bg-green-400" style={{ width: '25%' }}></div>
                      <div className="h-full bg-yellow-400" style={{ width: '20%' }}></div>
                      <div className="h-full bg-red-400" style={{ width: '36.5%' }}></div>
                      {/* Marker */}
                      {bmiResult > 0 && (
                        <motion.div 
                          initial={{ left: 0 }}
                          animate={{ left: `${Math.min(100, (bmiResult / 40) * 100)}%` }}
                          className="absolute top-0 w-1 h-full bg-slate-900 dark:bg-white shadow-lg z-10"
                        />
                      )}
                    </div>
                    <div className="grid grid-cols-4 text-[10px] font-bold text-slate-400 uppercase tracking-tighter text-center">
                      <span>Bajo</span>
                      <span>Normal</span>
                      <span>Sobre</span>
                      <span>Obeso</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-50 dark:border-slate-800 grid grid-cols-2 gap-4">
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Rango Ideal</p>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">18.5 - 24.9</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Su Categoría</p>
                      <p className={`text-sm font-bold ${bmiInterpretation.color}`}>{bmiInterpretation.category || '--'}</p>
                    </div>
                  </div>
                </section>
              </main>
            </div>
          );
        case 'creatinine_clearance':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                <section className="space-y-4">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-primary/80 px-1">Datos del Paciente</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Edad (años)</label>
                      <input 
                        className="w-full rounded-xl border-primary/20 bg-white dark:bg-slate-800 dark:border-primary/30 h-14 px-4 focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 65" 
                        type="number"
                        value={crClData.age}
                        onChange={(e) => setCrClData({ ...crClData, age: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Peso (kg)</label>
                      <input 
                        className="w-full rounded-xl border-primary/20 bg-white dark:bg-slate-800 dark:border-primary/30 h-14 px-4 focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 70" 
                        type="number"
                        value={crClData.weight}
                        onChange={(e) => setCrClData({ ...crClData, weight: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium px-1">Creatinina Sérica (mg/dL)</label>
                    <input 
                      className="w-full rounded-xl border-primary/20 bg-white dark:bg-slate-800 dark:border-primary/30 h-14 px-4 focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-slate-900 dark:text-white" 
                      placeholder="Ej. 1.2" 
                      step="0.1" 
                      type="number"
                      value={crClData.serumCreatinine}
                      onChange={(e) => setCrClData({ ...crClData, serumCreatinine: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium px-1">Sexo</label>
                    <div className="flex gap-2 p-1 bg-primary/5 dark:bg-primary/10 rounded-xl">
                      <button 
                        onClick={() => setCrClData({ ...crClData, gender: 'male' })}
                        className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${crClData.gender === 'male' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        Masculino
                      </button>
                      <button 
                        onClick={() => setCrClData({ ...crClData, gender: 'female' })}
                        className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${crClData.gender === 'female' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        Femenino
                      </button>
                    </div>
                  </div>
                </section>

                <section className="bg-primary/10 dark:bg-primary/20 rounded-xl p-6 border border-primary/20">
                  <div className="text-center space-y-2">
                    <p className="text-sm font-medium text-primary">Resultado Estimado (CrCl)</p>
                    <div className="flex items-baseline justify-center gap-2">
                      <span className="text-4xl font-bold text-slate-900 dark:text-white">
                        {crClResult === 0 ? '--.-' : crClResult.toFixed(1)}
                      </span>
                      <span className="text-lg font-medium text-slate-600 dark:text-slate-400">mL/min</span>
                    </div>
                    {crClResult > 0 && (
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-bold mt-4 ${crClInterpretation.color} ${crClInterpretation.text}`}>
                        <span className={`w-2 h-2 rounded-full ${crClInterpretation.dot}`}></span>
                        {crClInterpretation.label}
                      </div>
                    )}
                  </div>
                </section>

                <section className="space-y-4">
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-primary/10">
                    <h3 className="font-bold text-sm mb-2 flex items-center gap-2 text-primary">
                      <BookOpen className="size-4" />
                      Fórmula de Cockcroft-Gault
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic">
                      CrCl = [(140 - edad) x peso (kg)] / [72 x CrS (mg/dL)]
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                      * Multiplicar por 0.85 si el paciente es mujer. Esta fórmula estima el aclaramiento de creatinina y es ampliamente utilizada para el ajuste de dosis de fármacos.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <button className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20">Calcular Resultado</button>
                    <button 
                      onClick={resetCrCl}
                      className="w-full bg-transparent border border-primary/30 text-primary font-bold py-3 rounded-xl"
                    >
                      Limpiar Campos
                    </button>
                  </div>
                </section>
              </main>
            </div>
          );
        case 'tfg_calculator':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                <section className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-600/80">Ecuación</h2>
                    <div className="flex gap-2 p-1 bg-emerald-600/5 dark:bg-emerald-600/10 rounded-lg">
                      {['CKD-EPI', 'MDRD'].map((f) => (
                        <button
                          key={f}
                          onClick={() => setTfgData({ ...tfgData, formula: f as 'CKD-EPI' | 'MDRD' })}
                          className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${tfgData.formula === f ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-emerald-600'}`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Edad (años)</label>
                      <input 
                        className="w-full rounded-xl border-emerald-600/20 bg-white dark:bg-slate-800 dark:border-emerald-600/30 h-14 px-4 focus:ring-2 focus:ring-emerald-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 65" 
                        type="number"
                        value={tfgData.age}
                        onChange={(e) => setTfgData({ ...tfgData, age: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Creatinina (mg/dL)</label>
                      <input 
                        className="w-full rounded-xl border-emerald-600/20 bg-white dark:bg-slate-800 dark:border-emerald-600/30 h-14 px-4 focus:ring-2 focus:ring-emerald-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 1.2" 
                        step="0.1" 
                        type="number"
                        value={tfgData.serumCreatinine}
                        onChange={(e) => setTfgData({ ...tfgData, serumCreatinine: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium px-1">Sexo</label>
                    <div className="flex gap-2 p-1 bg-emerald-600/5 dark:bg-emerald-600/10 rounded-xl">
                      <button 
                        onClick={() => setTfgData({ ...tfgData, gender: 'male' })}
                        className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${tfgData.gender === 'male' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        Masculino
                      </button>
                      <button 
                        onClick={() => setTfgData({ ...tfgData, gender: 'female' })}
                        className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${tfgData.gender === 'female' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        Femenino
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium px-1">Raza</label>
                    <div className="flex gap-2 p-1 bg-emerald-600/5 dark:bg-emerald-600/10 rounded-xl">
                      <button 
                        onClick={() => setTfgData({ ...tfgData, race: 'black' })}
                        className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${tfgData.race === 'black' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        Negra
                      </button>
                      <button 
                        onClick={() => setTfgData({ ...tfgData, race: 'other' })}
                        className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${tfgData.race === 'other' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        Otras
                      </button>
                    </div>
                  </div>
                </section>

                <section className="bg-emerald-600/10 dark:bg-emerald-600/20 rounded-xl p-6 border border-emerald-600/20">
                  <div className="text-center space-y-2">
                    <p className="text-sm font-medium text-emerald-600">TFG Estimada ({tfgData.formula})</p>
                    <div className="flex items-baseline justify-center gap-2">
                      <span className="text-4xl font-bold text-slate-900 dark:text-white">
                        {tfgResult === 0 ? '--.-' : tfgResult.toFixed(1)}
                      </span>
                      <span className="text-lg font-medium text-slate-600 dark:text-slate-400">mL/min/1.73m²</span>
                    </div>
                  </div>

                  {tfgInterpretation && (
                    <div className={`mt-6 p-4 rounded-xl border ${tfgInterpretation.color} flex items-center justify-between`}>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Estadío ERC</span>
                        <span className="text-xl font-black">{tfgInterpretation.stage}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold leading-tight">{tfgInterpretation.desc}</p>
                      </div>
                    </div>
                  )}
                </section>

                <section className="space-y-4">
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-emerald-600/10">
                    <h3 className="font-bold text-sm mb-2 flex items-center gap-2 text-emerald-600">
                      <BookOpen className="size-4" />
                      {tfgData.formula === 'CKD-EPI' ? 'Ecuación CKD-EPI' : 'Ecuación MDRD'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {tfgData.formula === 'CKD-EPI' 
                        ? 'La ecuación CKD-EPI es la recomendada actualmente por las guías KDIGO para la estimación de la TFG, siendo más precisa que MDRD, especialmente en valores de TFG > 60 mL/min.'
                        : 'La ecuación MDRD-4 es un método clásico para estimar la TFG. Tiende a infraestimar la TFG en sujetos sanos o con filtrados cercanos a la normalidad.'}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={resetTfg}
                      className="w-full bg-transparent border border-emerald-600/30 text-emerald-600 font-bold py-3 rounded-xl"
                    >
                      Limpiar Campos
                    </button>
                  </div>
                </section>
              </main>
            </div>
          );

        case 'calcium_correction':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32 font-sans">
              <header className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shadow-sm sticky top-0 z-50 w-full">
                <div className="flex items-center justify-between px-6 h-16 w-full max-w-7xl mx-auto">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setView('nephrology')}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                    >
                      <ArrowLeft className="size-6 text-blue-700 dark:text-blue-400" />
                    </button>
                    <h1 className="font-bold text-[18px] tracking-tight text-slate-900 dark:text-slate-50">Corrected Calcium</h1>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center overflow-hidden">
                      <span className="material-symbols-outlined text-blue-700 dark:text-blue-400 text-sm">person</span>
                    </div>
                  </div>
                </div>
              </header>

              <main className="w-full max-w-3xl mx-auto mt-8 px-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                  {/* Hero / Input Section */}
                  <div className="p-8 md:p-10 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex flex-col gap-1 mb-8">
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-blue-600 dark:text-blue-400">Biochemistry Calculator</span>
                      <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Albumin Adjustment</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Calcium Input */}
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                          Serum Calcium
                          <span className="material-symbols-outlined text-xs text-slate-400">info</span>
                        </label>
                        <div className="relative group">
                          <input 
                            className="w-full h-14 px-4 bg-slate-50 dark:bg-slate-800 rounded-xl border-none ring-1 ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-blue-600 transition-all text-lg font-semibold placeholder:text-slate-300 dark:text-white" 
                            placeholder="9.2" 
                            step="0.1" 
                            type="number"
                            value={calciumData.calcium}
                            onChange={(e) => setCalciumData({ ...calciumData, calcium: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 uppercase tracking-tighter">mg/dL</span>
                        </div>
                      </div>
                      {/* Albumin Input */}
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                          Serum Albumin
                          <span className="material-symbols-outlined text-xs text-slate-400">info</span>
                        </label>
                        <div className="relative group">
                          <input 
                            className="w-full h-14 px-4 bg-slate-50 dark:bg-slate-800 rounded-xl border-none ring-1 ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-blue-600 transition-all text-lg font-semibold placeholder:text-slate-300 dark:text-white" 
                            placeholder="4.0" 
                            step="0.1" 
                            type="number"
                            value={calciumData.albumin}
                            onChange={(e) => setCalciumData({ ...calciumData, albumin: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 uppercase tracking-tighter">g/dL</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Result Bento Grid */}
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 md:p-8 flex flex-col md:flex-row gap-4">
                    {/* Main Result Card */}
                    <div className="flex-[3] bg-blue-600 rounded-2xl p-6 text-white flex flex-col justify-between min-h-[160px] relative overflow-hidden shadow-lg">
                      <div className="relative z-10">
                        <p className="text-[10px] uppercase tracking-widest font-bold opacity-80 mb-1">Corrected Calcium</p>
                        <div className="flex items-baseline gap-2">
                          <span className="text-5xl font-extrabold tracking-tighter">
                            {calciumResult === 0 ? '--.-' : calciumResult.toFixed(1)}
                          </span>
                          <span className="text-sm font-medium opacity-70">mg/dL</span>
                        </div>
                      </div>
                      <div className="relative z-10 flex items-center gap-2 mt-4 bg-white/10 w-fit px-3 py-1 rounded-full border border-white/20">
                        <span className={`w-2 h-2 rounded-full ${calciumResult >= 8.5 && calciumResult <= 10.5 ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                        <span className="text-xs font-bold uppercase tracking-wider">
                          {calciumResult === 0 ? 'Esperando datos' : (calciumResult >= 8.5 && calciumResult <= 10.5 ? 'NORMOCALCEMIA' : (calciumResult < 8.5 ? 'HIPOCALCEMIA' : 'HIPERCALCEMIA'))}
                        </span>
                      </div>
                      {/* Decorative element */}
                      <div className="absolute -right-4 -bottom-4 opacity-10">
                        <span className="material-symbols-outlined text-[120px]">verified_user</span>
                      </div>
                    </div>
                    {/* Formula Card */}
                    <div className="flex-[2] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 flex flex-col shadow-sm">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-4">Formula Details</p>
                      <div className="flex flex-col gap-3">
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed italic">
                          Ca<sub>corr</sub> = Ca<sub>meas</sub> + 0.8 * (4.0 - Alb<sub>meas</sub>)
                        </p>
                        <div className="h-[1px] w-full bg-slate-100 dark:bg-slate-800"></div>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Corrects for binding in hypoalbuminemia. Normal range: 8.5 – 10.5 mg/dL.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Interpretation / Deep Dive Section */}
                  <div className="p-8 md:p-10 bg-white dark:bg-slate-900">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                      <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-lg">analytics</span>
                      Clinical Interpretation
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Status Item 1 */}
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border-l-4 border-emerald-500 flex flex-col gap-1">
                        <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wide">Patient Status</span>
                        <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">
                          {calciumResult === 0 ? 'Ingrese valores para ver el estado.' : (calciumResult >= 8.5 && calciumResult <= 10.5 ? 'The corrected calcium level is within the normal physiological range (8.5–10.2 mg/dL).' : 'The corrected calcium level is outside the normal physiological range.')}
                        </p>
                      </div>
                      {/* Status Item 2 */}
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border-l-4 border-blue-500 flex flex-col gap-1">
                        <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wide">Albumin Impact</span>
                        <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">Low albumin levels can falsely lower total calcium readings while ionized calcium remains normal.</p>
                      </div>
                    </div>
                    <div className="mt-8 p-6 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 flex gap-4">
                      <div className="w-10 h-10 rounded-lg bg-blue-600/10 flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">lightbulb</span>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-1">Clinician Note</h4>
                        <p className="text-xs text-blue-800/80 dark:text-blue-200/80 leading-relaxed">
                          This correction is most accurate when albumin is &lt;4.0 g/dL. If clinical suspicion of calcium disorder remains high, direct measurement of ionized calcium is the gold standard.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Metadata */}
                <div className="mt-6 flex justify-center gap-4 text-[10px] font-medium text-slate-400 uppercase tracking-widest">
                  <span>Source: Harrison's Internal Medicine</span>
                  <span>•</span>
                  <span>Last Verified: Oct 2023</span>
                </div>
                
                <div className="flex justify-center mt-6">
                  <button 
                    onClick={resetCalcium}
                    className="px-6 py-2 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-full text-xs font-bold hover:bg-slate-300 transition-colors"
                  >
                    REINICIAR CALCULADORA
                  </button>
                </div>
              </main>
            </div>
          );

        case 'fena_calculator':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-3">
                <button 
                  onClick={() => setView('nephrology')}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                  <ArrowLeft className="size-6" />
                </button>
                <h1 className="text-lg font-bold tracking-tight">FeNa (Excreción de Na)</h1>
              </header>
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                <section className="space-y-4">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-600/80 px-1">Valores de Laboratorio</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Na Sérico (mEq/L)</label>
                      <input 
                        className="w-full rounded-xl border-emerald-600/20 bg-white dark:bg-slate-800 dark:border-emerald-600/30 h-14 px-4 focus:ring-2 focus:ring-emerald-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 140" 
                        type="number"
                        value={fenaData.sNa}
                        onChange={(e) => setFenaData({ ...fenaData, sNa: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Cr Sérica (mg/dL)</label>
                      <input 
                        className="w-full rounded-xl border-emerald-600/20 bg-white dark:bg-slate-800 dark:border-emerald-600/30 h-14 px-4 focus:ring-2 focus:ring-emerald-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 1.2" 
                        type="number"
                        value={fenaData.sCr}
                        onChange={(e) => setFenaData({ ...fenaData, sCr: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Na Urinario (mEq/L)</label>
                      <input 
                        className="w-full rounded-xl border-emerald-600/20 bg-white dark:bg-slate-800 dark:border-emerald-600/30 h-14 px-4 focus:ring-2 focus:ring-emerald-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 40" 
                        type="number"
                        value={fenaData.uNa}
                        onChange={(e) => setFenaData({ ...fenaData, uNa: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Cr Urinaria (mg/dL)</label>
                      <input 
                        className="w-full rounded-xl border-emerald-600/20 bg-white dark:bg-slate-800 dark:border-emerald-600/30 h-14 px-4 focus:ring-2 focus:ring-emerald-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 100" 
                        type="number"
                        value={fenaData.uCr}
                        onChange={(e) => setFenaData({ ...fenaData, uCr: e.target.value })}
                      />
                    </div>
                  </div>
                </section>

                <section className="bg-emerald-600/10 dark:bg-emerald-600/20 rounded-xl p-6 border border-emerald-600/20">
                  <div className="text-center space-y-2">
                    <p className="text-sm font-medium text-emerald-600">Fracción de Excreción de Sodio</p>
                    <div className="flex items-baseline justify-center gap-2">
                      <span className="text-4xl font-bold text-slate-900 dark:text-white">
                        {fenaResult === 0 ? '--.-' : fenaResult.toFixed(2)}
                      </span>
                      <span className="text-lg font-medium text-slate-600 dark:text-slate-400">%</span>
                    </div>
                  </div>

                  {fenaInterpretation && (
                    <div className={`mt-6 p-4 rounded-xl border ${fenaInterpretation.color} flex items-center justify-between`}>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Interpretación</span>
                        <span className="text-lg font-black">{fenaInterpretation.label}</span>
                      </div>
                      <div className="text-right max-w-[60%]">
                        <p className="text-xs font-bold leading-tight">{fenaInterpretation.desc}</p>
                      </div>
                    </div>
                  )}
                </section>

                <section className="space-y-4">
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-emerald-600/10">
                    <h3 className="font-bold text-sm mb-2 flex items-center gap-2 text-emerald-600">
                      <BookOpen className="size-4" />
                      Fórmula FeNa
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic">
                      FeNa = [(uNa × sCr) / (sNa × uCr)] × 100
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                      La FeNa es útil para diferenciar entre causas prerrenales e intrínsecas de insuficiencia renal aguda. 
                      * Nota: No es fiable en pacientes que toman diuréticos.
                    </p>
                  </div>
                  <button 
                    onClick={resetFena}
                    className="w-full bg-transparent border border-emerald-600/30 text-emerald-600 font-bold py-3 rounded-xl"
                  >
                    Limpiar Campos
                  </button>
                </section>
              </main>
            </div>
          );

        case 'anion_gap':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-3">
                <button 
                  onClick={() => setView('nephrology')}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                  <ArrowLeft className="size-6" />
                </button>
                <h1 className="text-lg font-bold tracking-tight">Brecha Aniónica (Anion Gap)</h1>
              </header>
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                <section className="space-y-4">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-600/80 px-1">Electrolitos (mEq/L)</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Na+ (Sodio)</label>
                      <input 
                        className="w-full rounded-xl border-blue-600/20 bg-white dark:bg-slate-800 dark:border-blue-600/30 h-14 px-4 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 140" 
                        type="number"
                        value={agData.na}
                        onChange={(e) => setAgData({ ...agData, na: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Cl- (Cloro)</label>
                      <input 
                        className="w-full rounded-xl border-blue-600/20 bg-white dark:bg-slate-800 dark:border-blue-600/30 h-14 px-4 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 104" 
                        type="number"
                        value={agData.cl}
                        onChange={(e) => setAgData({ ...agData, cl: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">HCO3- (Bicarbonato)</label>
                      <input 
                        className="w-full rounded-xl border-blue-600/20 bg-white dark:bg-slate-800 dark:border-blue-600/30 h-14 px-4 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 24" 
                        type="number"
                        value={agData.hco3}
                        onChange={(e) => setAgData({ ...agData, hco3: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium px-1">Albúmina (g/dL)</label>
                      <input 
                        className="w-full rounded-xl border-blue-600/20 bg-white dark:bg-slate-800 dark:border-blue-600/30 h-14 px-4 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none text-slate-900 dark:text-white" 
                        placeholder="Ej. 4.0" 
                        type="number"
                        value={agData.albumin}
                        onChange={(e) => setAgData({ ...agData, albumin: e.target.value })}
                      />
                    </div>
                  </div>
                </section>

                <section className="bg-blue-600/10 dark:bg-blue-600/20 rounded-xl p-6 border border-blue-600/20">
                  <div className="text-center space-y-2">
                    <p className="text-sm font-medium text-blue-600">Anion Gap Corregido</p>
                    <div className="flex items-baseline justify-center gap-2">
                      <span className="text-4xl font-bold text-slate-900 dark:text-white">
                        {agResult === 0 ? '--.-' : agResult.toFixed(1)}
                      </span>
                      <span className="text-lg font-medium text-slate-600 dark:text-slate-400">mEq/L</span>
                    </div>
                  </div>

                  {agInterpretation && (
                    <div className={`mt-6 p-4 rounded-xl border ${agInterpretation.color} flex items-center justify-between`}>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Interpretación</span>
                        <span className="text-lg font-black">{agInterpretation.label}</span>
                      </div>
                      <div className="text-right max-w-[60%]">
                        <p className="text-xs font-bold leading-tight">{agInterpretation.desc}</p>
                      </div>
                    </div>
                  )}
                </section>

                <section className="space-y-4">
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-blue-600/10">
                    <h3 className="font-bold text-sm mb-2 flex items-center gap-2 text-blue-600">
                      <BookOpen className="size-4" />
                      Fórmulas
                    </h3>
                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic">
                      <p>AG = Na - (Cl + HCO3)</p>
                      <p>AG Corregido = AG + 2.5 × (4.0 - Albúmina)</p>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                      La brecha aniónica ayuda a identificar la causa de la acidosis metabólica. Un AG elevado sugiere la presencia de aniones no medidos (lactato, cetoácidos, toxinas).
                    </p>
                  </div>
                  <button 
                    onClick={resetAg}
                    className="w-full bg-transparent border border-blue-600/30 text-blue-600 font-bold py-3 rounded-xl"
                  >
                    Limpiar Campos
                  </button>
                </section>
              </main>
            </div>
          );

        case 'metabolic_acidosis':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-3">
                <button 
                  onClick={() => setView('nephrology')}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                  <ArrowLeft className="size-6" />
                </button>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Acidosis Metabólica (Winter)</h1>
              </header>
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden shadow-sm">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
                    <h2 className="text-slate-900 dark:text-white font-bold text-lg">Datos de Gases Arteriales</h2>
                  </div>
                  <div className="grid grid-cols-1 gap-5">
                    <div className="group">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 ml-1">pH Arterial</label>
                      <div className="relative">
                        <input 
                          className="w-full h-12 bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600/20 transition-all placeholder:text-slate-400 outline-none" 
                          placeholder="Ej. 7.32" 
                          step="0.01" 
                          type="number"
                          value={metabolicAcidosisData.ph}
                          onChange={(e) => setMetabolicAcidosisData({ ...metabolicAcidosisData, ph: e.target.value })}
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">Unidades pH</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="group">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 ml-1">pCO2 Medido</label>
                        <div className="relative">
                          <input 
                            className="w-full h-12 bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600/20 transition-all placeholder:text-slate-400 outline-none" 
                            placeholder="mmHg" 
                            type="number"
                            value={metabolicAcidosisData.pco2}
                            onChange={(e) => setMetabolicAcidosisData({ ...metabolicAcidosisData, pco2: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="group">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 ml-1">Bicarbonato (HCO3)</label>
                        <div className="relative">
                          <input 
                            className="w-full h-12 bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600/20 transition-all placeholder:text-slate-400 outline-none" 
                            placeholder="mEq/L" 
                            type="number"
                            value={metabolicAcidosisData.hco3}
                            onChange={(e) => setMetabolicAcidosisData({ ...metabolicAcidosisData, hco3: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="grid grid-cols-1 gap-4">
                  <div className="bg-blue-600 rounded-xl p-5 text-white flex flex-col justify-between shadow-md relative overflow-hidden">
                    <div className="relative z-10">
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-2 block">pCO2 Esperado</span>
                      <div className="text-4xl font-black tabular-nums">
                        {metabolicAcidosisResult ? `${metabolicAcidosisResult.expectedPco2Min.toFixed(1)} - ${metabolicAcidosisResult.expectedPco2Max.toFixed(1)}` : '--'}
                      </div>
                      <p className="text-[10px] font-medium opacity-70 mt-1">Basado en la Fórmula de Winter</p>
                    </div>
                    <div className="absolute -right-4 -bottom-4 opacity-10">
                      <span className="material-symbols-outlined text-[100px]">analytics</span>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 block">Interpretación</span>
                    <div className="flex flex-col gap-3">
                      <div className={`flex items-center gap-3 p-3 rounded-lg border ${metabolicAcidosisResult ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800'}`}>
                        <div className={`w-2.5 h-2.5 rounded-full ${metabolicAcidosisResult ? 'bg-blue-600' : 'bg-slate-300'}`}></div>
                        <span className={`text-sm font-bold ${metabolicAcidosisResult ? 'text-blue-700 dark:text-blue-300' : 'text-slate-400'}`}>
                          {metabolicAcidosisResult ? metabolicAcidosisResult.interpretation : 'Esperando datos...'}
                        </span>
                      </div>
                      <p className="text-[10px] leading-relaxed text-slate-500 italic">
                        {metabolicAcidosisResult ? 'El pCO2 medido se compara con el rango esperado para determinar si la compensación es adecuada.' : 'Ingrese los valores de HCO3 y pCO2 para ver el estado de compensación clínica.'}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                      <Info className="size-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Significado Clínico</h3>
                  </div>
                  <div className="space-y-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <p>
                      La <strong className="text-slate-900 dark:text-white font-bold">Fórmula de Winter</strong> es una herramienta de cabecera utilizada para predecir la compensación respiratoria esperada en pacientes con acidosis metabólica primaria.
                    </p>
                    <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg border-l-4 border-blue-600 font-mono text-center my-4">
                      <span className="text-blue-600 dark:text-blue-400 font-bold">pCO₂ = (1.5 × HCO₃⁻) + 8 ± 2</span>
                    </div>
                    <ul className="space-y-2">
                      <li className="flex gap-2">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>Si <strong className="text-slate-900 dark:text-white">pCO₂ medido &gt; Esperado</strong>: Acidosis respiratoria concomitante.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>Si <strong className="text-slate-900 dark:text-white">pCO₂ medido &lt; Esperado</strong>: Alcalosis respiratoria concomitante.</span>
                      </li>
                    </ul>
                  </div>
                </section>

                <div className="flex flex-col gap-3">
                  <button 
                    onClick={resetMetabolicAcidosis}
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-800 text-slate-500 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Limpiar Campos
                  </button>
                </div>
              </main>
            </div>
          );

        case 'bilirubin_calculator':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Clinical Input Bento Grid */}
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center">
                        <Clock className="size-4 text-blue-600" />
                      </div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Edad del Recién Nacido</label>
                    </div>
                    <div className="flex items-end gap-2">
                      <input 
                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-2xl font-bold p-3 focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-white outline-none" 
                        placeholder="0" 
                        type="number"
                        value={bilirubinData.ageHours}
                        onChange={(e) => setBilirubinData({ ...bilirubinData, ageHours: e.target.value })}
                      />
                      <span className="text-sm font-medium text-slate-500 pb-3">Horas</span>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center">
                        <Activity className="size-4 text-blue-600" />
                      </div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Bilirrubina Total</label>
                    </div>
                    <div className="flex items-end gap-2">
                      <input 
                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-2xl font-bold p-3 focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-white outline-none" 
                        placeholder="0.0" 
                        step="0.1" 
                        type="number"
                        value={bilirubinData.totalBilirubin}
                        onChange={(e) => setBilirubinData({ ...bilirubinData, totalBilirubin: e.target.value })}
                      />
                      <span className="text-sm font-medium text-slate-500 pb-3">mg/dL</span>
                    </div>
                  </div>
                </section>

                {/* Risk Factors */}
                <section className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Factores de Riesgo</h2>
                  <div className="space-y-3">
                    {[
                      { id: 'gestationalAgeUnder38', label: 'Edad gestacional < 38 semanas', sub: 'Aumenta la vulnerabilidad neurotóxica' },
                      { id: 'hemolyticDisease', label: 'Enfermedad Hemolítica', sub: 'Incompatibilidad Rh o ABO, G6PD' },
                      { id: 'sepsis', label: 'Sepsis / Inestabilidad', sub: 'Compromiso de barrera hematoencefálica' }
                    ].map((risk) => (
                      <label key={risk.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{risk.label}</span>
                          <span className="text-[10px] text-slate-500">{risk.sub}</span>
                        </div>
                        <input 
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-600 w-5 h-5" 
                          type="checkbox"
                          checked={bilirubinData[risk.id as keyof typeof bilirubinData] as boolean}
                          onChange={(e) => setBilirubinData({ ...bilirubinData, [risk.id]: e.target.checked })}
                        />
                      </label>
                    ))}
                  </div>
                </section>

                {/* Visualization Indicator */}
                <section className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">Curvas AAP</h2>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Normal</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Foto</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Exang</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="relative pt-10 pb-6">
                    <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-full w-full overflow-hidden flex">
                      <div className="h-full bg-emerald-100 dark:bg-emerald-900/30 w-1/3 border-r border-white/40"></div>
                      <div className="h-full bg-amber-100 dark:bg-amber-900/30 w-1/3 border-r border-white/40"></div>
                      <div className="h-full bg-red-100 dark:bg-red-900/30 w-1/3"></div>
                    </div>
                    <div className="absolute top-0 left-0 w-full flex justify-between px-1">
                      <span className="text-[10px] font-bold text-slate-400">0</span>
                      <span className="text-[10px] font-bold text-slate-400">10 mg/dL</span>
                      <span className="text-[10px] font-bold text-slate-400">20 mg/dL</span>
                      <span className="text-[10px] font-bold text-slate-400">30+</span>
                    </div>
                    {bilirubinResult && (
                      <div 
                        className="absolute -top-2 flex flex-col items-center transition-all duration-500"
                        style={{ left: `${bilirubinResult.percent}%` }}
                      >
                        <div className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-lg mb-1">
                          {parseFloat(bilirubinData.totalBilirubin).toFixed(1)}
                        </div>
                        <div className="w-0.5 h-12 bg-blue-600"></div>
                        <div className="w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 bg-blue-600 shadow-md -mt-1.5"></div>
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] text-center text-slate-400 italic">El gráfico representa el umbral dinámico basado en las horas de vida.</p>
                </section>

                {/* Recommendation Panel */}
                {bilirubinResult && (
                  <section className={`rounded-xl p-5 border-l-4 ${
                    bilirubinResult.status === 'exang' ? 'bg-red-50 dark:bg-red-900/20 border-red-500' :
                    bilirubinResult.status === 'photo' ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-500' :
                    'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-500'
                  }`}>
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        bilirubinResult.status === 'exang' ? 'bg-red-500' :
                        bilirubinResult.status === 'photo' ? 'bg-amber-500' :
                        'bg-emerald-500'
                      }`}>
                        <span className="material-symbols-outlined text-white" style={{ fontVariationSettings: "'FILL' 1" }}>
                          {bilirubinResult.status === 'normal' ? 'check_circle' : 'light_mode'}
                        </span>
                      </div>
                      <div>
                        <h3 className={`font-bold text-base ${
                          bilirubinResult.status === 'exang' ? 'text-red-700 dark:text-red-400' :
                          bilirubinResult.status === 'photo' ? 'text-amber-700 dark:text-amber-400' :
                          'text-emerald-700 dark:text-emerald-400'
                        }`}>
                          {bilirubinResult.status === 'exang' ? 'Exanguinotranfusión' : 
                           bilirubinResult.status === 'photo' ? 'Se recomienda Fototerapia' : 
                           'Nivel Normal'}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                          {bilirubinResult.recommendation}
                        </p>
                        {bilirubinResult.status !== 'normal' && (
                          <div className="mt-4 flex gap-2">
                            <button className="bg-blue-600 text-white text-[10px] font-bold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">Ver Detalles AAP</button>
                            <button className="border border-blue-600 text-blue-600 text-[10px] font-bold px-4 py-2 rounded-lg hover:bg-blue-600/10 transition-colors">Seguimiento</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* Reference Notes */}
                <section className="space-y-3 pb-8">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                    <Info className="size-3" />
                    Notas de Referencia
                  </h4>
                  <div className="bg-white dark:bg-slate-900 rounded-lg p-4 text-[10px] text-slate-500 leading-relaxed border border-slate-200 dark:border-slate-800 shadow-sm">
                    <ul className="list-disc ml-4 space-y-2">
                      <li>Basado en las Guías de la Academia Americana de Pediatría (AAP) para el manejo de la hiperbilirrubinemia en el recién nacido de 35 semanas o más.</li>
                      <li>Los umbrales de exanguinotransfusión son 5 mg/dL por encima de los de fototerapia intensiva.</li>
                      <li>Utilice el juicio clínico si el paciente presenta signos de encefalopatía aguda.</li>
                    </ul>
                  </div>
                  <button 
                    onClick={resetBilirubin}
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-800 text-slate-500 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors text-sm"
                  >
                    Limpiar Campos
                  </button>
                </section>
              </main>
            </div>
          );

        case 'shock_index':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Clinical Input Bento Grid */}
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center">
                        <Activity className="size-4 text-blue-600" />
                      </div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Frecuencia Cardíaca</label>
                    </div>
                    <div className="flex items-end gap-2">
                      <input 
                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-2xl font-bold p-3 focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-white outline-none" 
                        placeholder="0" 
                        type="number"
                        value={shockIndexData.fc}
                        onChange={(e) => setShockIndexData({ ...shockIndexData, fc: e.target.value })}
                      />
                      <span className="text-sm font-medium text-slate-500 pb-3">LPM</span>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center">
                        <Droplets className="size-4 text-blue-600" />
                      </div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Presión Sistólica</label>
                    </div>
                    <div className="flex items-end gap-2">
                      <input 
                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-2xl font-bold p-3 focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-white outline-none" 
                        placeholder="0" 
                        type="number"
                        value={shockIndexData.pas}
                        onChange={(e) => setShockIndexData({ ...shockIndexData, pas: e.target.value })}
                      />
                      <span className="text-sm font-medium text-slate-500 pb-3">mmHg</span>
                    </div>
                  </div>
                </section>

                {/* Result Panel */}
                {shockIndexResult && (
                  <section className={`rounded-xl p-6 border-l-4 shadow-sm ${shockIndexResult.color}`}>
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-900/50 flex items-center justify-center shrink-0 shadow-sm">
                        <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                          {shockIndexResult.icon}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-baseline justify-between mb-1">
                          <h3 className="font-bold text-lg leading-tight">{shockIndexResult.interpretation}</h3>
                          <span className="text-2xl font-black">{shockIndexResult.si}</span>
                        </div>
                        <p className="text-xs opacity-80 leading-relaxed">
                          {shockIndexResult.interpretation === 'Normal' ? 'Valores dentro del rango fisiológico esperado.' : 
                           shockIndexResult.interpretation === 'Shock Oculto' ? 'Posible hipovolemia compensada. Evaluar signos clínicos de perfusión.' : 
                           'Riesgo elevado de inestabilidad hemodinámica. Requiere intervención inmediata.'}
                        </p>
                        
                        <div className="mt-4 h-1.5 bg-black/5 dark:bg-white/10 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${shockIndexResult.percent}%` }}
                            className={`h-full ${
                              parseFloat(shockIndexResult.si) > 0.9 ? 'bg-red-500' : 
                              parseFloat(shockIndexResult.si) > 0.7 ? 'bg-amber-500' : 
                              'bg-emerald-500'
                            }`}
                          />
                        </div>
                        <div className="flex justify-between mt-1">
                          <span className="text-[8px] font-bold uppercase tracking-widest opacity-50">0.5</span>
                          <span className="text-[8px] font-bold uppercase tracking-widest opacity-50">0.7</span>
                          <span className="text-[8px] font-bold uppercase tracking-widest opacity-50">0.9</span>
                          <span className="text-[8px] font-bold uppercase tracking-widest opacity-50">1.2+</span>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* Reference Notes */}
                <section className="space-y-3 pb-8">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                    <Info className="size-3" />
                    Interpretación Clínica
                  </h4>
                  <div className="bg-white dark:bg-slate-900 rounded-lg p-4 text-[10px] text-slate-500 leading-relaxed border border-slate-200 dark:border-slate-800 shadow-sm">
                    <p className="mb-2 font-bold text-slate-700 dark:text-slate-300">Fórmula: FC / PAS</p>
                    <ul className="list-disc ml-4 space-y-2">
                      <li><span className="font-bold">0.5 - 0.7:</span> Normal.</li>
                      <li><span className="font-bold">0.7 - 0.9:</span> Sugiere shock oculto o pérdida de volumen compensada.</li>
                      <li><span className="font-bold">{'>'} 0.9:</span> Altamente sugestivo de shock y mayor riesgo de mortalidad.</li>
                      <li>En pediatría, los valores normales varían significativamente según la edad.</li>
                    </ul>
                  </div>
                  <button 
                    onClick={resetShockIndex}
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-800 text-slate-500 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors text-sm"
                  >
                    Limpiar Campos
                  </button>
                </section>
              </main>
            </div>
          );

        case 'qsofa_score':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Intro Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-600">
                      <Activity className="size-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">qSOFA Score</h2>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Sepsis-related Organ Failure</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Identifica pacientes fuera de la UCI con sospecha de infección que tienen un alto riesgo de mortalidad intrahospitalaria.
                  </p>
                </section>

                {/* Criteria Selection */}
                <section className="space-y-3">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Criterios Clínicos</h3>
                  <div className="space-y-2">
                    {[
                      { id: 'alteredMental', label: 'Estado Mental Alterado', sub: 'GCS < 15', icon: 'psychology' },
                      { id: 'respiratoryRate', label: 'Frecuencia Respiratoria', sub: '≥ 22/min', icon: 'air' },
                      { id: 'systolicBP', label: 'Presión Sistólica', sub: '≤ 100 mmHg', icon: 'blood_pressure' }
                    ].map((item) => (
                      <div 
                        key={item.id}
                        onClick={() => setQsofaData(prev => ({ ...prev, [item.id]: !prev[item.id as keyof typeof prev] }))}
                        className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between group ${
                          qsofaData[item.id as keyof typeof qsofaData] 
                            ? 'bg-blue-600 border-blue-600 shadow-lg shadow-blue-600/20' 
                            : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-blue-600/30'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                            qsofaData[item.id as keyof typeof qsofaData] 
                              ? 'bg-white/20 text-white' 
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-400 group-hover:text-blue-600'
                          }`}>
                            <span className="material-symbols-outlined">{item.icon}</span>
                          </div>
                          <div>
                            <p className={`text-sm font-bold ${qsofaData[item.id as keyof typeof qsofaData] ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>
                              {item.label}
                            </p>
                            <p className={`text-[10px] ${qsofaData[item.id as keyof typeof qsofaData] ? 'text-blue-100' : 'text-slate-500'}`}>
                              {item.sub}
                            </p>
                          </div>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                          qsofaData[item.id as keyof typeof qsofaData] 
                            ? 'bg-white border-white' 
                            : 'border-slate-200 dark:border-slate-700'
                        }`}>
                          {qsofaData[item.id as keyof typeof qsofaData] && (
                            <span className="material-symbols-outlined text-blue-600 text-sm font-bold">check</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Result Display */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col items-center text-center">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6">Puntaje Total qSOFA</h3>
                  <div className="relative flex items-center justify-center mb-6">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle className="text-slate-100 dark:text-slate-800" cx="64" cy="64" fill="transparent" r="58" stroke="currentColor" strokeWidth="8"></circle>
                      <circle 
                        className={qsofaScore >= 2 ? 'text-red-500' : 'text-emerald-500'} 
                        cx="64" cy="64" fill="transparent" r="58" stroke="currentColor" 
                        strokeDasharray="364.42" 
                        strokeDashoffset={364.42 - (qsofaScore / 3) * 364.42} 
                        strokeWidth="8"
                        strokeLinecap="round"
                      ></circle>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-4xl font-black text-slate-900 dark:text-white">{qsofaScore}</span>
                      <span className="text-lg text-slate-400 ml-1 font-bold">/3</span>
                    </div>
                  </div>
                  <div className={`px-6 py-2 rounded-full border font-bold text-xs tracking-widest uppercase ${qsofaInterpretation.color}`}>
                    {qsofaInterpretation.risk}
                  </div>
                </section>

                {/* Clinical Assessment */}
                <section className={`rounded-xl p-6 border-l-4 ${qsofaInterpretation.color}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="material-symbols-outlined text-[20px]">warning</span>
                    <h4 className="text-xs font-bold uppercase tracking-tight">Evaluación Clínica</h4>
                  </div>
                  <p className="text-sm leading-relaxed font-medium">
                    {qsofaInterpretation.recommendation}
                  </p>
                  {qsofaScore >= 2 && (
                    <ul className="mt-4 space-y-2">
                      <li className="flex items-start gap-2 text-xs opacity-80">
                        <span className="w-1.5 h-1.5 rounded-full bg-current mt-1.5 shrink-0"></span>
                        Aumento de 3 a 14 veces en la mortalidad hospitalaria.
                      </li>
                      <li className="flex items-start gap-2 text-xs opacity-80">
                        <span className="w-1.5 h-1.5 rounded-full bg-current mt-1.5 shrink-0"></span>
                        Considerar escalada de cuidados o interconsulta a UCI.
                      </li>
                    </ul>
                  )}
                </section>

                <button 
                  onClick={resetQsofa}
                  className="w-full bg-transparent border border-slate-200 dark:border-slate-800 text-slate-500 font-bold py-4 rounded-xl hover:bg-slate-50 transition-colors text-sm"
                >
                  Reiniciar Calculadora
                </button>
              </main>
            </div>
          );

        case 'total_body_water':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Intro Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-600">
                      <Droplets className="size-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">Agua Corporal Total (ACT)</h2>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Fórmula de Watson</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Estimación precisa del volumen hídrico total, esencial en la reposición de electrolitos y manejo de fluidos.
                  </p>
                </section>

                {/* Input Form */}
                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
                  {/* Gender Toggle */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">Sexo del Paciente</label>
                    <div className="flex p-1 bg-slate-50 dark:bg-slate-800 rounded-xl">
                      <button 
                        onClick={() => setTotalBodyWaterData({...totalBodyWaterData, gender: 'male'})}
                        className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-bold transition-all ${
                          totalBodyWaterData.gender === 'male' 
                            ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' 
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Masculino
                      </button>
                      <button 
                        onClick={() => setTotalBodyWaterData({...totalBodyWaterData, gender: 'female'})}
                        className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-bold transition-all ${
                          totalBodyWaterData.gender === 'female' 
                            ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' 
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Femenino
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Age Input */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Edad (Años)</label>
                      <div className="relative">
                        <input 
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-white font-bold outline-none" 
                          placeholder="0" 
                          type="number"
                          value={totalBodyWaterData.age}
                          onChange={(e) => setTotalBodyWaterData({...totalBodyWaterData, age: e.target.value})}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] font-bold uppercase">Años</span>
                      </div>
                    </div>

                    {/* Weight Input */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Peso (kg)</label>
                      <div className="relative">
                        <input 
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-white font-bold outline-none" 
                          placeholder="0.0" 
                          type="number"
                          value={totalBodyWaterData.weight}
                          onChange={(e) => setTotalBodyWaterData({...totalBodyWaterData, weight: e.target.value})}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] font-bold uppercase">kg</span>
                      </div>
                    </div>
                  </div>

                  {/* Height Input */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Talla (cm)</label>
                    <div className="relative">
                      <input 
                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-600 text-slate-900 dark:text-white font-bold outline-none" 
                        placeholder="0" 
                        type="number"
                        value={totalBodyWaterData.height}
                        onChange={(e) => setTotalBodyWaterData({...totalBodyWaterData, height: e.target.value})}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] font-bold uppercase">cm</span>
                    </div>
                  </div>
                </section>

                {/* Results Display */}
                {totalBodyWaterResult && (
                  <div className="grid grid-cols-2 gap-4">
                    {/* Volume Card */}
                    <div className="bg-blue-600 rounded-2xl p-6 relative overflow-hidden group shadow-lg shadow-blue-600/20">
                      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full group-hover:scale-110 transition-transform"></div>
                      <div className="relative z-10">
                        <span className="text-[10px] font-bold text-blue-100 uppercase tracking-widest mb-1 block">Total Litros</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-black text-white">{totalBodyWaterResult.liters}</span>
                          <span className="text-lg font-bold text-blue-100 italic">L</span>
                        </div>
                      </div>
                    </div>

                    {/* Percentage Card */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl relative overflow-hidden group shadow-sm">
                      <div className="relative z-10">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Porcentaje ACT</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-black text-slate-900 dark:text-white">{totalBodyWaterResult.percentage}</span>
                          <span className="text-lg font-bold text-slate-400 italic">%</span>
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${totalBodyWaterResult.isNormal ? 'bg-emerald-500' : 'bg-amber-500'}`}
                              style={{ width: `${totalBodyWaterResult.percentage}%` }}
                            ></div>
                          </div>
                          <span className={`text-[10px] font-bold ${totalBodyWaterResult.isNormal ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {totalBodyWaterResult.isNormal ? 'NORMAL' : 'VARIADO'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Reference Formula Card */}
                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-blue-600/10 rounded-lg">
                      <span className="material-symbols-outlined text-blue-600 text-[20px]">menu_book</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Base Científica (Watson)</h3>
                  </div>
                  <div className="space-y-3 text-[10px] text-slate-500 leading-relaxed">
                    <p><strong className="text-slate-700 dark:text-slate-300">Hombre:</strong> 2.447 - (0.09156 × Edad) + (0.1074 × Talla) + (0.3362 × Peso)</p>
                    <p><strong className="text-slate-700 dark:text-slate-300">Mujer:</strong> -2.097 + (0.1069 × Talla) + (0.2466 × Peso)</p>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border-l-4 border-blue-600 mt-4 italic">
                      Esta estimación es fundamental para el cálculo del déficit de agua libre y la corrección de trastornos electrolíticos.
                    </div>
                  </div>
                </section>

                <button 
                  onClick={resetTotalBodyWater}
                  className="w-full bg-transparent border border-slate-200 dark:border-slate-800 text-slate-500 font-bold py-4 rounded-xl hover:bg-slate-50 transition-colors text-sm"
                >
                  Reiniciar Calculadora
                </button>
              </main>
            </div>
          );

      case 'lee_index': {
        const rcriScore = Object.values(rcriData).filter(Boolean).length;
        const rcriResult = (() => {
          if (rcriScore === 0) return { class: 'I', risk: '0.4%', color: 'text-emerald-600', bg: 'bg-emerald-500', label: 'Minimal Risk' };
          if (rcriScore === 1) return { class: 'II', risk: '0.9%', color: 'text-emerald-600', bg: 'bg-emerald-500', label: 'Low Risk' };
          if (rcriScore === 2) return { class: 'III', risk: '6.6%', color: 'text-amber-600', bg: 'bg-amber-500', label: 'Moderate Risk' };
          return { class: 'IV', risk: '>11%', color: 'text-red-600', bg: 'bg-red-500', label: 'High Risk' };
        })();

        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">assignment_late</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Lee's RCRI</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    The Revised Cardiac Risk Index (RCRI) is a validated tool to predict the risk of major cardiac complications after noncardiac surgery.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Procedure</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.procedure}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-600 text-white rounded-xl p-6 shadow-xl relative overflow-hidden">
                  <div className="relative z-10">
                    <h3 className="text-lg font-bold mb-2">Clinical Logic</h3>
                    <p className="text-sm text-blue-100/80 leading-snug">The index consists of six factors, each assigned 1 point. Higher scores correlate with increased risk of post-op cardiovascular events.</p>
                  </div>
                  <div className="absolute -right-4 -bottom-4 opacity-10">
                    <span className="material-symbols-outlined text-9xl">monitor_heart</span>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Clinical Criteria Input</h3>
                    <button 
                      onClick={() => setRcriData({
                        highRiskSurgery: false,
                        ischemicHeartDisease: false,
                        congestiveHeartFailure: false,
                        cerebrovascularDisease: false,
                        diabetesInsulin: false,
                        creatinineAbove2: false
                      })}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { id: 'highRiskSurgery', label: 'High-risk Surgery', sub: 'Intraperitoneal, intrathoracic, or suprainguinal vascular.' },
                      { id: 'ischemicHeartDisease', label: 'Ischemic Heart Disease', sub: 'History of MI, positive stress test, chest pain, or nitrates.' },
                      { id: 'congestiveHeartFailure', label: 'Congestive Heart Failure', sub: 'History of CHF, pulmonary edema, or paroxysmal nocturnal dyspnea.' },
                      { id: 'cerebrovascularDisease', label: 'Cerebrovascular Disease', sub: 'History of TIA or stroke.' },
                      { id: 'diabetesInsulin', label: 'Insulin-dependent Diabetes', sub: 'Treatment with insulin.' },
                      { id: 'creatinineAbove2', label: 'Serum Creatinine >2.0 mg/dL', sub: 'Preoperative creatinine level elevation.' }
                    ].map((item) => (
                      <label 
                        key={item.id}
                        className={`group flex items-center p-4 rounded-xl border transition-all cursor-pointer ${
                          rcriData[item.id as keyof typeof rcriData] 
                            ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-900/10' 
                            : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <input 
                          type="checkbox"
                          checked={rcriData[item.id as keyof typeof rcriData]}
                          onChange={(e) => setRcriData(prev => ({ ...prev, [item.id]: e.target.checked }))}
                          className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                        />
                        <div className="ml-4">
                          <span className={`block text-sm font-bold ${rcriData[item.id as keyof typeof rcriData] ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>
                            {item.label}
                          </span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">{item.sub}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                  <div className="p-8 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Score Display */}
                      <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center">
                        <span className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Total Score</span>
                        <span className="text-5xl font-extrabold text-blue-600">{rcriScore}</span>
                      </div>
                      {/* Result Card */}
                      <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-center">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-3 h-3 rounded-full ${rcriResult.bg}`}></div>
                          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Risk Assessment</span>
                        </div>
                        <h4 className="text-2xl font-bold text-slate-900 dark:text-white">Class {rcriResult.class}: {rcriResult.label}</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Major Cardiac Complication: <span className="text-blue-600 font-bold">{rcriResult.risk}</span></p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Risk Classification Matrix */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { score: '0', class: 'I', risk: '0.4%' },
                    { score: '1', class: 'II', risk: '0.9%' },
                    { score: '2', class: 'III', risk: '6.6%' },
                    { score: '3+', class: 'IV', risk: '11.0%' }
                  ].map((row) => (
                    <div 
                      key={row.class}
                      className={`p-4 rounded-xl border transition-all ${
                        rcriResult.class === row.class 
                          ? 'bg-white dark:bg-slate-900 border-blue-600/20 shadow-sm' 
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <span className={`text-[10px] font-bold block mb-1 ${rcriResult.class === row.class ? 'text-blue-600' : 'text-slate-400'}`}>
                        SCORE {row.score}
                      </span>
                      <span className="text-sm font-bold block text-slate-900 dark:text-white">Class {row.class}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{row.risk} Risk</span>
                    </div>
                  ))}
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                className="flex flex-col items-center justify-center text-blue-700 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/30 rounded-xl px-3 py-1 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      }
      case 'asa_status': {
        const asaClasses = [
          { value: 1, label: 'Normal Healthy Patient', desc: 'Healthy, non-smoking, no or minimal alcohol use.', color: 'text-emerald-600', bg: 'bg-emerald-500', icon: 'check_circle' },
          { value: 2, label: 'Mild Systemic Disease', desc: 'Without substantive functional limitations. Controlled DM/HTN, mild obesity.', color: 'text-blue-600', bg: 'bg-blue-500', icon: 'info' },
          { value: 3, label: 'Severe Systemic Disease', desc: 'Substantive functional limitations; one or more moderate to severe diseases.', color: 'text-amber-600', bg: 'bg-amber-500', icon: 'warning' },
          { value: 4, label: 'Constant Threat to Life', desc: 'Recent MI (< 3 months), CVA, TIA, or CAD/stents, ongoing ischemia.', color: 'text-orange-600', bg: 'bg-orange-500', icon: 'error' },
          { value: 5, label: 'Moribund Patient', desc: 'Not expected to survive without the operation (Ruptured AAA, massive trauma).', color: 'text-red-600', bg: 'bg-red-500', icon: 'report' },
          { value: 6, label: 'Brain-dead Patient', desc: 'Patients whose organs are being removed for donor purposes.', color: 'text-purple-600', bg: 'bg-purple-500', icon: 'rebase_edit' },
        ];

        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">monitor_heart</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">ASA Status</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    The ASA Physical Status Classification System is used to assess the fitness of patients before surgery.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Procedure</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.procedure}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-600 text-white rounded-xl p-6 shadow-xl relative overflow-hidden">
                  <div className="relative z-10">
                    <h3 className="text-lg font-bold mb-2">Emergency Modifier</h3>
                    <p className="text-sm text-blue-100/80 leading-snug">Append 'E' to the status for emergency cases where delay in treatment would increase threat to life.</p>
                    <div className="mt-4 flex items-center gap-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer"
                          checked={asaStatusData.isEmergency}
                          onChange={(e) => setAsaStatusData({...asaStatusData, isEmergency: e.target.checked})}
                        />
                        <div className="w-11 h-6 bg-blue-500/50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-white/20"></div>
                      </label>
                      <span className="text-sm font-bold">Emergency Case (E)</span>
                    </div>
                  </div>
                  <div className="absolute -right-4 -bottom-4 opacity-10">
                    <span className="material-symbols-outlined text-9xl">emergency</span>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Classification Selection</h3>
                    <button 
                      onClick={() => setAsaStatusData({ class: 1, isEmergency: false })}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {asaClasses.map((asa) => (
                      <button 
                        key={asa.value}
                        onClick={() => setAsaStatusData({...asaStatusData, class: asa.value})}
                        className={`group relative flex flex-col p-5 rounded-xl border-2 transition-all text-left ${
                          asaStatusData.class === asa.value 
                            ? 'border-blue-600 bg-blue-50/10 dark:bg-blue-900/10' 
                            : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-blue-600/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <span className={`text-xs font-bold uppercase tracking-widest ${asaStatusData.class === asa.value ? 'text-blue-600' : 'text-slate-400'}`}>Class {asa.value}</span>
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                            asaStatusData.class === asa.value ? 'bg-blue-600 text-white' : `${asa.bg.replace('500', '50')} ${asa.color}`
                          }`}>
                            <span className="material-symbols-outlined text-sm">{asa.icon}</span>
                          </div>
                        </div>
                        <h4 className="font-bold text-lg text-slate-900 dark:text-white mb-1">{asa.label}</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{asa.desc}</p>
                      </button>
                    ))}
                  </div>
                  <div className="p-8 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800">
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800 flex items-center gap-6">
                      <div className="w-20 h-20 rounded-2xl bg-blue-600 flex items-center justify-center text-white text-4xl font-black shadow-lg shadow-blue-600/20">
                        ASA {asaStatusData.class}{asaStatusData.isEmergency ? 'E' : ''}
                      </div>
                      <div>
                        <h4 className="text-xl font-bold text-slate-900 dark:text-white">Final Classification</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                          {asaClasses.find(c => c.value === asaStatusData.class)?.label}
                          {asaStatusData.isEmergency ? ' (Emergency Case)' : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                className="flex flex-col items-center justify-center text-blue-700 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/30 rounded-xl px-3 py-1 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      }

      case 'nsqip_risk': {
        const riskFactors = [
          { id: 'diabetes', label: 'Diabetes Mellitus' },
          { id: 'hypertension', label: 'Hypertension' },
          { id: 'smoker', label: 'Current Smoker' },
          { id: 'dyspnea', label: 'Dyspnea' },
          { id: 'steroids', label: 'Steroid Use' },
          { id: 'bleedingDisorder', label: 'Bleeding Disorder' },
        ];

        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">analytics</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">NSQIP Risk</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    The ACS NSQIP Surgical Risk Calculator provides patient-specific predicted risk of postoperative complications.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Procedure</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{nsqipData.procedure || 'Not Selected'}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-600 text-white rounded-xl p-6 shadow-xl relative overflow-hidden">
                  <div className="relative z-10">
                    <h3 className="text-lg font-bold mb-2">Functional Status</h3>
                    <div className="space-y-2 mt-4">
                      {['Independent', 'Partially Dependent', 'Totally Dependent'].map(status => (
                        <button 
                          key={status}
                          onClick={() => setNsqipData({...nsqipData, functionalStatus: status})}
                          className={`w-full text-left px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            nsqipData.functionalStatus === status 
                              ? 'bg-white text-blue-600' 
                              : 'bg-blue-500/50 text-blue-100 hover:bg-blue-500/70'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="absolute -right-4 -bottom-4 opacity-10">
                    <span className="material-symbols-outlined text-9xl">person</span>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Procedure & Comorbidities</h3>
                    <button 
                      onClick={() => setNsqipData({
                        procedure: '',
                        functionalStatus: 'Independent',
                        asaClass: 1,
                        diabetes: false,
                        hypertension: false,
                        smoker: false,
                        dyspnea: false,
                        steroids: false,
                        bleedingDisorder: false
                      })}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="p-8 space-y-8">
                    {/* Procedure Search */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Search Procedure</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <span className="material-symbols-outlined">search</span>
                        </span>
                        <input 
                          className="block w-full pl-10 pr-3 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-600/20 dark:text-white" 
                          placeholder="CPT code or procedure name..." 
                          type="text"
                          value={nsqipData.procedure}
                          onChange={(e) => setNsqipData({...nsqipData, procedure: e.target.value})}
                        />
                      </div>
                    </div>

                    {/* ASA Class Selection */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">ASA Physical Status</label>
                      <div className="grid grid-cols-5 gap-3">
                        {[1, 2, 3, 4, 5].map(val => (
                          <button 
                            key={val}
                            onClick={() => setNsqipData({...nsqipData, asaClass: val})}
                            className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                              nsqipData.asaClass === val 
                                ? 'border-blue-600 bg-blue-50/10 dark:bg-blue-900/20 text-blue-600' 
                                : 'border-slate-100 dark:border-slate-800 text-slate-500 hover:border-blue-600/30'
                            }`}
                          >
                            <span className="text-lg font-black">{val}</span>
                            <span className="text-[9px] font-bold uppercase tracking-tighter">{['Normal', 'Mild', 'Severe', 'Threat', 'Morib.'][val-1]}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Comorbidities Grid */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Key Comorbidities</label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {riskFactors.map(factor => (
                          <label 
                            key={factor.id} 
                            className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer ${
                              nsqipData[factor.id as keyof typeof nsqipData] 
                                ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-900/10' 
                                : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                            }`}
                          >
                            <input 
                              type="checkbox" 
                              className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                              checked={nsqipData[factor.id as keyof typeof nsqipData] as boolean}
                              onChange={(e) => setNsqipData({...nsqipData, [factor.id]: e.target.checked})}
                            />
                            <span className={`text-sm font-bold ${nsqipData[factor.id as keyof typeof nsqipData] ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>
                              {factor.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="p-8 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800">
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800">
                      <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Predicted Risks</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                          { label: 'Serious Complication', risk: '2.4%', color: 'text-blue-600' },
                          { label: 'Any Complication', risk: '4.8%', color: 'text-blue-600' },
                          { label: 'Surgical Site Infection', risk: '1.2%', color: 'text-emerald-600' },
                          { label: 'Readmission', risk: '3.1%', color: 'text-amber-600' }
                        ].map((r) => (
                          <div key={r.label} className="flex flex-col">
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase leading-tight mb-1">{r.label}</span>
                            <span className={`text-2xl font-black ${r.color}`}>{r.risk}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                className="flex flex-col items-center justify-center text-blue-700 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/30 rounded-xl px-3 py-1 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      }

      case 'caprini_score': {
        const calculateCaprini = () => {
          let score = 0;
          if (capriniData.age === 1) score += 1;
          if (capriniData.age === 2) score += 2;
          if (capriniData.age === 3) score += 3;
          if (capriniData.surgeryType === 1) score += 1;
          if (capriniData.surgeryType === 2) score += 2;
          if (capriniData.surgeryType === 3) score += 2;
          if (capriniData.recentSurgery) score += 1;
          if (capriniData.immobilization) score += 2;
          if (capriniData.historyVTE) score += 3;
          if (capriniData.familyHistoryVTE) score += 3;
          if (capriniData.malignancy) score += 2;
          if (capriniData.hypercoagulability) score += 3;
          return score;
        };

        const score = calculateCaprini();
        const riskLevel = score <= 1 ? 'Bajo' : score === 2 ? 'Moderado' : score <= 4 ? 'Alto' : 'Muy Alto';
        const riskColor = score <= 1 ? 'text-emerald-600' : score === 2 ? 'text-blue-600' : score <= 4 ? 'text-amber-600' : 'text-red-600';

        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">straighten</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Caprini Score</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Evaluación del riesgo de tromboembolismo venoso (TEV) en pacientes quirúrgicos.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden">
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Puntuación Total</span>
                    <div className="text-7xl font-black tracking-tighter mb-4">{score}</div>
                    <div className={`px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest border ${riskColor.replace('text', 'border')} ${riskColor}`}>
                      Riesgo {riskLevel}
                    </div>
                    <p className="mt-6 text-center text-xs text-slate-400 leading-relaxed">
                      {score <= 1 ? 'Recomendación: Deambulación precoz.' : 
                       score === 2 ? 'Recomendación: Medias de compresión o compresión neumática intermitente.' :
                       score <= 4 ? 'Recomendación: Heparina de bajo peso molecular o compresión neumática.' :
                       'Recomendación: Profilaxis farmacológica combinada con métodos mecánicos.'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Factores de Riesgo</h3>
                    <button 
                      onClick={() => setCapriniData({
                        age: 0,
                        surgeryType: 0,
                        recentSurgery: false,
                        immobilization: false,
                        historyVTE: false,
                        familyHistoryVTE: false,
                        malignancy: false,
                        hypercoagulability: false
                      })}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="p-8 space-y-8">
                    {/* Age Selection */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Edad del Paciente</label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                          { val: 0, label: '< 40', pts: '0' },
                          { val: 1, label: '40-60', pts: '+1' },
                          { val: 2, label: '61-74', pts: '+2' },
                          { val: 3, label: '≥ 75', pts: '+3' }
                        ].map(opt => (
                          <button 
                            key={opt.val}
                            onClick={() => setCapriniData({...capriniData, age: opt.val})}
                            className={`p-3 rounded-xl border-2 font-bold transition-all text-center ${
                              capriniData.age === opt.val 
                                ? 'border-blue-600 bg-blue-50/10 dark:bg-blue-900/20 text-blue-600' 
                                : 'border-slate-100 dark:border-slate-800 text-slate-500 hover:border-blue-600/30'
                            }`}
                          >
                            <div className="text-sm">{opt.label}</div>
                            <div className="text-[10px] opacity-60">{opt.pts} pts</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Surgery Type */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Tipo de Cirugía</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[
                          { val: 0, label: 'Cirugía menor', pts: '0' },
                          { val: 1, label: 'Cirugía mayor (> 45 min)', pts: '+1' },
                          { val: 2, label: 'Cirugía mayor extremidad inf.', pts: '+2' },
                          { val: 3, label: 'Cirugía mayor por cáncer', pts: '+2' }
                        ].map(opt => (
                          <button 
                            key={opt.val}
                            onClick={() => setCapriniData({...capriniData, surgeryType: opt.val})}
                            className={`p-4 rounded-xl border-2 font-bold transition-all text-left flex justify-between items-center ${
                              capriniData.surgeryType === opt.val 
                                ? 'border-blue-600 bg-blue-50/10 dark:bg-blue-900/20 text-blue-600' 
                                : 'border-slate-100 dark:border-slate-800 text-slate-500 hover:border-blue-600/30'
                            }`}
                          >
                            <span className="text-sm">{opt.label}</span>
                            <span className="text-xs opacity-60">{opt.pts} pts</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Additional Factors */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Factores Adicionales</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          { id: 'recentSurgery', label: 'Cirugía mayor reciente (< 1 mes)', pts: '+1' },
                          { id: 'immobilization', label: 'Inmovilización (> 72 horas)', pts: '+2' },
                          { id: 'malignancy', label: 'Cáncer (actual o previo)', pts: '+2' },
                          { id: 'historyVTE', label: 'Historia personal de TEV', pts: '+3' },
                          { id: 'familyHistoryVTE', label: 'Historia familiar de TEV', pts: '+3' },
                          { id: 'hypercoagulability', label: 'Hipercoagulabilidad', pts: '+3' }
                        ].map(factor => (
                          <label 
                            key={factor.id} 
                            className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                              capriniData[factor.id as keyof typeof capriniData] 
                                ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-900/10' 
                                : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input 
                                type="checkbox" 
                                className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                                checked={capriniData[factor.id as keyof typeof capriniData] as boolean}
                                onChange={(e) => setCapriniData({...capriniData, [factor.id]: e.target.checked})}
                              />
                              <span className={`text-sm font-bold ${capriniData[factor.id as keyof typeof capriniData] ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>
                                {factor.label}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-blue-600">{factor.pts}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                className="flex flex-col items-center justify-center text-blue-700 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/30 rounded-xl px-3 py-1 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      }

      case 'braden_scale': {
        const totalScore = bradenCriteria.sensoryPerception + bradenCriteria.moisture + bradenCriteria.activity + bradenCriteria.mobility + bradenCriteria.nutrition + bradenCriteria.frictionShear;
        
        const getRisk = (score: number) => {
          if (score <= 9) return { level: 'Riesgo Severo', color: 'bg-red-600', textColor: 'text-red-600' };
          if (score <= 12) return { level: 'Riesgo Alto', color: 'bg-orange-500', textColor: 'text-orange-500' };
          if (score <= 14) return { level: 'Riesgo Moderado', color: 'bg-yellow-500', textColor: 'text-yellow-500' };
          if (score <= 18) return { level: 'Riesgo Bajo', color: 'bg-blue-600', textColor: 'text-blue-600' };
          return { level: 'Riesgo Muy Bajo', color: 'bg-emerald-600', textColor: 'text-emerald-600' };
        };

        const risk = getRisk(totalScore);

        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <main className="max-w-2xl mx-auto p-4 space-y-6 w-full">
              {/* Summary Card */}
              <div className={`${risk.color} rounded-xl p-5 text-white shadow-lg shadow-blue-900/20`}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white/80 text-sm font-medium uppercase tracking-wider">Puntuación Total</p>
                    <h2 className="text-4xl font-bold mt-1">{totalScore} <span className="text-xl font-normal opacity-70">/ 23</span></h2>
                  </div>
                  <div className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide">
                    {risk.level}
                  </div>
                </div>
                <div className="mt-4 h-2 bg-white/20 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(totalScore / 23) * 100}%` }}
                    className="h-full bg-white rounded-full"
                  />
                </div>
              </div>

              {/* Sections */}
              {[
                {
                  id: 'sensoryPerception',
                  title: '1. Percepción Sensorial',
                  icon: 'psychology',
                  options: [
                    { val: 1, label: '1. Completamente limitada', desc: 'No reacciona ante estímulos dolorosos' },
                    { val: 2, label: '2. Muy limitada', desc: 'Reacciona sólo a estímulos dolorosos' },
                    { val: 3, label: '3. Ligeramente limitada', desc: 'Reacciona a órdenes verbales' },
                    { val: 4, label: '4. Sin limitaciones', desc: 'Reacciona a órdenes verbales. No tiene déficit sensorial' },
                  ]
                },
                {
                  id: 'moisture',
                  title: '2. Humedad',
                  icon: 'humidity_mid',
                  options: [
                    { val: 1, label: '1. Constantemente húmeda' },
                    { val: 2, label: '2. A menudo húmeda' },
                    { val: 3, label: '3. Ocasionalmente húmeda' },
                    { val: 4, label: '4. Raramente húmeda' },
                  ]
                },
                {
                  id: 'activity',
                  title: '3. Actividad',
                  icon: 'directions_walk',
                  options: [
                    { val: 1, label: '1. Encamado' },
                    { val: 2, label: '2. En silla' },
                    { val: 3, label: '3. Deambula ocasionalmente' },
                    { val: 4, label: '4. Deambula frecuentemente' },
                  ]
                },
                {
                  id: 'mobility',
                  title: '4. Movilidad',
                  icon: 'accessibility_new',
                  options: [
                    { val: 1, label: '1. Completamente inmóvil' },
                    { val: 2, label: '2. Muy limitada' },
                    { val: 3, label: '3. Ligeramente limitada' },
                    { val: 4, label: '4. Sin limitaciones' },
                  ]
                },
                {
                  id: 'nutrition',
                  title: '5. Nutrición',
                  icon: 'restaurant',
                  options: [
                    { val: 1, label: '1. Muy pobre' },
                    { val: 2, label: '2. Probablemente inadecuada' },
                    { val: 3, label: '3. Adecuada' },
                    { val: 4, label: '4. Excelente' },
                  ]
                },
                {
                  id: 'frictionShear',
                  title: '6. Roce y Fricción',
                  icon: 'warning',
                  options: [
                    { val: 1, label: '1. Problema', desc: 'Requiere de asistencia máxima para el movimiento' },
                    { val: 2, label: '2. Problema potencial' },
                    { val: 3, label: '3. Sin problema aparente' },
                  ]
                }
              ].map((section) => (
                <section key={section.id} className="space-y-3">
                  <div className="flex items-center gap-2 px-1">
                    <span className="material-symbols-outlined text-blue-600">{section.icon}</span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{section.title}</h3>
                  </div>
                  <div className="grid gap-2">
                    {section.options.map((opt) => (
                      <label 
                        key={opt.val}
                        className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer ${
                          bradenCriteria[section.id as keyof typeof bradenCriteria] === opt.val
                            ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-600 ring-1 ring-blue-600'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-600'
                        }`}
                      >
                        <input 
                          type="radio" 
                          name={section.id}
                          checked={bradenCriteria[section.id as keyof typeof bradenCriteria] === opt.val}
                          onChange={() => setBradenCriteria(prev => ({ ...prev, [section.id]: opt.val }))}
                          className="w-5 h-5 text-blue-600 border-slate-300 focus:ring-blue-600"
                        />
                        <div className="flex-1">
                          <p className={`text-sm font-semibold ${bradenCriteria[section.id as keyof typeof bradenCriteria] === opt.val ? 'text-blue-600' : 'text-slate-900 dark:text-slate-100'}`}>
                            {opt.label}
                          </p>
                          {opt.desc && <p className="text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>}
                        </div>
                      </label>
                    ))}
                  </div>
                </section>
              ))}

              {/* Interpretation Panel */}
              <div className="bg-slate-100 dark:bg-slate-800/50 rounded-xl p-6 space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Interpretación del Riesgo</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-slate-500">Riesgo Severo</span>
                    <span className="text-lg font-bold text-red-600">&lt; 9 pts</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-slate-500">Riesgo Alto</span>
                    <span className="text-lg font-bold text-orange-500">10 - 12 pts</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-slate-500">Riesgo Moderado</span>
                    <span className="text-lg font-bold text-yellow-500">13 - 14 pts</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-slate-500">Riesgo Bajo</span>
                    <span className="text-lg font-bold text-blue-600">15 - 18 pts</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-400 leading-relaxed italic">
                    Nota: La Escala de Braden evalúa el riesgo de desarrollar úlceras por presión. Una puntuación menor indica un mayor riesgo.
                  </p>
                </div>
              </div>
            </main>
          </div>
        );
      }

        case 'cardiac_output':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Results Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-100 dark:border-slate-800 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-6">
                      <span className="w-1.5 h-5 bg-blue-600 rounded-full"></span>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">Evaluación Hemodinámica</h2>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-8">
                      <div>
                        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-1 block">Gasto Cardíaco (CO)</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-5xl font-black text-blue-600">{cardiacOutputResult?.co || '0.0'}</span>
                          <span className="text-lg font-bold text-slate-400">L/min</span>
                        </div>
                        {cardiacOutputResult && (
                          <div className={`mt-3 flex items-center gap-2 px-3 py-1 rounded-full w-fit text-[10px] font-bold ${cardiacOutputResult.isNormal ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' : 'text-amber-600 bg-amber-50 dark:bg-amber-900/20'}`}>
                            <span className="material-symbols-outlined text-sm">{cardiacOutputResult.isNormal ? 'check_circle' : 'warning'}</span>
                            {cardiacOutputResult.isNormal ? 'Rango Normal' : 'Fuera de Rango'}
                          </div>
                        )}
                      </div>

                      <div>
                        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-1 block">Índice Cardíaco (CI)</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-5xl font-black text-blue-600">{cardiacOutputResult?.ci || '0.0'}</span>
                          <span className="text-lg font-bold text-slate-400">L/min/m²</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-2 italic font-medium">Basado en {cardiacOutputData.bsa}m² BSA</p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Interpretation Panel */}
                {cardiacOutputResult && (
                  <section className="bg-blue-600 text-white rounded-2xl p-6 shadow-lg shadow-blue-600/20">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                      <h3 className="text-sm font-bold">Interpretación</h3>
                    </div>
                    <p className="text-xs text-blue-100 leading-relaxed mb-4">
                      Un Índice Cardíaco de {cardiacOutputResult.ci} L/min/m² {cardiacOutputResult.isCiNormal ? 'sugiere una perfusión sistémica adecuada' : 'podría indicar una perfusión comprometida'}. El rango clínico normal suele situarse entre 2.5 y 4.0 L/min/m².
                    </p>
                    <button className="bg-white/10 hover:bg-white/20 transition-colors text-white py-2 px-4 rounded-xl text-[10px] font-bold">
                      Ver Guías Clínicas
                    </button>
                  </section>
                )}

                {/* Input Form */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                  <div className="flex border-b border-slate-100 dark:border-slate-800">
                    <button className="flex-1 py-4 text-xs font-bold border-b-2 border-blue-600 text-blue-600">
                      Principio de Fick
                    </button>
                    <button className="flex-1 py-4 text-xs font-medium text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      Volumen Sistólico / FC
                    </button>
                  </div>
                  
                  <div className="p-6 space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="block text-[10px] uppercase tracking-widest font-bold text-slate-500">Consumo de Oxígeno (VO2)</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-5 text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-blue-600/20 outline-none transition-all" 
                            placeholder="250" 
                            type="number"
                            value={cardiacOutputData.vo2}
                            onChange={(e) => setCardiacOutputData({...cardiacOutputData, vo2: e.target.value})}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 bg-white dark:bg-slate-700 px-2 py-1 rounded shadow-sm border border-slate-100 dark:border-slate-600">mL/min</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[10px] uppercase tracking-widest font-bold text-slate-500">Contenido Arterial de O2 (CaO2)</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-5 text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-blue-600/20 outline-none transition-all" 
                            placeholder="19.0" 
                            type="number"
                            value={cardiacOutputData.cao2}
                            onChange={(e) => setCardiacOutputData({...cardiacOutputData, cao2: e.target.value})}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 bg-white dark:bg-slate-700 px-2 py-1 rounded shadow-sm border border-slate-100 dark:border-slate-600">mL/dL</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[10px] uppercase tracking-widest font-bold text-slate-500">Contenido Venoso de O2 (CvO2)</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-5 text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-blue-600/20 outline-none transition-all" 
                            placeholder="14.0" 
                            type="number"
                            value={cardiacOutputData.cvo2}
                            onChange={(e) => setCardiacOutputData({...cardiacOutputData, cvo2: e.target.value})}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 bg-white dark:bg-slate-700 px-2 py-1 rounded shadow-sm border border-slate-100 dark:border-slate-600">mL/dL</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[10px] uppercase tracking-widest font-bold text-slate-500">Superficie Corporal (BSA)</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-5 text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-blue-600/20 outline-none transition-all" 
                            placeholder="1.85" 
                            type="number"
                            value={cardiacOutputData.bsa}
                            onChange={(e) => setCardiacOutputData({...cardiacOutputData, bsa: e.target.value})}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 bg-white dark:bg-slate-700 px-2 py-1 rounded shadow-sm border border-slate-100 dark:border-slate-600">m²</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button 
                        onClick={resetCardiacOutput}
                        className="flex-1 py-4 rounded-xl font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-xs"
                      >
                        Limpiar
                      </button>
                      <button 
                        className="flex-[2] py-4 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 active:scale-95 text-xs"
                      >
                        Calcular CO
                      </button>
                    </div>
                  </div>
                </section>

                {/* References */}
                <section className="grid grid-cols-1 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-600">
                        <span className="material-symbols-outlined text-lg">menu_book</span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">Referencia Clínica</h3>
                    </div>
                    <div className="space-y-4 text-xs text-slate-500 leading-relaxed">
                      <p>El **Principio de Fick** se basa en la observación de que la captación total de una sustancia por un órgano es el producto del flujo sanguíneo al órgano y de la diferencia de concentración arteriovenosa de la sustancia.</p>
                      <p className="font-mono bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-[10px] text-blue-600 dark:text-blue-400">CO = VO2 / ((CaO2 - CvO2) * 10)</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-600">
                        <span className="material-symbols-outlined text-lg">warning</span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">Limitaciones</h3>
                    </div>
                    <ul className="space-y-2 text-xs text-slate-500">
                      <li className="flex gap-2">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>Se requiere la medición directa del VO2 para una mayor precisión.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>Asume un estado estable del intercambio gaseoso.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>Los errores en el muestreo de gases en sangre impactan significativamente los resultados.</span>
                      </li>
                    </ul>
                  </div>
                </section>
              </main>
            </div>
          );

        case 'qtc_calculator':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Clinical Context Section */}
                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-start gap-4">
                  <div className="bg-blue-600/10 p-3 rounded-xl text-blue-600">
                    <Activity className="size-6" />
                  </div>
                  <div>
                    <h2 className="text-slate-900 dark:text-white font-bold text-sm">Monitorización Electrocardiográfica</h2>
                    <p className="text-slate-500 text-[11px] mt-1">Ingrese los valores del ECG para el cálculo multimodular del intervalo QT corregido.</p>
                  </div>
                </section>

                {/* Input Section */}
                <section className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
                  {/* Gender Toggle */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Sexo del Paciente</label>
                    <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                      <button 
                        onClick={() => setQtcData({...qtcData, gender: 'male'})}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${qtcData.gender === 'male' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'}`}
                      >
                        Masculino
                      </button>
                      <button 
                        onClick={() => setQtcData({...qtcData, gender: 'female'})}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${qtcData.gender === 'female' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'}`}
                      >
                        Femenino
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    {/* QT Interval Input */}
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Intervalo QT (ms)</label>
                      <div className="relative">
                        <input 
                          className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 font-bold text-sm outline-none" 
                          placeholder="Ej: 400" 
                          type="number"
                          value={qtcData.qt}
                          onChange={(e) => setQtcData({...qtcData, qt: e.target.value})}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold uppercase">ms</span>
                      </div>
                    </div>
                    {/* HR Input */}
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Frecuencia Cardiaca (LPM)</label>
                      <div className="relative">
                        <input 
                          className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 font-bold text-sm outline-none" 
                          placeholder="Ej: 72" 
                          type="number"
                          value={qtcData.hr}
                          onChange={(e) => setQtcData({...qtcData, hr: e.target.value})}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold uppercase">LPM</span>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={resetQtc}
                    className="w-full bg-slate-100 dark:bg-slate-800 text-slate-500 h-12 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                  >
                    LIMPIAR VALORES
                  </button>
                </section>

                {/* Results Grid */}
                {qtcResults && (
                  <section className="space-y-4">
                    {/* Bazett (Primary) */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-1.5 h-12 bg-blue-600 rounded-full"></div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Fórmula de Bazett</p>
                          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                            {qtcResults.bazett} <span className="text-xs font-normal text-slate-400">ms</span>
                          </h3>
                        </div>
                      </div>
                      <div className={`px-4 py-2 rounded-full flex items-center gap-2 ${qtcResults.isBazettNormal ? 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400'}`}>
                        <span className={`w-2 h-2 rounded-full ${qtcResults.isBazettNormal ? 'bg-emerald-600' : 'bg-amber-600'}`}></span>
                        <span className="text-[10px] font-bold uppercase tracking-widest">{qtcResults.isBazettNormal ? 'NORMAL' : 'PROLONGADO'}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Fridericia */}
                      <div className="bg-slate-50 dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between h-32">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Fridericia</p>
                          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                            {qtcResults.fridericia} <span className="text-[10px] font-normal text-slate-400">ms</span>
                          </h3>
                        </div>
                        <div className={`flex items-center gap-2 ${qtcResults.isFridericiaNormal ? 'text-emerald-600' : 'text-amber-600'}`}>
                          <span className="material-symbols-outlined text-sm">{qtcResults.isFridericiaNormal ? 'check_circle' : 'warning'}</span>
                          <span className="text-[10px] font-bold uppercase tracking-widest">{qtcResults.isFridericiaNormal ? 'Normal' : 'Prolongado'}</span>
                        </div>
                      </div>
                      {/* Framingham */}
                      <div className="bg-slate-50 dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between h-32">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Framingham</p>
                          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                            {qtcResults.framingham} <span className="text-[10px] font-normal text-slate-400">ms</span>
                          </h3>
                        </div>
                        <div className={`flex items-center gap-2 ${qtcResults.isFraminghamNormal ? 'text-emerald-600' : 'text-amber-600'}`}>
                          <span className="material-symbols-outlined text-sm">{qtcResults.isFraminghamNormal ? 'check_circle' : 'warning'}</span>
                          <span className="text-[10px] font-bold uppercase tracking-widest">{qtcResults.isFraminghamNormal ? 'Normal' : 'Prolongado'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Warning Section */}
                    {qtcResults.isHighRisk && (
                      <section className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 p-4 rounded-2xl flex items-center gap-4">
                        <span className="material-symbols-outlined text-red-600" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                        <p className="text-red-700 dark:text-red-400 text-[11px] font-bold leading-tight">
                          ATENCIÓN: Valores &gt; 500 ms presentan riesgo elevado de Torsades de Pointes.
                        </p>
                      </section>
                    )}
                    
                    <section className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 p-4 rounded-2xl flex items-center gap-4">
                      <span className="material-symbols-outlined text-amber-600" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                      <p className="text-amber-700 dark:text-amber-400 text-[11px] font-medium leading-tight">
                        Nota: Se considera prolongado si QTc &gt; 450 ms (Hombres) o &gt; 470 ms (Mujeres).
                      </p>
                    </section>
                  </section>
                )}

                {/* Info Card */}
                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-[20px]">info</span>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">Referencias de Fórmulas</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-start text-[11px]">
                      <span className="text-slate-600 dark:text-slate-400 font-bold">Bazett:</span>
                      <span className="text-blue-600 dark:text-blue-400 font-mono">QT / √RR</span>
                    </div>
                    <div className="flex justify-between items-start text-[11px]">
                      <span className="text-slate-600 dark:text-slate-400 font-bold">Fridericia:</span>
                      <span className="text-blue-600 dark:text-blue-400 font-mono">QT / RR^(1/3)</span>
                    </div>
                    <div className="flex justify-between items-start text-[11px]">
                      <span className="text-slate-600 dark:text-slate-400 font-bold">Framingham:</span>
                      <span className="text-blue-600 dark:text-blue-400 font-mono">QT + 0.154(1-RR)</span>
                    </div>
                  </div>
                </section>
              </main>
            </div>
          );

        case 'ich_score':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Dashboard Header */}
                <div className="mb-4">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Hemorragia Intracerebral</h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">Escala de puntuación para predecir la mortalidad a 30 días en pacientes con ICH aguda.</p>
                </div>

                {/* Calculator Input Section */}
                <div className="space-y-4">
                  {/* GCS Scale Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center">
                        <span className="material-symbols-outlined text-blue-600 text-sm">neurology</span>
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm">Escala de Coma de Glasgow (GCS)</h3>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {[
                        { label: '3 a 4 puntos', sub: 'AFECTACIÓN SEVERA', pts: '+2 pts', val: 2 },
                        { label: '5 a 12 puntos', sub: 'AFECTACIÓN MODERADA', pts: '+1 pt', val: 1 },
                        { label: '13 a 15 puntos', sub: 'AFECTACIÓN LEVE', pts: '0 pts', val: 0 }
                      ].map((opt) => (
                        <label 
                          key={opt.label}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${ichData.gcs === opt.val ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{opt.label}</span>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{opt.sub}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`text-[10px] font-bold ${ichData.gcs === opt.val ? 'text-blue-600' : 'text-slate-400'}`}>{opt.pts}</span>
                            <input 
                              className="w-5 h-5 text-blue-600 border-slate-300 focus:ring-blue-600 rounded-full" 
                              name="gcs" 
                              type="radio"
                              checked={ichData.gcs === opt.val}
                              onChange={() => setIchData({...ichData, gcs: opt.val})}
                            />
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Volume & Age Grid */}
                  <div className="grid grid-cols-1 gap-4">
                    {/* Volume */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-sm">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                          <span className="material-symbols-outlined text-red-600 text-sm">view_in_ar</span>
                        </div>
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm">Volumen</h3>
                      </div>
                      <div className="space-y-2">
                        {[
                          { label: '≥ 30 cm³', pts: '+1 pt', val: 1 },
                          { label: '< 30 cm³', pts: '0 pts', val: 0 }
                        ].map((opt) => (
                          <label 
                            key={opt.label}
                            className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${ichData.volume === opt.val ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                          >
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{opt.label}</span>
                            <div className="flex items-center gap-3">
                              <span className={`text-[10px] font-bold ${ichData.volume === opt.val ? 'text-blue-600' : 'text-slate-400'}`}>{opt.pts}</span>
                              <input 
                                className="w-5 h-5 text-blue-600 border-slate-300 focus:ring-blue-600 rounded-full" 
                                name="volume" 
                                type="radio"
                                checked={ichData.volume === opt.val}
                                onChange={() => setIchData({...ichData, volume: opt.val})}
                              />
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Age */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-sm">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
                          <span className="material-symbols-outlined text-emerald-600 text-sm">person</span>
                        </div>
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm">Edad</h3>
                      </div>
                      <div className="space-y-2">
                        {[
                          { label: '≥ 80 años', pts: '+1 pt', val: 1 },
                          { label: '< 80 años', pts: '0 pts', val: 0 }
                        ].map((opt) => (
                          <label 
                            key={opt.label}
                            className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${ichData.age === opt.val ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                          >
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{opt.label}</span>
                            <div className="flex items-center gap-3">
                              <span className={`text-[10px] font-bold ${ichData.age === opt.val ? 'text-blue-600' : 'text-slate-400'}`}>{opt.pts}</span>
                              <input 
                                className="w-5 h-5 text-blue-600 border-slate-300 focus:ring-blue-600 rounded-full" 
                                name="age" 
                                type="radio"
                                checked={ichData.age === opt.val}
                                onChange={() => setIchData({...ichData, age: opt.val})}
                              />
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Binary Options */}
                  <div className="grid grid-cols-1 gap-4">
                    {/* Location */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-sm">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-3 mb-1">
                          <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">Origen Infratentorial</span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3">Tronco encefálico o cerebelo</p>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setIchData({...ichData, infratentorial: 0})}
                            className={`flex-1 py-3 rounded-xl border text-xs font-bold transition-all ${ichData.infratentorial === 0 ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20' : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-100 dark:border-slate-800'}`}
                          >
                            No
                          </button>
                          <button 
                            onClick={() => setIchData({...ichData, infratentorial: 1})}
                            className={`flex-1 py-3 rounded-xl border text-xs font-bold transition-all ${ichData.infratentorial === 1 ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20' : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-100 dark:border-slate-800'}`}
                          >
                            Sí (+1)
                          </button>
                        </div>
                      </div>
                    </div>
                    {/* IVH */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-sm">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-3 mb-1">
                          <div className="w-2 h-2 rounded-full bg-red-600"></div>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">Hemorragia Intraventricular</span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3">Presencia de sangre en ventrículos</p>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setIchData({...ichData, ivh: 0})}
                            className={`flex-1 py-3 rounded-xl border text-xs font-bold transition-all ${ichData.ivh === 0 ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20' : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-100 dark:border-slate-800'}`}
                          >
                            No
                          </button>
                          <button 
                            onClick={() => setIchData({...ichData, ivh: 1})}
                            className={`flex-1 py-3 rounded-xl border text-xs font-bold transition-all ${ichData.ivh === 1 ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20' : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-100 dark:border-slate-800'}`}
                          >
                            Sí (+1)
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Score Card */}
                <div className="bg-blue-600 rounded-3xl p-8 text-white shadow-2xl shadow-blue-600/30 relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>
                  <div className="absolute -left-10 bottom-0 w-48 h-24 bg-sky-400/20 rotate-45 blur-2xl"></div>
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Puntuación Total</span>
                    <div className="text-7xl font-black tracking-tighter mb-4">{ichResults.score}</div>
                    <div className="px-6 py-2 bg-white/20 rounded-full backdrop-blur-md text-xs font-bold border border-white/30 uppercase tracking-widest">
                      {ichResults.risk}
                    </div>
                  </div>
                </div>

                {/* Mortality Scale Card */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest">Mortalidad Estimada (30 días)</h4>
                  </div>
                  <div className="p-5 space-y-3">
                    {[
                      { pts: '0', val: '0%' },
                      { pts: '1', val: '13%' },
                      { pts: '2', val: '26%' },
                      { pts: '3', val: '72%' },
                      { pts: '4', val: '97%' },
                      { pts: '5-6', val: '100%' }
                    ].map((item) => {
                      const isActive = (item.pts === '5-6' && ichResults.score >= 5) || (parseInt(item.pts) === ichResults.score);
                      return (
                        <div 
                          key={item.pts}
                          className={`flex items-center justify-between p-3 rounded-xl transition-all ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 opacity-50'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${isActive ? 'bg-white text-blue-600' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>{item.pts}</div>
                            <span className="text-xs font-bold uppercase tracking-widest">Puntos</span>
                          </div>
                          <span className="text-lg font-black">{item.val}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Clinical Action Card */}
                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl p-5 border border-amber-100 dark:border-amber-800">
                  <div className="flex items-start gap-4">
                    <span className="material-symbols-outlined text-amber-500">warning</span>
                    <div>
                      <h5 className="text-xs font-bold text-amber-900 dark:text-amber-400 mb-1 uppercase tracking-widest">Recomendación Clínica</h5>
                      <p className="text-[11px] text-amber-700 dark:text-amber-500 leading-relaxed font-medium">
                        {ichResults.score >= 3 
                          ? 'Puntaje elevado. Considere consulta inmediata con Neurocirugía y manejo en Unidad de Cuidados Críticos. Monitorizar presión intracraneal y control estricto de PA.'
                          : 'Manejo inicial según protocolos de ACV hemorrágico. Monitorización estrecha de signos neurológicos y control de TA.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    onClick={resetIch}
                    className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 text-xs uppercase tracking-widest"
                  >
                    <span className="material-symbols-outlined text-lg">restart_alt</span>
                    Reiniciar Calculadora
                  </button>
                </div>
              </main>
            </div>
          );

        case 'fisher_scale':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Clinical Context Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <div className="p-6 flex flex-col gap-6 items-start">
                    <div className="flex-1">
                      <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-600/10 text-blue-600 text-[10px] font-bold uppercase tracking-wider mb-4">
                        Neurología & Neurocirugía
                      </div>
                      <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Hemorragia Subaracnoidea (HSA)</h2>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                        La escala de Fisher permite predecir el riesgo de vasoespasmo cerebral tras una HSA espontánea basándose en la cantidad y distribución de la sangre detectada mediante Tomografía Computarizada (TC).
                      </p>
                    </div>
                    <div className="w-full aspect-square bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center border border-slate-100 dark:border-slate-700 relative overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-transparent"></div>
                      <span className="material-symbols-outlined text-blue-600 text-5xl">neurology</span>
                      <div className="absolute bottom-2 right-2 text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Diagnostic Tool</div>
                    </div>
                  </div>
                </section>

                {/* Bento Grid for Fisher Grades */}
                <div className="grid grid-cols-1 gap-4">
                  {[
                    { 
                      grade: '1', 
                      title: 'Grado I', 
                      desc: 'Sin sangre detectable en la TC.', 
                      risk: 'Riesgo Bajo', 
                      riskColor: 'bg-emerald-500', 
                      prob: '21%', 
                      probText: 'Poco probable', 
                      probColor: 'text-emerald-600' 
                    },
                    { 
                      grade: '2', 
                      title: 'Grado II', 
                      desc: 'Depósito difuso o capas finas de sangre vertical (cisura interhemisférica, cisterna insular) < 1 mm de espesor.', 
                      risk: 'Riesgo Moderado', 
                      riskColor: 'bg-emerald-500', 
                      prob: '25%', 
                      probText: 'Moderado', 
                      probColor: 'text-emerald-600' 
                    },
                    { 
                      grade: '3', 
                      title: 'Grado III', 
                      desc: 'Coágulos localizados y/o capas verticales de sangre > 1 mm de espesor.', 
                      risk: 'Riesgo Alto', 
                      riskColor: 'bg-red-500', 
                      prob: '37%', 
                      probText: 'Muy Probable', 
                      probColor: 'text-red-600' 
                    },
                    { 
                      grade: '4', 
                      title: 'Grado IV', 
                      desc: 'Hemorragia intracerebral (HIC) o intraventricular (HIV) con o sin sangre subaracnoidea difusa.', 
                      risk: 'Complicado', 
                      riskColor: 'bg-purple-500', 
                      prob: '31%', 
                      probText: 'Riesgo Variable', 
                      probColor: 'text-purple-600' 
                    }
                  ].map((item) => (
                    <div key={item.grade} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-600/50 transition-all duration-300 flex flex-col gap-4 shadow-sm">
                      <div className="flex justify-between items-start">
                        <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                          <span className="text-xl font-black">{item.grade}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${item.riskColor}`}></span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.risk}</span>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{item.title}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                      </div>
                      <div className="mt-auto pt-4 border-t border-slate-50 dark:border-slate-800">
                        <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                          <span className="text-slate-400">Vasoespasmo</span>
                          <span className={item.probColor}>{item.probText} ({item.prob})</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Risk Comparison Section */}
                <section className="bg-slate-900 rounded-3xl p-8 text-white shadow-2xl shadow-slate-900/20 overflow-hidden relative">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
                  <div className="relative z-10">
                    <h3 className="text-sm font-bold mb-6 flex items-center gap-2 uppercase tracking-widest text-slate-400">
                      <span className="material-symbols-outlined text-blue-500 text-lg">analytics</span>
                      Probabilidad de Vasoespasmo
                    </h3>
                    <div className="space-y-6">
                      {[
                        { label: 'Grado I', val: 21, color: 'bg-emerald-500/50' },
                        { label: 'Grado II', val: 25, color: 'bg-emerald-500' },
                        { label: 'Grado III', val: 37, color: 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]' },
                        { label: 'Grado IV', val: 31, color: 'bg-purple-500' }
                      ].map((bar) => (
                        <div key={bar.label} className="space-y-2">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            <span>{bar.label}</span>
                            <span>{bar.val}%</span>
                          </div>
                          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${bar.val}%` }}
                              transition={{ duration: 1, delay: 0.2 }}
                              className={`h-full ${bar.color}`}
                            ></motion.div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-8 pt-6 border-t border-slate-800 flex items-start gap-4">
                      <span className="material-symbols-outlined text-blue-500">info</span>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                        Nota: El grado III presenta el riesgo máximo de vasoespasmo sintomático debido a la mayor densidad de coágulos en las cisternas basales.
                      </p>
                    </div>
                  </div>
                </section>

                {/* Quick Reference List */}
                <section className="space-y-4">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Criterios de Aplicación</h4>
                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 space-y-3 border border-slate-100 dark:border-slate-800">
                    {[
                      'TC realizada dentro de las primeras 24-48 horas.',
                      'Evaluar espesor en planos perpendiculares (axial/coronal).',
                      'No confundir con calcificaciones de plexos coroideos.'
                    ].map((text, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50">
                        <span className="material-symbols-outlined text-blue-600 text-sm">check_circle</span>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">{text}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </main>
            </div>
          );

        case 'hunt_hess_scale':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-md mx-auto w-full px-4 py-6 space-y-6">
                {/* Clinical Context Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <div className="p-6 flex flex-col gap-6 items-start">
                    <div className="flex-1">
                      <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-600/10 text-blue-600 text-[10px] font-bold uppercase tracking-wider mb-4">
                        Neurología & Neurocirugía
                      </div>
                      <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Hemorragia Subaracnoidea</h2>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                        Predicción de mortalidad basada en la severidad clínica inicial.
                      </p>
                    </div>
                    <div className="w-full aspect-square bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center border border-slate-100 dark:border-slate-700 relative overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-transparent"></div>
                      <span className="material-symbols-outlined text-blue-600 text-5xl">neurology</span>
                      <div className="absolute bottom-2 right-2 text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Clinical Tool</div>
                    </div>
                  </div>
                </section>

                {/* Hunt and Hess Grades */}
                <div className="grid grid-cols-1 gap-4">
                  {[
                    { 
                      grade: 'I', 
                      title: 'Asintomático', 
                      desc: 'Asintomático o dolor de cabeza leve y ligera rigidez de nuca.', 
                      survival: '95%', 
                      color: 'border-emerald-500', 
                      badgeColor: 'text-emerald-600 bg-emerald-50' 
                    },
                    { 
                      grade: 'II', 
                      title: 'Cefalea moderada a severa', 
                      desc: 'Rigidez de nuca persistente, sin déficit neurológico (excepto parálisis de nervios craneales).', 
                      survival: '90%', 
                      color: 'border-emerald-400', 
                      badgeColor: 'text-emerald-500 bg-emerald-50' 
                    },
                    { 
                      grade: 'III', 
                      title: 'Somnolencia / Confusión', 
                      desc: 'Déficit neurológico focal leve. El paciente está confuso o somnoliento pero responde.', 
                      survival: '50%', 
                      color: 'border-amber-400', 
                      badgeColor: 'text-amber-600 bg-amber-50' 
                    },
                    { 
                      grade: 'IV', 
                      title: 'Estupor', 
                      desc: 'Hemiparesia moderada a severa, posible rigidez de descerebración temprana y trastornos vegetativos.', 
                      survival: '30%', 
                      color: 'border-orange-500', 
                      badgeColor: 'text-orange-600 bg-orange-50' 
                    },
                    { 
                      grade: 'V', 
                      title: 'Coma profundo', 
                      desc: 'Rigidez de descerebración, apariencia moribunda.', 
                      survival: '10%', 
                      color: 'border-red-500', 
                      badgeColor: 'text-red-600 bg-red-50' 
                    }
                  ].map((item) => (
                    <div key={item.grade} className={`bg-white dark:bg-slate-900 p-5 rounded-xl border-l-4 ${item.color} shadow-sm hover:border-blue-600 transition-all duration-200`}>
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-[11px] font-bold uppercase tracking-wider ${item.badgeColor} px-2 py-1 rounded`}>Grado {item.grade}</span>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block uppercase tracking-tighter">Supervivencia</span>
                          <span className="font-bold text-slate-900 dark:text-white">{item.survival}</span>
                        </div>
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-white mb-1">{item.title}</h3>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>

                {/* Note Section */}
                <div className="bg-blue-50/50 dark:bg-blue-900/10 rounded-xl p-4 border border-blue-100/50 dark:border-blue-900/20">
                  <div className="flex gap-3">
                    <span className="material-symbols-outlined text-blue-600 text-[20px]">info</span>
                    <div className="text-xs text-slate-600 dark:text-slate-400 leading-normal">
                      <span className="font-bold text-blue-600 block mb-1">Nota de aplicación:</span>
                      Añadir un grado (1 punto) en presencia de enfermedad sistémica grave (HTA, DM, arteriosclerosis grave, EPOC) o vasoespasmo grave en la arteriografía.
                    </div>
                  </div>
                </div>
              </main>
            </div>
          );

        case 'dysnatremia_management':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 space-y-8">
                {/* Header Section */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-blue-600">water_drop</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Manejo de Disnatsemias</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    Fórmula de Adrogué-Madias para calcular el impacto del fluido de infusión en el sodio sérico.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Patient Info */}
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">Información del Paciente</label>
                    
                    <div className="space-y-4">
                      <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">Sexo Biológico</span>
                        <div className="flex gap-2">
                          {['male', 'female'].map((g) => (
                            <button
                              key={g}
                              onClick={() => setDysnatremiaData(prev => ({ ...prev, gender: g as any }))}
                              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                                dysnatremiaData.gender === g 
                                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-700'
                              }`}
                            >
                              {g === 'male' ? 'Masculino' : 'Femenino'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">Peso (kg)</label>
                          <input
                            type="number"
                            value={dysnatremiaData.weight}
                            onChange={(e) => setDysnatremiaData(prev => ({ ...prev, weight: Number(e.target.value) }))}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-600 text-sm p-3"
                            placeholder="70"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">Edad</label>
                          <div className="flex gap-1">
                            {['<65', '>65'].map((age) => (
                              <button
                                key={age}
                                onClick={() => setDysnatremiaData(prev => ({ ...prev, ageGroup: age as any }))}
                                className={`flex-1 py-2.5 rounded-xl text-[10px] font-bold transition-all ${
                                  dysnatremiaData.ageGroup === age 
                                    ? 'bg-blue-600 text-white' 
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-700'
                                }`}
                              >
                                {age}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sodium Values */}
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">Valores de Sodio</label>
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">Na+ Actual (mEq/L)</label>
                        <input
                          type="number"
                          value={dysnatremiaData.currentNa}
                          onChange={(e) => setDysnatremiaData(prev => ({ ...prev, currentNa: Number(e.target.value) }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-600 text-sm p-3"
                          placeholder="125"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">Na+ Deseado (mEq/L)</label>
                        <input
                          type="number"
                          value={dysnatremiaData.targetNa}
                          onChange={(e) => setDysnatremiaData(prev => ({ ...prev, targetNa: Number(e.target.value) }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-600 text-sm p-3"
                          placeholder="135"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Infusion Selection */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">Solución de Infusión</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      { name: 'NaCl 3%', val: 513 },
                      { name: 'NaCl 0.9%', val: 154 },
                      { name: 'NaCl 0.45%', val: 77 },
                      { name: 'Ringer Lactato', val: 130 },
                      { name: 'Glucosa 5%', val: 0 },
                      { name: 'Agua Libre', val: 0 },
                    ].map((sol) => (
                      <button
                        key={sol.name}
                        onClick={() => setDysnatremiaData(prev => ({ ...prev, infusionNa: sol.val }))}
                        className={`flex flex-col items-start p-3 rounded-xl border-2 transition-all ${
                          dysnatremiaData.infusionNa === sol.val 
                            ? 'border-blue-600 bg-blue-600/5' 
                            : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50'
                        }`}
                      >
                        <span className={`text-[10px] font-bold mb-1 ${dysnatremiaData.infusionNa === sol.val ? 'text-blue-600' : 'text-slate-400'}`}>{sol.name}</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{sol.val} mEq/L</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Result Card */}
                <div className="bg-blue-600 p-8 rounded-3xl shadow-2xl shadow-blue-600/20 overflow-hidden relative group">
                  <div className="absolute inset-0 opacity-10 pointer-events-none bg-gradient-to-br from-white to-transparent"></div>
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h3 className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-1">Resultado del Cálculo</h3>
                        <p className="text-white text-lg font-bold">Cambio Na+ por 1L</p>
                      </div>
                      <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                        <span className="material-symbols-outlined text-white">analytics</span>
                      </div>
                    </div>
                    
                    <div className="flex items-baseline gap-2 mb-8">
                      <span className="text-white text-6xl font-black tracking-tighter">
                        {dysnatremiaResult.changePerLiter.toFixed(2)}
                      </span>
                      <span className="text-white/70 text-sm font-bold">mEq/L</span>
                    </div>

                    <div className="grid grid-cols-2 gap-6 pt-6 border-t border-white/10">
                      <div>
                        <span className="text-white/60 text-[10px] font-bold uppercase tracking-widest block mb-1">ACT Estimada</span>
                        <span className="text-white font-bold text-lg">{dysnatremiaResult.tbw.toFixed(1)} Litros</span>
                      </div>
                      <div>
                        <span className="text-white/60 text-[10px] font-bold uppercase tracking-widest block mb-1">
                          {dysnatremiaData.currentNa > dysnatremiaData.targetNa ? 'Déficit de Agua' : 'Exceso de Agua'}
                        </span>
                        <span className="text-white font-bold text-lg">{Math.abs(dysnatremiaResult.waterDeficit).toFixed(1)} Litros</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Warning */}
                <div className="flex gap-4 p-5 rounded-2xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20">
                  <span className="material-symbols-outlined text-amber-500">warning</span>
                  <div>
                    <p className="text-xs font-bold text-amber-900 dark:text-amber-400 mb-1 uppercase tracking-widest">Precaución Clínica</p>
                    <p className="text-[11px] text-amber-700 dark:text-amber-500 leading-relaxed font-medium">
                      Evitar correcciones mayores a 8-10 mEq/L en 24h para prevenir el Síndrome de Desmielinización Osmótica.
                    </p>
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    onClick={resetDysnatremia}
                    className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 text-xs uppercase tracking-widest"
                  >
                    <span className="material-symbols-outlined text-lg">restart_alt</span>
                    Reiniciar Calculadora
                  </button>
                </div>
              </main>
            </div>
          );

        case 'bicarbonate_deficit':
          return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
              <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 space-y-8">
                {/* Page Header */}
                <section className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Metabolismo / Electrolitos</span>
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Déficit de Bicarbonato</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    Cálculo del déficit total de HCO3 en pacientes con acidosis metabólica.
                  </p>
                </section>

                <div className="grid grid-cols-1 gap-4">
                  {/* Weight Card */}
                  <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">Peso del Paciente</label>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                        <span className="material-symbols-outlined">weight</span>
                      </div>
                      <div className="flex-1 relative">
                        <input 
                          type="number"
                          value={bicarbonateDeficitData.weight}
                          onChange={(e) => setBicarbonateDeficitData(prev => ({ ...prev, weight: e.target.value }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl h-14 px-6 font-bold text-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 shadow-inner" 
                          placeholder="0.0" 
                        />
                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">kg</span>
                      </div>
                    </div>
                  </div>

                  {/* Bicarbonate Inputs Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">HCO3 Actual</label>
                      <div className="relative">
                        <input 
                          type="number"
                          value={bicarbonateDeficitData.currentHCO3}
                          onChange={(e) => setBicarbonateDeficitData(prev => ({ ...prev, currentHCO3: e.target.value }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl h-14 px-6 font-bold text-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 shadow-inner" 
                          placeholder="--" 
                        />
                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">mEq/L</span>
                      </div>
                    </div>
                    <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">HCO3 Deseado</label>
                      <div className="relative">
                        <input 
                          type="number"
                          value={bicarbonateDeficitData.targetHCO3}
                          onChange={(e) => setBicarbonateDeficitData(prev => ({ ...prev, targetHCO3: e.target.value }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl h-14 px-6 font-bold text-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 shadow-inner" 
                          placeholder="24" 
                        />
                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">mEq/L</span>
                      </div>
                    </div>
                  </div>

                  {/* Results Section */}
                  <div className="mt-4 p-8 rounded-[2.5rem] bg-blue-600 text-white shadow-2xl shadow-blue-600/20 relative overflow-hidden group">
                    <div className="absolute -right-8 -top-8 w-48 h-48 bg-white/10 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700"></div>
                    <div className="relative z-10">
                      <div className="flex justify-between items-start mb-8">
                        <div>
                          <h3 className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-2">Déficit Total</h3>
                          <div className="flex items-baseline gap-2">
                            <span className="text-6xl font-black tracking-tighter">
                              {bicarbonateDeficitResult ? bicarbonateDeficitResult.totalDeficit.toFixed(1) : '0.0'}
                            </span>
                            <span className="text-xl font-bold opacity-70">mEq</span>
                          </div>
                        </div>
                        <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                          <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>calculate</span>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
                          <span className="block text-[10px] font-bold uppercase tracking-widest opacity-60 mb-2">Dosis Inicial Recomendada (50%)</span>
                          <span className="text-2xl font-black">
                            {bicarbonateDeficitResult ? bicarbonateDeficitResult.initialDose.toFixed(1) : '0.0'} mEq
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest opacity-50">
                          <span className="material-symbols-outlined text-sm">info</span>
                          <p>Fórmula: 0.5 × Peso × (HCO3 Deseado - Actual)</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clinical Guidance Card */}
                  <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-5 shadow-sm">
                    <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                      <span className="material-symbols-outlined">medical_services</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-1">Consideración Clínica</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                        Se recomienda reponer solo la mitad del déficit calculado inicialmente para evitar alcalosis de rebote y complicaciones osmóticas. Monitorizar pH y niveles de potasio.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button 
                      onClick={resetBicarbonateDeficit}
                      className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 text-xs uppercase tracking-widest"
                    >
                      <span className="material-symbols-outlined text-lg">restart_alt</span>
                      Reiniciar Calculadora
                    </button>
                  </div>
                </div>
              </main>
            </div>
          );

        case 'cha2ds2_vasc':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
            {/* Header */}
            <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-4">
              <button 
                onClick={() => setView('cardiology')}
                className="flex items-center justify-center size-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="text-slate-600 dark:text-slate-400 size-5" />
              </button>
              <h1 className="text-lg font-bold tracking-tight">Escala CHA₂DS₂-VASc</h1>
            </header>

            <main className="flex-1 max-w-2xl mx-auto w-full p-4 space-y-6">
              {/* Info Card */}
              <div className="bg-blue-600/5 border border-blue-600/10 rounded-xl p-4">
                <p className="text-sm text-blue-600 font-medium">Riesgo de Ictus en Fibrilación Auricular</p>
                <p className="text-xs text-slate-500 mt-1">Utilice esta escala para estimar el riesgo tromboembólico en pacientes con FA no valvular.</p>
              </div>

              {/* Risk Factors Section */}
              <section className="space-y-1">
                <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider px-1 mb-3">Factores de Riesgo</h2>
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {[
                    { id: 'chf', label: 'Insuficiencia cardíaca congestiva (+1)' },
                    { id: 'htn', label: 'Hipertensión (+1)' },
                    { id: 'age75', label: 'Edad ≥ 75 años (+2)' },
                    { id: 'dm', label: 'Diabetes mellitus (+1)' },
                    { id: 'stroke', label: 'Ictus / AIT / Tromboembolismo (+2)' },
                    { id: 'vascular', label: 'Enfermedad vascular (+1)' },
                    { id: 'age65', label: 'Edad 65-74 años (+1)' },
                    { id: 'female', label: 'Sexo femenino (+1)' }
                  ].map((factor, index, array) => (
                    <label 
                      key={factor.id}
                      className={`flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${index !== array.length - 1 ? 'border-b border-slate-100 dark:border-slate-800' : ''}`}
                    >
                      <span className="text-base text-slate-700 dark:text-slate-200">{factor.label}</span>
                      <input 
                        type="checkbox"
                        checked={(cha2ds2Criteria as any)[factor.id]}
                        onChange={(e) => setCha2ds2Criteria(prev => ({ ...prev, [factor.id]: e.target.checked }))}
                        className="h-6 w-6 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </section>

              {/* Dynamic Results Section */}
              <section className="space-y-4">
                <div className="bg-blue-600 text-white rounded-xl p-6 shadow-lg shadow-blue-600/20">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-blue-100 opacity-80 text-sm font-medium">Resultado Dinámico</p>
                      <h3 className="text-3xl font-bold mt-1">{cha2ds2Score} Puntos</h3>
                    </div>
                    <div className="bg-white/20 p-2 rounded-lg">
                      <span className="material-symbols-outlined text-2xl">calculate</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm">Riesgo de ictus anual estimado: <span className="font-bold">{cha2ds2Risk}</span></p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                  <h3 className="text-base font-bold mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600">clinical_notes</span>
                    Interpretación de Resultados
                  </h3>
                  <div className="space-y-4">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border-l-4 border-blue-600">
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1 tracking-tight">Recomendación Terapéutica</p>
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {cha2ds2Interpretation}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 p-2 rounded">
                      <span className="material-symbols-outlined text-sm">info</span>
                      <span>Basado en las Guías ESC de Fibrilación Auricular.</span>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={resetCha2ds2}
                  className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined">restart_alt</span>
                  Reiniciar Escala
                </button>
              </section>
            </main>
          </div>
        );
      case 'nihss_score':
        return (
          <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark pb-24">
            <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setView('calculators')}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                  <ArrowLeft className="size-6" />
                </button>
                <h1 className="text-lg font-bold tracking-tight">Escala NIHSS (Ictus)</h1>
              </div>
              <button 
                onClick={resetNihss}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-primary"
              >
                <span className="material-symbols-outlined align-middle">restart_alt</span>
              </button>
            </header>

            <main className="flex-1 overflow-y-auto pb-40">
              <div className="p-4 bg-white dark:bg-slate-900 mb-2">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Progreso de la Evaluación</span>
                  <span className="text-sm font-bold text-primary">
                    {Object.values(nihssCriteria).filter(v => v !== -1).length} / 15 Items
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-primary h-full transition-all duration-300" 
                    style={{ width: `${(Object.values(nihssCriteria).filter(v => v !== -1).length / 15) * 100}%` }}
                  ></div>
                </div>
              </div>

              <div className="px-4 py-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">Evaluación Clínica Neurológica</h2>
                <div className="space-y-3">
                  {[
                    { id: 'loc', title: '1a. Nivel de Conciencia', desc: 'Evaluar la capacidad de respuesta general del paciente.', options: [
                      { label: '0 - Alerta', val: 0 },
                      { label: '1 - Somnoliento (despierta con estímulos mínimos)', val: 1 },
                      { label: '2 - Estuporoso (requiere estímulos repetidos o dolorosos)', val: 2 },
                      { label: '3 - Coma (solo respuestas reflejas o ninguna)', val: 3 }
                    ]},
                    { id: 'locQuestions', title: '1b. Preguntas LOC', desc: '¿Qué mes es? ¿Qué edad tiene?', options: [
                      { label: '0 - Responde ambas correctamente', val: 0 },
                      { label: '1 - Responde una correctamente', val: 1 },
                      { label: '2 - No responde ninguna correctamente', val: 2 }
                    ]},
                    { id: 'locCommands', title: '1c. Órdenes LOC', desc: 'Abrir/cerrar ojos, apretar/soltar mano.', options: [
                      { label: '0 - Realiza ambas correctamente', val: 0 },
                      { label: '1 - Realiza una correctamente', val: 1 },
                      { label: '2 - No realiza ninguna correctamente', val: 2 }
                    ]},
                    { id: 'gaze', title: '2. Mirada Conjugada', desc: 'Evaluar movimientos oculares horizontales.', options: [
                      { label: '0 - Normal', val: 0 },
                      { label: '1 - Parálisis parcial de la mirada', val: 1 },
                      { label: '2 - Desviación forzada', val: 2 }
                    ]},
                    { id: 'visual', title: '3. Campos Visuales', desc: 'Evaluar por confrontación.', options: [
                      { label: '0 - Sin pérdida visual', val: 0 },
                      { label: '1 - Hemianopsia parcial', val: 1 },
                      { label: '2 - Hemianopsia completa', val: 2 },
                      { label: '3 - Ceguera bilateral', val: 3 }
                    ]},
                    { id: 'facial', title: '4. Parálisis Facial', desc: 'Mostrar dientes, levantar cejas, cerrar ojos.', options: [
                      { label: '0 - Normal', val: 0 },
                      { label: '1 - Parálisis mínima (borramiento surco)', val: 1 },
                      { label: '2 - Parálisis parcial (inferior)', val: 2 },
                      { label: '3 - Parálisis completa (unilateral o bilateral)', val: 3 }
                    ]},
                    { id: 'motorArmL', title: '5a. Motor Brazo Izquierdo', desc: 'Extender brazo (90° sentado, 45° supino) por 10s.', options: [
                      { label: '0 - Sin claudicación', val: 0 },
                      { label: '1 - Claudicación (no toca cama)', val: 1 },
                      { label: '2 - Algún esfuerzo contra gravedad', val: 2 },
                      { label: '3 - Sin esfuerzo contra gravedad', val: 3 },
                      { label: '4 - Sin movimiento', val: 4 }
                    ]},
                    { id: 'motorArmR', title: '5b. Motor Brazo Derecho', desc: 'Extender brazo (90° sentado, 45° supino) por 10s.', options: [
                      { label: '0 - Sin claudicación', val: 0 },
                      { label: '1 - Claudicación (no toca cama)', val: 1 },
                      { label: '2 - Algún esfuerzo contra gravedad', val: 2 },
                      { label: '3 - Sin esfuerzo contra gravedad', val: 3 },
                      { label: '4 - Sin movimiento', val: 4 }
                    ]},
                    { id: 'motorLegL', title: '6a. Motor Pierna Izquierda', desc: 'Elevar pierna (30° supino) por 5s.', options: [
                      { label: '0 - Sin claudicación', val: 0 },
                      { label: '1 - Claudicación (no toca cama)', val: 1 },
                      { label: '2 - Algún esfuerzo contra gravedad', val: 2 },
                      { label: '3 - Sin esfuerzo contra gravedad', val: 3 },
                      { label: '4 - Sin movimiento', val: 4 }
                    ]},
                    { id: 'motorLegR', title: '6b. Motor Pierna Derecha', desc: 'Elevar pierna (30° supino) por 5s.', options: [
                      { label: '0 - Sin claudicación', val: 0 },
                      { label: '1 - Claudicación (no toca cama)', val: 1 },
                      { label: '2 - Algún esfuerzo contra gravedad', val: 2 },
                      { label: '3 - Sin esfuerzo contra gravedad', val: 3 },
                      { label: '4 - Sin movimiento', val: 4 }
                    ]},
                    { id: 'ataxia', title: '7. Ataxia de Extremidades', desc: 'Prueba dedo-nariz y talón-rodilla.', options: [
                      { label: '0 - Ausente', val: 0 },
                      { label: '1 - Presente en una extremidad', val: 1 },
                      { label: '2 - Presente en dos extremidades', val: 2 }
                    ]},
                    { id: 'sensory', title: '8. Sensibilidad', desc: 'Respuesta al pinchazo.', options: [
                      { label: '0 - Normal', val: 0 },
                      { label: '1 - Pérdida leve a moderada', val: 1 },
                      { label: '2 - Pérdida grave a total', val: 2 }
                    ]},
                    { id: 'language', title: '9. Lenguaje', desc: 'Describir escena, nombrar objetos.', options: [
                      { label: '0 - Normal', val: 0 },
                      { label: '1 - Afasia leve a moderada', val: 1 },
                      { label: '2 - Afasia grave', val: 2 },
                      { label: '3 - Mutismo, afasia global', val: 3 }
                    ]},
                    { id: 'dysarthria', title: '10. Disartria', desc: 'Articulación de palabras.', options: [
                      { label: '0 - Normal', val: 0 },
                      { label: '1 - Leve a moderada', val: 1 },
                      { label: '2 - Grave, ininteligible', val: 2 }
                    ]},
                    { id: 'extinction', title: '11. Extinción e Inatención', desc: 'Negligencia visual, táctil, auditiva.', options: [
                      { label: '0 - Normal', val: 0 },
                      { label: '1 - Inatención parcial', val: 1 },
                      { label: '2 - Inatención grave o total', val: 2 }
                    ]}
                  ].map((section) => (
                    <details 
                      key={section.id} 
                      className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
                    >
                      <summary className="flex items-center justify-between p-4 cursor-pointer list-none">
                        <div className="flex flex-col">
                          <span className="font-medium">{section.title}</span>
                          <span className="text-[10px] text-primary font-bold">
                            Seleccionado: {section.options.find(o => o.val === (nihssCriteria as any)[section.id])?.val}
                          </span>
                        </div>
                        <span className="material-symbols-outlined group-open:rotate-180 transition-transform">expand_more</span>
                      </summary>
                      <div className="p-4 pt-0 space-y-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{section.desc}</p>
                        {section.options.map((opt) => (
                          <label 
                            key={opt.label}
                            className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                              (nihssCriteria as any)[section.id] === opt.val 
                                ? 'border-primary bg-primary/5' 
                                : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-primary/50'
                            }`}
                          >
                            <input 
                              type="radio"
                              name={section.id}
                              checked={(nihssCriteria as any)[section.id] === opt.val}
                              onChange={() => setNihssCriteria(prev => ({ ...prev, [section.id]: opt.val }))}
                              className="w-4 h-4 text-primary focus:ring-primary border-slate-300"
                            />
                            <span className="text-sm">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </details>
                  ))}
                </div>

                <section className="mt-8 p-6 bg-primary/5 dark:bg-primary/10 rounded-2xl border border-primary/10">
                  <div className="flex items-center gap-2 text-primary mb-3">
                    <span className="material-symbols-outlined">clinical_notes</span>
                    <h3 className="font-bold">Utilidad de la Escala</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    La escala NIHSS es la herramienta estándar para la evaluación cuantitativa de los déficits neurológicos asociados al ictus isquémico agudo. Es fundamental para determinar la idoneidad del tratamiento fibrinolítico y predecir el pronóstico funcional a largo plazo.
                  </p>
                  <div className="mt-4 flex gap-4">
                    <div className="flex-1 bg-white dark:bg-slate-900 p-3 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-bold text-slate-500 uppercase">Tiempo Ideal</p>
                      <p className="text-sm font-medium">Fase Aguda (&lt; 4.5h)</p>
                    </div>
                    <div className="flex-1 bg-white dark:bg-slate-900 p-3 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-bold text-slate-500 uppercase">Validez</p>
                      <p className="text-sm font-medium">Alta Reproducibilidad</p>
                    </div>
                  </div>
                </section>
              </div>
            </main>

            <div className="fixed bottom-[72px] left-0 right-0 p-4 z-40 max-w-md mx-auto">
              <div className="bg-primary text-white rounded-2xl shadow-xl p-4 flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Puntuación NIHSS Total</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black">{nihssScore}</span>
                    <span className="text-sm font-medium opacity-90">/ 42 pts</span>
                  </div>
                </div>
                <div className="h-10 w-px bg-white/20"></div>
                <div className="flex-1">
                  <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Severidad</span>
                  <p className="text-sm font-bold leading-tight">{nihssInterpretation.label}</p>
                </div>
                <button 
                  onClick={() => setView('calculators')}
                  className="bg-white text-primary px-4 py-2 rounded-lg font-bold text-sm shadow-lg whitespace-nowrap"
                >
                  Finalizar
                </button>
              </div>
            </div>
          </div>
        );
      case 'pediatric_glasgow':
        return (
          <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark pb-24">
            <header className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
              <button 
                onClick={() => setView('calculators')}
                className="text-primary hover:bg-primary/10 p-2 rounded-full transition-colors"
              >
                <ArrowLeft className="size-6" />
              </button>
              <h1 className="text-xl font-bold tracking-tight">Escala de Glasgow Pediátrica</h1>
            </header>

            <main className="flex-1 overflow-y-auto pb-24">
              <section className="p-4">
                <div className="bg-primary/10 dark:bg-primary/20 rounded-xl p-6 flex flex-col items-center text-center border border-primary/20">
                  <span className="text-primary text-sm font-semibold uppercase tracking-wider mb-1">Puntaje Total</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-black text-primary">{pediatricGlasgowScore}</span>
                    <span className="text-xl font-bold text-primary/60">/15</span>
                  </div>
                  <div className={`mt-4 px-4 py-1.5 ${pediatricGlasgowInterpretation.color} text-white rounded-full text-sm font-bold shadow-lg shadow-primary/25`}>
                    {pediatricGlasgowInterpretation.label}
                  </div>
                </div>
              </section>

              <section className="px-4 py-2">
                <div className="flex items-center gap-2 mb-4 text-slate-700 dark:text-slate-300">
                  <span className="material-symbols-outlined text-primary">visibility</span>
                  <h2 className="text-lg font-bold">Respuesta Ocular (E)</h2>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Espontánea', points: 4 },
                    { label: 'Al estímulo verbal', points: 3 },
                    { label: 'Al dolor', points: 2 },
                    { label: 'Sin respuesta', points: 1 },
                  ].map((opt) => (
                    <label 
                      key={opt.label}
                      className={`flex items-center justify-between p-4 rounded-xl border ${pediatricGlasgowCriteria.ocular === opt.points ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800'} cursor-pointer hover:border-primary transition-colors`}
                    >
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.points} {opt.points === 1 ? 'punto' : 'puntos'}</span>
                      </div>
                      <input 
                        type="radio"
                        name="ocular"
                        checked={pediatricGlasgowCriteria.ocular === opt.points}
                        onChange={() => setPediatricGlasgowCriteria(prev => ({ ...prev, ocular: opt.points }))}
                        className="h-5 w-5 text-primary border-slate-300 focus:ring-primary rounded-full"
                      />
                    </label>
                  ))}
                </div>
              </section>

              <section className="px-4 py-6">
                <div className="flex items-center gap-2 mb-4 text-slate-700 dark:text-slate-300">
                  <span className="material-symbols-outlined text-primary">record_voice_over</span>
                  <h2 className="text-lg font-bold">Respuesta Verbal (V) <span className="text-xs font-normal opacity-70">(&lt; 2 años)</span></h2>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Arrulla, balbucea', points: 5 },
                    { label: 'Llanto consolable, interacción inapropiada', points: 4 },
                    { label: 'Llanto persistente ante el dolor', points: 3 },
                    { label: 'Quejido ante el dolor', points: 2 },
                    { label: 'Sin respuesta', points: 1 },
                  ].map((opt) => (
                    <label 
                      key={opt.label}
                      className={`flex items-center justify-between p-4 rounded-xl border ${pediatricGlasgowCriteria.verbal === opt.points ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800'} cursor-pointer hover:border-primary transition-colors`}
                    >
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.points} {opt.points === 1 ? 'punto' : 'puntos'}</span>
                      </div>
                      <input 
                        type="radio"
                        name="verbal"
                        checked={pediatricGlasgowCriteria.verbal === opt.points}
                        onChange={() => setPediatricGlasgowCriteria(prev => ({ ...prev, verbal: opt.points }))}
                        className="h-5 w-5 text-primary border-slate-300 focus:ring-primary rounded-full"
                      />
                    </label>
                  ))}
                </div>
              </section>

              <section className="px-4 py-6">
                <div className="flex items-center gap-2 mb-4 text-slate-700 dark:text-slate-300">
                  <span className="material-symbols-outlined text-primary">accessibility_new</span>
                  <h2 className="text-lg font-bold">Respuesta Motora (M)</h2>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Movimientos espontáneos', points: 6 },
                    { label: 'Retirada al tocar', points: 5 },
                    { label: 'Retirada al dolor', points: 4 },
                    { label: 'Flexión anormal (decorticación)', points: 3 },
                    { label: 'Extensión anormal (descerebración)', points: 2 },
                    { label: 'Sin respuesta', points: 1 },
                  ].map((opt) => (
                    <label 
                      key={opt.label}
                      className={`flex items-center justify-between p-4 rounded-xl border ${pediatricGlasgowCriteria.motor === opt.points ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800'} cursor-pointer hover:border-primary transition-colors`}
                    >
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.points} {opt.points === 1 ? 'punto' : 'puntos'}</span>
                      </div>
                      <input 
                        type="radio"
                        name="motor"
                        checked={pediatricGlasgowCriteria.motor === opt.points}
                        onChange={() => setPediatricGlasgowCriteria(prev => ({ ...prev, motor: opt.points }))}
                        className="h-5 w-5 text-primary border-slate-300 focus:ring-primary rounded-full"
                      />
                    </label>
                  ))}
                </div>
              </section>

              <footer className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800">
                <div className="flex gap-3">
                  <InfoIcon className="text-primary shrink-0 size-5" />
                  <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    <strong className="text-slate-900 dark:text-slate-100 block mb-1 uppercase tracking-wider">Información Clínica</strong>
                    Es fundamental utilizar la versión adaptada para lactantes y niños menores de 2 años. La evaluación de la respuesta verbal y motora debe considerar el nivel de desarrollo neurológico normal para la edad del paciente. Un puntaje ≤ 8 suele indicar la necesidad de asegurar la vía aérea.
                  </div>
                </div>
                <button 
                  onClick={resetPediatricGlasgow}
                  className="w-full mt-6 py-3 text-slate-500 font-bold text-xs uppercase tracking-widest border border-dashed border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Reiniciar Escala
                </button>
              </footer>
            </main>
          </div>
        );

      case 'glasgow_scale':
        return (
          <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark pb-24">
            <header className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
              <button 
                onClick={() => setView('calculators')}
                className="text-primary hover:bg-primary/10 p-2 rounded-full transition-colors"
              >
                <ArrowLeft className="size-6" />
              </button>
              <h1 className="text-xl font-bold tracking-tight">Escala de Glasgow (Adultos)</h1>
              <button 
                onClick={resetGlasgow}
                className="ml-auto text-primary hover:bg-primary/10 p-2 rounded-full transition-colors"
                title="Reiniciar"
              >
                <span className="material-symbols-outlined">refresh</span>
              </button>
            </header>

            <main className="flex-1 overflow-y-auto pb-24">
              <section className="p-4">
                <div className={`${glasgowInterpretation.color} rounded-xl p-6 flex flex-col items-center text-center border border-white/10 shadow-lg`}>
                  <span className="text-white/80 text-sm font-semibold uppercase tracking-wider mb-1">Puntaje Total</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-black text-white">{glasgowScore}</span>
                    <span className="text-xl font-bold text-white/60">/15</span>
                  </div>
                  <div className="mt-4 px-4 py-1.5 bg-white/20 backdrop-blur-md text-white rounded-full text-sm font-bold border border-white/20">
                    {glasgowInterpretation.label}
                  </div>
                </div>
              </section>

              <section className="px-4 py-2">
                <div className="flex items-center gap-2 mb-4 text-slate-700 dark:text-slate-300">
                  <span className="material-symbols-outlined text-primary">visibility</span>
                  <h2 className="text-lg font-bold">Respuesta Ocular (E)</h2>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Espontánea', points: 4 },
                    { label: 'Al estímulo verbal', points: 3 },
                    { label: 'Al dolor', points: 2 },
                    { label: 'Sin respuesta', points: 1 },
                  ].map((opt) => (
                    <label 
                      key={opt.label}
                      className={`flex items-center justify-between p-4 rounded-xl border ${glasgowCriteria.ocular === opt.points ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800'} cursor-pointer hover:border-primary transition-colors`}
                    >
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.points} {opt.points === 1 ? 'punto' : 'puntos'}</span>
                      </div>
                      <input 
                        type="radio"
                        name="ocular_adult"
                        checked={glasgowCriteria.ocular === opt.points}
                        onChange={() => setGlasgowCriteria(prev => ({ ...prev, ocular: opt.points }))}
                        className="h-5 w-5 text-primary border-slate-300 focus:ring-primary rounded-full"
                      />
                    </label>
                  ))}
                </div>
              </section>

              <section className="px-4 py-6">
                <div className="flex items-center gap-2 mb-4 text-slate-700 dark:text-slate-300">
                  <span className="material-symbols-outlined text-primary">record_voice_over</span>
                  <h2 className="text-lg font-bold">Respuesta Verbal (V)</h2>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Orientado', points: 5 },
                    { label: 'Confuso', points: 4 },
                    { label: 'Palabras inapropiadas', points: 3 },
                    { label: 'Sonidos incomprensibles', points: 2 },
                    { label: 'Sin respuesta', points: 1 },
                  ].map((opt) => (
                    <label 
                      key={opt.label}
                      className={`flex items-center justify-between p-4 rounded-xl border ${glasgowCriteria.verbal === opt.points ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800'} cursor-pointer hover:border-primary transition-colors`}
                    >
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.points} {opt.points === 1 ? 'punto' : 'puntos'}</span>
                      </div>
                      <input 
                        type="radio"
                        name="verbal_adult"
                        checked={glasgowCriteria.verbal === opt.points}
                        onChange={() => setGlasgowCriteria(prev => ({ ...prev, verbal: opt.points }))}
                        className="h-5 w-5 text-primary border-slate-300 focus:ring-primary rounded-full"
                      />
                    </label>
                  ))}
                </div>
              </section>

              <section className="px-4 py-6">
                <div className="flex items-center gap-2 mb-4 text-slate-700 dark:text-slate-300">
                  <span className="material-symbols-outlined text-primary">accessibility_new</span>
                  <h2 className="text-lg font-bold">Respuesta Motora (M)</h2>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Obedece órdenes', points: 6 },
                    { label: 'Localiza el dolor', points: 5 },
                    { label: 'Retirada al dolor', points: 4 },
                    { label: 'Flexión anormal (decorticación)', points: 3 },
                    { label: 'Extensión anormal (descerebración)', points: 2 },
                    { label: 'Sin respuesta', points: 1 },
                  ].map((opt) => (
                    <label 
                      key={opt.label}
                      className={`flex items-center justify-between p-4 rounded-xl border ${glasgowCriteria.motor === opt.points ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800'} cursor-pointer hover:border-primary transition-colors`}
                    >
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.points} {opt.points === 1 ? 'punto' : 'puntos'}</span>
                      </div>
                      <input 
                        type="radio"
                        name="motor_adult"
                        checked={glasgowCriteria.motor === opt.points}
                        onChange={() => setGlasgowCriteria(prev => ({ ...prev, motor: opt.points }))}
                        className="h-5 w-5 text-primary border-slate-300 focus:ring-primary rounded-full"
                      />
                    </label>
                  ))}
                </div>
              </section>

              <footer className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800">
                <div className="flex gap-3">
                  <InfoIcon className="text-primary shrink-0 size-5" />
                  <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    <strong className="text-slate-900 dark:text-slate-100 block mb-1 uppercase tracking-wider">Información Clínica</strong>
                    La Escala de Glasgow es la herramienta más utilizada para valorar el nivel de conciencia. Un puntaje de 15 es normal, mientras que un puntaje de 3 indica coma profundo. Se recomienda la intubación endotraqueal en pacientes con un puntaje ≤ 8.
                  </div>
                </div>
              </footer>
            </main>
          </div>
        );
      case 'pediatric_dosage':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <main className="flex-1 p-4 space-y-6 overflow-y-auto">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">Datos de Prescripción</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Ingrese los parámetros para calcular la dosis precisa.</p>
              </div>

              <div className="space-y-4">
                <div className="group">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 px-1">Peso del Paciente</label>
                  <div className="relative flex items-center">
                    <input 
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-xl px-4 py-4 focus:border-blue-600 focus:ring-0 transition-all text-lg font-bold outline-none" 
                      placeholder="0.0" 
                      type="number"
                      value={pediatricDosageData.weight}
                      onChange={(e) => setPediatricDosageData({...pediatricDosageData, weight: e.target.value})}
                    />
                    <span className="absolute right-4 text-slate-400 font-bold">kg</span>
                  </div>
                </div>

                <div className="group">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 px-1">Dosis Deseada</label>
                  <div className="relative flex items-center">
                    <input 
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-xl px-4 py-4 focus:border-blue-600 focus:ring-0 transition-all text-lg font-bold outline-none" 
                      placeholder="Ej: 15" 
                      type="number"
                      value={pediatricDosageData.desiredDose}
                      onChange={(e) => setPediatricDosageData({...pediatricDosageData, desiredDose: e.target.value})}
                    />
                    <span className="absolute right-4 text-slate-400 font-bold">mg/kg</span>
                  </div>
                </div>

                <div className="group">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 px-1">Concentración del Fármaco</label>
                  <div className="relative flex items-center">
                    <input 
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-xl px-4 py-4 focus:border-blue-600 focus:ring-0 transition-all text-lg font-bold outline-none" 
                      placeholder="Ej: 100" 
                      type="number"
                      value={pediatricDosageData.concentration}
                      onChange={(e) => setPediatricDosageData({...pediatricDosageData, concentration: e.target.value})}
                    />
                    <span className="absolute right-4 text-slate-400 font-bold">mg/ml</span>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 p-4 rounded-xl flex gap-3">
                <span className="material-symbols-outlined text-amber-600 shrink-0">warning</span>
                <div className="text-sm text-amber-800 dark:text-amber-200">
                  <p className="font-bold mb-1">Advertencia de Seguridad</p>
                  <p>Verifique siempre la dosis máxima recomendada en el prospecto antes de administrar. No exceder la dosis de adulto.</p>
                </div>
              </div>

              <div className="bg-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-600/20">
                <div className="flex items-center gap-2 mb-4 opacity-90">
                  <span className="material-symbols-outlined text-lg">analytics</span>
                  <span className="text-sm font-bold uppercase tracking-widest">Resultados del Cálculo</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1 border-r border-white/20">
                    <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-wider">Dosis Total</p>
                    <p className="text-2xl font-black italic">{pediatricDosageResult.totalDose.toFixed(1)} <span className="text-sm not-italic font-bold">mg</span></p>
                  </div>
                  <div className="space-y-1 pl-2">
                    <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-wider">Volumen</p>
                    <p className="text-2xl font-black italic">{pediatricDosageResult.volume.toFixed(2)} <span className="text-sm not-italic font-bold">ml</span></p>
                  </div>
                </div>
              </div>

              <button 
                onClick={resetPediatricDosage}
                className="w-full py-4 text-slate-500 font-bold text-xs uppercase tracking-widest border border-dashed border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Reiniciar Valores
              </button>
            </main>
          </div>
        );
      case 'child_pugh_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <main className="p-4 space-y-6">
              {/* Bilirrubina */}
              <section>
                <h3 className="text-slate-900 dark:text-slate-100 text-xs font-bold uppercase tracking-widest mb-3 px-1">Bilirrubina Total (mg/dL)</h3>
                <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { label: '< 2.0 (1 pt)', val: 1 },
                    { label: '2.0 - 3.0 (2 pts)', val: 2 },
                    { label: '> 3.0 (3 pts)', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setChildPughCriteria(prev => ({ ...prev, bilirubin: opt.val }))}
                      className={`flex-1 h-10 flex items-center justify-center rounded-lg text-[10px] font-bold transition-all ${childPughCriteria.bilirubin === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Albúmina */}
              <section>
                <h3 className="text-slate-900 dark:text-slate-100 text-xs font-bold uppercase tracking-widest mb-3 px-1">Albúmina Sérica (g/dL)</h3>
                <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { label: '> 3.5 (1 pt)', val: 1 },
                    { label: '2.8 - 3.5 (2 pts)', val: 2 },
                    { label: '< 2.8 (3 pts)', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setChildPughCriteria(prev => ({ ...prev, albumin: opt.val }))}
                      className={`flex-1 h-10 flex items-center justify-center rounded-lg text-[10px] font-bold transition-all ${childPughCriteria.albumin === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* INR */}
              <section>
                <h3 className="text-slate-900 dark:text-slate-100 text-xs font-bold uppercase tracking-widest mb-3 px-1">INR</h3>
                <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { label: '< 1.7 (1 pt)', val: 1 },
                    { label: '1.7 - 2.3 (2 pts)', val: 2 },
                    { label: '> 2.3 (3 pts)', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setChildPughCriteria(prev => ({ ...prev, inr: opt.val }))}
                      className={`flex-1 h-10 flex items-center justify-center rounded-lg text-[10px] font-bold transition-all ${childPughCriteria.inr === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Ascitis */}
              <section>
                <h3 className="text-slate-900 dark:text-slate-100 text-xs font-bold uppercase tracking-widest mb-3 px-1">Ascitis</h3>
                <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { label: 'Ausente (1 pt)', val: 1 },
                    { label: 'Leve (2 pts)', val: 2 },
                    { label: 'Moderada (3 pts)', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setChildPughCriteria(prev => ({ ...prev, ascites: opt.val }))}
                      className={`flex-1 h-10 flex items-center justify-center rounded-lg text-[10px] font-bold transition-all ${childPughCriteria.ascites === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Encefalopatía */}
              <section>
                <h3 className="text-slate-900 dark:text-slate-100 text-xs font-bold uppercase tracking-widest mb-3 px-1">Encefalopatía Hepática</h3>
                <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { label: 'Ausente (1 pt)', val: 1 },
                    { label: 'Grado 1-2 (2 pts)', val: 2 },
                    { label: 'Grado 3-4 (3 pts)', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setChildPughCriteria(prev => ({ ...prev, encephalopathy: opt.val }))}
                      className={`flex-1 h-10 flex items-center justify-center rounded-lg text-[10px] font-bold transition-all ${childPughCriteria.encephalopathy === opt.val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Results Card */}
              <div className="bg-blue-600 text-white p-6 rounded-2xl shadow-lg shadow-blue-600/20">
                <div className="flex justify-between items-end mb-4">
                  <div>
                    <p className="text-blue-100/60 text-[10px] font-bold uppercase tracking-widest">Puntaje Total</p>
                    <h2 className="text-5xl font-black">{childPughScore}</h2>
                  </div>
                  <div className="text-right">
                    <p className="text-blue-100/60 text-[10px] font-bold uppercase tracking-widest">Clase de Child-Pugh</p>
                    <h2 className="text-3xl font-black">{childPughInterpretation.class}</h2>
                  </div>
                </div>
                <div className="h-px bg-white/20 w-full mb-4"></div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-wider">Supervivencia (1 año)</p>
                    <p className="text-xl font-bold">{childPughInterpretation.survival1}</p>
                  </div>
                  <div>
                    <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-wider">Supervivencia (2 años)</p>
                    <p className="text-xl font-bold">{childPughInterpretation.survival2}</p>
                  </div>
                </div>
              </div>

              {/* Interpretation Legend */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 border-b border-slate-200 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest">Interpretación</h4>
                </div>
                <div className="p-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="size-3 rounded-full bg-emerald-500 shrink-0"></span>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      <span className="font-bold text-slate-900 dark:text-slate-100">5-6 puntos:</span> Clase A (Buen estado)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="size-3 rounded-full bg-amber-500 shrink-0"></span>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      <span className="font-bold text-slate-900 dark:text-slate-100">7-9 puntos:</span> Clase B (Compromiso moderado)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="size-3 rounded-full bg-rose-500 shrink-0"></span>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      <span className="font-bold text-slate-900 dark:text-slate-100">10-15 puntos:</span> Clase C (Descompensación grave)
                    </p>
                  </div>
                </div>
              </div>

              <button 
                onClick={resetChildPugh}
                className="w-full py-4 text-slate-500 font-bold text-xs uppercase tracking-widest border border-dashed border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Reiniciar Valores
              </button>
            </main>
          </div>
        );
      case 'wood_downes_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <div className="px-4 pt-6 pb-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Escala de Wood-Downes-Ferrés</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Valoración de la gravedad de la bronquiolitis en pediatría.</p>
            </div>

            {/* Live Scoring Panel */}
            <div className="p-4">
              <div className={`rounded-xl p-5 text-white shadow-lg transition-all ${woodDownesInterpretation.color} shadow-${woodDownesInterpretation.color.split('-')[1]}-600/20`}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-white/80 text-sm font-medium opacity-90">Gravedad</p>
                    <p className="text-3xl font-bold mt-1">{woodDownesInterpretation.label}</p>
                  </div>
                  <div className="text-right">
                    <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">Puntaje: {woodDownesScore}</span>
                    <p className="text-xs mt-2 opacity-80">{woodDownesInterpretation.range}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 space-y-8 mt-4">
              {[
                { 
                  id: 'wheezing', 
                  label: 'Sibilancias', 
                  num: 1,
                  options: ['Ausentes', 'Final espiración', 'Inspiración y espiración'] 
                },
                { 
                  id: 'retractions', 
                  label: 'Tiraje', 
                  num: 2,
                  options: ['Ausente', 'Intercostal leve', 'Generalizado (supraesternal/subcostal)'] 
                },
                { 
                  id: 'airEntry', 
                  label: 'Entrada de aire', 
                  num: 3,
                  options: ['Buena, simétrica', 'Regular, disminuida', 'Muy disminuida o ausente'] 
                },
                { 
                  id: 'respiratoryRate', 
                  label: 'Frecuencia Respiratoria', 
                  num: 4,
                  options: ['< 40 rpm', '40 - 60 rpm', '> 60 rpm'] 
                },
                { 
                  id: 'heartRate', 
                  label: 'Frecuencia Cardíaca', 
                  num: 5,
                  options: ['< 120 lpm', '120 - 150 lpm', '> 150 lpm'] 
                },
                { 
                  id: 'cyanosis', 
                  label: 'Cianosis', 
                  num: 6,
                  options: ['Ausente', 'Peribucal al llanto', 'Reposo'] 
                }
              ].map((param) => (
                <div key={param.id} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600/10 text-blue-600 text-xs font-bold">{param.num}</span>
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200">{param.label}</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {param.options.map((opt, idx) => (
                      <button
                        key={opt}
                        onClick={() => setWoodDownesCriteria(prev => ({ ...prev, [param.id]: idx }))}
                        className={`relative flex items-center p-3 rounded-lg border-2 transition-all ${
                          woodDownesCriteria[param.id as keyof typeof woodDownesCriteria] === idx
                            ? 'border-blue-600 bg-blue-600/5 dark:bg-blue-600/10'
                            : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <span className="text-sm font-medium flex-1 text-left">{opt}</span>
                        <span className={`text-xs font-bold ${
                          woodDownesCriteria[param.id as keyof typeof woodDownesCriteria] === idx
                            ? 'text-blue-600'
                            : 'text-slate-400'
                        }`}>{idx} pts</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex gap-3 mt-4 pb-8">
                <button 
                  onClick={resetWoodDownes}
                  className="flex-1 py-4 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reiniciar
                </button>
                <button 
                  className="flex-[2] bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/30 active:scale-[0.98] transition-transform"
                >
                  Guardar Evaluación
                </button>
              </div>
            </div>
          </div>
        );
      case 'meld_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <main className="p-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 mb-6">
                <div className="space-y-6">
                  {/* Bilirubin */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Bilirrubina Total (mg/dL)</label>
                    <input 
                      type="number" 
                      value={meldData.bilirubin}
                      onChange={(e) => setMeldData({...meldData, bilirubin: e.target.value})}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-4 focus:ring-2 focus:ring-blue-600 outline-none text-lg font-bold"
                      placeholder="0.0"
                      step="0.1"
                    />
                  </div>

                  {/* INR */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">INR</label>
                    <input 
                      type="number" 
                      value={meldData.inr}
                      onChange={(e) => setMeldData({...meldData, inr: e.target.value})}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-4 focus:ring-2 focus:ring-blue-600 outline-none text-lg font-bold"
                      placeholder="0.0"
                      step="0.1"
                    />
                  </div>

                  {/* Creatinine */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Creatinina (mg/dL)</label>
                    <input 
                      type="number" 
                      value={meldData.creatinine}
                      onChange={(e) => setMeldData({...meldData, creatinine: e.target.value})}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-4 focus:ring-2 focus:ring-blue-600 outline-none text-lg font-bold"
                      placeholder="0.0"
                      step="0.1"
                    />
                  </div>

                  {/* Sodium */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Sodio (mEq/L) - Opcional para MELD-Na</label>
                    <input 
                      type="number" 
                      value={meldData.sodium}
                      onChange={(e) => setMeldData({...meldData, sodium: e.target.value})}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-4 px-4 focus:ring-2 focus:ring-blue-600 outline-none text-lg font-bold"
                      placeholder="140"
                    />
                  </div>

                  {/* Dialysis */}
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">¿Diálisis en la última semana?</p>
                      <p className="text-[10px] text-slate-500">Al menos 2 sesiones de diálisis</p>
                    </div>
                    <button 
                      onClick={() => setMeldData({...meldData, dialysis: !meldData.dialysis})}
                      className={`w-12 h-6 rounded-full transition-colors relative ${meldData.dialysis ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${meldData.dialysis ? 'left-7' : 'left-1'}`}></div>
                    </button>
                  </div>

                  <button 
                    onClick={resetMeld}
                    className="w-full py-4 text-slate-500 font-bold text-sm uppercase tracking-widest border border-dashed border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Reiniciar Valores
                  </button>
                </div>
              </div>

              {meldResult && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <div className="bg-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-600/20">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-blue-100 text-xs font-bold uppercase tracking-wider">Puntaje MELD</p>
                        <h3 className="text-5xl font-black">{meldResult.meld}</h3>
                      </div>
                      {meldResult.meldNa !== null && (
                        <div className="text-right">
                          <p className="text-blue-100 text-xs font-bold uppercase tracking-wider">MELD-Na</p>
                          <h3 className="text-3xl font-black">{meldResult.meldNa}</h3>
                        </div>
                      )}
                    </div>
                    <div className="pt-4 border-t border-white/20">
                      <p className="text-sm font-medium text-blue-50">
                        Mortalidad estimada a 3 meses: {
                          meldResult.meld <= 9 ? '1.9%' :
                          meldResult.meld <= 19 ? '6.0%' :
                          meldResult.meld <= 29 ? '19.6%' :
                          meldResult.meld <= 39 ? '52.6%' :
                          '71.3%'
                        }
                      </p>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                    <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-blue-600">info</span>
                      Interpretación
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">40 o más</span>
                        <span className="font-bold text-rose-600">71.3% mortalidad</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">30–39</span>
                        <span className="font-bold text-orange-600">52.6% mortalidad</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">20–29</span>
                        <span className="font-bold text-amber-600">19.6% mortalidad</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">10–19</span>
                        <span className="font-bold text-blue-600">6.0% mortalidad</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">&lt; 9</span>
                        <span className="font-bold text-emerald-600">1.9% mortalidad</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </main>
          </div>
        );
      case 'holliday_segar':
        return (
          <div className="flex-1 flex flex-col bg-[#fdfbf7] dark:bg-slate-950 font-sans relative overflow-hidden">
            {/* Background elements for a pediatric feel */}
            <div className="fixed top-[-50px] left-[-50px] w-64 h-64 bg-indigo-100/40 dark:bg-indigo-900/10 rounded-full blur-3xl -z-10 animate-pulse"></div>
            <div className="fixed bottom-[-50px] right-[-50px] w-80 h-80 bg-pink-100/40 dark:bg-pink-900/10 rounded-full blur-3xl -z-10 animate-pulse" style={{ animationDelay: '1s' }}></div>

            <main className="w-full px-6 py-6 pb-24 z-10">
              {/* Header Section */}
              <div className="text-center mb-10">
                <div className="inline-flex items-center justify-center p-5 bg-white dark:bg-slate-900 rounded-[2rem] mb-6 shadow-xl shadow-indigo-100/50 dark:shadow-none border border-indigo-50 dark:border-slate-800">
                  <Baby className="text-indigo-500 w-10 h-10" />
                </div>
                <h3 className="text-slate-800 dark:text-white text-3xl font-extrabold leading-tight mb-2">Holliday-Segar</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed px-4 italic">
                  "Regla de mantenimiento de líquidos (100/50/20)"
                </p>
              </div>

              {/* Input Section */}
              <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-2xl shadow-indigo-100/30 dark:shadow-none mb-10 border border-white dark:border-slate-800 relative group transition-all hover:shadow-indigo-200/40">
                <div className="absolute -top-4 -right-4 bg-indigo-500 text-white p-3 rounded-2xl shadow-lg rotate-12 group-hover:rotate-0 transition-transform">
                  <Scale className="w-6 h-6" />
                </div>
                
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col w-full">
                    <label className="text-slate-600 dark:text-slate-400 text-xs font-bold uppercase tracking-widest pb-3 ml-1">
                      Peso del paciente (kg)
                    </label>
                    <div className="relative flex items-center group/input">
                      <input 
                        type="number"
                        value={hollidayWeight}
                        onChange={(e) => setHollidayWeight(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="0.0"
                        step="0.1"
                        className="w-full rounded-2xl text-slate-800 dark:text-white focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/20 border-2 border-indigo-50 dark:border-slate-800 bg-white dark:bg-slate-800 h-20 px-8 text-3xl font-bold transition-all placeholder:text-slate-200 outline-none"
                      />
                      <div className="absolute right-6 flex items-center gap-4">
                        {hollidayWeight !== '' && (
                          <button 
                            onClick={resetHolliday}
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors text-slate-400"
                            title="Limpiar"
                          >
                            <X className="w-6 h-6" />
                          </button>
                        )}
                        <span className="text-slate-300 font-bold text-xl">kg</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {hollidayResults && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2 rounded-[2rem] p-6 bg-white dark:bg-slate-900 border border-indigo-50 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                      <div className="absolute right-[-10px] top-[-10px] w-20 h-20 bg-soft-blue/30 rounded-full blur-xl group-hover:scale-150 transition-transform"></div>
                      <p className="text-indigo-600 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-widest">Total 24 Horas</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-slate-800 dark:text-white text-3xl font-bold leading-none">
                          {Math.round(hollidayResults.daily)}
                        </span>
                        <span className="text-slate-400 text-xs font-bold">ml/día</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 rounded-[2rem] p-6 bg-white dark:bg-slate-900 border border-pink-50 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                      <div className="absolute right-[-10px] top-[-10px] w-20 h-20 bg-soft-pink/30 rounded-full blur-xl group-hover:scale-150 transition-transform"></div>
                      <p className="text-pink-500 dark:text-pink-400 text-[10px] font-bold uppercase tracking-widest">Goteo Horario</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-slate-800 dark:text-white text-3xl font-bold leading-none">
                          {Math.round(hollidayResults.hourly)}
                        </span>
                        <span className="text-slate-400 text-xs font-bold">ml/h</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2.5rem] p-8 border border-indigo-50/50 dark:border-slate-800 shadow-lg">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl flex items-center justify-center">
                          <span className="material-symbols-outlined text-indigo-600 text-xl">analytics</span>
                        </div>
                        <h4 className="text-slate-800 dark:text-white font-bold text-lg">Desglose del Cálculo</h4>
                      </div>
                      <button 
                        onClick={() => {
                          const text = `Holliday-Segar\nPeso: ${hollidayWeight}kg\nTotal: ${Math.round(hollidayResults.daily)}ml/24h\nGoteo: ${Math.round(hollidayResults.hourly)}ml/h`;
                          navigator.clipboard.writeText(text);
                        }}
                        className="p-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-colors text-indigo-600"
                        title="Copiar resultados"
                      >
                        <span className="material-symbols-outlined text-xl">content_copy</span>
                      </button>
                    </div>
                    
                    <div className="space-y-6">
                      <div className="flex items-center gap-4 p-4 rounded-2xl bg-indigo-50/30 dark:bg-indigo-900/10 border border-indigo-50/50 dark:border-slate-800">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500 text-white flex items-center justify-center shrink-0 font-bold">1</div>
                        <div className="flex-1">
                          <p className="text-slate-800 dark:text-white font-bold text-sm">Primeros 10 kg</p>
                          <p className="text-slate-400 text-[10px]">100 ml × {Math.min(Number(hollidayWeight), 10)} kg</p>
                        </div>
                        <div className="text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                          +{Math.round(hollidayResults.step1)} ml
                        </div>
                      </div>

                      <div className="flex items-center gap-4 p-4 rounded-2xl bg-indigo-50/30 dark:bg-indigo-900/10 border border-indigo-50/50 dark:border-slate-800">
                        <div className="w-10 h-10 rounded-xl bg-indigo-400 text-white flex items-center justify-center shrink-0 font-bold">2</div>
                        <div className="flex-1">
                          <p className="text-slate-800 dark:text-white font-bold text-sm">Siguientes 10 kg</p>
                          <p className="text-slate-400 text-[10px]">50 ml × {Math.max(0, Math.min(Number(hollidayWeight) - 10, 10))} kg</p>
                        </div>
                        <div className="text-indigo-500 dark:text-indigo-300 font-bold text-sm">
                          +{Math.round(hollidayResults.step2)} ml
                        </div>
                      </div>

                      <div className="flex items-center gap-4 p-4 rounded-2xl bg-indigo-50/30 dark:bg-indigo-900/10 border border-indigo-50/50 dark:border-slate-800">
                        <div className="w-10 h-10 rounded-xl bg-indigo-300 text-white flex items-center justify-center shrink-0 font-bold">3</div>
                        <div className="flex-1">
                          <p className="text-slate-800 dark:text-white font-bold text-sm">Cada kg extra (&gt;20)</p>
                          <p className="text-slate-400 text-[10px]">20 ml × {Math.max(0, Number(hollidayWeight) - 20)} kg</p>
                        </div>
                        <div className="text-indigo-400 dark:text-indigo-200 font-bold text-sm">
                          +{Math.round(hollidayResults.step3)} ml
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-dashed border-indigo-100 dark:border-slate-800 flex justify-between items-center px-2">
                      <span className="text-slate-500 font-bold text-sm uppercase tracking-widest">Total Final</span>
                      <span className="text-primary-pedia font-bold text-4xl">
                        {Math.round(hollidayResults.daily)} <span className="text-lg font-medium">ml</span>
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-8 p-6 rounded-[2rem] bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/10 dark:to-orange-900/10 border border-amber-100 dark:border-amber-900/20 flex gap-4 items-start">
                <div className="bg-white dark:bg-slate-800 p-2 rounded-xl shadow-sm shrink-0">
                  <span className="material-symbols-outlined text-amber-500">info</span>
                </div>
                <div>
                  <h5 className="text-amber-900 dark:text-amber-200 font-bold text-xs mb-1 uppercase tracking-wider">Nota Importante</h5>
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-200/80 font-medium leading-relaxed">
                    Esta calculadora es una herramienta de apoyo educativo. El manejo clínico debe ser individualizado según el estado hemodinámico y patología del paciente.
                  </p>
                </div>
              </div>
            </main>
          </div>
        );
      case 'psofa_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
            <main className="flex-1 max-w-lg mx-auto w-full pb-24">
              <div className="p-4 pt-6">
                <h2 className="text-2xl font-bold tracking-tight mb-1 text-slate-900 dark:text-white">Sepsis Pediátrica</h2>
                <p className="text-slate-600 dark:text-slate-400 text-sm">Evaluación de la disfunción orgánica secuencial en pacientes pediátricos.</p>
              </div>

              <section className="px-4 space-y-8">
                {/* Respiratory */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-600">
                    <span className="material-symbols-outlined">air</span>
                    <h3 className="font-bold uppercase tracking-wider text-xs">1. Respiratorio</h3>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'PaO2/FiO2 > 400 o SpO2/FiO2 > 292', val: 0 },
                      { label: 'PaO2/FiO2 300-399 o SpO2/FiO2 221-291', val: 1 },
                      { label: 'PaO2/FiO2 200-299 o SpO2/FiO2 148-220', val: 2 },
                      { label: 'PaO2/FiO2 100-199 o SpO2/FiO2 67-147', val: 3 },
                      { label: 'PaO2/FiO2 < 100 o SpO2/FiO2 < 67', val: 4 }
                    ].map((opt) => (
                      <label 
                        key={opt.val}
                        className={`flex items-center p-3 rounded-xl border-2 transition-all cursor-pointer ${
                          psofaCriteria.respiratory === opt.val 
                            ? 'border-blue-600 bg-blue-600/5' 
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <input 
                          type="radio" 
                          name="respiratory"
                          className="hidden"
                          checked={psofaCriteria.respiratory === opt.val}
                          onChange={() => setPsofaCriteria({ ...psofaCriteria, respiratory: opt.val })}
                        />
                        <div className={`size-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                          psofaCriteria.respiratory === opt.val ? 'border-blue-600' : 'border-slate-300'
                        }`}>
                          {psofaCriteria.respiratory === opt.val && <div className="size-2 rounded-full bg-blue-600" />}
                        </div>
                        <span className="text-sm font-medium flex-1">{opt.label}</span>
                        <span className={`font-bold ${psofaCriteria.respiratory === opt.val ? 'text-blue-600' : 'text-slate-400'}`}>{opt.val}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Coagulation */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-600">
                    <span className="material-symbols-outlined">bloodtype</span>
                    <h3 className="font-bold uppercase tracking-wider text-xs">2. Coagulación</h3>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'Plaquetas ≥ 150 (x10³/mm³)', val: 0 },
                      { label: 'Plaquetas 100-149 (x10³/mm³)', val: 1 },
                      { label: 'Plaquetas 50-99 (x10³/mm³)', val: 2 },
                      { label: 'Plaquetas 20-49 (x10³/mm³)', val: 3 },
                      { label: 'Plaquetas < 20 (x10³/mm³)', val: 4 }
                    ].map((opt) => (
                      <label 
                        key={opt.val}
                        className={`flex items-center p-3 rounded-xl border-2 transition-all cursor-pointer ${
                          psofaCriteria.coagulation === opt.val 
                            ? 'border-blue-600 bg-blue-600/5' 
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <input 
                          type="radio" 
                          name="coagulation"
                          className="hidden"
                          checked={psofaCriteria.coagulation === opt.val}
                          onChange={() => setPsofaCriteria({ ...psofaCriteria, coagulation: opt.val })}
                        />
                        <div className={`size-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                          psofaCriteria.coagulation === opt.val ? 'border-blue-600' : 'border-slate-300'
                        }`}>
                          {psofaCriteria.coagulation === opt.val && <div className="size-2 rounded-full bg-blue-600" />}
                        </div>
                        <span className="text-sm font-medium flex-1">{opt.label}</span>
                        <span className={`font-bold ${psofaCriteria.coagulation === opt.val ? 'text-blue-600' : 'text-slate-400'}`}>{opt.val}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Hepatic */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-600">
                    <span className="material-symbols-outlined">medical_services</span>
                    <h3 className="font-bold uppercase tracking-wider text-xs">3. Hepático</h3>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'Bilirrubina < 1.2 mg/dL', val: 0 },
                      { label: 'Bilirrubina 1.2 - 1.9 mg/dL', val: 1 },
                      { label: 'Bilirrubina 2.0 - 5.9 mg/dL', val: 2 },
                      { label: 'Bilirrubina 6.0 - 11.9 mg/dL', val: 3 },
                      { label: 'Bilirrubina ≥ 12.0 mg/dL', val: 4 }
                    ].map((opt) => (
                      <label 
                        key={opt.val}
                        className={`flex items-center p-3 rounded-xl border-2 transition-all cursor-pointer ${
                          psofaCriteria.hepatic === opt.val 
                            ? 'border-blue-600 bg-blue-600/5' 
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <input 
                          type="radio" 
                          name="hepatic"
                          className="hidden"
                          checked={psofaCriteria.hepatic === opt.val}
                          onChange={() => setPsofaCriteria({ ...psofaCriteria, hepatic: opt.val })}
                        />
                        <div className={`size-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                          psofaCriteria.hepatic === opt.val ? 'border-blue-600' : 'border-slate-300'
                        }`}>
                          {psofaCriteria.hepatic === opt.val && <div className="size-2 rounded-full bg-blue-600" />}
                        </div>
                        <span className="text-sm font-medium flex-1">{opt.label}</span>
                        <span className={`font-bold ${psofaCriteria.hepatic === opt.val ? 'text-blue-600' : 'text-slate-400'}`}>{opt.val}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Cardiovascular */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-600">
                    <span className="material-symbols-outlined">favorite</span>
                    <h3 className="font-bold uppercase tracking-wider text-xs">4. Cardiovascular</h3>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <p className="text-[10px] text-slate-500 mb-2 uppercase font-bold tracking-widest">Uso de Vasopresores / PAM</p>
                    <select 
                      className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm focus:ring-blue-600 focus:border-blue-600"
                      value={psofaCriteria.cardiovascular}
                      onChange={(e) => setPsofaCriteria({ ...psofaCriteria, cardiovascular: parseInt(e.target.value) })}
                    >
                      <option value="0">Sin vasopresores, PAM normal para la edad</option>
                      <option value="1">PAM &lt; percentil 5 para la edad</option>
                      <option value="2">Dopamina ≤ 5 µg/kg/min o Dobutamina (cualquier dosis)</option>
                      <option value="3">Dopamina &gt; 5 o Epinefrina ≤ 0.1 o Norepinefrina ≤ 0.1</option>
                      <option value="4">Dopamina &gt; 15 o Epinefrina &gt; 0.1 o Norepinefrina &gt; 0.1</option>
                    </select>
                  </div>
                </div>

                {/* Neurologic */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-600">
                    <span className="material-symbols-outlined">psychology</span>
                    <h3 className="font-bold uppercase tracking-wider text-xs">5. Neurológico</h3>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'Escala de Glasgow (GCS) 15', val: 0 },
                      { label: 'Escala de Glasgow (GCS) 13-14', val: 1 },
                      { label: 'Escala de Glasgow (GCS) 10-12', val: 2 },
                      { label: 'Escala de Glasgow (GCS) 6-9', val: 3 },
                      { label: 'Escala de Glasgow (GCS) < 6', val: 4 }
                    ].map((opt) => (
                      <label 
                        key={opt.val}
                        className={`flex items-center p-3 rounded-xl border-2 transition-all cursor-pointer ${
                          psofaCriteria.neurologic === opt.val 
                            ? 'border-blue-600 bg-blue-600/5' 
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <input 
                          type="radio" 
                          name="neurologic"
                          className="hidden"
                          checked={psofaCriteria.neurologic === opt.val}
                          onChange={() => setPsofaCriteria({ ...psofaCriteria, neurologic: opt.val })}
                        />
                        <div className={`size-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                          psofaCriteria.neurologic === opt.val ? 'border-blue-600' : 'border-slate-300'
                        }`}>
                          {psofaCriteria.neurologic === opt.val && <div className="size-2 rounded-full bg-blue-600" />}
                        </div>
                        <span className="text-sm font-medium flex-1">{opt.label}</span>
                        <span className={`font-bold ${psofaCriteria.neurologic === opt.val ? 'text-blue-600' : 'text-slate-400'}`}>{opt.val}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Renal */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-600">
                    <span className="material-symbols-outlined">opacity</span>
                    <h3 className="font-bold uppercase tracking-wider text-xs">6. Renal</h3>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <p className="text-[10px] text-slate-500 mb-2 uppercase font-bold tracking-widest">Creatinina Sérica (según edad)</p>
                    <select 
                      className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm focus:ring-blue-600 focus:border-blue-600"
                      value={psofaCriteria.renal}
                      onChange={(e) => setPsofaCriteria({ ...psofaCriteria, renal: parseInt(e.target.value) })}
                    >
                      <optgroup label="&lt; 1 mes">
                        <option value="0">Cr &lt; 0.8 mg/dL (0)</option>
                        <option value="1">Cr 0.8-1.1 mg/dL (1)</option>
                        <option value="2">Cr 1.2-1.5 mg/dL (2)</option>
                        <option value="3">Cr 1.6-1.9 mg/dL (3)</option>
                        <option value="4">Cr ≥ 2.0 mg/dL (4)</option>
                      </optgroup>
                      <optgroup label="1 - 12 meses">
                        <option value="0">Cr &lt; 0.3 mg/dL (0)</option>
                        <option value="1">Cr 0.3-0.4 mg/dL (1)</option>
                        <option value="2">Cr 0.5-0.8 mg/dL (2)</option>
                        <option value="3">Cr 0.9-1.1 mg/dL (3)</option>
                        <option value="4">Cr ≥ 1.2 mg/dL (4)</option>
                      </optgroup>
                      <optgroup label="1 - 2 años">
                        <option value="0">Cr &lt; 0.4 mg/dL (0)</option>
                        <option value="1">Cr 0.4-0.5 mg/dL (1)</option>
                        <option value="2">Cr 0.6-1.0 mg/dL (2)</option>
                        <option value="3">Cr 1.1-1.4 mg/dL (3)</option>
                        <option value="4">Cr ≥ 1.5 mg/dL (4)</option>
                      </optgroup>
                      <optgroup label="2 - 5 años">
                        <option value="0">Cr &lt; 0.5 mg/dL (0)</option>
                        <option value="1">Cr 0.5-0.7 mg/dL (1)</option>
                        <option value="2">Cr 0.8-1.3 mg/dL (2)</option>
                        <option value="3">Cr 1.4-1.8 mg/dL (3)</option>
                        <option value="4">Cr ≥ 1.9 mg/dL (4)</option>
                      </optgroup>
                      <optgroup label="5 - 12 años">
                        <option value="0">Cr &lt; 0.8 mg/dL (0)</option>
                        <option value="1">Cr 0.8-1.0 mg/dL (1)</option>
                        <option value="2">Cr 1.1-1.7 mg/dL (2)</option>
                        <option value="3">Cr 1.8-2.4 mg/dL (3)</option>
                        <option value="4">Cr ≥ 2.5 mg/dL (4)</option>
                      </optgroup>
                      <optgroup label="12 - 18 años">
                        <option value="0">Cr &lt; 1.0 mg/dL (0)</option>
                        <option value="1">Cr 1.0-1.2 mg/dL (1)</option>
                        <option value="2">Cr 1.3-2.2 mg/dL (2)</option>
                        <option value="3">Cr 2.3-3.4 mg/dL (3)</option>
                        <option value="4">Cr ≥ 3.5 mg/dL (4)</option>
                      </optgroup>
                    </select>
                  </div>
                </div>

                {/* Results Card */}
                <div className="bg-blue-600 text-white p-6 rounded-2xl shadow-lg space-y-4">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-blue-100 text-[10px] opacity-80 uppercase font-bold tracking-widest">Puntaje Total</p>
                      <h4 className="text-5xl font-black">{psofaScore.toString().padStart(2, '0')} <span className="text-xl font-normal opacity-70">/ 24</span></h4>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border border-white/20 ${psofaInterpretation.color}`}>
                        {psofaInterpretation.label}
                      </span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-white/20">
                    <p className="text-xs leading-relaxed italic opacity-90">
                      <span className="font-bold">Interpretación:</span> Un aumento de 2 o más puntos en el pSOFA basal sugiere disfunción orgánica aguda y mayor riesgo de mortalidad intrahospitalaria.
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={resetPsofa}
                    className="flex items-center justify-center gap-2 py-4 px-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl font-bold hover:opacity-90 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-[20px]">refresh</span>
                    Reiniciar
                  </button>
                  <button className="flex items-center justify-center gap-2 py-4 px-4 bg-blue-600 text-white rounded-xl font-bold hover:opacity-90 transition-opacity shadow-md">
                    <span className="material-symbols-outlined text-[20px]">share</span>
                    Compartir
                  </button>
                </div>
              </section>
            </main>
          </div>
        );
      case 'free_water_deficit':
        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">water_drop</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Déficit de Agua Libre</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Cálculo del volumen de agua necesario para corregir la hipernatremia.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-600 rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden">
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Déficit Estimado</span>
                    <div className="text-6xl font-black tracking-tighter mb-2">
                      {fwdResult > 0 ? fwdResult.toFixed(2) : '--'}
                    </div>
                    <div className="text-xl font-bold opacity-80 mb-6">Litros</div>
                    
                    <div className="mt-6 pt-6 border-t border-white/10 w-full">
                      <p className="text-[10px] text-white/60 uppercase tracking-widest mb-2 text-center">Fórmula Utilizada</p>
                      <p className="text-xs text-center leading-relaxed font-mono">
                        ACT × ((Na actual / Na deseado) - 1)
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Parámetros Clínicos</h3>
                    <button 
                      onClick={resetFwd}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Reiniciar
                    </button>
                  </div>
                  <div className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Sodio Sérico Actual (mEq/L)</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 transition-all" 
                            type="number"
                            value={fwdData.sNa}
                            onChange={(e) => setFwdData({ ...fwdData, sNa: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">mEq/L</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Sodio Deseado (mEq/L)</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 transition-all" 
                            type="number"
                            value={fwdData.targetNa}
                            onChange={(e) => setFwdData({ ...fwdData, targetNa: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">mEq/L</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Peso del Paciente (kg)</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 transition-all" 
                            type="number"
                            value={fwdData.weight}
                            onChange={(e) => setFwdData({ ...fwdData, weight: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">kg</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Factor de Agua Corporal Total</label>
                        <select 
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 transition-all appearance-none"
                          value={fwdData.factor}
                          onChange={(e) => setFwdData({ ...fwdData, factor: e.target.value })}
                        >
                          <option value="0.6">Hombre Adulto (0.6)</option>
                          <option value="0.5">Mujer Adulta (0.5)</option>
                          <option value="0.5">Hombre Anciano (0.5)</option>
                          <option value="0.45">Mujer Anciana (0.45)</option>
                          <option value="0.6">Niño (0.6)</option>
                        </select>
                      </div>
                    </div>

                    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6 space-y-4">
                      <div className="flex items-center gap-3 text-amber-700 dark:text-amber-400">
                        <span className="material-symbols-outlined font-bold">warning</span>
                        <h4 className="font-bold text-sm uppercase tracking-wider">Seguridad en la Corrección</h4>
                      </div>
                      <ul className="space-y-3">
                        <li className="flex gap-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          <div className="size-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></div>
                          <span><strong>Tasa Máxima:</strong> No exceder 10-12 mEq/L en 24 horas para evitar edema cerebral.</span>
                        </li>
                        <li className="flex gap-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          <div className="size-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></div>
                          <span><strong>Monitoreo:</strong> Se recomienda medir electrolitos séricos cada 4-6 horas durante la fase aguda.</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      case 'scarf_score':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950">
            <main className="flex-1 overflow-y-auto pb-24">
              {/* Info Section */}
              <section className="p-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl p-4">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-blue-600 mt-0.5">info</span>
                    <div>
                      <h2 className="font-bold text-slate-900 dark:text-white mb-1">Madurez Neuromuscular</h2>
                      <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                        Esta prueba evalúa la madurez neuromuscular del recién nacido (Test de Ballard) observando la resistencia del codo al ser llevado a través del pecho hacia el hombro opuesto.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Diagram Placeholder */}
              <section className="px-4 mb-6">
                <div className="w-full h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700">
                  <span className="material-symbols-outlined text-4xl text-slate-400 mb-2">baby_changing_station</span>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Diagrama de Maniobra de Scarf</p>
                </div>
              </section>

              {/* Selector Section */}
              <section className="px-4 space-y-3">
                <h3 className="font-bold text-slate-900 dark:text-white px-1">Seleccione el Nivel (Puntuación)</h3>
                {[
                  { score: -1, label: 'El codo pasa la línea axilar opuesta' },
                  { score: 0, label: 'El codo llega a la línea axilar opuesta' },
                  { score: 1, label: 'Codo entre línea axilar opuesta y línea media' },
                  { score: 2, label: 'El codo llega a la línea media' },
                  { score: 3, label: 'Codo entre línea media y línea axilar ipsilateral' },
                  { score: 4, label: 'El codo no alcanza la línea media' }
                ].map((item) => (
                  <label 
                    key={item.score}
                    className={`flex items-center p-4 rounded-2xl border-2 transition-all cursor-pointer group ${
                      scarfScore === item.score 
                        ? 'bg-blue-50 border-blue-600 dark:bg-blue-900/20' 
                        : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-blue-200'
                    }`}
                  >
                    <input 
                      type="radio" 
                      className="sr-only" 
                      name="scarf_score" 
                      checked={scarfScore === item.score}
                      onChange={() => setScarfScore(item.score)}
                    />
                    <div className="flex flex-col flex-1">
                      <span className="font-bold text-blue-600 text-xs uppercase tracking-wider mb-0.5">Puntuación {item.score}</span>
                      <span className="text-slate-700 dark:text-slate-300 text-sm">{item.label}</span>
                    </div>
                    {scarfScore === item.score && (
                      <span className="material-symbols-outlined text-blue-600">check_circle</span>
                    )}
                  </label>
                ))}
              </section>

              {/* Result Panel */}
              <section className="p-4 mt-4">
                <div className="bg-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-600/20">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-blue-100 font-bold uppercase tracking-wider text-[10px]">Resultado Calculado</p>
                    <span className="material-symbols-outlined text-blue-200">analytics</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <h4 className="text-5xl font-black">{scarfScore}</h4>
                    <span className="text-lg font-bold opacity-80">puntos</span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/20">
                    <p className="text-xs leading-relaxed opacity-90">
                      Este valor contribuye a la puntuación total del Test de Ballard para estimar la edad gestacional.
                    </p>
                  </div>
                </div>

                <button 
                  onClick={resetScarf}
                  className="w-full mt-4 py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reiniciar Escala
                </button>
              </section>
            </main>
          </div>
        );
      case 'jones_criteria':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950">
            <main className="flex-1 overflow-y-auto pb-24">
              <div className="px-4 pt-6 pb-2">
                <p className="text-sm font-medium text-blue-600 uppercase tracking-wider">Fiebre Reumática</p>
                <h2 className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">Calculadora de Diagnóstico</h2>
              </div>

              {/* Major Criteria */}
              <section className="px-4 mt-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-blue-50 dark:bg-blue-900/20 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="font-bold text-blue-600 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px]">star</span>
                      Criterios Mayores
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {[
                      { id: 'carditis', label: 'Carditis' },
                      { id: 'polyarthritis', label: 'Poliartritis' },
                      { id: 'chorea', label: 'Corea de Sydenham' },
                      { id: 'erythema', label: 'Eritema marginado' },
                      { id: 'nodules', label: 'Nódulos subcutáneos' }
                    ].map((item) => (
                      <label key={item.id} className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <span className="text-base text-slate-700 dark:text-slate-300">{item.label}</span>
                        <input 
                          type="checkbox" 
                          checked={jonesCriteria.major[item.id as keyof typeof jonesCriteria.major]}
                          onChange={(e) => setJonesCriteria(prev => ({
                            ...prev,
                            major: { ...prev.major, [item.id]: e.target.checked }
                          }))}
                          className="w-6 h-6 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500" 
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </section>

              {/* Minor Criteria */}
              <section className="px-4 mt-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-blue-50 dark:bg-blue-900/20 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="font-bold text-blue-600 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px]">checklist</span>
                      Criterios Menores
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {[
                      { id: 'arthralgia', label: 'Artralgia' },
                      { id: 'fever', label: 'Fiebre ≥ 38.5°C' },
                      { id: 'esr', label: 'VSG elevada' },
                      { id: 'crp', label: 'PCR elevada' },
                      { id: 'pr', label: 'Intervalo PR prolongado' }
                    ].map((item) => (
                      <label key={item.id} className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <span className="text-base text-slate-700 dark:text-slate-300">{item.label}</span>
                        <input 
                          type="checkbox" 
                          checked={jonesCriteria.minor[item.id as keyof typeof jonesCriteria.minor]}
                          onChange={(e) => setJonesCriteria(prev => ({
                            ...prev,
                            minor: { ...prev.minor, [item.id]: e.target.checked }
                          }))}
                          className="w-6 h-6 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500" 
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </section>

              {/* Streptococcal Evidence */}
              <section className="px-4 mt-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-blue-50 dark:bg-blue-900/20 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="font-bold text-blue-600 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px]">biotech</span>
                      Infección Estreptocócica Previa
                    </h3>
                  </div>
                  <div className="p-4 space-y-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Requerido para el diagnóstico inicial (ASLO, cultivo, o prueba rápida de antígenos).</p>
                    <div className="space-y-3">
                      {[
                        { id: 'aslo', label: 'ASLO elevado o títulos en aumento' },
                        { id: 'culture', label: 'Cultivo faríngeo positivo (EGA)' },
                        { id: 'scarlet', label: 'Escarlatina reciente' }
                      ].map((item) => (
                        <label key={item.id} className="flex items-center justify-between cursor-pointer">
                          <span className="text-base text-slate-700 dark:text-slate-300">{item.label}</span>
                          <input 
                            type="checkbox" 
                            checked={jonesCriteria.strep[item.id as keyof typeof jonesCriteria.strep]}
                            onChange={(e) => setJonesCriteria(prev => ({
                              ...prev,
                              strep: { ...prev.strep, [item.id]: e.target.checked }
                            }))}
                            className="w-6 h-6 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500" 
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Results Card */}
              <section className="px-4 mt-8 pb-8">
                <div className={`${jonesResult.color} text-white rounded-2xl p-6 shadow-lg shadow-blue-600/20`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold">Resultado Diagnóstico</h3>
                    <span className="material-symbols-outlined">analytics</span>
                  </div>
                  <div className="space-y-2">
                    <p className="text-blue-100 text-sm">Basado en los criterios seleccionados:</p>
                    <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
                      <h4 className="text-2xl font-bold">{jonesResult.diagnosis}</h4>
                      <p className="text-sm mt-1 opacity-80">{jonesResult.detail}</p>
                    </div>
                  </div>
                  <button 
                    onClick={resetJones}
                    className="w-full mt-6 bg-white text-blue-600 font-bold py-3 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    Reiniciar Calculadora
                  </button>
                </div>
              </section>
            </main>
          </div>
        );
      case 'ballard_test':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950">
            <main className="flex-1 overflow-y-auto pb-24">
              {/* Summary Card */}
              <div className="px-4 pt-6">
                <div className="bg-blue-600 text-white p-6 rounded-2xl shadow-lg shadow-blue-600/20">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs opacity-80 uppercase tracking-wider font-bold">Puntaje Total</p>
                      <p className="text-5xl font-black">{ballardTotal}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs opacity-80 uppercase tracking-wider font-bold">Edad Gestacional</p>
                      <p className="text-3xl font-bold">{ballardWeeks} <span className="text-sm opacity-80">Semanas</span></p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/20 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">schedule</span>
                    <span className="text-xs font-medium">Rango estimado: {Math.floor(ballardWeeks)} - {Math.ceil(ballardWeeks)} semanas</span>
                  </div>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="px-4 mt-6">
                <div className="flex bg-white dark:bg-slate-900 rounded-xl p-1 shadow-sm border border-slate-200 dark:border-slate-800">
                  <button 
                    onClick={() => setBallardTab('neuromuscular')}
                    className={`flex-1 py-3 rounded-lg text-xs font-bold transition-all ${ballardTab === 'neuromuscular' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    Madurez Neuromuscular
                  </button>
                  <button 
                    onClick={() => setBallardTab('physical')}
                    className={`flex-1 py-3 rounded-lg text-xs font-bold transition-all ${ballardTab === 'physical' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    Madurez Física
                  </button>
                </div>
              </div>

              <div className="px-4 mt-6 space-y-6">
                {ballardTab === 'neuromuscular' ? (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <span className="material-symbols-outlined text-blue-600">neurology</span>
                        Madurez Neuromuscular
                      </h2>
                      <span className="text-[10px] font-bold bg-blue-50 dark:bg-blue-900/20 text-blue-600 px-2 py-1 rounded-full uppercase">0 - 5 pts</span>
                    </div>

                    {/* Items */}
                    {[
                      { id: 'posture', label: 'Postura', desc: 'Flexión de extremidades', icon: 'child_care', options: [0, 1, 2, 3, 4, 5] },
                      { id: 'squareWindow', label: 'Ventana Cuadrada', desc: 'Flexión de la muñeca (ángulo)', icon: 'pan_tool', options: [-1, 0, 1, 2, 3, 4] },
                      { id: 'armRecoil', label: 'Rebote de brazos', desc: 'Retorno a la flexión', icon: 'settings_backup_restore', options: [0, 1, 2, 3, 4] },
                      { id: 'poplitealAngle', label: 'Ángulo Poplíteo', desc: 'Flexión de rodilla y extensión', icon: 'accessibility_new', options: [-1, 0, 1, 2, 3, 4, 5] },
                      { id: 'scarfSign', label: 'Signo de la Bufanda', desc: 'Codo respecto a línea media', icon: 'baby_changing_station', options: [-1, 0, 1, 2, 3, 4] },
                      { id: 'heelToEar', label: 'Talón a Oreja', desc: 'Flexión cadera y extensión pierna', icon: 'straighten', options: [-1, 0, 1, 2, 3, 4] }
                    ].map((item) => (
                      <div key={item.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-blue-600">{item.icon}</span>
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-900 dark:text-white">{item.label}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.options.map((opt) => (
                            <button 
                              key={opt}
                              onClick={() => setBallardScores(prev => ({ ...prev, [item.id]: opt }))}
                              className={`flex-1 min-w-[40px] py-3 rounded-xl border-2 font-bold text-sm transition-all ${ballardScores[item.id as keyof typeof ballardScores] === opt ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'border-slate-100 dark:border-slate-800 text-slate-500 hover:border-blue-200'}`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <span className="material-symbols-outlined text-blue-600">body_system</span>
                        Madurez Física
                      </h2>
                    </div>

                    {[
                      { id: 'skin', label: 'Piel', desc: 'Textura, grosor y transparencia', icon: 'texture', options: [-1, 0, 1, 2, 3, 4, 5] },
                      { id: 'lanugo', label: 'Lanugo', desc: 'Vello fetal en la espalda', icon: 'brush', options: [-1, 0, 1, 2, 3, 4] },
                      { id: 'plantarSurface', label: 'Superficie Plantar', desc: 'Pliegues en la planta del pie', icon: 'footprint', options: [-1, 0, 1, 2, 3, 4] },
                      { id: 'breast', label: 'Mama', desc: 'Areola y tejido mamario', icon: 'circle', options: [-1, 0, 1, 2, 3, 4] },
                      { id: 'eyeEar', label: 'Ojo / Oreja', desc: 'Párpados y pabellón auricular', icon: 'visibility', options: [-1, 0, 1, 2, 3, 4] },
                      { id: 'genitals', label: 'Genitales', desc: 'Desarrollo de órganos sexuales', icon: 'wc', options: [-1, 0, 1, 2, 3, 4] }
                    ].map((item) => (
                      <div key={item.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-blue-600">{item.icon}</span>
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-900 dark:text-white">{item.label}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.options.map((opt) => (
                            <button 
                              key={opt}
                              onClick={() => setBallardScores(prev => ({ ...prev, [item.id]: opt }))}
                              className={`flex-1 min-w-[40px] py-3 rounded-xl border-2 font-bold text-sm transition-all ${ballardScores[item.id as keyof typeof ballardScores] === opt ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'border-slate-100 dark:border-slate-800 text-slate-500 hover:border-blue-200'}`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                )}

                <div className="pt-4 pb-12">
                  <button 
                    onClick={resetBallard}
                    className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-lg">restart_alt</span>
                    Reiniciar Evaluación
                  </button>
                </div>
              </div>
            </main>
          </div>
        );
      case 'has_bled':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950">
            <main className="flex-1 overflow-y-auto pb-24">
              <div className="p-4 space-y-6">
                <section className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-100 dark:border-blue-800">
                  <h2 className="text-sm font-semibold text-blue-600 uppercase tracking-wider mb-2">Utilidad Clínica</h2>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    Estima el riesgo de sangrado mayor a 1 año en pacientes con fibrilación auricular para guiar la decisión de anticoagulación.
                  </p>
                </section>

                <section className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Factores de Riesgo</h3>
                    <span className="text-[10px] font-bold bg-blue-50 dark:bg-blue-900/20 text-blue-600 px-2 py-1 rounded uppercase">Seleccione los que apliquen</span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                    {[
                      { id: 'hypertension', label: 'Hipertensión', desc: 'TAS > 160 mmHg (+1)' },
                      { id: 'renal', label: 'Función Renal Alterada', desc: 'Creatinina > 2.3 mg/dL, diálisis o trasplante (+1)' },
                      { id: 'liver', label: 'Función Hepática Alterada', desc: 'Cirrosis o Bilirrubina > 2x, AST/ALT > 3x (+1)' },
                      { id: 'stroke', label: 'Ictus (ACV)', desc: 'Antecedentes de accidente cerebrovascular (+1)' },
                      { id: 'bleeding', label: 'Predisposición al Sangrado', desc: 'Antecedentes o diátesis hemorrágica (+1)' },
                      { id: 'labileInr', label: 'INR Lábil', desc: 'Solo si toma warfarina, tiempo en rango < 60% (+1)' },
                      { id: 'elderly', label: 'Edad Avanzada', desc: 'Edad > 65 años (+1)' },
                      { id: 'drugs', label: 'Fármacos', desc: 'Antiagregantes (Aspirina, AINEs) (+1)' },
                      { id: 'alcohol', label: 'Consumo de Alcohol', desc: '≥ 8 bebidas por semana (+1)' }
                    ].map((item) => (
                      <label key={item.id} className="flex items-center gap-4 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.label}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={hasBledData[item.id as keyof typeof hasBledData]}
                          onChange={(e) => setHasBledData(prev => ({ ...prev, [item.id]: e.target.checked }))}
                          className="h-6 w-6 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500 bg-transparent"
                        />
                      </label>
                    ))}
                  </div>
                </section>

                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-blue-600 text-white rounded-xl p-6 flex flex-col items-center justify-center shadow-lg shadow-blue-600/20">
                    <p className="text-sm font-medium opacity-90 mb-1">Puntaje Total</p>
                    <div className="text-5xl font-bold tracking-tight">{hasBledScore}</div>
                    <div className="mt-4 px-4 py-1 bg-white/20 rounded-full text-[10px] font-semibold backdrop-blur-sm">
                      {hasBledResult.risk} riesgo / año
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-center">
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">Interpretación</h4>
                    <p className={`text-xl font-bold ${hasBledResult.color}`}>{hasBledResult.label}</p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                      {hasBledResult.desc}
                    </p>
                  </div>
                </section>

                <div className="pt-4 pb-8">
                  <button 
                    onClick={resetHasBled}
                    className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-lg">restart_alt</span>
                    Reiniciar Calculadora
                  </button>
                </div>
              </div>
            </main>
          </div>
        );
      case 'ranson_criteria':
        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">emergency</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Criterios de Ranson</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Evaluación de la gravedad y mortalidad en pacientes con pancreatitis aguda no biliar.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden transition-all duration-500 ${ransonResult.score >= 3 ? 'bg-gradient-to-br from-red-600 to-red-700' : 'bg-gradient-to-br from-emerald-600 to-emerald-700'}`}>
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Puntuación Total</span>
                    <div className="text-7xl font-black tracking-tighter mb-4">{ransonResult.score}</div>
                    <div className="px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest border border-white/30 bg-white/10 backdrop-blur-md">
                      {ransonResult.risk}
                    </div>
                    <div className="mt-6 pt-6 border-t border-white/10 w-full text-center">
                      <p className="text-[10px] text-white/60 uppercase tracking-widest mb-2">Mortalidad Estimada</p>
                      <p className="text-lg font-bold">
                        {ransonResult.score <= 2 ? '1%' : ransonResult.score <= 4 ? '15%' : ransonResult.score <= 6 ? '40%' : '100%'}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Admission */}
                  <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Al Ingreso</h3>
                    </div>
                    <div className="p-6 space-y-3">
                      {[
                        { id: 'age', label: 'Edad > 55 años', sub: 'AGE > 55Y' },
                        { id: 'wbc', label: 'Leucocitos > 16k', sub: 'WBC > 16,000/MM³' },
                        { id: 'glucose', label: 'Glucemia > 200 mg/dL', sub: 'GLUCOSE > 200 MG/DL' },
                        { id: 'ast', label: 'AST > 250 U/L', sub: 'AST > 250 U/L' },
                        { id: 'ldh', label: 'LDH > 350 U/L', sub: 'LDH > 350 U/L' },
                      ].map((item) => (
                        <div 
                          key={item.id}
                          onClick={() => setRansonData({
                            ...ransonData,
                            admission: {
                              ...ransonData.admission,
                              [item.id]: !ransonData.admission[item.id as keyof typeof ransonData.admission]
                            }
                          })}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                            ransonData.admission[item.id as keyof typeof ransonData.admission] 
                              ? 'bg-blue-50/50 border-blue-600 dark:bg-blue-900/20 dark:border-blue-800' 
                              : 'bg-slate-50/50 border-slate-100 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className={`text-sm font-bold ${ransonData.admission[item.id as keyof typeof ransonData.admission] ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>
                              {item.label}
                            </span>
                            <span className="text-[10px] text-slate-400 uppercase">{item.sub}</span>
                          </div>
                          <div className={`size-5 rounded flex items-center justify-center border ${
                            ransonData.admission[item.id as keyof typeof ransonData.admission] 
                              ? 'bg-blue-600 border-blue-600 text-white' 
                              : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                          }`}>
                            {ransonData.admission[item.id as keyof typeof ransonData.admission] && <span className="material-symbols-outlined text-[14px] font-bold">check</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 48 Hours */}
                  <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">A las 48 Horas</h3>
                    </div>
                    <div className="p-6 space-y-3">
                      {[
                        { id: 'hctDrop', label: 'Descenso Hcto > 10%', sub: 'HEMATOCRIT DROP > 10%' },
                        { id: 'bunIncrease', label: 'Aumento BUN > 5 mg/dL', sub: 'BUN INCREASE > 5 MG/DL' },
                        { id: 'calcium', label: 'Calcio Sérico < 8 mg/dL', sub: 'CALCIUM < 8 MG/DL' },
                        { id: 'pao2', label: 'PaO2 < 60 mmHg', sub: 'PAO2 < 60 MMHG' },
                        { id: 'baseDeficit', label: 'Déficit de Base > 4 mEq/L', sub: 'BASE DEFICIT > 4 MEQ/L' },
                        { id: 'fluidSequestration', label: 'Secuestro Líquidos > 6L', sub: 'FLUID SEQUESTRATION > 6L' },
                      ].map((item) => (
                        <div 
                          key={item.id}
                          onClick={() => setRansonData({
                            ...ransonData,
                            hours48: {
                              ...ransonData.hours48,
                              [item.id]: !ransonData.hours48[item.id as keyof typeof ransonData.hours48]
                            }
                          })}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                            ransonData.hours48[item.id as keyof typeof ransonData.hours48] 
                              ? 'bg-blue-50/50 border-blue-600 dark:bg-blue-900/20 dark:border-blue-800' 
                              : 'bg-slate-50/50 border-slate-100 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className={`text-sm font-bold ${ransonData.hours48[item.id as keyof typeof ransonData.hours48] ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>
                              {item.label}
                            </span>
                            <span className="text-[10px] text-slate-400 uppercase">{item.sub}</span>
                          </div>
                          <div className={`size-5 rounded flex items-center justify-center border ${
                            ransonData.hours48[item.id as keyof typeof ransonData.hours48] 
                              ? 'bg-blue-600 border-blue-600 text-white' 
                              : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                          }`}>
                            {ransonData.hours48[item.id as keyof typeof ransonData.hours48] && <span className="material-symbols-outlined text-[14px] font-bold">check</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      case 'pediatric_burn_calc':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 font-sans relative overflow-hidden">
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32 w-full">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Calculation Inputs (Bento Style) */}
                <div className="lg:col-span-4 space-y-6">
                  {/* Patient Weight Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-blue-50 dark:bg-blue-900/40 p-2 rounded-lg">
                        <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">monitor_weight</span>
                      </div>
                      <h2 className="font-bold text-lg text-slate-900 dark:text-white">Peso del Paciente</h2>
                    </div>
                    <div className="relative">
                      <input 
                        className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 py-4 text-2xl font-bold text-blue-600 dark:text-blue-400 focus:ring-2 focus:ring-blue-600 transition-all" 
                        placeholder="0.0" 
                        type="number"
                        value={pediatricBurnCalcData.weight}
                        onChange={(e) => setPediatricBurnCalcData({...pediatricBurnCalcData, weight: parseFloat(e.target.value) || 0})}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">KG</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-3 font-medium tracking-wide uppercase">Usado para Holliday-Segar y Parkland</p>
                  </div>

                  {/* Resuscitation Formula Parameters */}
                  <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-blue-50 dark:bg-blue-900/40 p-2 rounded-lg">
                        <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">science</span>
                      </div>
                      <h2 className="font-bold text-lg text-slate-900 dark:text-white">Constante de Parkland</h2>
                    </div>
                    <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                      {[4, 3, 2].map((val) => (
                        <button 
                          key={val}
                          onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, parklandConstant: val})}
                          className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${pediatricBurnCalcData.parklandConstant === val ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                        >{val} mL</button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-4 leading-relaxed italic">El estándar pediátrico (Parkland) típicamente recomienda 4mL x kg x %TBSA para quemaduras significativas.</p>
                  </div>

                  {/* Safety Protocol Card */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-6">
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 mt-1">info</span>
                      <div>
                        <h3 className="font-bold text-sm text-blue-600 dark:text-blue-400 mb-1">Protocolos de Seguridad</h3>
                        <ul className="text-xs text-blue-600/80 dark:text-blue-400/80 space-y-2 leading-snug">
                          <li>• Los líquidos de mantenimiento deben incluir D5LR o D5NS para niños &lt; 20kg.</li>
                          <li>• Meta de gasto urinario: 1.0 mL/kg/hr.</li>
                          <li>• Ajustar tasas para lesiones eléctricas o por inhalación.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Lund-Browder Interactive Area */}
                <div className="lg:col-span-8">
                  <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
                      <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-slate-500">accessibility_new</span>
                        Gráfico de Lund-Browder (Pediátrico)
                      </h2>
                      <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-black">
                        TBSA: <span>{pediatricBurnCalcResult.tbsa}</span>%
                      </div>
                    </div>
                    <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                      {/* SVG Diagram Placeholder representation */}
                      <div className="relative aspect-[3/4] bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-700 group hover:border-blue-600/30 transition-colors cursor-crosshair">
                        <div className="relative w-48 h-64">
                          {/* Head (18%) */}
                          <div 
                            onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: {...pediatricBurnCalcData.zones, head: !pediatricBurnCalcData.zones.head}})}
                            className={`absolute top-0 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full border-2 transition-all flex items-center justify-center text-[10px] font-bold ${pediatricBurnCalcData.zones.head ? 'bg-blue-600/20 border-blue-600 text-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'}`}
                          >Cabeza</div>
                          {/* Torso (36%) */}
                          <div 
                            onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: {...pediatricBurnCalcData.zones, trunk: !pediatricBurnCalcData.zones.trunk}})}
                            className={`absolute top-20 left-1/2 -translate-x-1/2 w-24 h-32 rounded-xl border-2 transition-all flex items-center justify-center text-[10px] font-bold ${pediatricBurnCalcData.zones.trunk ? 'bg-blue-600/20 border-blue-600 text-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'}`}
                          >Tronco</div>
                          {/* Arms (18%) */}
                          <div 
                            onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: {...pediatricBurnCalcData.zones, arms: !pediatricBurnCalcData.zones.arms}})}
                            className={`absolute top-20 left-0 w-10 h-28 rounded-full border-2 transition-all flex items-center justify-center text-[10px] font-bold ${pediatricBurnCalcData.zones.arms ? 'bg-blue-600/20 border-blue-600 text-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'}`}
                          >Brazos</div>
                          <div 
                            onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: {...pediatricBurnCalcData.zones, arms: !pediatricBurnCalcData.zones.arms}})}
                            className={`absolute top-20 right-0 w-10 h-28 rounded-full border-2 transition-all flex items-center justify-center text-[10px] font-bold ${pediatricBurnCalcData.zones.arms ? 'bg-blue-600/20 border-blue-600 text-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'}`}
                          >Brazos</div>
                          {/* Legs (28%) */}
                          <div 
                            onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: {...pediatricBurnCalcData.zones, legs: !pediatricBurnCalcData.zones.legs}})}
                            className={`absolute bottom-0 left-4 w-12 h-32 rounded-full border-2 transition-all flex items-center justify-center text-[10px] font-bold ${pediatricBurnCalcData.zones.legs ? 'bg-blue-600/20 border-blue-600 text-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'}`}
                          >Piernas</div>
                          <div 
                            onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: {...pediatricBurnCalcData.zones, legs: !pediatricBurnCalcData.zones.legs}})}
                            className={`absolute bottom-0 right-4 w-12 h-32 rounded-full border-2 transition-all flex items-center justify-center text-[10px] font-bold ${pediatricBurnCalcData.zones.legs ? 'bg-blue-600/20 border-blue-600 text-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'}`}
                          >Piernas</div>
                        </div>
                      </div>
                      {/* Region Breakdown */}
                      <div className="space-y-4">
                        <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-4">Regiones Calculadas</h3>
                        <div className="space-y-3">
                          {[
                            { id: 'head', label: 'Cabeza y Cuello', val: 18, color: 'bg-emerald-500' },
                            { id: 'trunk', label: 'Tronco (Ant/Post)', val: 36, color: 'bg-blue-500' },
                            { id: 'arms', label: 'Brazos (I/D)', val: 18, color: 'bg-amber-500' },
                            { id: 'legs', label: 'Piernas (I/D)', val: 28, color: 'bg-purple-500' }
                          ].map((region) => (
                            <div 
                              key={region.id}
                              onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: {...pediatricBurnCalcData.zones, [region.id]: !pediatricBurnCalcData.zones[region.id as keyof typeof pediatricBurnCalcData.zones]}})}
                              className={`flex items-center justify-between p-3 rounded-lg transition-all border cursor-pointer ${pediatricBurnCalcData.zones[region.id as keyof typeof pediatricBurnCalcData.zones] ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700' : 'bg-transparent border-transparent opacity-50'}`}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-2 h-2 rounded-full ${pediatricBurnCalcData.zones[region.id as keyof typeof pediatricBurnCalcData.zones] ? region.color : 'bg-slate-300'}`}></div>
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{region.label}</span>
                              </div>
                              <span className="text-sm font-bold text-slate-900 dark:text-white">{pediatricBurnCalcData.zones[region.id as keyof typeof pediatricBurnCalcData.zones] ? region.val : 0}%</span>
                            </div>
                          ))}
                        </div>
                        <button 
                          onClick={() => setPediatricBurnCalcData({...pediatricBurnCalcData, zones: { head: false, trunk: false, arms: false, legs: false }})}
                          className="w-full py-3 bg-slate-900 dark:bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors shadow-lg shadow-slate-200 dark:shadow-none"
                        >Reiniciar Selección</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Results Summary Section */}
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Total 24h Fluid */}
                <div className="md:col-span-1 bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-xl border border-blue-50 dark:border-blue-900/20 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 dark:bg-blue-900/20 -mr-16 -mt-16 rounded-full blur-3xl opacity-50"></div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Requerimiento Total de Líquidos 24h</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-blue-600 dark:text-blue-400">{Math.round(pediatricBurnCalcResult.total24h).toLocaleString()}</span>
                    <span className="text-xl font-bold text-slate-400">mL</span>
                  </div>
                  <div className="mt-6 flex flex-col gap-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Resucitación (Parkland)</span>
                      <span className="font-bold text-slate-900 dark:text-white">{Math.round(pediatricBurnCalcResult.resuscitationTotal).toLocaleString()} mL</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Mantenimiento (Holliday-Segar)</span>
                      <span className="font-bold text-slate-900 dark:text-white">{Math.round(pediatricBurnCalcResult.maintenanceTotal).toLocaleString()} mL</span>
                    </div>
                  </div>
                </div>

                {/* Fluid Distribution Breakdown */}
                <div className="md:col-span-2 bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6">Cronograma de Distribución</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    {/* First 8 Hours */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded">FASE 1</span>
                          <h4 className="font-bold text-slate-900 dark:text-white mt-1">Primeras 8 Horas</h4>
                        </div>
                        <span className="text-2xl font-black text-slate-900 dark:text-white">{Math.round(pediatricBurnCalcResult.phase1Hourly)} <small className="text-xs font-medium text-slate-400">mL/hr</small></span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="w-1/2 h-full bg-blue-600 rounded-full"></div>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">50% de Resucitación + 8h de Mantenimiento. Calculado desde el momento de la lesión.</p>
                    </div>
                    {/* Next 16 Hours */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <span className="text-[10px] font-black text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded">FASE 2</span>
                          <h4 className="font-bold text-slate-900 dark:text-white mt-1">Siguientes 16 Horas</h4>
                        </div>
                        <span className="text-2xl font-black text-slate-900 dark:text-white">{Math.round(pediatricBurnCalcResult.phase2Hourly)} <small className="text-xs font-medium text-slate-400">mL/hr</small></span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="w-1/2 h-full bg-slate-400 rounded-full"></div>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">Restante 50% de Resucitación + 16h de Mantenimiento.</p>
                    </div>
                  </div>
                </div>
              </div>
            </main>
          </div>
        );
      case 'burn_calc':
        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">local_fire_department</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Quemaduras (Parkland)</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Cálculo de resucitación hídrica inicial en pacientes quemados adultos mediante la fórmula de Parkland.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 ml-1">Peso del Paciente (kg)</label>
                      <div className="relative">
                        <input 
                          type="number"
                          value={burnCalcData.weight}
                          onChange={(e) => setBurnCalcData({...burnCalcData, weight: parseFloat(e.target.value) || 0})}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-blue-600 focus:ring-2 focus:ring-blue-600 transition-all"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">kg</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-600 rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden">
                  <div className="relative z-10">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2 block">Resucitación Total 24h</span>
                    <div className="text-5xl font-black tracking-tighter mb-1">{burnCalcResult.totalFluid.toLocaleString()} <span className="text-xl font-normal opacity-70 text-blue-100">mL</span></div>
                    <p className="text-xs text-blue-100/80 mb-6">Solución Ringer Lactato</p>
                    
                    <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/10">
                      <div>
                        <p className="text-[10px] text-white/60 uppercase tracking-widest mb-1">Primeras 8h</p>
                        <p className="text-xl font-bold">{burnCalcResult.first8h.toLocaleString()} <span className="text-xs opacity-70">mL</span></p>
                        <p className="text-[10px] opacity-60 mt-1">{burnCalcResult.hourly8h.toFixed(1)} mL/h</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-white/60 uppercase tracking-widest mb-1">Sig. 16h</p>
                        <p className="text-xl font-bold">{burnCalcResult.next16h.toLocaleString()} <span className="text-xs opacity-70">mL</span></p>
                        <p className="text-[10px] opacity-60 mt-1">{burnCalcResult.hourly16h.toFixed(1)} mL/h</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Regla de los Nueve (Adultos)</h3>
                    <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-black">
                      TBSA: {burnCalcResult.tbsa}%
                    </div>
                  </div>
                  <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                    {/* SVG Diagram */}
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-8 flex justify-center border border-slate-100 dark:border-slate-800 relative group">
                      <div className="relative w-64 h-96">
                        <svg className="w-full h-full" viewBox="0 0 200 400">
                          <circle 
                            onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, head: !burnCalcData.zones.head}})}
                            className={`transition-colors cursor-pointer ${burnCalcData.zones.head ? 'fill-red-500/20 stroke-red-500 stroke-2' : 'fill-slate-200 dark:fill-slate-700 hover:fill-slate-300 dark:hover:fill-slate-600'}`} 
                            cx="100" cy="40" r="30"
                          ></circle>
                          <rect 
                            onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, torsoFront: !burnCalcData.zones.torsoFront}})}
                            className={`transition-colors cursor-pointer ${burnCalcData.zones.torsoFront ? 'fill-red-500/20 stroke-red-500 stroke-2' : 'fill-slate-200 dark:fill-slate-700 hover:fill-slate-300 dark:hover:fill-slate-600'}`} 
                            height="120" rx="10" width="80" x="60" y="80"
                          ></rect>
                          <rect 
                            onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, leftArm: !burnCalcData.zones.leftArm}})}
                            className={`transition-colors cursor-pointer ${burnCalcData.zones.leftArm ? 'fill-red-500/20 stroke-red-500 stroke-2' : 'fill-slate-200 dark:fill-slate-700 hover:fill-slate-300 dark:hover:fill-slate-600'}`} 
                            height="110" rx="15" width="30" x="25" y="85"
                          ></rect>
                          <rect 
                            onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, rightArm: !burnCalcData.zones.rightArm}})}
                            className={`transition-colors cursor-pointer ${burnCalcData.zones.rightArm ? 'fill-red-500/20 stroke-red-500 stroke-2' : 'fill-slate-200 dark:fill-slate-700 hover:fill-slate-300 dark:hover:fill-slate-600'}`} 
                            height="110" rx="15" width="30" x="145" y="85"
                          ></rect>
                          <rect 
                            onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, leftLeg: !burnCalcData.zones.leftLeg}})}
                            className={`transition-colors cursor-pointer ${burnCalcData.zones.leftLeg ? 'fill-red-500/20 stroke-red-500 stroke-2' : 'fill-slate-200 dark:fill-slate-700 hover:fill-slate-300 dark:hover:fill-slate-600'}`} 
                            height="160" rx="15" width="30" x="65" y="210"
                          ></rect>
                          <rect 
                            onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, rightLeg: !burnCalcData.zones.rightLeg}})}
                            className={`transition-colors cursor-pointer ${burnCalcData.zones.rightLeg ? 'fill-red-500/20 stroke-red-500 stroke-2' : 'fill-slate-200 dark:fill-slate-700 hover:fill-slate-300 dark:hover:fill-slate-600'}`} 
                            height="160" rx="15" width="30" x="105" y="210"
                          ></rect>
                          <path 
                            onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, perineum: !burnCalcData.zones.perineum}})}
                            className={`transition-colors cursor-pointer ${burnCalcData.zones.perineum ? 'fill-red-500/20 stroke-red-500 stroke-2' : 'fill-slate-200 dark:fill-slate-700 hover:fill-slate-300 dark:hover:fill-slate-600'}`} 
                            d="M90 205 L110 205 L100 220 Z"
                          ></path>
                        </svg>
                      </div>
                    </div>

                    {/* Zone Checklist */}
                    <div className="space-y-2">
                      {[
                        { id: 'head', label: 'Cabeza (Total)', val: 9 },
                        { id: 'torsoFront', label: 'Torso (Frente)', val: 18 },
                        { id: 'torsoBack', label: 'Torso (Espalda)', val: 18 },
                        { id: 'leftArm', label: 'Brazo Izquierdo', val: 9 },
                        { id: 'rightArm', label: 'Brazo Derecho', val: 9 },
                        { id: 'perineum', label: 'Periné', val: 1 },
                        { id: 'leftLeg', label: 'Pierna Izquierda', val: 18 },
                        { id: 'rightLeg', label: 'Pierna Derecha', val: 18 },
                      ].map((zone) => (
                        <div 
                          key={zone.id}
                          onClick={() => setBurnCalcData({...burnCalcData, zones: {...burnCalcData.zones, [zone.id]: !burnCalcData.zones[zone.id as keyof typeof burnCalcData.zones]}})}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                            burnCalcData.zones[zone.id as keyof typeof burnCalcData.zones] 
                              ? 'bg-blue-50/50 border-blue-600 dark:bg-blue-900/20 dark:border-blue-800' 
                              : 'bg-slate-50/50 border-slate-100 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className={`text-sm font-bold ${burnCalcData.zones[zone.id as keyof typeof burnCalcData.zones] ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>
                            {zone.label}
                          </span>
                          <span className={`text-xs font-bold ${burnCalcData.zones[zone.id as keyof typeof burnCalcData.zones] ? 'text-blue-600' : 'text-slate-400'}`}>
                            {zone.val}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      case 'water_balance':
        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Summary */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">monitoring</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Balance Hídrico</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Cálculo de ingresos y egresos totales en un periodo de 24 horas.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Estado del Balance</span>
                      <div className={`text-2xl font-black ${waterBalanceTotals.balance > 0 ? 'text-blue-600' : waterBalanceTotals.balance < 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                        {waterBalanceTotals.balance > 0 ? 'Positivo' : waterBalanceTotals.balance < 0 ? 'Negativo' : 'Neutro'}
                      </div>
                      <div className="text-sm font-bold text-slate-500 mt-1">
                        {waterBalanceTotals.balance >= 0 ? '+' : ''}{waterBalanceTotals.balance.toLocaleString()} mL
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-600 rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden">
                  <div className="relative z-10">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2 block">Resumen 24h</span>
                    <div className="space-y-4 mt-6">
                      <div className="flex justify-between items-end border-b border-white/10 pb-4">
                        <div>
                          <p className="text-[10px] text-white/60 uppercase tracking-widest mb-1">Total Ingresos</p>
                          <p className="text-2xl font-bold">{waterBalanceTotals.totalIntake.toLocaleString()} <span className="text-xs opacity-70">mL</span></p>
                        </div>
                        <span className="material-symbols-outlined opacity-30 text-3xl">add_circle</span>
                      </div>
                      <div className="flex justify-between items-end border-b border-white/10 pb-4">
                        <div>
                          <p className="text-[10px] text-white/60 uppercase tracking-widest mb-1">Total Egresos</p>
                          <p className="text-2xl font-bold">{waterBalanceTotals.totalOutput.toLocaleString()} <span className="text-xs opacity-70">mL</span></p>
                        </div>
                        <span className="material-symbols-outlined opacity-30 text-3xl">remove_circle</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setWaterBalanceData({
                        intake: { oral: 0, iv: 0, blood: 0, others: 0 },
                        output: { urine: 0, stool: 0, drains: 0, insensible: 0 }
                      })}
                      className="w-full mt-8 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition-colors border border-white/10"
                    >
                      Reiniciar Valores
                    </button>
                  </div>
                </div>
              </section>

              {/* Middle Column: Entry Grid */}
              <section className="lg:col-span-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Intake Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 px-2">
                      <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">Ingresos (Intake)</h3>
                    </div>
                    <div className="space-y-3">
                      {[
                        { id: 'oral', label: 'Oral', desc: 'Agua, Jugo, Alimentos', icon: 'restaurant', color: 'bg-blue-50 text-blue-700' },
                        { id: 'iv', label: 'Intravenoso (IV)', desc: 'Soluciones, Medicamentos', icon: 'medical_services', color: 'bg-blue-50 text-blue-700' },
                        { id: 'blood', label: 'Hemoderivados', desc: 'Plasma, Plaquetas, Sangre', icon: 'bloodtype', color: 'bg-red-50 text-red-600' },
                        { id: 'others', label: 'Otros', desc: 'Sondas, Hielo', icon: 'add', color: 'bg-slate-100 text-slate-600' }
                      ].map((item) => (
                        <div key={item.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between hover:border-blue-600/50 transition-colors shadow-sm">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 ${item.color} rounded-lg flex items-center justify-center`}>
                              <span className="material-symbols-outlined text-xl">{item.icon}</span>
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">{item.label}</p>
                              <p className="text-[10px] text-slate-500 uppercase tracking-tight">{item.desc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setWaterBalanceData(prev => ({ ...prev, intake: { ...prev.intake, [item.id]: Math.max(0, (Number(prev.intake[item.id as keyof typeof prev.intake]) || 0) - 50) } }))}
                              className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-90 transition-transform font-bold"
                            >-</button>
                            <input 
                              className="w-16 text-center border-none bg-slate-50 dark:bg-slate-800 rounded-lg font-black text-blue-600 focus:ring-0 text-sm" 
                              type="number" 
                              value={waterBalanceData.intake[item.id as keyof typeof waterBalanceData.intake] || ''} 
                              onChange={(e) => setWaterBalanceData(prev => ({ ...prev, intake: { ...prev.intake, [item.id]: parseFloat(e.target.value) || 0 } }))}
                            />
                            <button 
                              onClick={() => setWaterBalanceData(prev => ({ ...prev, intake: { ...prev.intake, [item.id]: (Number(prev.intake[item.id as keyof typeof prev.intake]) || 0) + 50 } }))}
                              className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-90 transition-transform font-bold"
                            >+</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Output Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 px-2">
                      <div className="w-1.5 h-6 bg-red-500 rounded-full"></div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">Egresos (Output)</h3>
                    </div>
                    <div className="space-y-3">
                      {[
                        { id: 'urine', label: 'Orina', desc: 'Sonda / Espontánea', icon: 'opacity', color: 'bg-amber-50 text-amber-600' },
                        { id: 'stool', label: 'Heces / Vómito', desc: 'Pérdidas medidas', icon: 'family_restroom', color: 'bg-slate-100 text-slate-600' },
                        { id: 'drains', label: 'Drenajes', desc: 'Quirúrgicos / JP', icon: 'plumbing', color: 'bg-purple-50 text-purple-600' },
                        { id: 'insensible', label: 'Pérdidas Insensibles', desc: 'Sudor, Respiración', icon: 'air', color: 'bg-blue-50 text-blue-400' }
                      ].map((item) => (
                        <div key={item.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between hover:border-red-500/50 transition-colors shadow-sm">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 ${item.color} rounded-lg flex items-center justify-center`}>
                              <span className="material-symbols-outlined text-xl">{item.icon}</span>
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">{item.label}</p>
                              <p className="text-[10px] text-slate-500 uppercase tracking-tight">{item.desc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setWaterBalanceData(prev => ({ ...prev, output: { ...prev.output, [item.id]: Math.max(0, (Number(prev.output[item.id as keyof typeof prev.output]) || 0) - 50) } }))}
                              className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-90 transition-transform font-bold"
                            >-</button>
                            <input 
                              className="w-16 text-center border-none bg-slate-50 dark:bg-slate-800 rounded-lg font-black text-red-500 focus:ring-0 text-sm" 
                              type="number" 
                              value={waterBalanceData.output[item.id as keyof typeof waterBalanceData.output] || ''} 
                              onChange={(e) => setWaterBalanceData(prev => ({ ...prev, output: { ...prev.output, [item.id]: parseFloat(e.target.value) || 0 } }))}
                            />
                            <button 
                              onClick={() => setWaterBalanceData(prev => ({ ...prev, output: { ...prev.output, [item.id]: (Number(prev.output[item.id as keyof typeof prev.output]) || 0) + 50 } }))}
                              className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-90 transition-transform font-bold"
                            >+</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      case 'map_calculator':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 font-sans relative overflow-hidden">
            <main className="max-w-4xl mx-auto px-4 py-8 pb-32 w-full">
              <div className="mb-10 text-center md:text-left">
                <h1 className="text-[1.125rem] font-bold tracking-tight text-slate-900 dark:text-white uppercase tracking-widest mb-1">Mean Arterial Pressure</h1>
                <p className="text-[0.875rem] text-slate-500">Presión Arterial Media (PAM) Calculator</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Input & Formula Column */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Formula Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <span className="material-symbols-outlined text-[18px]">calculate</span>
                      </div>
                      <h2 className="text-[1rem] font-bold text-slate-900 dark:text-white">Fórmula Estándar</h2>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700 p-4 text-center">
                      <code className="text-blue-600 dark:text-blue-400 font-bold text-lg">MAP = (SBP + 2*DBP) / 3</code>
                    </div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 mt-4 text-center">Ref: Clinical Hemodynamics Standard</p>
                  </div>

                  {/* Input Section */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm p-6 border border-slate-100 dark:border-slate-800">
                    <div className="space-y-6">
                      <div className="group">
                        <label className="block text-[0.75rem] font-bold text-slate-400 uppercase tracking-wider mb-2 ml-1">Systolic BP (SBP)</label>
                        <div className="relative">
                          <input 
                            className="w-full h-14 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600/20 transition-all outline-none" 
                            placeholder="120" 
                            type="number"
                            value={mapData.sbp}
                            onChange={(e) => setMapData({...mapData, sbp: e.target.value})}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">mmHg</span>
                        </div>
                      </div>
                      <div className="group">
                        <label className="block text-[0.75rem] font-bold text-slate-400 uppercase tracking-wider mb-2 ml-1">Diastolic BP (DBP)</label>
                        <div className="relative">
                          <input 
                            className="w-full h-14 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600/20 transition-all outline-none" 
                            placeholder="80" 
                            type="number"
                            value={mapData.dbp}
                            onChange={(e) => setMapData({...mapData, dbp: e.target.value})}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">mmHg</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => setMapData({ sbp: '', dbp: '' })}
                        className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-lg">restart_alt</span>
                        Reiniciar
                      </button>
                    </div>
                  </div>
                </div>

                {/* Result Column */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Main Result Display */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm p-8 border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 via-transparent to-transparent pointer-events-none"></div>
                    <span className="text-[0.75rem] font-bold text-slate-400 uppercase tracking-widest mb-4 z-10">MAP Resultante</span>
                    <div className="flex items-baseline gap-2 z-10">
                      <span className={`text-7xl font-extrabold ${mapResult.map > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-300'} tracking-tighter`}>
                        {mapResult.map > 0 ? mapResult.map.toFixed(1) : '--.-'}
                      </span>
                      <span className="text-xl font-bold text-slate-400">mmHg</span>
                    </div>
                    <div className={`mt-8 flex items-center gap-2 px-4 py-2 ${mapResult.bgColor} ${mapResult.color} rounded-full border z-10`}>
                      <span className={`w-2 h-2 rounded-full ${mapResult.map > 0 ? (mapResult.status === 'Normal' ? 'bg-emerald-500 animate-pulse' : (mapResult.status === 'Hipotensión' ? 'bg-red-500' : 'bg-orange-500')) : 'bg-slate-300'}`}></span>
                      <span className="text-[0.75rem] font-bold uppercase tracking-wide">{mapResult.status}</span>
                    </div>
                  </div>

                  {/* Interpretation Bar */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm p-6 border border-slate-100 dark:border-slate-800">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.1em] mb-6">Interpretación Clínica</h3>
                    <div className="relative h-4 w-full bg-slate-100 dark:bg-slate-800 rounded-full mb-8 flex overflow-hidden">
                      <div className="h-full bg-red-500 w-[40%] flex items-center justify-center relative group">
                        <div className="absolute -top-6 text-[9px] font-bold text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">Hipotensión</div>
                      </div>
                      <div className="h-full bg-emerald-500 w-[30%] relative group">
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-bold text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity">Normal</div>
                      </div>
                      <div className="h-full bg-orange-400 w-[30%] relative group">
                        <div className="absolute -top-6 right-0 text-[9px] font-bold text-orange-400 opacity-0 group-hover:opacity-100 transition-opacity">Hipertensión</div>
                      </div>
                      {/* Marker */}
                      {mapResult.map > 0 && (
                        <div 
                          className="absolute top-0 h-full w-1 bg-slate-900 dark:bg-white border-x border-white dark:border-slate-900 shadow-sm z-20 transition-all duration-500"
                          style={{ left: mapResult.barPos }}
                        ></div>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="text-center">
                        <span className="block text-red-500 font-bold text-xs">&lt;65</span>
                        <span className="text-[10px] text-slate-400 font-medium uppercase">Hipotensión</span>
                      </div>
                      <div className="text-center border-x border-slate-100 dark:border-slate-800">
                        <span className="block text-emerald-500 font-bold text-xs">65 - 100</span>
                        <span className="text-[10px] text-slate-400 font-medium uppercase">Normal</span>
                      </div>
                      <div className="text-center">
                        <span className="block text-orange-500 font-bold text-xs">&gt;100</span>
                        <span className="text-[10px] text-slate-400 font-medium uppercase">Hipertensión</span>
                      </div>
                    </div>
                  </div>

                  {/* Clinical Notes */}
                  <div className="bg-blue-50/50 dark:bg-blue-900/20 rounded-2xl p-6 border border-blue-100 dark:border-blue-800">
                    <div className="flex gap-4">
                      <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">info</span>
                      <div>
                        <h4 className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-1">Clinician Insight</h4>
                        <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                          La PAM es un indicador crítico de la perfusión de órganos. Una PAM de al menos 65 mmHg es típicamente necesaria para mantener una perfusión adecuada a los riñones, el corazón y el cerebro en pacientes críticamente enfermos.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </main>
          </div>
        );
      case 'urine_output':
        return (
          <div className="flex-1 flex flex-col bg-[#f5f7f8] dark:bg-slate-950 pb-24 lg:pb-0">
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Context & Patient Info */}
              <section className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-600/10 rounded-lg text-blue-600">
                      <span className="material-symbols-outlined">opacity</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Gasto Urinario</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Evaluación de la función renal y estado de perfusión tisular mediante el volumen urinario por peso y tiempo.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patient ID</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rcriPatientInfo.patientId}</span>
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden transition-all duration-500 ${
                  urineOutputResult.rate < 0.5 ? 'bg-gradient-to-br from-red-600 to-red-700' : 
                  urineOutputResult.rate < 1 ? 'bg-gradient-to-br from-amber-500 to-amber-600' : 
                  'bg-gradient-to-br from-emerald-600 to-emerald-700'
                }`}>
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Gasto Urinario</span>
                    <div className="text-6xl font-black tracking-tighter mb-2">
                      {urineOutputResult.rate > 0 ? urineOutputResult.rate.toFixed(2) : '--'}
                    </div>
                    <div className="text-xl font-bold opacity-80 mb-6">mL/kg/h</div>
                    
                    <div className="px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest border border-white/30 bg-white/10 backdrop-blur-md">
                      {urineOutputResult.status}
                    </div>

                    <div className="mt-6 pt-6 border-t border-white/10 w-full">
                      <p className="text-[10px] text-white/60 uppercase tracking-widest mb-2 text-center">Referencia Normal</p>
                      <p className="text-xs text-center leading-relaxed">
                        0.5 - 1.0 mL/kg/h en adultos
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Middle Column: Calculator UI */}
              <section className="lg:col-span-8 space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Datos de Entrada</h3>
                    <button 
                      onClick={() => setUrineOutputData({ volume: '', weight: '', hours: '1' })}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Reiniciar
                    </button>
                  </div>
                  <div className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Volumen Urinario</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 transition-all" 
                            type="number"
                            placeholder="0"
                            value={urineOutputData.volume}
                            onChange={(e) => setUrineOutputData({ ...urineOutputData, volume: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">mL</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Peso del Paciente</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 transition-all" 
                            type="number"
                            placeholder="0"
                            value={urineOutputData.weight}
                            onChange={(e) => setUrineOutputData({ ...urineOutputData, weight: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">kg</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Tiempo</label>
                        <div className="relative">
                          <input 
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 transition-all" 
                            type="number"
                            placeholder="1"
                            value={urineOutputData.hours}
                            onChange={(e) => setUrineOutputData({ ...urineOutputData, hours: e.target.value })}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">horas</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6 border border-slate-100 dark:border-slate-700">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">Escala de Severidad (AKIN/KDIGO)</h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400">Estadio 1 (Riesgo)</span>
                          <span className="font-bold text-amber-600">&lt; 0.5 mL/kg/h por 6-12h</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400">Estadio 2 (Lesión)</span>
                          <span className="font-bold text-orange-600">&lt; 0.5 mL/kg/h por &gt; 12h</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400">Estadio 3 (Falla)</span>
                          <span className="font-bold text-red-600">&lt; 0.3 mL/kg/h por 24h o Anuria</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Bottom Navigation (Mobile Only) */}
            <nav className="lg:hidden fixed bottom-0 left-0 w-full h-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-around items-center px-4 pb-safe z-50">
              <button 
                onClick={() => setView('asa_status')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">monitor_heart</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">ASA Status</span>
              </button>
              <button 
                onClick={() => setView('lee_index')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">assignment_late</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Lee's RCRI</span>
              </button>
              <button 
                onClick={() => setView('nsqip_risk')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">NSQIP</span>
              </button>
              <button 
                onClick={() => setView('caprini_score')}
                className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 group transition-transform scale-95 active:scale-90"
              >
                <span className="material-symbols-outlined">straighten</span>
                <span className="font-['Inter'] font-medium text-[10px] uppercase tracking-wider mt-1">Caprini</span>
              </button>
            </nav>
          </div>
        );
      case 'neonatal_fluid':
        return (
          <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 font-sans relative overflow-hidden">
            <main className="w-full px-4 py-6 pb-48 z-10 space-y-8">
              {/* Patient Profile */}
              <section className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-bold text-lg tracking-tight text-blue-900 dark:text-blue-400">Perfil del Paciente</h2>
                  <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Fase de Protocolo I</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl space-y-6 shadow-sm border border-slate-100 dark:border-slate-800">
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Clasificación</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Term', 'Preterm', 'Macrosomic'].map((type) => (
                        <button 
                          key={type}
                          onClick={() => setNeonatalFluidData({...neonatalFluidData, classification: type as any})}
                          className={`py-3 px-1 rounded-xl font-bold text-xs transition-all ${neonatalFluidData.classification === type ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 hover:bg-slate-100'}`}
                        >
                          {type === 'Term' ? 'A Término' : type === 'Preterm' ? 'Pretérmino' : 'Macrosómico'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Condiciones Clínicas</label>
                    <div className="flex flex-wrap gap-2">
                      {['ASFIXIA', 'CC', 'ESTENOSIS PILÓRICA', 'GASTROSQUISIS'].map((cond) => (
                        <button 
                          key={cond}
                          onClick={() => {
                            const newConds = neonatalFluidData.conditions.includes(cond) 
                              ? neonatalFluidData.conditions.filter(c => c !== cond)
                              : [...neonatalFluidData.conditions, cond];
                            setNeonatalFluidData({...neonatalFluidData, conditions: newConds});
                          }}
                          className={`px-3 py-2 rounded-full text-[10px] font-bold border transition-all ${neonatalFluidData.conditions.includes(cond) ? 'bg-blue-100 dark:bg-blue-900/40 border-blue-200 text-blue-700 dark:text-blue-300' : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-800 text-slate-500'}`}
                        >
                          {cond}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Vital Measurements */}
              <section className="space-y-4">
                <h2 className="font-bold text-lg tracking-tight text-blue-900 dark:text-blue-400 px-1">Mediciones Vitales</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl flex items-center justify-between border border-slate-100 dark:border-slate-800 shadow-sm">
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Peso Actual</p>
                      <p className="text-[9px] text-slate-400/60 italic">Peso al Nacer: {neonatalFluidData.birthWeight} kg</p>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <input 
                        className="w-20 bg-transparent border-none text-right font-bold text-2xl text-blue-600 focus:ring-0 p-0 outline-none" 
                        type="number" 
                        value={neonatalFluidData.weight}
                        onChange={(e) => setNeonatalFluidData({...neonatalFluidData, weight: parseFloat(e.target.value) || 0})}
                        step="0.01"
                      />
                      <span className="text-xs font-bold text-slate-400">kg</span>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl flex items-center justify-between border border-slate-100 dark:border-slate-800 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Edad Postnatal</p>
                    <div className="flex items-baseline gap-2">
                      <input 
                        className="w-16 bg-transparent border-none text-right font-bold text-2xl text-blue-600 focus:ring-0 p-0 outline-none" 
                        type="number" 
                        value={neonatalFluidData.age}
                        onChange={(e) => {
                          const newAge = parseInt(e.target.value) || 0;
                          const suggestedTfi = newAge > 0 ? 60 + (newAge * 10) : 0;
                          setNeonatalFluidData({
                            ...neonatalFluidData, 
                            age: newAge,
                            tfiGoal: suggestedTfi > 0 ? suggestedTfi : neonatalFluidData.tfiGoal
                          });
                        }}
                      />
                      <span className="text-xs font-bold text-slate-400">días</span>
                    </div>
                  </div>
                  <div className="bg-blue-600 col-span-1 md:col-span-2 p-6 rounded-3xl flex items-center justify-between shadow-lg shadow-blue-600/20">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-blue-100 uppercase tracking-widest">Meta de Líquidos (TFI)</p>
                      <p className="text-[10px] text-blue-200">Rango Sugerido: 70-150 mL/kg/día</p>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <input 
                        className="w-24 bg-transparent border-none text-right font-black text-4xl text-white focus:ring-0 p-0 outline-none" 
                        type="number" 
                        value={neonatalFluidData.tfiGoal}
                        onChange={(e) => setNeonatalFluidData({...neonatalFluidData, tfiGoal: parseInt(e.target.value) || 0})}
                      />
                      <span className="text-lg font-bold text-blue-100">mL/kg/d</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Composition Breakdown */}
              <section className="space-y-4">
                <h2 className="font-bold text-lg tracking-tight text-blue-900 dark:text-blue-400 px-1">Desglose de Composición</h2>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl space-y-6 shadow-sm border border-slate-100 dark:border-slate-800">
                  <div className="space-y-4">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">1. Infusión de Glucosa (GIR: 4-8 mg/kg/min)</label>
                    <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center font-bold text-blue-600 text-[10px]">GIR</div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-sm">Meta GIR</p>
                          <div className="flex flex-col">
                            <p className="text-[9px] text-slate-400 font-medium uppercase tracking-widest">mg/kg/min</p>
                            <p className="text-[9px] text-blue-500 font-bold uppercase tracking-widest">
                              {neonatalFluidResult.totalGlucoseGrams.toFixed(2)} g/día ({(neonatalFluidResult.totalGlucoseGrams / neonatalFluidData.weight).toFixed(2)} g/kg/d)
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setNeonatalFluidData({...neonatalFluidData, girGoal: Math.max(3, neonatalFluidData.girGoal - 0.5)})}
                          className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                        >
                          <span className="material-symbols-outlined text-sm">remove</span>
                        </button>
                        <span className="font-bold text-lg w-10 text-center">{neonatalFluidData.girGoal.toFixed(1)}</span>
                        <button 
                          onClick={() => setNeonatalFluidData({...neonatalFluidData, girGoal: Math.min(15, neonatalFluidData.girGoal + 0.5)})}
                          className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                        >
                          <span className="material-symbols-outlined text-sm">add</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-2xl border border-dashed border-blue-200 dark:border-blue-800">
                        <div className="text-[9px] font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider mb-1">D5%</div>
                        <div className="flex items-baseline gap-1">
                          <span className="font-bold text-lg text-blue-600">{neonatalFluidResult.v5.toFixed(1)}</span>
                          <span className="text-[9px] font-bold text-slate-400">mL</span>
                        </div>
                      </div>
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-2xl border border-dashed border-blue-200 dark:border-blue-800">
                        <div className="text-[9px] font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider mb-1">D10%</div>
                        <div className="flex items-baseline gap-1">
                          <span className="font-bold text-lg text-blue-600">{neonatalFluidResult.v10.toFixed(1)}</span>
                          <span className="text-[9px] font-bold text-slate-400">mL</span>
                        </div>
                      </div>
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-2xl border border-dashed border-blue-200 dark:border-blue-800">
                        <div className="text-[9px] font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider mb-1">D50%</div>
                        <div className="flex items-baseline gap-1">
                          <span className="font-bold text-lg text-blue-600">{neonatalFluidResult.v50.toFixed(1)}</span>
                          <span className="text-[9px] font-bold text-slate-400">mL</span>
                        </div>
                      </div>
                    </div>
                    
                    {neonatalFluidResult.warning && (
                      <div className="text-[10px] font-medium text-amber-600 bg-amber-50 dark:bg-amber-900/20 p-2 rounded-lg border border-amber-100 dark:border-amber-800">
                        {neonatalFluidResult.warning}
                      </div>
                    )}
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-slate-800"></div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">2. Aditivos Electrolíticos</label>
                    
                    {/* Sodium */}
                    {neonatalFluidData.age >= 3 && (
                      <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center font-bold text-blue-600 text-[10px]">Na</div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white text-sm">Sodio</p>
                            <p className="text-[9px] text-slate-400 font-medium uppercase tracking-widest">mEq/kg/día</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setNeonatalFluidData({...neonatalFluidData, naGoal: Math.max(0, neonatalFluidData.naGoal - 1)})}
                              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                            >
                              <span className="material-symbols-outlined text-sm">remove</span>
                            </button>
                            <span className="font-bold text-lg w-6 text-center">{neonatalFluidData.naGoal.toFixed(0)}</span>
                            <button 
                              onClick={() => setNeonatalFluidData({...neonatalFluidData, naGoal: Math.min(10, neonatalFluidData.naGoal + 1)})}
                              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                            >
                              <span className="material-symbols-outlined text-sm">add</span>
                            </button>
                          </div>
                          <div className="text-right min-w-[50px]">
                            <p className="font-bold text-lg text-blue-600">{neonatalFluidResult.naVol.toFixed(1)}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">mL</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Potassium */}
                    {neonatalFluidData.age >= 4 && (
                      <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center font-bold text-blue-600 text-[10px]">K</div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white text-sm">Potasio</p>
                            <p className="text-[9px] text-slate-400 font-medium uppercase tracking-widest">mEq/kg/día</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setNeonatalFluidData({...neonatalFluidData, kGoal: Math.max(0, neonatalFluidData.kGoal - 1)})}
                              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                            >
                              <span className="material-symbols-outlined text-sm">remove</span>
                            </button>
                            <span className="font-bold text-lg w-6 text-center">{neonatalFluidData.kGoal.toFixed(0)}</span>
                            <button 
                              onClick={() => setNeonatalFluidData({...neonatalFluidData, kGoal: Math.min(10, neonatalFluidData.kGoal + 1)})}
                              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                            >
                              <span className="material-symbols-outlined text-sm">add</span>
                            </button>
                          </div>
                          <div className="text-right min-w-[50px]">
                            <p className="font-bold text-lg text-blue-600">{neonatalFluidResult.kVol.toFixed(1)}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">mL</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Calcium */}
                    <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center font-bold text-blue-600 text-[10px]">Ca</div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-sm">Calcio</p>
                          <p className="text-[9px] text-slate-400 font-medium uppercase tracking-widest">mg/kg/día</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => setNeonatalFluidData({...neonatalFluidData, caGoal: Math.max(0, neonatalFluidData.caGoal - 50)})}
                            className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                          >
                            <span className="material-symbols-outlined text-sm">remove</span>
                          </button>
                          <span className="font-bold text-lg w-10 text-center">{neonatalFluidData.caGoal}</span>
                          <button 
                            onClick={() => setNeonatalFluidData({...neonatalFluidData, caGoal: Math.min(1000, neonatalFluidData.caGoal + 50)})}
                            className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                          >
                            <span className="material-symbols-outlined text-sm">add</span>
                          </button>
                        </div>
                        <div className="text-right min-w-[50px]">
                          <p className="font-bold text-lg text-blue-600">{neonatalFluidResult.caVol.toFixed(1)}</p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase">mL</p>
                        </div>
                      </div>
                    </div>

                    {/* Magnesium */}
                    {neonatalFluidData.age >= 2 && (
                      <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center font-bold text-blue-600 text-[10px]">Mg</div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white text-sm">Magnesio</p>
                            <p className="text-[9px] text-slate-400 font-medium uppercase tracking-widest">mg/kg/día</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setNeonatalFluidData({...neonatalFluidData, mgGoal: Math.max(0, neonatalFluidData.mgGoal - 10)})}
                              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                            >
                              <span className="material-symbols-outlined text-sm">remove</span>
                            </button>
                            <span className="font-bold text-lg w-10 text-center">{neonatalFluidData.mgGoal}</span>
                            <button 
                              onClick={() => setNeonatalFluidData({...neonatalFluidData, mgGoal: Math.min(200, neonatalFluidData.mgGoal + 10)})}
                              className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-600 hover:bg-white"
                            >
                              <span className="material-symbols-outlined text-sm">add</span>
                            </button>
                          </div>
                          <div className="text-right min-w-[50px]">
                            <p className="font-bold text-lg text-blue-600">{neonatalFluidResult.mgVol.toFixed(1)}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">mL</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <div className="pt-4 pb-12">
                <button 
                  onClick={resetNeonatalFluid}
                  className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-slate-500 font-bold hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reiniciar Calculadora
                </button>
              </div>
            </main>

            {/* Sticky Footer Summary */}
            <div className="fixed bottom-[88px] left-0 right-0 z-40 px-4 max-w-md mx-auto">
              <div className="bg-blue-900/95 backdrop-blur-md rounded-3xl p-5 shadow-2xl flex items-center justify-between text-white border border-white/10">
                <div className="flex-1 space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-widest opacity-70">Total (24h)</p>
                  <div className="flex items-baseline gap-1">
                    <span className="font-black text-2xl">{neonatalFluidResult.totalFluid.toFixed(1)}</span>
                    <span className="text-[10px] font-bold opacity-70">mL/d</span>
                  </div>
                </div>
                <div className="h-10 w-px bg-white/20 mx-4"></div>
                <div className="flex-1 space-y-1 text-center">
                  <p className="text-[9px] font-bold uppercase tracking-widest opacity-70">Tasa Infusión</p>
                  <div className="flex items-baseline gap-1 justify-center">
                    <span className="font-black text-2xl">{neonatalFluidResult.hourlyRate.toFixed(2)}</span>
                    <span className="text-[10px] font-bold opacity-70">mL/h</span>
                  </div>
                </div>
                <div className="h-10 w-px bg-white/20 mx-4"></div>
                <div className="flex-1 space-y-1 text-right">
                  <p className="text-[9px] font-bold uppercase tracking-widest opacity-70">Glucosa %</p>
                  <div className="flex items-baseline gap-1 justify-end">
                    <span className="font-black text-2xl">{neonatalFluidResult.glucosePercentage.toFixed(1)}</span>
                    <span className="text-[10px] font-bold opacity-70">%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center gap-4">
            <span className="material-symbols-outlined text-6xl text-slate-300">construction</span>
            <h2 className="text-xl font-bold text-slate-400">En Construcción</h2>
            <p className="text-sm text-slate-500">El módulo de {view} estará disponible pronto en MedSeal+.</p>
            <button 
              onClick={() => setView('dashboard')}
              className="text-blue-600 font-bold"
            >
              Volver al Inicio
            </button>
          </div>
        );
    }
  };

  const headerTitle = getHeaderTitle(view);
  const headerSubtitle = getHeaderSubtitle(view);
  const backTarget = getBackTarget(view);

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-slate-900 min-h-screen flex flex-col shadow-xl relative">
      <Header 
        title={headerTitle}
        subtitle={headerSubtitle}
        onBack={backTarget ? handleBackNavigation : undefined}
        onShare={view !== 'dashboard' ? () => { void handleShareCurrentView(); } : undefined}
      />
      
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
          className="flex-1"
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>

      <BottomNav activeView={view} setView={setView} onNavigate={handleBottomNavNavigation} />
    </div>
  );
}
