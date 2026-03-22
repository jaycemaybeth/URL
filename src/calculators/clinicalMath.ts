export type Gender = 'male' | 'female';
export type Race = 'other' | 'black';
export type EgfrFormula = 'CKD-EPI' | 'MDRD';

export function calculateBmi(weightKg: number, heightCm: number): number | null {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) {
    return null;
  }
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

export function calculateCockcroftGault(
  ageYears: number,
  weightKg: number,
  serumCreatinineMgDl: number,
  gender: Gender,
): number | null {
  if (
    !Number.isFinite(ageYears) ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(serumCreatinineMgDl) ||
    serumCreatinineMgDl <= 0
  ) {
    return null;
  }

  let result = ((140 - ageYears) * weightKg) / (72 * serumCreatinineMgDl);
  if (gender === 'female') {
    result *= 0.85;
  }
  return result;
}

export function calculateEgfr(
  ageYears: number,
  serumCreatinineMgDl: number,
  gender: Gender,
  race: Race,
  formula: EgfrFormula,
): number | null {
  if (!Number.isFinite(ageYears) || !Number.isFinite(serumCreatinineMgDl) || serumCreatinineMgDl <= 0) {
    return null;
  }

  if (formula === 'CKD-EPI') {
    const kappa = gender === 'female' ? 0.7 : 0.9;
    const alpha = gender === 'female' ? -0.329 : -0.411;
    const genderFactor = gender === 'female' ? 1.018 : 1;
    const raceFactor = race === 'black' ? 1.159 : 1;
    return (
      141 *
      Math.pow(Math.min(serumCreatinineMgDl / kappa, 1), alpha) *
      Math.pow(Math.max(serumCreatinineMgDl / kappa, 1), -1.209) *
      Math.pow(0.993, ageYears) *
      genderFactor *
      raceFactor
    );
  }

  const genderFactor = gender === 'female' ? 0.742 : 1;
  const raceFactor = race === 'black' ? 1.212 : 1;
  return 175 * Math.pow(serumCreatinineMgDl, -1.154) * Math.pow(ageYears, -0.203) * genderFactor * raceFactor;
}

export function getEgfrStage(egfr: number): { stage: string; desc: string } | null {
  if (!Number.isFinite(egfr) || egfr <= 0) return null;
  if (egfr >= 90) return { stage: 'G1', desc: 'Normal o elevado' };
  if (egfr >= 60) return { stage: 'G2', desc: 'Disminución ligera' };
  if (egfr >= 45) return { stage: 'G3a', desc: 'Disminución ligera a moderada' };
  if (egfr >= 30) return { stage: 'G3b', desc: 'Disminución moderada a grave' };
  if (egfr >= 15) return { stage: 'G4', desc: 'Disminución grave' };
  return { stage: 'G5', desc: 'Fallo renal' };
}

export function calculateQsofaScore(criteria: {
  alteredMental: boolean;
  respiratoryRate: boolean;
  systolicBP: boolean;
}): number {
  let score = 0;
  if (criteria.alteredMental) score += 1;
  if (criteria.respiratoryRate) score += 1;
  if (criteria.systolicBP) score += 1;
  return score;
}

export function getQsofaInterpretation(score: number): { risk: 'ALTO RIESGO' | 'BAJO RIESGO' } {
  return score >= 2 ? { risk: 'ALTO RIESGO' } : { risk: 'BAJO RIESGO' };
}

export function calculateCurb65Score(criteria: {
  confusion: boolean;
  urea: boolean;
  respiratoryRate: boolean;
  bloodPressure: boolean;
  age65: boolean;
}): number {
  let score = 0;
  if (criteria.confusion) score += 1;
  if (criteria.urea) score += 1;
  if (criteria.respiratoryRate) score += 1;
  if (criteria.bloodPressure) score += 1;
  if (criteria.age65) score += 1;
  return score;
}

export function getCurb65Interpretation(score: number): {
  label: 'Bajo riesgo' | 'Riesgo moderado' | 'Riesgo alto';
  sub: string;
} {
  if (score <= 1) {
    return { label: 'Bajo riesgo', sub: 'Considerar tratamiento ambulatorio' };
  }
  if (score === 2) {
    return { label: 'Riesgo moderado', sub: 'Considerar ingreso hospitalario' };
  }
  return { label: 'Riesgo alto', sub: 'Ingreso hospitalario urgente, valorar UCI' };
}

