export type View =
  | 'dashboard'
  | 'calculators'
  | 'vademecum'
  | 'history'
  | 'settings'
  | 'ekg'
  | 'radiology'
  | 'cardiology'
  | 'nephrology'
  | 'neurology'
  | 'heart_failure'
  | 'alvarado_score'
  | 'bishop_score'
  | 'mallampati_scale'
  | 'apgar_score'
  | 'curb65_score'
  | 'fine_score'
  | 'wells_score'
  | 'capurro_test'
  | 'silverman_score'
  | 'wood_downes_score'
  | 'holliday_segar'
  | 'meld_score'
  | 'naegele_rule'
  | 'child_pugh_score'
  | 'pediatric_dosage'
  | 'bsa_calculator'
  | 'gestational_age'
  | 'pediatric_glasgow'
  | 'glasgow_scale'
  | 'pediatric_percentiles'
  | 'nihss_score'
  | 'bmi_calculator'
  | 'creatinine_clearance'
  | 'tfg_calculator'
  | 'calcium_correction'
  | 'fena_calculator'
  | 'anion_gap'
  | 'cha2ds2_vasc'
  | 'free_water_deficit'
  | 'psofa_score'
  | 'scarf_score'
  | 'jones_criteria'
  | 'has_bled'
  | 'ballard_test'
  | 'neonatal_fluid'
  | 'urine_output'
  | 'map_calculator'
  | 'water_balance'
  | 'burn_calc'
  | 'pediatric_burn_calc'
  | 'ranson_criteria'
  | 'metabolic_acidosis'
  | 'bilirubin_calculator'
  | 'shock_index'
  | 'qsofa_score'
  | 'total_body_water'
  | 'cardiac_output'
  | 'qtc_calculator'
  | 'ich_score'
  | 'fisher_scale'
  | 'dysnatremia_management'
  | 'bicarbonate_deficit'
  | 'hunt_hess_scale'
  | 'lee_index'
  | 'braden_scale'
  | 'asa_status'
  | 'nsqip_risk'
  | 'caprini_score';

const HEADER_TITLES: Partial<Record<View, string>> = {
  history: 'Historial',
  settings: 'Ajustes',
  vademecum: 'Vademécum',
  calculators: 'Calculadoras Clínicas',
  radiology: 'Guía de Radiología',
  ekg: 'Electrocardiografía (ECG)',
  cardiology: 'Cardiología',
  neurology: 'Neurología',
  heart_failure: 'Insuficiencia Cardíaca',
  alvarado_score: 'Score de Alvarado',
  wood_downes_score: 'Wood-Downes-Ferrés',
  silverman_score: 'Escala de Silverman-Anderson',
  bishop_score: 'Índice de Bishop',
  mallampati_scale: 'Escala de Mallampati',
  apgar_score: 'Test de Apgar',
  curb65_score: 'Escala CURB-65',
  fine_score: 'Escala de FINE (PSI)',
  wells_score: 'Criterios de Wells (TVP)',
  capurro_test: 'Test de Capurro',
  has_bled: 'Escala HAS-BLED',
  naegele_rule: 'Regla de Naegele',
  meld_score: 'Score MELD',
  child_pugh_score: 'Score de Child-Pugh',
  pediatric_dosage: 'Calculadora de Dosis',
  bsa_calculator: 'Superficie Corporal',
  gestational_age: 'Edad Gestacional',
  bmi_calculator: 'Calculadora de IMC',
  creatinine_clearance: 'Aclaramiento de Creatinina',
  tfg_calculator: 'Tasa de Filtrado Glomerular',
  calcium_correction: 'Calcio Corregido',
  fena_calculator: 'FeNa (Excreción Fraccional de Na)',
  anion_gap: 'Brecha Aniónica (Anion Gap)',
  free_water_deficit: 'Déficit de Agua Libre',
  psofa_score: 'Escala de pSOFA',
  scarf_score: 'Escala de Scarf',
  jones_criteria: 'Criterios de Jones',
  ballard_test: 'Test de Ballard',
  braden_scale: 'Escala de Braden',
  asa_status: 'Estado Físico ASA',
  nsqip_risk: 'Riesgo Quirúrgico (NSQIP)',
  caprini_score: 'Score de Caprini',
  neonatal_fluid: 'Líquidos Neonatales',
  urine_output: 'Urine Output',
  map_calculator: 'MAP Calculator',
  water_balance: 'Water Balance',
  burn_calc: 'Burn Calculator',
  pediatric_burn_calc: 'Pediatric Burn Calc',
  ranson_criteria: 'Ranson Criteria',
  shock_index: 'Índice de Choque',
  qsofa_score: 'qSOFA Score',
  total_body_water: 'Agua Corporal Total',
  cardiac_output: 'Gasto Cardíaco',
  lee_index: 'Índice de Lee (RCRI)',
  qtc_calculator: 'Intervalo QTc',
  ich_score: 'ICH Score',
  fisher_scale: 'Escala de Fisher',
  hunt_hess_scale: 'Escala de Hunt y Hess',
  glasgow_scale: 'Escala de Glasgow',
  nihss_score: 'Escala NIHSS',
  dysnatremia_management: 'Manejo de Disnatsemias',
  bicarbonate_deficit: 'Déficit de Bicarbonato',
  bilirubin_calculator: 'Bilirrubina Neonatal',
  nephrology: 'Nefrología',
};

