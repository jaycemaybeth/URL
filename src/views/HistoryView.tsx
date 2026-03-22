import { getHeaderTitle, type View } from '../navigation';

type HistoryViewProps = {
  recentViews: View[];
  onClear: () => void;
  onSelectView: (view: View) => void;
};

export function HistoryView({ recentViews, onClear, onSelectView }: HistoryViewProps) {
  return (
    <div className="flex-1 px-6 py-4 pb-24">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold tracking-tight">Recientes</h3>
        <button
          onClick={onClear}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          Limpiar historial
        </button>
      </div>

      {recentViews.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-sm text-slate-500">
          Aún no hay calculadoras recientes. Usa cualquier módulo y aparecerá aquí.
        </div>
      ) : (
        <div className="space-y-2">
          {recentViews.map((recent) => (
            <button
              key={recent}
              onClick={() => onSelectView(recent)}
              className="w-full bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 text-left flex items-center justify-between hover:border-blue-600/30 transition-colors"
            >
              <span className="font-semibold text-slate-800 dark:text-slate-100">{getHeaderTitle(recent)}</span>
              <span className="material-symbols-outlined text-slate-400">chevron_right</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