export function calculateApgarScore(criteria: {
  appearance: number;
  pulse: number;
  grimace: number;
  activity: number;
  respiration: number;
}): number {
  return criteria.appearance + criteria.pulse + criteria.grimace + criteria.activity + criteria.respiration;
}

export function getApgarInterpretation(score: number): {
  label: 'Recién nacido normal' | 'Dificultad moderada' | 'Dificultad severa';
} {
  if (score >= 7) return { label: 'Recién nacido normal' };
  if (score >= 4) return { label: 'Dificultad moderada' };
  return { label: 'Dificultad severa' };
}

export function calculateAlvaradoScore(criteria: {
  migratoryPain: boolean;
  anorexia: boolean;
  nauseaVomiting: boolean;
  rlqTenderness: boolean;
  reboundPain: boolean;
  elevatedTemp: boolean;
  leukocytosis: boolean;
  leftShift: boolean;
}): number {
  let score = 0;
  if (criteria.migratoryPain) score += 1;
  if (criteria.anorexia) score += 1;
  if (criteria.nauseaVomiting) score += 1;
  if (criteria.rlqTenderness) score += 2;
  if (criteria.reboundPain) score += 1;
  if (criteria.elevatedTemp) score += 1;
  if (criteria.leukocytosis) score += 2;
  if (criteria.leftShift) score += 1;
  return score;
}

export function getAlvaradoRisk(score: number): {
  label: 'Bajo Riesgo' | 'Probable (Riesgo Medio)' | 'Muy Probable';
  sub: string;
} {
  if (score <= 4) return { label: 'Bajo Riesgo', sub: 'Observación' };
  if (score <= 7) return { label: 'Probable (Riesgo Medio)', sub: 'Evaluación Quirúrgica' };
  return { label: 'Muy Probable', sub: 'Quirófano' };
}

export function calculateBishopScore(criteria: {
  dilation: number;
  effacement: number;
  station: number;
  consistency: number;
  position: number;
}): number {
  return criteria.dilation + criteria.effacement + criteria.station + criteria.consistency + criteria.position;
}

export function getBishopInterpretation(score: number): {
  label: 'Favorable' | 'Intermedio' | 'Desfavorable';
  sub: string;
} {
  if (score >= 8) return { label: 'Favorable', sub: 'Alta (>95%)' };
  if (score >= 6) return { label: 'Intermedio', sub: 'Moderada (80-90%)' };
  return { label: 'Desfavorable', sub: 'Baja (<50%)' };
}

export function calculateAnionGapCorrected(
  na: number,
  cl: number,
  hco3: number,
  albumin?: number,
): number | null {
  if (!Number.isFinite(na) || !Number.isFinite(cl) || !Number.isFinite(hco3)) {
    return null;
  }
  const effectiveAlbumin = Number.isFinite(albumin) ? (albumin as number) : 4.0;
  const ag = na - (cl + hco3);
  return ag + 2.5 * (4.0 - effectiveAlbumin);
}

export function calculateChildPughScore(criteria: {
  bilirubin: number;
  albumin: number;
  inr: number;
  ascites: number;
  encephalopathy: number;
}): number {
  return criteria.bilirubin + criteria.albumin + criteria.inr + criteria.ascites + criteria.encephalopathy;
}

export function getChildPughInterpretation(score: number): { class: 'Clase A' | 'Clase B' | 'Clase C' } {
  if (score <= 6) return { class: 'Clase A' };
  if (score <= 9) return { class: 'Clase B' };
  return { class: 'Clase C' };
}

export function calculateCapurroScore(criteria: {
  earShape: number;
  mammaryGland: number;
  nippleFormation: number;
  skinTexture: number;
  plantarCreases: number;
}): number {
  return (
    criteria.earShape +
    criteria.mammaryGland +
    criteria.nippleFormation +
    criteria.skinTexture +
    criteria.plantarCreases
  );
}

export function getCapurroInterpretation(weeks: number): string {
  if (weeks >= 42) return 'Postmaduro';
  if (weeks >= 37) return 'A Término';
  if (weeks >= 35) return 'Prematuro Leve';
  if (weeks >= 32) return 'Prematuro Moderado';
  return 'Prematuro Extremo';
}

export function calculateSilvermanScore(criteria: {
  chestRetraction: number;
  intercostalRetraction: number;
  xiphoidRetraction: number;
  nasalFlaring: number;
  expiratoryGrunt: number;
}): number {
  return (
    criteria.chestRetraction +
    criteria.intercostalRetraction +
    criteria.xiphoidRetraction +
    criteria.nasalFlaring +
    criteria.expiratoryGrunt
  );
}

