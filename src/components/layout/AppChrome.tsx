import type { View } from '../../navigation';

type HeaderProps = {
  title: string;
  subtitle?: string;
  onLogout?: () => void;
  onBack?: () => void;
  onShare?: () => void;
};

export const Header = ({ title, subtitle, onLogout, onBack, onShare }: HeaderProps) => (
  <header className="p-6 pb-2">
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3 flex-1">
        {onBack ? (
          <button
            onClick={onBack}
            className="size-10 rounded-full bg-blue-600/10 flex items-center justify-center text-blue-600 hover:bg-blue-600/20 transition-colors"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
        ) : (
          <div className="size-10 rounded-full bg-blue-600/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-blue-600 text-2xl">medical_services</span>
          </div>
        )}
        <div className={onBack ? 'flex flex-col items-center flex-1 pr-10' : ''}>
          {!onBack && <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Bienvenido de nuevo,</p>}
          <h1 className="text-lg font-bold leading-tight text-center">{title}</h1>
          {subtitle && <p className="text-blue-600 text-[10px] font-bold uppercase tracking-wider">{subtitle}</p>}
        </div>
      </div>
      {!onBack && (
        <button
          onClick={onLogout}
          className="size-10 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <span className="material-symbols-outlined">logout</span>
        </button>
      )}
      {onShare && (
        <button
          onClick={onShare}
          className="size-10 rounded-full text-slate-600 dark:text-slate-400 hover:bg-blue-600/10 transition-colors"
        >
          <span className="material-symbols-outlined">share</span>
        </button>
      )}
    </div>
    {!onBack && (
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <span className="material-symbols-outlined text-slate-400 group-focus-within:text-blue-600 transition-colors">search</span>
        </div>
        <input
          className="block w-full pl-11 pr-4 py-3 bg-slate-100 dark:bg-slate-800 border-none rounded-xl text-sm placeholder:text-slate-500 focus:ring-2 focus:ring-blue-600/20 transition-all outline-none"
          placeholder="Buscar especialidades, doctores..."
          type="text"
        />
      </div>
    )}
  </header>
);

type BottomNavProps = {
  activeView: View;
  setView: (v: View) => void;
  onNavigate?: () => void;
};

const NAVIGABLE_VIEWS = new Set<View>([
  'dashboard',
  'calculators',
  'vademecum',
  'ekg',
  'radiology',
  'gestational_age',
  'pediatric_glasgow',
  'glasgow_scale',
  'pediatric_percentiles',
  'nihss_score',
  'bmi_calculator',
  'creatinine_clearance',
  'tfg_calculator',
  'calcium_correction',
  'neonatal_fluid',
  'history',
  'settings',
]);

export const BottomNav = ({ activeView, setView, onNavigate }: BottomNavProps) => {
  const isHeartFailure = activeView === 'heart_failure';
  const isGestationalAge =
    activeView === 'gestational_age' ||
    activeView === 'pediatric_glasgow' ||
    activeView === 'glasgow_scale' ||
    activeView === 'pediatric_percentiles' ||
    activeView === 'nihss_score' ||
    activeView === 'bmi_calculator' ||
    activeView === 'creatinine_clearance' ||
    activeView === 'tfg_calculator' ||
    activeView === 'calcium_correction' ||
    activeView === 'neonatal_fluid';

  const navItems = isHeartFailure
    ? [
        { id: 'heart_failure', label: 'Guías', icon: 'menu_book' },
        { id: 'calculators', label: 'Calculadoras', icon: 'calculate' },
        { id: 'edu', label: 'Edu. Paciente', icon: 'school' },
        { id: 'profile', label: 'Perfil', icon: 'person' },
      ]
    : isGestationalAge
      ? [
          { id: activeView, label: 'Calculadora', icon: 'calculate' },
          { id: 'vademecum', label: 'Vademécum', icon: 'menu_book' },
          { id: 'history', label: 'Historial', icon: 'history' },
          { id: 'settings', label: 'Ajustes', icon: 'settings' },
        ]
      : [
          { id: 'dashboard', label: 'Inicio', icon: 'home' },
          { id: 'calculators', label: 'Calculadoras', icon: 'calculate' },
          { id: 'vademecum', label: 'Vademécum', icon: 'menu_book' },
          { id: 'ekg', label: 'Ekg', icon: 'ecg' },
          { id: 'radiology', label: 'Radiología', icon: 'radiology' },
        ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-6 py-3 z-50">
      <div className="flex items-center justify-between">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              if (NAVIGABLE_VIEWS.has(item.id as View)) {
                onNavigate?.();
                setView(item.id as View);
              }
            }}
            className={`flex flex-col items-center gap-1 group transition-colors ${activeView === item.id ? 'text-primary' : 'text-slate-400 dark:text-slate-500'}`}
          >
            <div className={`p-1 rounded-lg ${activeView === item.id ? 'text-primary' : 'group-hover:text-primary'}`}>
              <span className={`material-symbols-outlined text-[26px] ${activeView === item.id ? 'fill-[1]' : ''}`}>{item.icon}</span>
            </div>
            <span className={`text-[10px] font-bold ${activeView === item.id ? 'text-primary' : ''}`}>{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};
