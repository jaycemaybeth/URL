import { Preferences } from '@capacitor/preferences';

const CALCULATOR_STATE_KEY = 'medseal_calculator_state_v1';

export type PersistedCalculatorState = {
  bmiData: {
    weight: string;
    height: string;
  };
  crClData: {
    age: string;
    weight: string;
    serumCreatinine: string;
    gender: 'male' | 'female';
  };
  tfgData: {
    age: string;
    serumCreatinine: string;
    gender: 'male' | 'female';
    race: 'other' | 'black';
    formula: 'CKD-EPI' | 'MDRD';
  };
  qsofaData: {
    alteredMental: boolean;
    respiratoryRate: boolean;
    systolicBP: boolean;
  };
  agData: {
    na: string;
    cl: string;
    hco3: string;
    albumin: string;
  };
  calciumData: {
    calcium: string;
    albumin: string;
  };
  shockIndexData: {
    fc: string;
    pas: string;
  };
  waterBalanceData: {
    intake: {
      oral: number;
      iv: number;
      blood: number;
      others: number;
    };
    output: {
      urine: number;
      stool: number;
      drains: number;
      insensible: number;
    };
  };
  neonatalFluidData: {
    weight: number;
    birthWeight: number;
    age: number;
    tfiGoal: number;
    classification: 'Term' | 'Preterm' | 'Macrosomic';
    conditions: string[];
    girGoal: number;
    naGoal: number;
    kGoal: number;
    caGoal: number;
    mgGoal: number;
  };
  urineOutputData: {
    volume: string;
    weight: string;
    hours: string;
  };
  rcriData: {
    highRiskSurgery: boolean;
    ischemicHeartDisease: boolean;
    congestiveHeartFailure: boolean;
    cerebrovascularDisease: boolean;
    diabetesInsulin: boolean;
    creatinineAbove2: boolean;
  };
  rcriPatientInfo: {
    patientId: string;
    procedure: string;
  };
  asaStatusData: {
    class: number;
    isEmergency: boolean;
  };
  capriniData: {
    age: number;
    surgeryType: number;
    recentSurgery: boolean;
    immobilization: boolean;
    historyVTE: boolean;
    familyHistoryVTE: boolean;
    malignancy: boolean;
    hypercoagulability: boolean;
  };
  glasgowCriteria: {
    ocular: number;
    verbal: number;
    motor: number;
  };
  nihssCriteria: {
    loc: number;
    locQuestions: number;
    locCommands: number;
    gaze: number;
    visual: number;
    facial: number;
    motorArmL: number;
    motorArmR: number;
    motorLegL: number;
    motorLegR: number;
    ataxia: number;
    sensory: number;
    language: number;
    dysarthria: number;
    extinction: number;
  };
  alvaradoCriteria: {
    migratoryPain: boolean;
    anorexia: boolean;
    nauseaVomiting: boolean;
    rlqTenderness: boolean;
    reboundPain: boolean;
    elevatedTemp: boolean;
    leukocytosis: boolean;
    leftShift: boolean;
  };
  bishopCriteria: {
    dilation: number;
    effacement: number;
    station: number;
    consistency: number;
    position: number;
  };
  mallampatiClass: number;
  apgarCriteria: {
    appearance: number;
    pulse: number;
    grimace: number;
    activity: number;
    respiration: number;
    timing: string;
  };
  curb65Criteria: {
    confusion: boolean;
    urea: boolean;
    respiratoryRate: boolean;
    bloodPressure: boolean;
    age65: boolean;
  };
  bradenCriteria: {
    sensoryPerception: number;
    moisture: number;
    activity: number;
    mobility: number;
    nutrition: number;
    frictionShear: number;
  };
  wellsCriteria: {
    activeCancer: boolean;
    paralysis: boolean;
    bedridden: boolean;
    localizedTenderness: boolean;
    entireLegSwollen: boolean;
    calfSwelling: boolean;
    pittingEdema: boolean;
    collateralVeins: boolean;
    previousDVT: boolean;
    alternativeDiagnosis: boolean;
  };
  capurroCriteria: {
    earShape: number;
    mammaryGland: number;
    nippleFormation: number;
    skinTexture: number;
    plantarCreases: number;
  };
  silvermanCriteria: {
    chestRetraction: number;
    intercostalRetraction: number;
    xiphoidRetraction: number;
    nasalFlaring: number;
    expiratoryGrunt: number;
  };
  childPughCriteria: {
    bilirubin: number;
    albumin: number;
    inr: number;
    ascites: number;
    encephalopathy: number;
  };
  pediatricGlasgowCriteria: {
    ocular: number;
    verbal: number;
    motor: number;
  };
  hasBledData: {
    hypertension: boolean;
    renal: boolean;
    liver: boolean;
    stroke: boolean;
    bleeding: boolean;
    labileInr: boolean;
    elderly: boolean;
    drugs: boolean;
    alcohol: boolean;
  };
  cha2ds2Criteria: {
    chf: boolean;
    htn: boolean;
    age75: boolean;
    dm: boolean;
    stroke: boolean;
    vascular: boolean;
    age65: boolean;
    female: boolean;
  };
  fenaData: {
    sNa: string;
    sCr: string;
    uNa: string;
    uCr: string;
  };
  fwdData: {
    sNa: string;
    targetNa: string;
    weight: string;
    factor: string;
  };
  metabolicAcidosisData: {
    ph: string;
    pco2: string;
    hco3: string;
  };
  bilirubinData: {
    ageHours: string;
    totalBilirubin: string;
    gestationalAgeUnder38: boolean;
    hemolyticDisease: boolean;
    sepsis: boolean;
  };
  mapData: {
    sbp: string | number;
    dbp: string | number;
  };
  qtcData: {
    qt: string;
    hr: string;
    gender: 'male' | 'female';
  };
  nsqipData: {
    procedure: string;
    functionalStatus: string;
    asaClass: number;
    diabetes: boolean;
    hypertension: boolean;
    smoker: boolean;
    dyspnea: boolean;
    steroids: boolean;
    bleedingDisorder: boolean;
  };
  psofaCriteria: {
    respiratory: number;
    coagulation: number;
    hepatic: number;
    cardiovascular: number;
    neurologic: number;
    renal: number;
  };
  scarfScore: number;
  jonesCriteria: {
    major: {
      carditis: boolean;
      polyarthritis: boolean;
      chorea: boolean;
      erythema: boolean;
      nodules: boolean;
    };
    minor: {
      arthralgia: boolean;
      fever: boolean;
      esr: boolean;
      crp: boolean;
      pr: boolean;
    };
    strep: {
      aslo: boolean;
      culture: boolean;
      scarlet: boolean;
    };
  };
  ballardTab: 'neuromuscular' | 'physical';
  ballardScores: Record<string, number>;
  totalBodyWaterData: {
    gender: 'male' | 'female';
    age: string;
    weight: string;
    height: string;
  };
  cardiacOutputData: {
    vo2: string;
    cao2: string;
    cvo2: string;
    bsa: string;
  };
  ichData: {
    gcs: number;
    volume: number;
    age: number;
    infratentorial: number;
    ivh: number;
  };
  burnCalcData: {
    weight: number;
    zones: {
      head: boolean;
      torsoFront: boolean;
      torsoBack: boolean;
      leftArm: boolean;
      rightArm: boolean;
      perineum: boolean;
      leftLeg: boolean;
      rightLeg: boolean;
    };
  };
  pediatricBurnCalcData: {
    weight: number;
    parklandConstant: number;
    zones: {
      head: boolean;
      trunk: boolean;
      arms: boolean;
      legs: boolean;
    };
  };
  ransonData: {
    admission: {
      age: boolean;
      wbc: boolean;
      glucose: boolean;
      ast: boolean;
      ldh: boolean;
    };
    hours48: {
      hctDrop: boolean;
      bunIncrease: boolean;
      calcium: boolean;
      pao2: boolean;
      baseDeficit: boolean;
      fluidSequestration: boolean;
    };
  };
  bsaData: {
    weight: string;
    height: string;
  };
  pediatricDosageData: {
    weight: string;
    desiredDose: string;
    concentration: string;
  };
  naegeleSelectedDate: string | null;
  percentilesData: {
    gender: string;
    age: string;
    weight: string;
    height: string;
  };
  woodDownesCriteria: {
    wheezing: number;
    retractions: number;
    airEntry: number;
    respiratoryRate: number;
    heartRate: number;
    cyanosis: number;
  };
  dysnatremiaData: {
    gender: string;
    weight: number;
    ageGroup: string;
    currentNa: number;
    targetNa: number;
    infusionNa: number;
  };
  bicarbonateDeficitData: {
    weight: string;
    currentHCO3: string;
    targetHCO3: string;
  };
  meldData: {
    bilirubin: string;
    inr: string;
    creatinine: string;
    sodium: string;
    dialysis: boolean;
  };
  hollidayWeight: number | '';
  fineCriteria: {
    age: number;
    isFemale: boolean;
    isNursingHome: boolean;
    neoplasia: boolean;
    liverDisease: boolean;
    chf: boolean;
    cvd: boolean;
    renalDisease: boolean;
    alteredMentalStatus: boolean;
    respiratoryRate: boolean;
    systolicBP: boolean;
    temperature: boolean;
    pulse: boolean;
    ph: boolean;
    bun: boolean;
    sodium: boolean;
    glucose: boolean;
    hematocrit: boolean;
    po2: boolean;
    pleuralEffusion: boolean;
  };
  gestational: {
    furIso: string | null;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

export async function loadCalculatorState(): Promise<Partial<PersistedCalculatorState>> {
  try {
    const { value } = await Preferences.get({ key: CALCULATOR_STATE_KEY });
    if (!value) {
      return {};
    }

    const parsed = JSON.parse(value) as unknown;
    if (!isRecord(parsed)) {
      return {};
    }

    return parsed as Partial<PersistedCalculatorState>;
  } catch {
    return {};
  }
}

export async function saveCalculatorState(state: PersistedCalculatorState): Promise<void> {
  await Preferences.set({
    key: CALCULATOR_STATE_KEY,
    value: JSON.stringify(state),
  });
}

export async function clearCalculatorState(): Promise<void> {
  await Preferences.remove({ key: CALCULATOR_STATE_KEY });
}