export function getSilvermanInterpretation(score: number): {
  label: 'Sin dificultad' | 'Leve' | 'Moderada' | 'Severa';
  risk: string;
} {
  if (score === 0) return { label: 'Sin dificultad', risk: 'Nulo / Mínimo' };
  if (score <= 3) return { label: 'Leve', risk: 'Dificultad leve' };
  if (score <= 6) return { label: 'Moderada', risk: 'Dificultad moderada' };
  return { label: 'Severa', risk: 'Dificultad severa' };
}

export type ShockIndexBand = 'normal' | 'occult_shock' | 'severe_shock';

export function assessShockIndex(heartRate: number, systolicBp: number): { si: number; band: ShockIndexBand } | null {
  if (!Number.isFinite(heartRate) || !Number.isFinite(systolicBp) || systolicBp === 0) {
    return null;
  }

  const si = heartRate / systolicBp;
  if (si < 0.7) return { si, band: 'normal' };
  if (si < 0.9) return { si, band: 'occult_shock' };
  return { si, band: 'severe_shock' };
}

export function calculateWellsScore(criteria: {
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
}): number {
  let score = 0;
  if (criteria.activeCancer) score += 1;
  if (criteria.paralysis) score += 1;
  if (criteria.bedridden) score += 1;
  if (criteria.localizedTenderness) score += 1;
  if (criteria.entireLegSwollen) score += 1;
  if (criteria.calfSwelling) score += 1;
  if (criteria.pittingEdema) score += 1;
  if (criteria.collateralVeins) score += 1;
  if (criteria.previousDVT) score += 1;
  if (criteria.alternativeDiagnosis) score -= 2;
  return score;
}

export function getWellsProbability(score: number): { label: 'Baja' | 'Moderada' | 'Alta'; risk: string } {
  if (score <= 0) return { label: 'Baja', risk: '5%' };
  if (score <= 2) return { label: 'Moderada', risk: '17%' };
  return { label: 'Alta', risk: '17-85%' };
}

export function calculateFineScore(criteria: {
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
}): number {
  let score = criteria.age;
  if (criteria.isFemale) score -= 10;
  if (criteria.isNursingHome) score += 10;
  if (criteria.neoplasia) score += 30;
  if (criteria.liverDisease) score += 20;
  if (criteria.chf) score += 10;
  if (criteria.cvd) score += 10;
  if (criteria.renalDisease) score += 10;
  if (criteria.alteredMentalStatus) score += 20;
  if (criteria.respiratoryRate) score += 20;
  if (criteria.systolicBP) score += 20;
  if (criteria.temperature) score += 15;
  if (criteria.pulse) score += 10;
  if (criteria.ph) score += 30;
  if (criteria.bun) score += 20;
  if (criteria.sodium) score += 20;
  if (criteria.glucose) score += 10;
  if (criteria.hematocrit) score += 10;
  if (criteria.po2) score += 10;
  if (criteria.pleuralEffusion) score += 10;
  return score;
}

export function getFineClass(score: number): { class: 'I/II' | 'III' | 'IV' | 'V'; mortality: string } {
  if (score <= 70) return { class: 'I/II', mortality: '0.1-0.6%' };
  if (score <= 90) return { class: 'III', mortality: '0.9%' };
  if (score <= 130) return { class: 'IV', mortality: '9.3%' };
  return { class: 'V', mortality: '27.0%' };
}

export function calculatePsofaScore(criteria: {
  respiratory: number;
  coagulation: number;
  hepatic: number;
  cardiovascular: number;
  neurologic: number;
  renal: number;
}): number {
  return (
    criteria.respiratory +
    criteria.coagulation +
    criteria.hepatic +
    criteria.cardiovascular +
    criteria.neurologic +
    criteria.renal
  );
}

export function getPsofaInterpretation(score: number): {
  label: 'Sin disfunción' | 'Riesgo Bajo' | 'Riesgo Moderado' | 'Riesgo Alto';
} {
  if (score === 0) return { label: 'Sin disfunción' };
  if (score <= 2) return { label: 'Riesgo Bajo' };
  if (score <= 5) return { label: 'Riesgo Moderado' };
  return { label: 'Riesgo Alto' };
}

