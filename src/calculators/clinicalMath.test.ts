import { describe, expect, it } from 'vitest';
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
} from './clinicalMath';
import { clinicalFixtures } from './clinicalFixtures';

describe('clinicalMath', () => {
  it('calcula IMC correctamente', () => {
    const result = calculateBmi(70, 175);
    expect(result).not.toBeNull();
    expect(result as number).toBeCloseTo(22.857, 3);
  });

  it('retorna null en IMC inválido', () => {
    expect(calculateBmi(0, 170)).toBeNull();
    expect(calculateBmi(70, 0)).toBeNull();
  });

  it('calcula Cockcroft-Gault en hombre y mujer', () => {
    const male = calculateCockcroftGault(65, 70, 1.2, 'male');
    const female = calculateCockcroftGault(65, 70, 1.2, 'female');
    expect(male).not.toBeNull();
    expect(female).not.toBeNull();
    expect(male as number).toBeCloseTo(60.764, 3);
    expect(female as number).toBeCloseTo((male as number) * 0.85, 3);
  });

  it('calcula qSOFA', () => {
    expect(calculateQsofaScore({ alteredMental: false, respiratoryRate: false, systolicBP: false })).toBe(0);
    expect(calculateQsofaScore({ alteredMental: true, respiratoryRate: true, systolicBP: false })).toBe(2);
    expect(calculateQsofaScore({ alteredMental: true, respiratoryRate: true, systolicBP: true })).toBe(3);
  });

  it('interpreta qSOFA', () => {
    expect(getQsofaInterpretation(0).risk).toBe('BAJO RIESGO');
    expect(getQsofaInterpretation(2).risk).toBe('ALTO RIESGO');
  });

  it('calcula e interpreta CURB-65', () => {
    const score = calculateCurb65Score({
      confusion: true,
      urea: true,
      respiratoryRate: false,
      bloodPressure: false,
      age65: true,
    });
    expect(score).toBe(3);
    expect(getCurb65Interpretation(score).label).toBe('Riesgo alto');
    expect(getCurb65Interpretation(2).label).toBe('Riesgo moderado');
    expect(getCurb65Interpretation(1).label).toBe('Bajo riesgo');
  });

  it('calcula e interpreta APGAR', () => {
    expect(calculateApgarScore({ appearance: 2, pulse: 2, grimace: 2, activity: 2, respiration: 2 })).toBe(10);
    expect(getApgarInterpretation(8).label).toBe('Recién nacido normal');
    expect(getApgarInterpretation(5).label).toBe('Dificultad moderada');
    expect(getApgarInterpretation(3).label).toBe('Dificultad severa');
  });

  it('calcula Alvarado y riesgo', () => {
    const score = calculateAlvaradoScore({
      migratoryPain: true,
      anorexia: true,
      nauseaVomiting: true,
      rlqTenderness: true,
      reboundPain: false,
      elevatedTemp: true,
      leukocytosis: true,
      leftShift: false,
    });
    expect(score).toBe(8);
    expect(getAlvaradoRisk(score).label).toBe('Muy Probable');
    expect(getAlvaradoRisk(6).label).toBe('Probable (Riesgo Medio)');
    expect(getAlvaradoRisk(3).label).toBe('Bajo Riesgo');
  });

  it('calcula Bishop y su interpretación', () => {
    expect(calculateBishopScore({ dilation: 2, effacement: 2, station: 1, consistency: 1, position: 1 })).toBe(7);
    expect(getBishopInterpretation(9).label).toBe('Favorable');
    expect(getBishopInterpretation(6).label).toBe('Intermedio');
    expect(getBishopInterpretation(4).label).toBe('Desfavorable');
  });

  it('calcula anion gap corregido con albumina default y explícita', () => {
    const base = calculateAnionGapCorrected(140, 104, 24);
    const corrected = calculateAnionGapCorrected(140, 104, 24, 2);
    expect(base).toBe(12);
    expect(corrected).toBe(17);
  });

  it('calcula TFG con CKD-EPI y MDRD', () => {
    const ckd = calculateEgfr(60, 1.2, 'male', 'other', 'CKD-EPI');
    const mdrd = calculateEgfr(60, 1.2, 'male', 'other', 'MDRD');
    expect(ckd).not.toBeNull();
    expect(mdrd).not.toBeNull();
    expect(ckd as number).toBeGreaterThan(0);
    expect(mdrd as number).toBeGreaterThan(0);
  });

  it('clasifica estadio de TFG', () => {
    expect(getEgfrStage(95)?.stage).toBe('G1');
    expect(getEgfrStage(62)?.stage).toBe('G2');
    expect(getEgfrStage(48)?.stage).toBe('G3a');
    expect(getEgfrStage(20)?.stage).toBe('G4');
    expect(getEgfrStage(10)?.stage).toBe('G5');
  });

  it('clasifica indice de choque por bandas', () => {
    expect(assessShockIndex(60, 100)?.band).toBe('normal');
    expect(assessShockIndex(80, 100)?.band).toBe('occult_shock');
    expect(assessShockIndex(110, 100)?.band).toBe('severe_shock');
  });

  it('calcula MELD y MELD-Na', () => {
    const result = calculateMeld(3.2, 1.8, 2.0, 130, false);
    expect(result).not.toBeNull();
    expect(result?.meld).toBeGreaterThan(0);
    expect(result?.meldNa).toBeTypeOf('number');
  });

  it('calcula Child-Pugh y su clase', () => {
    const score = calculateChildPughScore({
      bilirubin: 2,
      albumin: 2,
      inr: 2,
      ascites: 2,
      encephalopathy: 2,
    });
    expect(score).toBe(10);
    expect(getChildPughInterpretation(score).class).toBe('Clase C');
    expect(getChildPughInterpretation(6).class).toBe('Clase A');
    expect(getChildPughInterpretation(8).class).toBe('Clase B');
  });

  it('calcula Capurro y clasificación por semanas', () => {
    const score = calculateCapurroScore({
      earShape: 4,
      mammaryGland: 4,
      nippleFormation: 4,
      skinTexture: 4,
      plantarCreases: 4,
    });
    const weeks = (score + 204) / 7;
    expect(weeks).toBeGreaterThanOrEqual(32);
    expect(getCapurroInterpretation(42)).toBe('Postmaduro');
    expect(getCapurroInterpretation(37)).toBe('A Término');
    expect(getCapurroInterpretation(33)).toBe('Prematuro Moderado');
  });

  it('calcula Silverman y su interpretación', () => {
    expect(calculateSilvermanScore({
      chestRetraction: 0,
      intercostalRetraction: 0,
      xiphoidRetraction: 0,
      nasalFlaring: 0,
      expiratoryGrunt: 0,
    })).toBe(0);
    expect(getSilvermanInterpretation(0).label).toBe('Sin dificultad');
    expect(getSilvermanInterpretation(2).label).toBe('Leve');
    expect(getSilvermanInterpretation(5).label).toBe('Moderada');
    expect(getSilvermanInterpretation(8).label).toBe('Severa');
  });

  it('calcula Wells y su probabilidad', () => {
    const score = calculateWellsScore({
      activeCancer: true,
      paralysis: false,
      bedridden: true,
      localizedTenderness: false,
      entireLegSwollen: true,
      calfSwelling: false,
      pittingEdema: false,
      collateralVeins: false,
      previousDVT: false,
      alternativeDiagnosis: false,
    });
    expect(score).toBe(3);
    expect(getWellsProbability(score).label).toBe('Alta');
    expect(getWellsProbability(1).label).toBe('Moderada');
    expect(getWellsProbability(0).label).toBe('Baja');
  });

  it('calcula FINE y clasificación', () => {
    const score = calculateFineScore({
      age: 70,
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
    });
    expect(score).toBe(70);
    expect(getFineClass(score).class).toBe('I/II');
    expect(getFineClass(95).class).toBe('IV');
    expect(getFineClass(140).class).toBe('V');
  });

  it('calcula pSOFA e interpretación', () => {
    const score = calculatePsofaScore({
      respiratory: 1,
      coagulation: 1,
      hepatic: 0,
      cardiovascular: 0,
      neurologic: 1,
      renal: 1,
    });
    expect(score).toBe(4);
    expect(getPsofaInterpretation(score).label).toBe('Riesgo Moderado');
    expect(getPsofaInterpretation(0).label).toBe('Sin disfunción');
  });

  it('calcula Ranson con riesgo y mortalidad', () => {
    const result = calculateRansonResult({
      admission: { a: true, b: true, c: true, d: true, e: false },
      hours48: { a: true, b: false, c: false, d: false, e: false, f: false },
    });
    expect(result.score).toBe(5);
    expect(result.risk).toBe('Riesgo Alto');
    expect(result.mortality).toBe('40%');
  });

  it('calcula Holliday-Segar', () => {
    const result10 = calculateHollidaySegar(10);
    expect(result10?.daily).toBe(1000);
    const result25 = calculateHollidaySegar(25);
    expect(result25?.daily).toBe(1600);
    expect(calculateHollidaySegar('')).toBeNull();
  });

  it('calcula resultado de dysnatremia', () => {
    const result = calculateDysnatremiaResult({
      gender: 'male',
      ageGroup: '<65',
      weight: 70,
      currentNa: 125,
      targetNa: 135,
      infusionNa: 154,
    });
    expect(result.tbw).toBeCloseTo(42, 4);
    expect(result.changePerLiter).toBeGreaterThan(0);
    expect(result.waterDeficit).toBeGreaterThan(0);
  });

  it('calcula déficit de bicarbonato', () => {
    const result = calculateBicarbonateDeficit(70, 12, 24);
    expect(result?.totalDeficit).toBe(420);
    expect(result?.initialDose).toBe(210);
    expect(calculateBicarbonateDeficit(Number.NaN, 12, 24)).toBeNull();
  });

  it('respeta límites de estadios TFG', () => {
    expect(getEgfrStage(90)?.stage).toBe('G1');
    expect(getEgfrStage(89.99)?.stage).toBe('G2');
    expect(getEgfrStage(60)?.stage).toBe('G2');
    expect(getEgfrStage(59.99)?.stage).toBe('G3a');
    expect(getEgfrStage(45)?.stage).toBe('G3a');
    expect(getEgfrStage(44.99)?.stage).toBe('G3b');
    expect(getEgfrStage(30)?.stage).toBe('G3b');
    expect(getEgfrStage(29.99)?.stage).toBe('G4');
    expect(getEgfrStage(15)?.stage).toBe('G4');
    expect(getEgfrStage(14.99)?.stage).toBe('G5');
  });

  it('respeta límites de interpretación Child-Pugh', () => {
    expect(getChildPughInterpretation(6).class).toBe('Clase A');
    expect(getChildPughInterpretation(7).class).toBe('Clase B');
    expect(getChildPughInterpretation(9).class).toBe('Clase B');
    expect(getChildPughInterpretation(10).class).toBe('Clase C');
  });

  it('respeta límites de probabilidad Wells', () => {
    expect(getWellsProbability(0).label).toBe('Baja');
    expect(getWellsProbability(1).label).toBe('Moderada');
    expect(getWellsProbability(2).label).toBe('Moderada');
    expect(getWellsProbability(3).label).toBe('Alta');
  });

  it('evalúa fixture de sepsis de forma consistente', () => {
    const low = clinicalFixtures.sepsisScreen.lowRisk;
    const high = clinicalFixtures.sepsisScreen.highRisk;

    const lowScore = calculateQsofaScore(low);
    const highScore = calculateQsofaScore(high);

    expect(lowScore).toBe(low.expectedScore);
    expect(highScore).toBe(high.expectedScore);
    expect(getQsofaInterpretation(lowScore).risk).toBe('BAJO RIESGO');
    expect(getQsofaInterpretation(highScore).risk).toBe('ALTO RIESGO');
  });

  it('evalúa fixture renal con fórmulas esperadas', () => {
    const borderline = clinicalFixtures.renal.borderlineG2;
    const severe = clinicalFixtures.renal.severeFailure;

    const egfrBorderline = calculateEgfr(
      borderline.age,
      borderline.serumCreatinine,
      borderline.gender,
      borderline.race,
      borderline.formula,
    );
    const egfrSevere = calculateEgfr(
      severe.age,
      severe.serumCreatinine,
      severe.gender,
      severe.race,
      severe.formula,
    );

    expect(egfrBorderline).not.toBeNull();
    expect(egfrSevere).not.toBeNull();
    expect(getEgfrStage(egfrBorderline as number)?.stage).toBe('G2');
    expect(getEgfrStage(egfrSevere as number)?.stage).toBe('G5');
  });

  it('evalúa fixtures de hepatopatía y pancreatitis', () => {
    const a = clinicalFixtures.liver.childPughA;
    const c = clinicalFixtures.liver.childPughC;
    const scoreA = calculateChildPughScore(a);
    const scoreC = calculateChildPughScore(c);
    expect(getChildPughInterpretation(scoreA).class).toBe(a.expected);
    expect(getChildPughInterpretation(scoreC).class).toBe(c.expected);

    const ransonLow = calculateRansonResult(clinicalFixtures.pancreatitis.low);
    const ransonHigh = calculateRansonResult(clinicalFixtures.pancreatitis.high);
    expect(ransonLow.risk).toBe('Riesgo Bajo');
    expect(ransonHigh.risk).toBe('Riesgo Muy Alto');
  });

  it('aplica regla de creatinina en dialisis', () => {
    const withDialysis = calculateMeld(2, 1.5, 1.1, 132, true);
    const withoutDialysis = calculateMeld(2, 1.5, 1.1, 132, false);
    expect(withDialysis).not.toBeNull();
    expect(withoutDialysis).not.toBeNull();
    expect((withDialysis as { meld: number }).meld).toBeGreaterThan((withoutDialysis as { meld: number }).meld);
  });
});
