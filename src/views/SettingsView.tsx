import type { AutoSaveModules, ReminderPreferences } from '../storage/appPreferences';

type ModulePreferenceItem = {
  key: keyof AutoSaveModules;
  label: string;
  description: string;
};

type SettingsViewProps = {
  autoResumeLastView: boolean;
  onToggleAutoResume: () => void;
  modulePreferenceItems: ModulePreferenceItem[];
  autoSaveModules: AutoSaveModules;
  allAutoSaveEnabled: boolean;
  allAutoSaveDisabled: boolean;
  onSetAllAutoSave: (enabled: boolean) => void;
  onToggleAutoSaveModule: (key: keyof AutoSaveModules) => void;
  currentViewTitle: string;
  onResetPersistedData: () => void;
  onTestHaptic: () => void;
  onTestNotification: () => void;
  reminders: ReminderPreferences;
  onToggleDailyReminder: () => void;
  onReminderTimeChange: (value: string) => void;
  reminderScheduled: boolean | null;
  onCancelReminder: () => void;
};

export function SettingsView({
  autoResumeLastView,
  onToggleAutoResume,
  modulePreferenceItems,
  autoSaveModules,
  allAutoSaveEnabled,
  allAutoSaveDisabled,
  onSetAllAutoSave,
  onToggleAutoSaveModule,
  currentViewTitle,
  onResetPersistedData,
  onTestHaptic,
  onTestNotification,
  reminders,
  onToggleDailyReminder,
  onReminderTimeChange,
  reminderScheduled,
  onCancelReminder,
}: SettingsViewProps) {
  return (
    <div className="flex-1 px-6 py-4 pb-24">
      <h3 className="text-lg font-bold tracking-tight mb-4">Preferencias</h3>
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Reanudar última vista</p>
              <p className="text-xs text-slate-500 mt-1">Al abrir la app, volver al último módulo usado.</p>
            </div>
            <button
              onClick={onToggleAutoResume}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${autoResumeLastView ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
              aria-label="Cambiar reanudar última vista"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${autoResumeLastView ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="font-semibold text-slate-900 dark:text-slate-100">Auto-guardado por módulo</p>
          <p className="text-xs text-slate-500 mt-1">Activa o desactiva qué grupos clínicos guardan estado automáticamente.</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => onSetAllAutoSave(true)}
              disabled={allAutoSaveEnabled}
              className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Activar todo
            </button>
            <button
              onClick={() => onSetAllAutoSave(false)}
              disabled={allAutoSaveDisabled}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Desactivar todo
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {modulePreferenceItems.map((item) => {
              const enabled = autoSaveModules[item.key];
              return (
                <div key={item.key} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                  </div>
                  <button
                    onClick={() => onToggleAutoSaveModule(item.key)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    aria-label={`Cambiar auto-guardado para ${item.label}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Estado actual</p>
          <p className="font-semibold text-slate-900 dark:text-slate-100">{currentViewTitle}</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="font-semibold text-slate-900 dark:text-slate-100">Datos de calculadoras</p>
          <p className="text-xs text-slate-500 mt-1">Elimina todos los valores clínicos guardados localmente.</p>
          <button
            onClick={onResetPersistedData}
            className="mt-3 inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
          >
            Restablecer datos guardados
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="font-semibold text-slate-900 dark:text-slate-100">Funciones nativas (Fase 4)</p>
          <p className="text-xs text-slate-500 mt-1">Pruebas rápidas para haptics y notificación local en móvil.</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={onTestHaptic}
              className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
            >
              Probar vibración
            </button>
            <button
              onClick={onTestNotification}
              className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
            >
              Probar notificación
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Recordatorio diario clínico</p>
              <p className="text-xs text-slate-500 mt-1">Programa una notificación local diaria en el móvil.</p>
            </div>
            <button
              onClick={onToggleDailyReminder}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${reminders.enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
              aria-label="Activar o desactivar recordatorio diario"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${reminders.enabled ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
          <div className="mt-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Hora del recordatorio</label>
            <input
              type="time"
              value={reminders.dailyTime}
              onChange={(e) => onReminderTimeChange(e.target.value)}
              className="w-40 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Estado: {reminders.enabled ? `Activo (${reminders.dailyTime})` : 'Inactivo'}
              {reminderScheduled !== null ? ` · Programado: ${reminderScheduled ? 'Sí' : 'No'}` : ''}
            </p>
            <button
              onClick={onCancelReminder}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Cancelar ahora
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
