import type { View } from '../navigation';

type NephrologyViewProps = {
  onSelectView: (view: View) => void;
};

export function NephrologyView({ onSelectView }: NephrologyViewProps) {
  return (
    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 pb-24">
      <div className="p-4">
        <div className="bg-emerald-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-2xl font-bold mb-2">Nefrología Clínica</h2>
            <p className="text-emerald-100 text-sm opacity-90 leading-relaxed max-w-[240px]">
              Herramientas para la evaluación de la función renal, trastornos electrolíticos y manejo de la ERC.
            </p>
          </div>
          <div className="absolute -right-6 -bottom-6 opacity-10">
            <span className="material-symbols-outlined text-[140px]">water_drop</span>
          </div>
        </div>
      </div>

      <div className="px-4 space-y-4">
        <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold px-1">Calculadoras y Scores</h3>
        <div className="grid grid-cols-1 gap-3">
          {[
            { id: 'tfg_calculator', name: 'TFG (CKD-EPI / MDRD)', desc: 'Estimación del filtrado glomerular para estadiaje de ERC.', icon: 'water_drop', color: 'text-emerald-600 bg-emerald-50' },
            { id: 'creatinine_clearance', name: 'Aclaramiento de Creatinina', desc: 'Ecuación de Cockcroft-Gault para ajuste de fármacos.', icon: 'experiment', color: 'text-emerald-600 bg-emerald-50' },
            { id: 'calcium_correction', name: 'Calcio Corregido', desc: 'Ajuste de calcemia según niveles de albúmina sérica.', icon: 'science', color: 'text-emerald-600 bg-emerald-50' },
            { id: 'fena', name: 'FeNa (Excreción de Na)', desc: 'Diferenciación entre fracaso renal prerenal y parenquimatoso.', icon: 'opacity', color: 'text-emerald-600 bg-emerald-50' },
            { id: 'anion_gap', name: 'Brecha Aniónica', desc: 'Evaluación de acidosis metabólica y trastornos ácido-base.', icon: 'analytics', color: 'text-emerald-600 bg-emerald-50' },
            { id: 'metabolic_acidosis', name: 'Acidosis Metabólica (Winter)', desc: 'Cálculo de compensación respiratoria esperada.', icon: 'science', color: 'text-emerald-600 bg-emerald-50' },
            { id: 'free_water_deficit', name: 'Déficit de Agua Libre', desc: 'Cálculo de reposición hídrica en hipernatremia.', icon: 'water', color: 'text-emerald-600 bg-emerald-50' },
          ].map((item) => (
            <div
              key={item.name}
              onClick={() => {
                if (item.id === 'tfg_calculator') onSelectView('tfg_calculator');
                if (item.id === 'creatinine_clearance') onSelectView('creatinine_clearance');
                if (item.id === 'calcium_correction') onSelectView('calcium_correction');
                if (item.id === 'fena') onSelectView('fena_calculator');
                if (item.id === 'anion_gap') onSelectView('anion_gap');
                if (item.id === 'metabolic_acidosis') onSelectView('metabolic_acidosis');
                if (item.id === 'free_water_deficit') onSelectView('free_water_deficit');
              }}
              className="flex items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-transparent hover:border-emerald-600/20 transition-all cursor-pointer group shadow-sm"
            >
              <div className={`flex items-center justify-center rounded-lg ${item.color} shrink-0 size-12 group-hover:bg-emerald-600 group-hover:text-white transition-colors`}>
                <span className="material-symbols-outlined text-2xl">{item.icon}</span>
              </div>
              <div className="flex flex-col flex-1">
                <h4 className="text-slate-900 dark:text-slate-100 text-base font-bold leading-tight mb-1">{item.name}</h4>
                <p className="text-slate-500 dark:text-slate-400 text-xs font-medium leading-snug line-clamp-2">{item.desc}</p>
              </div>
              <div className="shrink-0 text-slate-300 group-hover:text-emerald-600 transition-colors">
                <span className="material-symbols-outlined">chevron_right</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 mt-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
          <h4 className="text-slate-900 dark:text-slate-100 font-bold mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-600">clinical_notes</span>
            Clasificación KDIGO (ERC)
          </h4>
          <div className="space-y-2">
            {[
              { g: 'G1', tfg: '> 90', desc: 'Normal o elevado' },
              { g: 'G2', tfg: '60-89', desc: 'Descenso ligero' },
              { g: 'G3a', tfg: '45-59', desc: 'Descenso ligero-moderado' },
              { g: 'G3b', tfg: '30-44', desc: 'Descenso moderado-grave' },
              { g: 'G4', tfg: '15-29', desc: 'Descenso grave' },
              { g: 'G5', tfg: '< 15', desc: 'Fallo renal' },
            ].map((stage) => (
              <div key={stage.g} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50 dark:border-slate-800 last:border-0">
                <span className="font-bold text-emerald-600 w-8">{stage.g}</span>
                <span className="text-slate-500 w-16">{stage.tfg}</span>
                <span className="text-slate-700 dark:text-slate-300 flex-1 text-right">{stage.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
