export const clinicalFixtures = {
  sepsisScreen: {
    lowRisk: { alteredMental: false, respiratoryRate: false, systolicBP: false, expectedScore: 0 },
    highRisk: { alteredMental: true, respiratoryRate: true, systolicBP: false, expectedScore: 2 },
  },
  renal: {
    borderlineG2: {
      age: 60,
      serumCreatinine: 1.2,
      gender: 'male' as const,
      race: 'other' as const,
      formula: 'CKD-EPI' as const,
    },
    severeFailure: {
      age: 72,
      serumCreatinine: 4.5,
      gender: 'female' as const,
      race: 'other' as const,
      formula: 'MDRD' as const,
    },
  },
  liver: {
    childPughA: { bilirubin: 1, albumin: 1, inr: 1, ascites: 1, encephalopathy: 1, expected: 'Clase A' as const },
    childPughC: { bilirubin: 3, albumin: 3, inr: 3, ascites: 3, encephalopathy: 3, expected: 'Clase C' as const },
  },
  pancreatitis: {
    low: {
      admission: { age: false, wbc: false, glucose: false, ast: false, ldh: false },
      hours48: { hctDrop: false, bunIncrease: false, calcium: false, pao2: false, baseDeficit: false, fluidSequestration: false },
    },
    high: {
      admission: { age: true, wbc: true, glucose: true, ast: true, ldh: true },
      hours48: { hctDrop: true, bunIncrease: true, calcium: true, pao2: true, baseDeficit: true, fluidSequestration: true },
    },
  },
};
