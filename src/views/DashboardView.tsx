import { motion } from 'motion/react';

import type { View } from '../navigation';

interface Specialty {
  id: string;
  name: string;
  icon: string;
  color: string;
}

const SPECIALTIES: Specialty[] = [
  { id: 'cardiology', name: 'Cardiología', icon: 'favorite', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' },
  { id: 'pediatrics', name: 'Pediatría', icon: 'child_care', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
  { id: 'traumatology', name: 'Traumatología', icon: 'orthopedics', color: 'text-orange-500 bg-orange-50 dark:bg-orange-900/20' },
  { id: 'ophthalmology', name: 'Oftalmología', icon: 'visibility', color: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' },
  { id: 'otorhino', name: 'Otorrino...', icon: 'hearing', color: 'text-green-500 bg-green-50 dark:bg-green-900/20' },
  { id: 'psychiatry', name: 'Psiquiatría', icon: 'psychology', color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20' },
  { id: 'urology', name: 'Urología', icon: 'water_drop', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
  { id: 'nephrology', name: 'Nefrología', icon: 'nephrology', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' },
  { id: 'hematology', name: 'Hematología', icon: 'bloodtype', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' },
  { id: 'rheumatology', name: 'Reumatología', icon: 'join', color: 'text-orange-500 bg-orange-50 dark:bg-orange-900/20' },
  { id: 'surgery', name: 'Cirugía', icon: 'content_cut', color: 'text-orange-500 bg-orange-50 dark:bg-orange-900/20' },
  { id: 'pulmonology', name: 'Neumología', icon: 'pulmonology', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
  { id: 'gynecology', name: 'Ginecología', icon: 'female', color: 'text-green-500 bg-green-50 dark:bg-green-900/20' },
  { id: 'obstetrics', name: 'Obstetricia', icon: 'pregnant_woman', color: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' },
  { id: 'neurology', name: 'Neurología', icon: 'memory', color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20' },
  { id: 'dermatology', name: 'Dermatología', icon: 'texture', color: 'text-green-500 bg-green-50 dark:bg-green-900/20' },
];

type DashboardViewProps = {
  onSelectView: (view: View) => void;
};

export function DashboardView({ onSelectView }: DashboardViewProps) {
  return (
    <main className="flex-1 px-6 py-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold tracking-tight">Especialidades Médicas</h3>
        <button className="text-blue-600 text-sm font-semibold">Ver todas</button>
      </div>

      <div className="grid grid-cols-2 gap-4 pb-24">
        {SPECIALTIES.map((spec) => (
          <motion.div
            key={spec.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              if (spec.id === 'cardiology') onSelectView('cardiology');
              else if (spec.id === 'nephrology') onSelectView('nephrology');
              else if (spec.id === 'neurology') onSelectView('neurology');
              else onSelectView('calculators');
            }}
            className="flex flex-col gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800 p-4 shadow-sm hover:shadow-md transition-all items-center justify-center cursor-pointer"
          >
            <div className={`size-12 rounded-lg flex items-center justify-center ${spec.color}`}>
              <span className="material-symbols-outlined text-2xl">{spec.icon}</span>
            </div>
            <h4 className="text-sm font-bold text-center">{spec.name}</h4>
          </motion.div>
        ))}
      </div>
    </main>
  );
}