const HEADER_SUBTITLES: Partial<Record<View, string>> = {
  heart_failure: 'CIE-10: I50.9',
  alvarado_score: 'Apendicitis Aguda',
  bishop_score: 'Madurez Cervical',
  mallampati_scale: 'Valoración Vía Aérea',
  apgar_score: 'Escala de Apgar',
  curb65_score: 'Neumonía Adquirida',
  fine_score: 'Índice de Severidad',
  wells_score: 'Trombosis Venosa Profunda',
  capurro_test: 'Evaluación de la Edad Gestacional',
  has_bled: 'Riesgo de Sangrado',
  neonatal_fluid: 'Líquidos Neonatales',
  urine_output: 'Cuantificación de Diuresis',
  nephrology: 'Nefrología Clínica',
  neurology: 'Neurología Clínica',
  map_calculator: 'Presión Arterial Media',
  water_balance: 'Balance Hídrico',
  burn_calc: 'Quemaduras (Parkland)',
  pediatric_burn_calc: 'Quemaduras Pediátricas',
  ranson_criteria: 'Criterios de Ranson',
  naegele_rule: 'Fecha Probable de Parto',
  wood_downes_score: 'Bronquiolitis',
  silverman_score: 'Neonatología',
  holliday_segar: 'Líquidos de Mantenimiento',
  meld_score: 'Enfermedad Hepática Terminal',
  child_pugh_score: 'Función Hepática',
  pediatric_dosage: 'Dosis de Medicamentos',
  bsa_calculator: 'Superficie Corporal',
  gestational_age: 'Semanas de Embarazo',
  bmi_calculator: 'Índice de Masa Corporal',
  creatinine_clearance: 'Ecuación de Cockcroft-Gault',
  tfg_calculator: 'Tasa de Filtrado Glomerular',
  calcium_correction: 'Ajuste por Albúmina',
  fena_calculator: 'Diferenciación de Falla Renal',
  anion_gap: 'Evaluación de Acidosis Metabólica',
  free_water_deficit: 'Hipernatremia',
  psofa_score: 'Sepsis Pediátrica',
  scarf_score: 'Madurez Neuromuscular',
  jones_criteria: 'Fiebre Reumática',
  ballard_test: 'Evaluación de Madurez',
  asa_status: 'Clasificación ASA',
  nsqip_risk: 'Calculadora Universal de Riesgo',
  caprini_score: 'Riesgo de ETEV',
  braden_scale: 'Riesgo de Úlceras por Presión',
  shock_index: 'Shock Index (FC/PAS)',
  qsofa_score: 'Sepsis (Fuera de UCI)',
  total_body_water: 'Fórmula de Watson',
  cardiac_output: 'Principio de Fick',
  lee_index: 'Cardiología Perioperatoria',
  qtc_calculator: 'Bazett, Fridericia, Framingham',
  ich_score: 'Hemorragia Intracerebral',
  fisher_scale: 'Hemorragia Subaracnoidea',
  hunt_hess_scale: 'Hemorragia Subaracnoidea',
  glasgow_scale: 'Nivel de Conciencia',
  nihss_score: 'Accidente Cerebrovascular',
  dysnatremia_management: 'Fórmula de Adrogué-Madias',
  bicarbonate_deficit: 'Metabolismo / Electrolitos',
  bilirubin_calculator: 'Curvas AAP 2022',
};

const BACK_TARGETS: Partial<Record<View, View>> = {
  heart_failure: 'cardiology',
  alvarado_score: 'calculators',
  bishop_score: 'calculators',
  mallampati_scale: 'calculators',
  apgar_score: 'calculators',
  curb65_score: 'calculators',
  fine_score: 'calculators',
  wells_score: 'calculators',
  capurro_test: 'calculators',
  has_bled: 'calculators',
  neonatal_fluid: 'calculators',
  urine_output: 'calculators',
  map_calculator: 'calculators',
  water_balance: 'calculators',
  burn_calc: 'calculators',
  pediatric_burn_calc: 'calculators',
  ranson_criteria: 'calculators',
  silverman_score: 'calculators',
  naegele_rule: 'calculators',
  wood_downes_score: 'calculators',
  holliday_segar: 'calculators',
  meld_score: 'calculators',
  child_pugh_score: 'calculators',
  pediatric_dosage: 'calculators',
  bsa_calculator: 'calculators',
  gestational_age: 'calculators',
  bmi_calculator: 'calculators',
  creatinine_clearance: 'nephrology',
  tfg_calculator: 'nephrology',
  calcium_correction: 'nephrology',
  fena_calculator: 'nephrology',
  anion_gap: 'nephrology',
  free_water_deficit: 'nephrology',
  psofa_score: 'calculators',
  scarf_score: 'calculators',
  jones_criteria: 'calculators',
  ballard_test: 'calculators',
  asa_status: 'dashboard',
  nsqip_risk: 'dashboard',
  caprini_score: 'dashboard',
  braden_scale: 'calculators',
  shock_index: 'calculators',
  qsofa_score: 'calculators',
  total_body_water: 'calculators',
  cardiac_output: 'cardiology',
  lee_index: 'cardiology',
  qtc_calculator: 'cardiology',
  ich_score: 'neurology',
  fisher_scale: 'neurology',
  hunt_hess_scale: 'neurology',
  glasgow_scale: 'neurology',
  nihss_score: 'neurology',
  dysnatremia_management: 'calculators',
  bicarbonate_deficit: 'calculators',
  bilirubin_calculator: 'calculators',
  nephrology: 'dashboard',
  neurology: 'dashboard',
};

export function getHeaderTitle(view: View): string {
  return HEADER_TITLES[view] ?? 'MedSeal+';
}

export function getHeaderSubtitle(view: View): string | undefined {
  return HEADER_SUBTITLES[view];
}

export function getBackTarget(view: View): View | undefined {
  if (view === 'dashboard') {
    return undefined;
  }
  return BACK_TARGETS[view] ?? 'dashboard';
}
