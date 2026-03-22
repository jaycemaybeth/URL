import type { View } from '../navigation';

type CalculatorsHomeViewProps = {
  onSelectView: (view: View) => void;
};

export function CalculatorsHomeView({ onSelectView }: CalculatorsHomeViewProps) {
  return (
    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-32">
      <div className="px-6 pt-6 mb-8">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <span className="material-symbols-outlined text-slate-400 group-focus-within:text-blue-600 transition-colors">search</span>
          </div>
          <input
            className="w-full bg-white dark:bg-slate-900 border-none rounded-xl py-4 pl-12 pr-4 shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 focus:ring-2 focus:ring-blue-600/20 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 font-medium outline-none"
            placeholder="Buscar calculadoras, scores o especialidades..."
            type="text"
          />
        </div>
        <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar pb-2">
          <button className="bg-blue-600 text-white px-5 py-2 rounded-full text-xs font-bold whitespace-nowrap tracking-wide">TODAS</button>
          <button className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 px-5 py-2 rounded-full text-xs font-bold whitespace-nowrap tracking-wide hover:border-blue-600 transition-colors">FAVORITOS</button>
          <button className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 px-5 py-2 rounded-full text-xs font-bold whitespace-nowrap tracking-wide hover:border-blue-600 transition-colors">RECIENTES</button>
        </div>
      </div>

      <div className="px-6 space-y-12">
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Medicina General</h2>
            <span className="text-[10px] font-bold bg-blue-50 dark:bg-blue-900/20 text-blue-600 px-2 py-0.5 rounded uppercase tracking-wider">6 ítems</span>
          </div>
          <div className="space-y-3">
            {[
              { name: 'Índice de Masa Corporal (IMC)', desc: 'Relación peso/talla (OMS)', icon: 'scale', id: 'bmi_calculator', color: 'text-blue-600 bg-blue-50' },
              { name: 'Cuantificación de Diuresis', desc: 'Gasto urinario (ml/kg/h)', icon: 'blood_pressure', id: 'urine_output', color: 'text-blue-600 bg-blue-50' },
              { name: 'Presión Arterial Media (PAM)', desc: 'Mean Arterial Pressure (MAP)', icon: 'speed', id: 'map_calculator', color: 'text-blue-600 bg-blue-50' },
              { name: 'Balance Hídrico', desc: 'Water Balance (24h)', icon: 'opacity', id: 'water_balance', color: 'text-blue-600 bg-blue-50' },
              { name: 'Agua Corporal Total (ACT)', desc: 'Fórmula de Watson', icon: 'water_drop', id: 'total_body_water', color: 'text-blue-600 bg-blue-50' },
              { name: 'Índice de Choque', desc: 'Shock Index (FC/PAS)', icon: 'vital_signs', id: 'shock_index', color: 'text-blue-600 bg-blue-50' },
            ].map((item) => (
              <div
                key={item.name}
                onClick={() => onSelectView(item.id as View)}
                className="bg-white dark:bg-slate-900 rounded-xl p-4 flex items-center justify-between border border-transparent hover:border-blue-600/20 transition-all cursor-pointer group shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color} group-hover:bg-blue-600 group-hover:text-white transition-colors`}>
                    <span className="material-symbols-outlined">{item.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">{item.name}</h3>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-300 group-hover:text-blue-600">chevron_right</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Nefrología</h2>
              <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 px-2 py-0.5 rounded uppercase tracking-wider">5 ítems</span>
            </div>
            <button
              onClick={() => onSelectView('nephrology')}
              className="text-emerald-600 text-xs font-semibold flex items-center gap-1"
            >
              Ver todos <span className="material-symbols-outlined text-sm">chevron_right</span>
            </button>
          </div>
          <div className="space-y-3">
            {[
              { name: 'TFG (CKD-EPI)', desc: 'Estimación de Tasa de Filtrado Glomerular', icon: 'water_drop', color: 'text-emerald-600 bg-emerald-50', id: 'tfg_calculator' },
              { name: 'Aclaramiento de Creatinina', desc: 'Ecuación de Cockcroft-Gault', icon: 'experiment', color: 'text-emerald-600 bg-emerald-50', id: 'creatinine_clearance' },
              { name: 'Corrección de Calcio', desc: 'Ajuste por niveles de Albúmina', icon: 'science', color: 'text-emerald-600 bg-emerald-50', id: 'calcium_correction' },
              { name: 'FeNa (Excreción de Na)', desc: 'Fracción de Excreción de Sodio', icon: 'water_drop', color: 'text-emerald-600 bg-emerald-50', id: 'fena_calculator' },
              { name: 'Brecha Aniónica', desc: 'Anion Gap y Gap-Gap', icon: 'science', color: 'text-emerald-600 bg-emerald-50', id: 'anion_gap' },
            ].map((item) => (
              <div
                key={item.name}
                onClick={() => onSelectView(item.id as View)}
                className="bg-white dark:bg-slate-900 rounded-xl p-4 flex items-center justify-between border border-transparent hover:border-blue-600/20 transition-all cursor-pointer group shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color} group-hover:bg-emerald-500 group-hover:text-white transition-colors`}>
                    <span className="material-symbols-outlined">{item.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">{item.name}</h3>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-300 group-hover:text-blue-600">chevron_right</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-red-500 rounded-full"></div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Cardiología</h2>
              <span className="text-[10px] font-bold bg-red-50 dark:bg-red-900/20 text-red-600 px-2 py-0.5 rounded uppercase tracking-wider">5 ítems</span>
            </div>
            <button
              onClick={() => onSelectView('cardiology')}
              className="text-red-600 text-xs font-semibold flex items-center gap-1"
            >
              Ver todos <span className="material-symbols-outlined text-sm">chevron_right</span>
            </button>
          </div>
          <div className="space-y-3">
            {[
              { name: 'CHA2DS2-VASc', desc: 'Riesgo de ACV en Fibrilación Auricular', icon: 'heart_check', color: 'text-red-600 bg-red-50', id: 'cha2ds2_vasc' },
              { name: 'HAS-BLED', desc: 'Score de riesgo de sangrado mayor', icon: 'warning', color: 'text-red-600 bg-red-50', id: 'has_bled' },
              { name: 'Gasto Cardíaco (Fick)', desc: 'Evaluación Hemodinámica', icon: 'monitor_heart', color: 'text-red-600 bg-red-50', id: 'cardiac_output' },
              { name: 'Intervalo QTc', desc: 'Bazett, Fridericia, Framingham', icon: 'ecg', color: 'text-red-600 bg-red-50', id: 'qtc_calculator' },
              { name: 'Criterios de Jones', desc: 'Diagnóstico de Fiebre Reumática', icon: 'stethoscope', color: 'text-red-600 bg-red-50', id: 'jones_criteria' },
            ].map((item) => (
              <div
                key={item.name}
                onClick={() => onSelectView(item.id as View)}
                className="bg-white dark:bg-slate-900 rounded-xl p-4 flex items-center justify-between border border-transparent hover:border-blue-600/20 transition-all cursor-pointer group shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color} group-hover:bg-red-500 group-hover:text-white transition-colors`}>
                    <span className="material-symbols-outlined">{item.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">{item.name}</h3>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-300 group-hover:text-blue-600">chevron_right</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-6 bg-purple-500 rounded-full"></div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Pediatría y Neonatología</h2>
            <span className="text-[10px] font-bold bg-purple-50 dark:bg-purple-900/20 text-purple-600 px-2 py-0.5 rounded uppercase tracking-wider">13 ítems</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { name: 'Test de APGAR', icon: 'child_care', id: 'apgar_score' },
              { name: 'Glasgow Pediátrico', icon: 'psychology', id: 'pediatric_glasgow' },
              { name: 'Percentiles OMS', icon: 'monitoring', id: 'pediatric_percentiles' },
              { name: 'Dosis Pediátrica', icon: 'medical_services', id: 'pediatric_dosage' },
              { name: 'Superficie Corporal', icon: 'straighten', id: 'bsa_calculator' },
              { name: 'Test de Capurro', icon: 'straighten', id: 'capurro_test' },
              { name: 'Test de Ballard', icon: 'baby_changing_station', id: 'ballard_test' },
              { name: 'Silverman-Andersen', icon: 'air', id: 'silverman_score' },
              { name: 'Wood-Downes-Ferrés', icon: 'respiratory_rate', id: 'wood_downes_score' },
              { name: 'Holliday-Segar', icon: 'water_drop', id: 'holliday_segar' },
              { name: 'Líquidos Neonatales', icon: 'clinical_notes', id: 'neonatal_fluid' },
              { name: 'Escala de pSOFA', icon: 'emergency', id: 'psofa_score' },
              { name: 'Test de Scarf', icon: 'baby_changing_station', id: 'scarf_score' },
              { name: 'Bilirrubina Neonatal', icon: 'biotech', id: 'bilirubin_calculator' },
              { name: 'Índice de Choque', icon: 'vital_signs', id: 'shock_index' },
              { name: 'Criterios de Jones', icon: 'stethoscope', id: 'jones_criteria' },
              { name: 'Quemaduras Pediátricas', icon: 'water_drop', id: 'pediatric_burn_calc' },
            ].map((item) => (
              <div
                key={item.name}
                onClick={() => onSelectView(item.id as View)}
                className="bg-white dark:bg-slate-900 rounded-xl p-4 flex items-center justify-between border border-slate-100 dark:border-slate-800 hover:border-blue-600/20 transition-all cursor-pointer group shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-900/20 text-purple-600 flex items-center justify-center group-hover:bg-purple-500 group-hover:text-white transition-all">
                    <span className="material-symbols-outlined text-lg">{item.icon}</span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{item.name}</h3>
                </div>
                <span className="material-symbols-outlined text-slate-300 text-lg group-hover:text-blue-600">chevron_right</span>
              </div>
            ))}
            <div className="bg-slate-100 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3 flex items-center justify-center text-slate-400 text-[10px] font-bold uppercase tracking-widest col-span-1 md:col-span-2">
              +8 scores pediátricos adicionales
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-6 bg-pink-500 rounded-full"></div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Obstetricia y Ginecología</h2>
            <span className="text-[10px] font-bold bg-pink-50 dark:bg-pink-900/20 text-pink-600 px-2 py-0.5 rounded uppercase tracking-wider">2 ítems</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { name: 'Índice de Bishop', icon: 'pregnant_woman', desc: 'Evaluación de madurez cervical', id: 'bishop_score' },
              { name: 'Regla de Naegele', icon: 'calendar_today', desc: 'Fecha Probable de Parto', id: 'naegele_rule' },
              { name: 'Edad Gestacional', icon: 'event_repeat', desc: 'Semanas de embarazo por FUR', id: 'gestational_age' },
            ].map((item) => (
              <div
                key={item.name}
                onClick={() => onSelectView(item.id as View)}
                className="bg-white dark:bg-slate-900 rounded-xl p-4 flex items-center justify-between border border-slate-100 dark:border-slate-800 hover:border-blue-600/20 transition-all cursor-pointer group shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-50 dark:bg-pink-900/20 text-pink-600 flex items-center justify-center group-hover:bg-pink-500 group-hover:text-white transition-all">
                    <span className="material-symbols-outlined text-lg">{item.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{item.name}</h3>
                    <p className="text-[10px] text-slate-500">{item.desc}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-300 text-lg group-hover:text-blue-600">chevron_right</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-6 bg-blue-500 rounded-full"></div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Neurología</h2>
            <span className="text-[10px] font-bold bg-blue-50 dark:bg-blue-900/20 text-blue-600 px-2 py-0.5 rounded uppercase tracking-wider">5 ítems</span>
          </div>
          <div className="space-y-3">
            {[
              { name: 'Escala de Coma de Glasgow', desc: 'Evaluación del nivel de conciencia', icon: 'psychology', id: 'glasgow_scale' },
              { name: 'Escala NIHSS', desc: 'Evaluación de severidad de ACV', icon: 'emergency', id: 'nihss_score' },
              { name: 'ICH Score', desc: 'Mortalidad en hemorragia intracerebral', icon: 'neurology', id: 'ich_score' },
              { name: 'Escala de Fisher', desc: 'Riesgo de vasoespasmo en HSA', icon: 'neurology', id: 'fisher_scale' },
              { name: 'Escala de Hunt y Hess', desc: 'Severidad clínica en HSA', icon: 'neurology', id: 'hunt_hess_scale' },
            ].map((item) => (
              <div
                key={item.name}
                onClick={() => onSelectView(item.id as View)}
                className="bg-white dark:bg-slate-900 rounded-xl p-4 flex items-center justify-between border border-slate-100 dark:border-slate-800 hover:border-blue-600/20 transition-all cursor-pointer group shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 flex items-center justify-center group-hover:bg-blue-500 group-hover:text-white transition-all">
                    <span className="material-symbols-outlined">{item.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">{item.name}</h3>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-300 group-hover:text-blue-600">chevron_right</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-6 bg-orange-600 rounded-full"></div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Cirugía y Anestesia</h2>
            <span className="text-[10px] font-bold bg-orange-50 dark:bg-orange-900/20 text-orange-600 px-2 py-0.5 rounded uppercase tracking-wider">8 ítems</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { id: 'asa_status', name: 'Estado Físico ASA', icon: 'person_check', desc: 'Evaluación de riesgo preoperatorio' },
              { id: 'caprini_score', name: 'Score de Caprini', icon: 'bloodtype', desc: 'Riesgo de ETEV en pacientes quirúrgicos' },
              { id: 'lee_index', name: 'RCRI (Índice de Lee)', icon: 'heart_check', desc: 'Riesgo cardíaco en cirugía no cardíaca' },
              { id: 'alvarado_score', name: 'Score de Alvarado', icon: 'medical_information', desc: 'Probabilidad de apendicitis' },
              { id: 'mallampati_scale', name: 'Escala de Mallampati', icon: 'face', desc: 'Evaluación de la vía aérea' },
              { id: 'ranson_criteria', name: 'Criterios de Ranson', icon: 'emergency', desc: 'Mortalidad en pancreatitis aguda' },
              { id: 'burn_calc', name: 'Quemaduras (Parkland)', icon: 'water_drop', desc: 'Fórmula de Parkland y Regla de los 9' },
              { id: 'nsqip_risk', name: 'Riesgo Quirúrgico (NSQIP)', icon: 'analytics', desc: 'Calculadora de riesgo universal' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id as View)}
                className="flex items-start gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-orange-200 dark:hover:border-orange-900/50 hover:shadow-xl hover:shadow-orange-900/5 transition-all group text-left"
              >
                <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl text-orange-600 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined">{item.icon}</span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">{item.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="pb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-6 bg-slate-500 rounded-full"></div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Medicina y Otros</h2>
            <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 px-2 py-0.5 rounded uppercase tracking-wider">10 ítems</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { label: 'CURB-65', name: 'Severidad de Neumonía', id: 'curb65_score' },
              { label: 'FINE (PSI)', name: 'Índice de Severidad', id: 'fine_score' },
              { label: 'MELD', name: 'Score de Enfermedad Hepática', id: 'meld_score' },
              { label: 'CHILD-PUGH', name: 'Función Hepática', id: 'child_pugh_score' },
              { label: 'BRADEN', name: 'Escala de Riesgo de Úlceras', id: 'braden_scale' },
              { label: 'WELLS', name: 'Probabilidad de TVP/TEP', id: 'wells_score' },
              { label: 'qSOFA', name: 'Tamizaje de Sepsis', id: 'qsofa_score' },
              { label: 'DÉFICIT AGUA', name: 'Déficit de Agua Libre', id: 'free_water_deficit' },
              { label: 'DISNATREMIAS', name: 'Manejo de Disnatsemias', id: 'dysnatremia_management' },
              { label: 'DÉFICIT HCO3', name: 'Déficit de Bicarbonato', id: 'bicarbonate_deficit' },
            ].map((item) => (
              <div
                key={item.label}
                onClick={() => onSelectView(item.id as View)}
                className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-3 hover:border-blue-600 transition-colors cursor-pointer group shadow-sm"
              >
                <span className="text-[10px] font-extrabold text-slate-400 group-hover:text-blue-600">{item.label}</span>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-tight">{item.name}</h3>
              </div>
            ))}
          </div>
        </section>
      </div>

      <button className="fixed bottom-24 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg shadow-blue-600/30 flex items-center justify-center active:scale-95 transition-transform z-40">
        <span className="material-symbols-outlined">history</span>
      </button>
    </div>
  );
}