export function calculateRansonResult(data: {
  admission: Record<string, boolean>;
  hours48: Record<string, boolean>;
}): {
  score: number;
  risk: 'Riesgo Bajo' | 'Riesgo Moderado' | 'Riesgo Alto' | 'Riesgo Muy Alto';
  mortality: '1%' | '15%' | '40%' | '100%';
} {
  let score = 0;
  Object.values(data.admission).forEach((v) => {
    if (v) score += 1;
  });
  Object.values(data.hours48).forEach((v) => {
    if (v) score += 1;
  });

  if (score >= 7) return { score, risk: 'Riesgo Muy Alto', mortality: '100%' };
  if (score >= 5) return { score, risk: 'Riesgo Alto', mortality: '40%' };
  if (score >= 3) return { score, risk: 'Riesgo Moderado', mortality: '15%' };
  return { score, risk: 'Riesgo Bajo', mortality: '1%' };
}

export function calculateHollidaySegar(weightKg: number | ''): {
  step1: number;
  step2: number;
  step3: number;
  daily: number;
  hourly: number;
  drops: number;
  microDrops: number;
} | null {
  if (weightKg === '' || weightKg <= 0) return null;

  const w = Number(weightKg);
  let step1 = 0;
  let step2 = 0;
  let step3 = 0;

  if (w <= 10) {
    step1 = w * 100;
  } else if (w <= 20) {
    step1 = 1000;
    step2 = (w - 10) * 50;
  } else {
    step1 = 1000;
    step2 = 500;
    step3 = (w - 20) * 20;
  }

  const totalMl = step1 + step2 + step3;
  return {
    step1,
    step2,
    step3,
    daily: totalMl,
    hourly: totalMl / 24,
    drops: (totalMl / 24) / 3,
    microDrops: totalMl / 24,
  };
}

export function calculateDysnatremiaResult(data: {
  gender: 'male' | 'female';
  ageGroup: '<65' | '>=65';
  weight: number;
  currentNa: number;
  targetNa: number;
  infusionNa: number;
}): { tbw: number; changePerLiter: number; waterDeficit: number } {
  const tbwMultiplier =
    data.gender === 'male'
      ? (data.ageGroup === '<65' ? 0.6 : 0.5)
      : (data.ageGroup === '<65' ? 0.5 : 0.45);

  const tbw = (Number(data.weight) || 0) * tbwMultiplier;
  const currentNa = Number(data.currentNa) || 0;
  const targetNa = Number(data.targetNa) || 0;
  const infusionNa = Number(data.infusionNa) || 0;

  const changePerLiter = (infusionNa - currentNa) / (tbw + 1);

  let waterDeficit = 0;
  if (currentNa > targetNa && targetNa > 0) {
    waterDeficit = tbw * ((currentNa / targetNa) - 1);
  } else if (currentNa < targetNa && targetNa > 0) {
    waterDeficit = tbw * (1 - (currentNa / targetNa));
  }

  return { tbw, changePerLiter, waterDeficit };
}

export function calculateBicarbonateDeficit(
  weightKg: number,
  currentHco3: number,
  targetHco3: number,
): { totalDeficit: number; initialDose: number } | null {
  if (!Number.isFinite(weightKg) || !Number.isFinite(currentHco3) || !Number.isFinite(targetHco3)) {
    return null;
  }
  const totalDeficit = 0.5 * weightKg * (targetHco3 - currentHco3);
  const initialDose = totalDeficit * 0.5;
  return {
    totalDeficit: Math.max(0, totalDeficit),
    initialDose: Math.max(0, initialDose),
  };
}

export function calculateMeld(
  bilirubin: number,
  inr: number,
  creatinine: number,
  sodium: number | null,
  dialysis: boolean,
): { meld: number; meldNa: number | null } | null {
  if (!Number.isFinite(bilirubin) || !Number.isFinite(inr) || !Number.isFinite(creatinine)) {
    return null;
  }

  const adjBili = Math.max(1, bilirubin);
  const adjInr = Math.max(1, inr);
  let adjCreat = Math.max(1, creatinine);
  if (adjCreat > 4 || dialysis) {
    adjCreat = 4;
  }

  const meld = (3.78 * Math.log(adjBili)) + (11.2 * Math.log(adjInr)) + (9.57 * Math.log(adjCreat)) + 6.43;
  const roundedMeld = Math.round(meld);

  let meldNa: number | null = null;
  if (sodium !== null && Number.isFinite(sodium)) {
    const adjNa = Math.min(137, Math.max(125, sodium));
    const mNa = roundedMeld + 1.32 * (137 - adjNa) - (0.033 * roundedMeld * (137 - adjNa));
    meldNa = Math.round(mNa);
  }

  return { meld: roundedMeld, meldNa };
}
