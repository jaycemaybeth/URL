import { Preferences } from '@capacitor/preferences';
import type { View } from '../navigation';

const APP_PREFERENCES_KEY = 'medseal_app_preferences';
const MAX_RECENT_VIEWS = 25;

export type AppPreferences = {
  autoResumeLastView: boolean;
  lastView: View;
  recentViews: View[];
  autoSaveModules: AutoSaveModules;
  reminders: ReminderPreferences;
};

export type AutoSaveModules = {
  coreVitals: boolean;
  renalMetabolic: boolean;
  cardiovascularScores: boolean;
  neuroScores: boolean;
  surgeryTrauma: boolean;
  pediatricsNeonatal: boolean;
  respiratoryInfectious: boolean;
  obstetricsGynecology: boolean;
  gastroHepatic: boolean;
};

export type ReminderPreferences = {
  enabled: boolean;
  dailyTime: string;
};

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  autoResumeLastView: true,
  lastView: 'dashboard',
  recentViews: [],
  autoSaveModules: {
    coreVitals: true,
    renalMetabolic: true,
    cardiovascularScores: true,
    neuroScores: true,
    surgeryTrauma: true,
    pediatricsNeonatal: true,
    respiratoryInfectious: true,
    obstetricsGynecology: true,
    gastroHepatic: true,
  },
  reminders: {
    enabled: false,
    dailyTime: '08:00',
  },
};

function sanitizeView(value: unknown): View | null {
  if (typeof value !== 'string') {
    return null;
  }
  return value as View;
}

function sanitizeAutoSaveModules(value: unknown): AutoSaveModules {
  const defaults = DEFAULT_APP_PREFERENCES.autoSaveModules;
  if (!value || typeof value !== 'object') {
    return defaults;
  }

  const raw = value as Partial<Record<keyof AutoSaveModules, unknown>>;
  return {
    coreVitals: typeof raw.coreVitals === 'boolean' ? raw.coreVitals : defaults.coreVitals,
    renalMetabolic: typeof raw.renalMetabolic === 'boolean' ? raw.renalMetabolic : defaults.renalMetabolic,
    cardiovascularScores: typeof raw.cardiovascularScores === 'boolean' ? raw.cardiovascularScores : defaults.cardiovascularScores,
    neuroScores: typeof raw.neuroScores === 'boolean' ? raw.neuroScores : defaults.neuroScores,
    surgeryTrauma: typeof raw.surgeryTrauma === 'boolean' ? raw.surgeryTrauma : defaults.surgeryTrauma,
    pediatricsNeonatal: typeof raw.pediatricsNeonatal === 'boolean' ? raw.pediatricsNeonatal : defaults.pediatricsNeonatal,
    respiratoryInfectious: typeof raw.respiratoryInfectious === 'boolean' ? raw.respiratoryInfectious : defaults.respiratoryInfectious,
    obstetricsGynecology: typeof raw.obstetricsGynecology === 'boolean' ? raw.obstetricsGynecology : defaults.obstetricsGynecology,
    gastroHepatic: typeof raw.gastroHepatic === 'boolean' ? raw.gastroHepatic : defaults.gastroHepatic,
  };
}

function sanitizeDailyTime(value: unknown): string {
  if (typeof value !== 'string') {
    return DEFAULT_APP_PREFERENCES.reminders.dailyTime;
  }
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return DEFAULT_APP_PREFERENCES.reminders.dailyTime;
  }
  return value;
}

function sanitizeReminders(value: unknown): ReminderPreferences {
  const defaults = DEFAULT_APP_PREFERENCES.reminders;
  if (!value || typeof value !== 'object') {
    return defaults;
  }
  const raw = value as Partial<Record<keyof ReminderPreferences, unknown>>;
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : defaults.enabled,
    dailyTime: sanitizeDailyTime(raw.dailyTime),
  };
}

export async function loadAppPreferences(): Promise<AppPreferences> {
  try {
    const { value } = await Preferences.get({ key: APP_PREFERENCES_KEY });
    if (!value) {
      return DEFAULT_APP_PREFERENCES;
    }

    const parsed = JSON.parse(value) as Partial<AppPreferences>;
    const lastView = sanitizeView(parsed.lastView) ?? DEFAULT_APP_PREFERENCES.lastView;
    const recentViews =
      Array.isArray(parsed.recentViews) ?
        parsed.recentViews.map(sanitizeView).filter((v): v is View => v !== null).slice(0, MAX_RECENT_VIEWS)
      : DEFAULT_APP_PREFERENCES.recentViews;

    return {
      autoResumeLastView: parsed.autoResumeLastView ?? DEFAULT_APP_PREFERENCES.autoResumeLastView,
      lastView,
      recentViews,
      autoSaveModules: sanitizeAutoSaveModules((parsed as { autoSaveModules?: unknown }).autoSaveModules),
      reminders: sanitizeReminders((parsed as { reminders?: unknown }).reminders),
    };
  } catch {
    return DEFAULT_APP_PREFERENCES;
  }
}

export async function saveAppPreferences(prefs: AppPreferences): Promise<void> {
  const payload: AppPreferences = {
    autoResumeLastView: prefs.autoResumeLastView,
    lastView: prefs.lastView,
    recentViews: prefs.recentViews.slice(0, MAX_RECENT_VIEWS),
    autoSaveModules: sanitizeAutoSaveModules(prefs.autoSaveModules),
    reminders: sanitizeReminders(prefs.reminders),
  };

  await Preferences.set({
    key: APP_PREFERENCES_KEY,
    value: JSON.stringify(payload),
  });
}

export function trackRecentView(previous: View[], view: View): View[] {
  if (view === 'dashboard' || view === 'history' || view === 'settings') {
    return previous;
  }

  const next = [view, ...previous.filter((item) => item !== view)];
  return next.slice(0, MAX_RECENT_VIEWS);
}
